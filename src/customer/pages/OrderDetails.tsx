import React, { useEffect, useState } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
// import logo from "../../images/logo.png"; // Comment this out if file doesn't exist
import { httpGet, API_BASE_URL_Image } from "../../services/http.service";
import "../styles/orderDetails.css";

// Define types for the data
interface OrderItemType {
  TransactionDetailsID: number;
  TransactionID: number;
  StoreProductID: number;
  ProductID: number;
  ProductName: string;
  Quantity: number;
  subproduct: number;
  unit: string;
  Rate: number;
  Discounts: number;
  Amount: number;
  Descriptions: string;
  ProfileUrl?: string;
}

interface OrderDetailsType {
  TransactionID: number;
  UserAddressID: number;
  UserID: number;
  PincodeID: number;
  FullName: string;
  MobileNumber: string;
  FlatHouseNoBuilding: string;
  AreaStreetSectorVillage: string;
  Landmark: string;
  TownCity: string;
  State: string;
  DefaultAddress: number;
  TotalDiscounts: number;
  Total: number;
  Cgst: number;
  Sgst: number;
  DeliveryCharges: number | null;
  GrossTotal: number;
  TransactionDate: string;
  PaymentModeID: number;
  DeliveryDate: string | null;
  Descriptions: string;
  CreatedDate: string;
  TotalItems?: number;
  [key: string]: any;
}

interface ShippingAddressType {
  FullName: string;
  FlatHouseNoBuilding: string;
  AreaStreetSectorVillage: string;
  Landmark: string;
  TownCity: string;
  State: string;
  Pincode: string;
  MobileNumber: string;
}

// Extend jsPDF type
interface ExtendedJsPDF extends jsPDF {
  lastAutoTable?: {
    finalY?: number;
  };
}

const OrderDetails = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id: string }>();

  const { 
    OrderID, 
    CreatedDate, 
    DeliveryStatus, 
    TransactionData,
    TotalItems = 1
  } = location.state || {};
  
  const orderId = id || OrderID;

  const [orderItems, setOrderItems] = useState<OrderItemType[]>([]);
  const [orderDetails, setOrderDetails] = useState<OrderDetailsType | null>(TransactionData || null);
  const [shippingAddress, setShippingAddress] = useState<ShippingAddressType | null>(null);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 600);
  const [error, setError] = useState<string | null>(null);
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});
  
  // State for item details modal
  const [selectedItem, setSelectedItem] = useState<OrderItemType | null>(null);
  const [showItemModal, setShowItemModal] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 600);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!orderId) {
      navigate("/profile", { replace: true });
    }
  }, [orderId, navigate]);

  useEffect(() => {
    if (!orderId) return;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Fetch the actual order items
        try {
          const itemsRes = await httpGet(`/transactions/getordertransaction/${orderId}`);
          
          if (itemsRes.data && itemsRes.data.success === 1 && itemsRes.data.data) {
            const items = itemsRes.data.data;
            if (Array.isArray(items) && items.length > 0) {
              setOrderItems(items);
            }
          }
        } catch (itemsErr) {
          // Silently handle error
        }

        // Fetch order details and shipping address
        try {
          const addressRes = await httpGet(`/transactions/getuseraddressbytransactionid/${orderId}`);
          
          if (addressRes.data && addressRes.data.success === 1 && addressRes.data.data) {
            const addrData = Array.isArray(addressRes.data.data) ? addressRes.data.data[0] : addressRes.data.data;
            
            if (!orderDetails) {
              setOrderDetails(addrData);
            }
            
            setShippingAddress({
              FullName: addrData.FullName,
              MobileNumber: addrData.MobileNumber,
              FlatHouseNoBuilding: addrData.FlatHouseNoBuilding,
              AreaStreetSectorVillage: addrData.AreaStreetSectorVillage,
              Landmark: addrData.Landmark,
              TownCity: addrData.TownCity,
              State: addrData.State,
              Pincode: addrData.PincodeID?.toString() || ""
            });
          }
        } catch (addrErr) {
          // Silently handle error
        }

      } catch (error) {
        setError("Failed to load order details");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [orderId]);

  const handleImageError = (itemId: number) => {
    setImageErrors(prev => ({ ...prev, [itemId]: true }));
  };

  const handleItemClick = (item: OrderItemType) => {
    setSelectedItem(item);
    setShowItemModal(true);
  };

  const handleCloseModal = () => {
    setShowItemModal(false);
    setSelectedItem(null);
  };

  const handleDownloadInvoice = () => {
    if (!orderDetails && orderItems.length === 0) return;

    try {
      const doc = new jsPDF() as ExtendedJsPDF;
      const displayDate = CreatedDate || orderDetails?.CreatedDate || orderDetails?.TransactionDate || new Date().toISOString();
      
      doc.setFontSize(20);
      doc.setTextColor(22, 61, 51);
      doc.setFont("helvetica", "bold");
      doc.text("SaptaDhanya", 14, 20);
      
      doc.setDrawColor(22, 61, 51);
      doc.line(14, 25, 196, 25);

      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Shipping Address:", 14, 35);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");

      const addr = shippingAddress || {
        FullName: orderDetails?.FullName || "Customer",
        MobileNumber: orderDetails?.MobileNumber || "N/A",
        FlatHouseNoBuilding: orderDetails?.FlatHouseNoBuilding || "",
        AreaStreetSectorVillage: orderDetails?.AreaStreetSectorVillage || "",
        Landmark: orderDetails?.Landmark || "",
        TownCity: orderDetails?.TownCity || "",
        State: orderDetails?.State || "",
        Pincode: orderDetails?.PincodeID?.toString() || ""
      };
      
      doc.text(addr.FullName, 14, 42);
      doc.text(`${addr.FlatHouseNoBuilding}, ${addr.AreaStreetSectorVillage}`, 14, 48);
      doc.text(`Landmark: ${addr.Landmark}`, 14, 54);
      doc.text(`${addr.TownCity}, ${addr.State} - ${addr.Pincode}`, 14, 60);
      doc.text(`Phone: ${addr.MobileNumber}`, 14, 66);

      doc.setFont("helvetica", "bold");
      doc.text(`Invoice ID: #${orderId}`, 140, 35);
      doc.setFont("helvetica", "normal");
      doc.text(`Order Date: ${new Date(displayDate).toLocaleDateString("en-GB")}`, 140, 42);
      
      const paymentMode = orderDetails?.PaymentModeID === 1 ? "Cash On Delivery" : 
                         orderDetails?.PaymentModeID === 2 ? "Online Payment" : "Unknown";
      doc.text(`Payment Mode: ${paymentMode}`, 140, 48);

      const tableBody = orderItems.map(item => [
        item.ProductName,
        `${item.Quantity} ${item.unit}`,
        `Rs. ${item.Rate.toFixed(2)}`,
        `Rs. ${item.Amount.toFixed(2)}`
      ]);

      autoTable(doc, {
        startY: 75,
        head: [["Product", "Qty", "Price", "Total"]],
        body: tableBody,
        headStyles: { fillColor: [22, 61, 51], textColor: [253, 241, 167] }
      });

      const finalY = (doc as any).lastAutoTable?.finalY || 100;
      
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      
      let yPos = finalY + 15;
      const subtotal = Number(orderDetails?.GrossTotal || orderDetails?.Total || 0);
      const discount = Number(orderDetails?.TotalDiscounts || 0);
      const delivery = Number(orderDetails?.DeliveryCharges || 0);
      const total = Number(orderDetails?.Total || 0);
      
      doc.text(`Subtotal: Rs. ${subtotal.toFixed(2)}`, 145, yPos);
      yPos += 7;
      
      if (discount > 0) {
        doc.text(`Discount: -Rs. ${discount.toFixed(2)}`, 145, yPos);
        yPos += 7;
      }
      
      if (delivery > 0) {
        doc.text(`Delivery: Rs. ${delivery.toFixed(2)}`, 145, yPos);
        yPos += 7;
      }
      
      doc.text(`Grand Total: Rs. ${total.toFixed(2)}`, 145, yPos);

      doc.setFontSize(9);
      doc.setTextColor(150);
      doc.text("Thank you for shopping with SaptaDhanya!", 14, yPos + 15);

      doc.save(`Invoice_${orderId}.pdf`);
    } catch (err) {
      // Silently handle error
    }
  };

  if (loading) return <div className="loading-container">Loading order details...</div>;
  
  if (error || (!orderDetails && orderItems.length === 0)) return (
    <div className="error-container">
      <h3>Order not found</h3>
      <p>{error || "Unable to load order details"}</p>
      <button onClick={() => navigate("/profile", { state: { activeTab: "orders" } })} className="back-button">
        Back to Profile
      </button>
    </div>
  );

  const displayDate = CreatedDate || orderDetails?.CreatedDate || orderDetails?.TransactionDate;
  const displayStatus = DeliveryStatus || orderDetails?.DeliveryStatus || TransactionData?.DeliveryStatus || "Order Confirmed";

  const steps = ["Order Confirmed", "In Process", "Pick For Delivery", "Out For Delivery", "Delivered", "Cancelled"];
  const currentStepIndex = steps.indexOf(displayStatus) !== -1 ? steps.indexOf(displayStatus) : 0;
  const isCancelled = displayStatus === "Cancelled";

  const subtotal = Number(orderDetails?.GrossTotal || orderDetails?.Total || 0);
  const discount = Number(orderDetails?.TotalDiscounts || 0);
  const deliveryCharges = Number(orderDetails?.DeliveryCharges || 0);
  const total = Number(orderDetails?.Total || 0);
  const paymentMode = orderDetails?.PaymentModeID === 1 ? "Cash On Delivery" : 
                     orderDetails?.PaymentModeID === 2 ? "Online Payment" : "Unknown";

  const itemCount = orderItems.length || TotalItems || 1;

  return (
    <div className="order-details-container">
      <div className="order-card">
        
        {/* Tracking Section */}
        <div className="tracking-section">
          <h3 className="tracking-title">Order Tracking</h3>
          <div className="tracking-progress-container">
            <div className="tracking-progress-background" />
            {!isCancelled && currentStepIndex !== -1 && (
              <div 
                className="tracking-progress-active"
                style={{ width: `${(currentStepIndex / (steps.length - 2)) * 80}%` }}
              />
            )}

            {steps.map((step, index) => {
              if (step === "Cancelled" && !isCancelled) return null;
              const isActive = isCancelled ? step === "Cancelled" : (index <= currentStepIndex && step !== "Cancelled");
              const isMainStatus = step === displayStatus;
              const color = step === "Cancelled" && isCancelled ? "#d9534f" : "#163d33";

              return (
                <div key={step} className="tracking-step">
                  <div className={`tracking-step-icon ${isActive ? (isCancelled && step === "Cancelled" ? "step-cancelled" : "step-active") : "step-inactive"} ${isMainStatus ? (isCancelled && step === "Cancelled" ? "step-cancelled-shadow" : "step-main-status") : ""}`}>
                    {isActive ? <span className="step-checkmark">✓</span> : <div className="step-dot" />}
                  </div>
                  <p className={`tracking-step-text ${isMainStatus ? "step-text-main" : ""}`} style={{ color: isActive ? color : "#999" }}>
                    {step}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Title - All products in this order */}
        <h4 className="main-products-title">All products in this order</h4>

        {/* Products and Summary - Side by side in one line */}
        <div className="products-summary-row">
          {/* Products Column */}
          <div className="products-column">
            {orderItems.map((item, index) => (
              <div 
                key={index} 
                className="product-item-details clickable"
                onClick={() => handleItemClick(item)}
              >
                {item.ProfileUrl && !imageErrors[item.ProductID] ? (
                  <img
                    src={`${API_BASE_URL_Image}${item.ProfileUrl}`}
                    alt={item.ProductName}
                    className="product-thumbnail"
                    onError={() => handleImageError(item.ProductID)}
                  />
                ) : (
                  <div className="product-thumbnail-placeholder">
                    {item.ProductName?.charAt(0) || "📦"}
                  </div>
                )}
                <div className="product-info-details">
                  <p className="product-name-detail">{item.ProductName} ({item.subproduct}{item.unit})</p>
                  <p className="product-meta-detail">
                    <span className="price-highlight">Price: ₹{item.Rate.toFixed(2)}</span> Qty: {item.Quantity}
                    {item.Discounts > 0 && <span className="discount-badge-green"> {item.Discounts}% off</span>}
                  </p>
                  <p className="product-tap-text-green">Tap to view details ›</p>
                </div>
              </div>
            ))}
          </div>

          {/* Summary Column - With new order: Delivery Status, Order Summary, Download Invoice */}
          <div className="summary-column">
            {/* Delivery Status - Now first */}
            <div className="delivery-status-section">
              <h5 className="delivery-status-title">DELIVERY STATUS</h5>
              <p className={`delivery-status-value ${isCancelled ? "status-cancelled" : "status-active"}`}>
                {displayStatus}
              </p>
            </div>

            {/* Order Summary - Now second */}
            <div className="order-summary-section">
              <h4 className="section-header">Order Summary</h4>
              <div className="summary-row">
                <span className="summary-label">Subtotal ({itemCount} items)</span>
                <span className="summary-value">₹{subtotal.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="summary-row">
                  <span className="summary-label">Discount</span>
                  <span className="summary-value discount-value">- ₹{discount.toFixed(2)}</span>
                </div>
              )}
              <div className="summary-row">
                <span className="summary-label">Delivery Charges</span>
                <span className="summary-value">{deliveryCharges === 0 ? "Free" : `₹${deliveryCharges.toFixed(2)}`}</span>
              </div>
              <div className="summary-row total-row">
                <span className="total-label">Total</span>
                <span className="total-value">₹{total.toFixed(2)}</span>
              </div>
            </div>

            {/* Download Invoice - Now third */}
            <button onClick={handleDownloadInvoice} className="invoice-button">
              Download Invoice
            </button>
          </div>
        </div>

        {/* Item Details Modal */}
        {showItemModal && selectedItem && (
          <div className="item-modal-overlay" onClick={handleCloseModal}>
            <div className="item-modal-content" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close-btn" onClick={handleCloseModal}>×</button>
              
              <div className="modal-item-details">
                <div className="modal-item-image">
                  {selectedItem.ProfileUrl && !imageErrors[selectedItem.ProductID] ? (
                    <img
                      src={`${API_BASE_URL_Image}${selectedItem.ProfileUrl}`}
                      alt={selectedItem.ProductName}
                      onError={() => handleImageError(selectedItem.ProductID)}
                    />
                  ) : (
                    <div className="modal-image-placeholder">
                      {selectedItem.ProductName?.charAt(0) || "📦"}
                    </div>
                  )}
                </div>
                
                <h3 className="modal-item-name">{selectedItem.ProductName} ({selectedItem.subproduct} {selectedItem.unit})</h3>
                
                {selectedItem.Discounts > 0 ? (
                  <div className="modal-price-row">
                    <span className="modal-original-price">₹{selectedItem.Rate.toFixed(2)}</span>
                    <span className="modal-discount-badge-green">{selectedItem.Discounts}% off</span>
                  </div>
                ) : null}
                
                <p className="modal-final-price">
                  <span className="price-highlight">Price: ₹{selectedItem.Amount.toFixed(2)}</span> Qty: {selectedItem.Quantity}
                </p>
                
                {selectedItem.Descriptions && selectedItem.Descriptions !== "1" && (
                  <div className="modal-description">
                    <h4>Description:</h4>
                    <p>{selectedItem.Descriptions}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Shipping Address Only - Below both columns */}
        <div className="shipping-address-only">
          <h5 className="shipping-title">SHIPPING ADDRESS</h5>
          {shippingAddress ? (
            <p className="shipping-address-text">
              {shippingAddress.FullName}, {shippingAddress.FlatHouseNoBuilding}, {shippingAddress.AreaStreetSectorVillage}, {shippingAddress.Landmark}, {shippingAddress.TownCity}, {shippingAddress.State} - {shippingAddress.Pincode}. Phone: {shippingAddress.MobileNumber}
            </p>
          ) : (
            <p className="address-loading">Loading address...</p>
          )}
        </div>

        {/* Bottom Action Bar */}
        <div className="bottom-action-bar">
          <button onClick={() => navigate("/profile", { state: { activeTab: "orders" } })} className={`back-button ${isMobile ? "back-button-mobile" : ""}`}>
            Back to Profile
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderDetails;