import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { httpGet, httpPost, getDeviceId, API_BASE_URL_Image } from "../../services/http.service";
import { calculateRoadDistance, StoreConfig, DistanceResult } from "../../services/distance.service";
import "../styles/ordersum.css";

// Types and Interfaces
interface User {
  userId: string;
  FullName?: string;
  Email?: string;
  MobileNumber?: string;
  name?: string;
  email?: string;
  mobile?: string;
}

interface Address {
  FullName?: string;
  MobileNumber?: string;
  FlatHouseNoBuilding?: string;
  AreaStreetSectorVillage?: string;
  Landmark?: string;
  TownCity?: string;
  State?: string;
  PincodeID?: string | number;
  Latitude?: string | number;
  Longitude?: string | number;
  UserAddressID?: string | number;
}

interface Product {
  StoreID?: number;
  StoreProductID?: number;
  ProductName?: string;
  Rate?: number;
  Quantity?: number;
  Discounts?: number;
  CalculatedAmount?: number;
  Amount?: number;
  ProfileUrl?: string;
  SubProduct?: string;
  Unit?: string;
  CategoryName?: string;
  GrindDescription?: string;
  CustomGrindDesc?: string;
  GrindTypeID?: number | null;
  CartDetailsID?: string;
}

interface DistanceRateSlab {
  MinDistance?: string | number;
  minDistance?: string | number;
  MaxDistance?: string | number;
  maxDistance?: string | number;
  DistanceRate?: string | number;
  distanceRate?: string | number;
  rate?: string | number;
}

interface LocationState {
  fromCart?: boolean;
  cartItems?: Product[];
  isBuyNow?: boolean;
  product?: Product;
  paymentModeName?: string;
  paymentMode?: string | number;
  address?: Address;
  userAddressId?: string | number;
}

interface Pincode {
  PincodeID: string | number;
  Pincode: string;
}

// Helper function
const getCurrentDateTime = (): string => {
  const d = new Date();
  const pad = (n: number): string => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const OrderSum: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user: User | null = localStorage.getItem("user")
    ? JSON.parse(localStorage.getItem("user") || "{}")
    : null;
  const state = location.state as LocationState;

  console.log("📍 OrderSum - Received State:", state);
  console.log("📍 Address Data:", state?.address);

  const [cartItems, setCartItems] = useState<Product[]>([]);
  const [pincodes, setPincodes] = useState<Pincode[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [showSuccess, setShowSuccess] = useState<boolean>(false);
  const [showCancelToast, setShowCancelToast] = useState<boolean>(false);
  const [cancelMessage, setCancelMessage] = useState<string>("");

  // Distance & Delivery Charge States
  const [storeLatitude, setStoreLatitude] = useState<number | null>(null);
  const [storeLongitude, setStoreLongitude] = useState<number | null>(null);
  const [userLatitude, setUserLatitude] = useState<number | null>(null);
  const [userLongitude, setUserLongitude] = useState<number | null>(null);
  const [distanceData, setDistanceData] = useState<DistanceResult | null>(null);
  const [isDistanceLoading, setIsDistanceLoading] = useState<boolean>(false);
  const [deliveryCharge, setDeliveryCharge] = useState<number>(0);
  const [distanceRateList, setDistanceRateList] = useState<DistanceRateSlab[]>([]);

  // Payment tracking states
  const [paymentReceiptID, setPaymentReceiptID] = useState<number | null>(null);
  const [currentTransactionID, setCurrentTransactionID] = useState<number | null>(null);

  // Get First Product Store ID
  const getFirstProductStoreId = (): number => {
    try {
      if (cartItems.length > 0 && cartItems[0]?.StoreID) {
        return parseInt(cartItems[0].StoreID.toString());
      }
      return 0;
    } catch (e) {
      return 0;
    }
  };

  // Fetch Distance Rate Slabs
  const fetchDistanceRateSlabs = async (): Promise<DistanceRateSlab[]> => {
    try {
      const response = await httpGet("/distancerate");
      if (response.data?.data && Array.isArray(response.data.data)) {
        setDistanceRateList(response.data.data);
        return response.data.data;
      }
      return [];
    } catch (e) {
      console.log("Error fetching distance rates:", e);
      return [];
    }
  };

  // Calculate Delivery Charge From Slabs
  const calculateDeliveryChargeFromSlabs = (
    distanceKm: number, 
    rateList?: DistanceRateSlab[]
  ): number => {
    try {
      const slabs = rateList || distanceRateList;
      if (slabs.length === 0) {
        // If no slabs configured, use default calculation
        if (distanceKm <= 2) return 30;
        if (distanceKm <= 5) return 50;
        if (distanceKm <= 10) return 80;
        if (distanceKm <= 15) return 100;
        if (distanceKm <= 20) return 120;
        return 150;
      }

      for (const slab of slabs) {
        const minDistance = parseFloat((slab.MinDistance || slab.minDistance || 0).toString());
        const maxDistance = parseFloat((slab.MaxDistance || slab.maxDistance || 0).toString());
        const rate = parseFloat((slab.DistanceRate || slab.distanceRate || slab.rate || 0).toString());

        if (distanceKm >= minDistance && distanceKm < maxDistance) {
          return rate;
        }
      }
      return 0;
    } catch (e) {
      return 0;
    }
  };

  // Fetch Store Lat/Lng
  const fetchStoreLatLng = async (): Promise<{ lat: number | null; lng: number | null }> => {
    try {
      const storeId = getFirstProductStoreId();
      if (storeId === 0) {
        return { lat: null, lng: null };
      }

      const response = await httpGet(`/stores/${storeId}`);
      
      if (response.data?.data && response.data.data.length > 0) {
        const store = response.data.data[0];
        const lat = store.Latitude || store.latitude;
        const lng = store.Longitude || store.longitude;

        if (lat && lng && lat !== "0" && lng !== "0") {
          const parsedLat = parseFloat(lat);
          const parsedLng = parseFloat(lng);
          
          setStoreLatitude(parsedLat);
          setStoreLongitude(parsedLng);
          
          return { lat: parsedLat, lng: parsedLng };
        }
      }
      return { lat: null, lng: null };
    } catch (e) {
      console.log("Error fetching store coordinates:", e);
      return { lat: null, lng: null };
    }
  };

  // Extract User Lat/Lng From Address
  const extractUserLatLng = (): { lat: number | null; lng: number | null } => {
    try {
      const lat = state?.address?.Latitude;
      const lng = state?.address?.Longitude;

      if (lat && lng && lat !== "0" && lng !== "0" && lat !== 0 && lng !== 0) {
        const parsedLat = parseFloat(lat.toString());
        const parsedLng = parseFloat(lng.toString());
        
        setUserLatitude(parsedLat);
        setUserLongitude(parsedLng);
        
        return { lat: parsedLat, lng: parsedLng };
      }
      return { lat: null, lng: null };
    } catch (e) {
      console.log("Error extracting user coordinates:", e);
      return { lat: null, lng: null };
    }
  };

  // Calculate Distance Using Google Maps API
  const calculateDistance = async (): Promise<void> => {
    setIsDistanceLoading(true);

    try {
      // Extract user coordinates
      const userCoords = extractUserLatLng();
      
      if (!userCoords.lat || !userCoords.lng) {
        console.log("User coordinates missing");
        setDistanceData(null);
        setDeliveryCharge(0);
        setIsDistanceLoading(false);
        return;
      }

      // Fetch store coordinates
      const storeCoords = await fetchStoreLatLng();

      if (!storeCoords.lat || !storeCoords.lng) {
        console.log("Store coordinates missing");
        setDistanceData(null);
        setDeliveryCharge(0);
        setIsDistanceLoading(false);
        return;
      }

      console.log("Calculating distance with Google Maps API:", {
        user: userCoords,
        store: storeCoords
      });

      // Call the distance service
      const result = await calculateRoadDistance({
        userLat: userCoords.lat,
        userLng: userCoords.lng,
        storeLat: storeCoords.lat,
        storeLng: storeCoords.lng
      });

      console.log("Distance calculation result:", result);

      if (result.success) {
        setDistanceData(result);
        
        // Fetch rate slabs and calculate delivery charge
        const rateList = await fetchDistanceRateSlabs();
        const charge = calculateDeliveryChargeFromSlabs(result.distance_km, rateList);
        setDeliveryCharge(charge);
      } else {
        setDistanceData(null);
        setDeliveryCharge(0);
      }
    } catch (e) {
      console.error("Error in distance calculation:", e);
      setDistanceData(null);
      setDeliveryCharge(0);
    } finally {
      setIsDistanceLoading(false);
    }
  };

  // Use Data From Previous Page
  useEffect(() => {
    if (state?.fromCart && state?.cartItems) {
      setCartItems(state.cartItems);
    } else if (state?.isBuyNow && state?.product) {
      setCartItems([{
        ...state.product,
        Quantity: state.product.Quantity || 1,
        CartDetailsID: `item_${state.product.StoreProductID}`,
      }]);
    }
  }, [state]);

  // Trigger Distance Calculation
  useEffect(() => {
    if (cartItems.length > 0 && state?.address) {
      const timer = setTimeout(() => {
        calculateDistance();
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [cartItems, state?.address]);

  // Fetch Pincodes
  useEffect(() => {
    const fetchPincodes = async (): Promise<void> => {
      const res = await httpGet("/pincode");
      setPincodes(res.data?.data || []);
    };
    fetchPincodes();
  }, []);

  const getPincodeValue = (pincodeID?: string | number): string => {
    if (!pincodeID) return "";
    const pincode = pincodes.find((p) => String(p.PincodeID) === String(pincodeID));
    return pincode?.Pincode || "";
  };

  // Update Cart Item
  const updateCartItem = (id: string, field: string, value: string): void => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.CartDetailsID === id ? { ...item, [field]: value } : item
      )
    );
  };

  // Totals Calculation
  const totalQty: number = cartItems.reduce((s, i) => s + (i.Quantity || 1), 0);
  const totalMrp: number = cartItems.reduce(
    (s, i) => s + ((i.Rate || 0) * (i.Quantity || 1)),
    0
  );

  const totalDiscount: number = cartItems.reduce((s, i) => {
    const mrpTotal = (i.Rate || 0) * (i.Quantity || 1);
    const discountPercent = i.Discounts || 0;
    const discountAmount = (mrpTotal * discountPercent) / 100;
    return s + discountAmount;
  }, 0);

  const totalAmt: number = cartItems.reduce(
    (s, i) => s + (i.CalculatedAmount || i.Amount || 0),
    0
  );

  const deliveryCharges: number = deliveryCharge;

  const calculateSubtotal = (): number => {
    return totalAmt + deliveryCharges;
  };

  const savingsPercentage: number = totalMrp > 0 
    ? Math.round((totalDiscount / totalMrp) * 100) 
    : 0;

  // Debug logging
  useEffect(() => {
    console.log("Current State - Store Coords:", { storeLatitude, storeLongitude });
    console.log("Current State - User Coords:", { userLatitude, userLongitude });
    console.log("Current State - Distance Data:", distanceData);
    console.log("Current State - Delivery Charge:", deliveryCharge);
  }, [storeLatitude, storeLongitude, userLatitude, userLongitude, distanceData, deliveryCharge]);

  // Create transaction only (for online payments)
  const createTransactionOnly = async (): Promise<number> => {
    const now = getCurrentDateTime();

    const payload = {
      TransactionID: 0,
      UserID: user?.userId,
      StoreID: cartItems[0]?.StoreID,
      UserAddressID: state?.userAddressId,
      GrossTotal: totalMrp,
      TotalDiscounts: totalDiscount,
      Total: calculateSubtotal(),
      DeliveryCharge: deliveryCharges,
      Cgst: 0,
      Sgst: 0,
      PaymentMode: state?.paymentMode,
      DeviceID: getDeviceId(),
      TransactionBy: "Customer",
      TransactionDate: now,
      CreatedBy: user?.userId,
      CreatedDate: now,
      UpdatedBy: user?.userId,
      UpdatedDate: now,
      TransactionDetails: cartItems.map((i) => ({
        TransactionID: 0,
        StoreID: i.StoreID,
        StoreProductID: i.StoreProductID,
        Quantity: i.Quantity || 1,
        Rate: i.Rate,
        Amount: i.CalculatedAmount || i.Amount,
        Discounts: i.Discounts || 0,
        Descriptions: i.GrindDescription || "",
        GrindDescription: i.CustomGrindDesc || "",
        GrindTypeID: i.GrindTypeID || null,
        CreatedBy: user?.userId,
        CreatedDate: now,
        UpdatedBy: user?.userId,
        UpdatedDate: now,
      })),
    };

    const transactionRes = await httpPost("/transactions", payload);
    const transactionData = transactionRes.data || transactionRes;
    const transactionID = transactionData?.data?.TransactionID || 0;

    if (!transactionID) {
      throw new Error("Transaction creation failed");
    }

    return transactionID;
  };

  // Confirm Order
const confirmOrder = async (): Promise<void> => {
  try {
    setLoading(true);
    setShowCancelToast(false);

    if (!user?.userId) {
      alert("User not logged in");
      setLoading(false);
      return;
    }

    const isCOD: boolean =
      state?.paymentModeName?.toLowerCase().includes("cod") ||
      state?.paymentMode === 1 ||
      state?.paymentModeName === "COD" ||
      state?.paymentModeName === "Cash on Delivery";

    if (isCOD) {
      // COD flow - create transaction directly
      const now = getCurrentDateTime();
      const payload = {
        TransactionID: 0,
        UserID: user.userId,
        StoreID: cartItems[0]?.StoreID,
        UserAddressID: state?.userAddressId,
        GrossTotal: totalMrp,
        TotalDiscounts: totalDiscount,
        Total: calculateSubtotal(),
        DeliveryCharge: deliveryCharges,
        Cgst: 0,
        Sgst: 0,
        PaymentMode: state?.paymentMode,
        DeviceID: getDeviceId(),
        TransactionBy: "Customer",
        TransactionDate: now,
        CreatedBy: user.userId,
        CreatedDate: now,
        UpdatedBy: user.userId,
        UpdatedDate: now,
        TransactionDetails: cartItems.map((i) => ({
          TransactionID: 0,
          StoreID: i.StoreID,
          StoreProductID: i.StoreProductID,
          Quantity: i.Quantity || 1,
          Rate: i.Rate,
          Amount: i.CalculatedAmount || i.Amount,
          Discounts: i.Discounts || 0,
          Descriptions: i.GrindDescription || "",
          GrindDescription: i.CustomGrindDesc || "",
          GrindTypeID: i.GrindTypeID || null,
          CreatedBy: user.userId,
          CreatedDate: now,
          UpdatedBy: user.userId,
          UpdatedDate: now,
        })),
      };

      await httpPost("/transactions", payload);
      setShowSuccess(true);
      setLoading(false);
      return;
    }

    // Online payment flow - create transaction first
    const transactionID = await createTransactionOnly();
    setCurrentTransactionID(transactionID);

    // Create Razorpay order
    const orderRes = await httpPost("/transactions/razorpayorder", {
      amount: calculateSubtotal(),
      transactionID: transactionID,
      userID: user.userId,
      userAddressID: state?.userAddressId,
    });

    const orderData = orderRes.data?.data || orderRes.data || orderRes;
    const razorpayOrder = orderData?.order || orderData;
    const paymentReceiptID = orderData?.paymentReceiptID || 0;
    
    setPaymentReceiptID(paymentReceiptID);

    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      name: "Saptadhanya",
      description: "Order Payment",
      order_id: razorpayOrder.id,

      handler: async function (response: any) {
        try {
          // Build payload conditionally - matching Flutter's pattern
          const verifyPayload: any = {
            paymentReceiptID: paymentReceiptID,
            amount: calculateSubtotal(),
          };

          // Add Razorpay fields only if available (they will be available in success case)
          if (response.razorpay_order_id) {
            verifyPayload.razorpay_order_id = response.razorpay_order_id;
          }

          if (response.razorpay_payment_id) {
            verifyPayload.razorpay_payment_id = response.razorpay_payment_id;
          }

          if (response.razorpay_signature) {
            verifyPayload.razorpay_signature = response.razorpay_signature;
          }

          // Add paymentStatus LAST
          verifyPayload.paymentStatus = "Success";

          const verifyRes = await httpPost("/transactions/verifypayment", verifyPayload);

          if (verifyRes.data?.success === 1) {
            setShowSuccess(true);
          } else {
            alert("Payment verification failed.");
          }
        } catch (err) {
          alert("Payment verification failed.");
        } finally {
          setLoading(false);
        }
      },

      prefill: {
        name: user?.FullName || user?.name || "Customer",
        email: user?.Email || user?.email || "",
        contact: user?.MobileNumber || user?.mobile || "",
      },

      theme: { color: "#F37254" },

      // Handle modal close (user cancels payment)
      modal: {
        ondismiss: async function() {
          try {
            // Build payload conditionally for cancellation - exactly matching Flutter pattern
            const cancelPayload: any = {
              paymentReceiptID: paymentReceiptID,
              amount: calculateSubtotal(),
            };

            // For cancellation, we DON'T add razorpay_order_id, razorpay_payment_id, razorpay_signature
            // Only add paymentStatus at the end
            cancelPayload.paymentStatus = "Cancel"; // Matching your Flutter code

            console.log("Sending cancellation payload:", cancelPayload);

            await httpPost("/transactions/verifypayment", cancelPayload);
            
            // Show cancellation message
            setCancelMessage("Payment cancelled. Your order has not been processed.");
            setShowCancelToast(true);
            
            // Auto-hide toast after 5 seconds
            setTimeout(() => {
              setShowCancelToast(false);
            }, 15000);
            
          } catch (err) {
            console.error("Error updating cancelled payment:", err);
          } finally {
            setLoading(false);
          }
        }
      }
    };

    const rzp = new (window as any).Razorpay(options);

    // Handle payment failure
    rzp.on("payment.failed", async function (response: any) {
      try {
        // Build payload conditionally for failure - matching Flutter pattern
        const failedPayload: any = {
          paymentReceiptID: paymentReceiptID,
          amount: calculateSubtotal(),
        };

        // For failure, we might have some Razorpay data
        if (response.error?.metadata?.order_id) {
          failedPayload.razorpay_order_id = response.error.metadata.order_id;
        }

        if (response.error?.metadata?.payment_id) {
          failedPayload.razorpay_payment_id = response.error.metadata.payment_id;
        }

        // Add paymentStatus LAST
        failedPayload.paymentStatus = "Failed";
        
        // Optional: add error details
        failedPayload.errorMessage = response.error?.description;

        await httpPost("/transactions/verifypayment", failedPayload);
        
        alert("Payment Failed. Please try again.");
      } catch (err) {
        console.error("Error updating failed payment:", err);
      } finally {
        setLoading(false);
      }
    });

    rzp.open();

  } catch (err) {
    console.error("❌ ORDER FAILED:", err);
    alert("Order failed. Please try again.");
    setLoading(false);
  }
};

  return (
    <div className="ordersum-container">
      <div className="checkout-grid">
        {/* LEFT COLUMN */}
        <div className="left-column">
          {/* COMBINED PAYMENT + SHIPPING CARD */}
          <div className="card payment-shipping-card">
            <h4>Payment Method - {state?.paymentModeName}</h4>
            <hr />
            <div className="shipping-card">
              <h3>Shipping Address</h3>
              <p>
                {state?.address?.FullName} · {state?.address?.MobileNumber}
              </p>
              <p>
                {state?.address?.FlatHouseNoBuilding},{" "}
                {state?.address?.AreaStreetSectorVillage}
              </p>
              {state?.address?.Landmark && (
                <p>
                  <small>Landmark: {state.address.Landmark}</small>
                </p>
              )}
              <p>
                {state?.address?.TownCity}, {state?.address?.State} -{" "}
                {getPincodeValue(state?.address?.PincodeID)}
              </p>
              
              {/* SIMPLE DISTANCE BADGE - ONLY THE DISTANCE NUMBER */}
              <div className="clearfix">
                {isDistanceLoading ? (
                  <span className="distance-badge-simple loading">Calculating...</span>
                ) : distanceData ? (
                  <span className="distance-badge-simple">
                    🚚 {distanceData.distance_text}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {/* ORDER SUMMARY CARD */}
          <div className="card order-summary">
            <h3>Order Summary</h3>
            <div className="summary-details">
              <div className="summary-row">
                <span>Total MRP</span>
                <span>₹{totalMrp.toFixed(2)}</span>
              </div>
              <div className="summary-row discount">
                <span>Discount ({savingsPercentage}% off)</span>
                <span>- ₹{totalDiscount.toFixed(2)}</span>
              </div>
              <div className="summary-row delivery">
                <span>Delivery Charges</span>
                {!isDistanceLoading ? (
                  <span className={deliveryCharges === 0 ? "free-delivery" : ""}>
                    {deliveryCharges > 0 ? `+ ₹${deliveryCharges.toFixed(2)}` : "FREE"}
                  </span>
                ) : (
                  <span className="loading-text">Calculating...</span>
                )}
              </div>
              <div className="summary-divider"></div>
              <div className="summary-row total">
                <span>Subtotal</span>
                {!isDistanceLoading ? (
                  <span>₹{calculateSubtotal().toFixed(2)}</span>
                ) : (
                  <span className="loading-text">Calculating...</span>
                )}
              </div>
              {totalDiscount > 0 && (
                <div className="savings-message">
                  You save ₹{totalDiscount.toFixed(2)} on this order!
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN - ORDER ITEMS */}
        <div className="card right-column">
          <h3 className="order-items-title">Order Items ({totalQty})</h3>

          <div className="order-items-scroll">
            {cartItems.map((item) => {
              const itemMrp = (item.Rate || 0) * (item.Quantity || 1);
              const itemFinal = item.CalculatedAmount || item.Amount || 0;
              const discountPercentage = item.Discounts || 0;

              return (
                <div className="order-item" key={item.CartDetailsID || `item_${item.StoreProductID}`}>
                  <img
                    src={`${API_BASE_URL_Image}${item.ProfileUrl}`}
                    className="order-img"
                    alt={item.ProductName || "Product"}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/placeholder-image.png';
                    }}
                  />
                  <div className="order-info">
                    <div className="order-header">
                      <div className="product-name-section">
                        <h4>{item.ProductName}</h4>
                        <span className="order-qty">Qty: {item.Quantity || 1}</span>
                      </div>

                      <div className="price-section">
                        <span className="current-price">₹{itemFinal.toFixed(2)}</span>
                        {itemMrp > itemFinal && (
                          <>
                            <span className="mrp-price">₹{itemMrp.toFixed(2)}</span>
                            {discountPercentage > 0 && (
                              <span className="discount-badge">
                                {discountPercentage}% off
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {item.CategoryName?.toLowerCase().includes("atta") && (
                      <div className="grind-section">
                        <select
                          className="grind-dropdown"
                          value={item.GrindDescription || ""}
                          onChange={(e) =>
                            updateCartItem(
                              item.CartDetailsID || `item_${item.StoreProductID}`,
                              "GrindDescription",
                              e.target.value
                            )
                          }
                        >
                          <option value="">Grind Type</option>
                          <option value="Fine">Fine</option>
                          <option value="Medium">Medium</option>
                          <option value="Coarse">Coarse</option>
                        </select>

                        <textarea
                          className="grind-description"
                          placeholder="Grind description"
                          value={item.CustomGrindDesc || ""}
                          onChange={(e) =>
                            updateCartItem(
                              item.CartDetailsID || `item_${item.StoreProductID}`,
                              "CustomGrindDesc",
                              e.target.value
                            )
                          }
                          rows={1}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* BUTTON OUTSIDE SCROLLABLE AREA */}
      <div className="button-container">
        <button 
          className="confirm-btn" 
          onClick={confirmOrder} 
          disabled={loading || isDistanceLoading}
        >
          {loading ? "Placing Order..." : 
           isDistanceLoading ? "Calculating Distance..." :
           `Confirm Order • ₹${calculateSubtotal().toFixed(2)}`}
        </button>
      </div>

      {/* Cancel Toast Notification */}
      {showCancelToast && (
        <div className="cancel-toast">
          <div className="toast-content">
            <span className="toast-icon">⚠️</span>
            <div className="toast-message">
              <strong>Payment Cancelled</strong>
              <p>{cancelMessage}</p>
            </div>
            <div className="toast-actions">
              <button onClick={() => navigate(-1)} className="toast-btn toast-btn-primary">
                Back to Cart
              </button>
              <button onClick={() => setShowCancelToast(false)} className="toast-btn toast-btn-secondary">
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {showSuccess && (
        <div className="order-success-popup">
          <div className="success-content">
            <div className="success-left">
              <div className="success-icon">✓</div>
            </div>

            <div className="success-middle">
              <h2>Order Confirmed!</h2>
              <p>Thank you for your purchase. Your order has been successfully placed.</p>

              <div className="success-details">
                <p>
                  <span>📦</span>
                  <span>Order Total: ₹{calculateSubtotal().toFixed(2)}</span>
                </p>
                {deliveryCharge > 0 && (
                  <p>
                    <span>🚚</span>
                    <span>Delivery Charge: ₹{deliveryCharge.toFixed(2)}</span>
                  </p>
                )}
                <p>
                  <span>📍</span>
                  <span>Shipping to: {state?.address?.TownCity}</span>
                </p>
                {totalDiscount > 0 && (
                  <p className="success-savings">
                    <span>🎉</span>
                    <span>You saved ₹{totalDiscount.toFixed(2)}!</span>
                  </p>
                )}
              </div>
            </div>

            <div className="success-right">
              <button className="continue-btn" onClick={() => navigate("/")}>
                Continue Shopping →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderSum;