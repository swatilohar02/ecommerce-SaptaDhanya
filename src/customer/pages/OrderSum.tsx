
import { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { httpGet, httpPost, httpPut ,httpDelete, getDeviceId, API_BASE_URL_Image } from "../../services/http.service";

import "../styles/ordersum.css";

const getCurrentDateTime = () => {
  const d = new Date();
  const pad = (n) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const OrderSum = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user =localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")) : null;
  const state = location.state;

  const isBuyNow = state?.isBuyNow;
  const buyNowProduct = state?.product;

  const [cartItems, setCartItems] = useState([]);
  const [pincodes, setPincodes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const buyNowInitialized = useRef(false);
  const cartInitialized = useRef(false); // ✅ ADDED: prevents cart overwrite

  // ---------------- Fetch cart or buy now ----------------
  useEffect(() => {
    const fetchCart = async () => {
      if (!user || cartInitialized.current) return; // ✅ FIX
      const deviceId = getDeviceId();

      const res = await httpGet(`/customerCart/getcartbyuniqueid/${user.userId}/${deviceId}`);

      const initializedCart = (res.data?.data || []).map((item, index) => ({
        ...item,
        GrindDescription: item.GrindDescription || "",
        CustomGrindDesc: item.CustomGrindDesc || "",
        CartDetailsID:
          item.CartDetailsID ||
          `cart_${item.StoreProductID}_${index}`, // ✅ stable key
      }));

      setCartItems(initializedCart);
      cartInitialized.current = true; // ✅ FIX
    };

    if (isBuyNow && buyNowProduct) {
      if (!buyNowInitialized.current) {
        setCartItems([
          {
            ...buyNowProduct,
            Quantity: buyNowProduct.Quantity || 1,
            CartDetailsID: `buyNow_${buyNowProduct.StoreProductID}`,
            GrindDescription: buyNowProduct.GrindDescription || "",
            CustomGrindDesc: buyNowProduct.CustomGrindDesc || "",
          },
        ]);
        buyNowInitialized.current = true;
      }
    } else {
      fetchCart();
    }
  }, [isBuyNow, buyNowProduct, user]);

  // ---------------- Fetch pincodes ----------------
  useEffect(() => {
    const fetchPincodes = async () => {
      const res = await httpGet("/pincode");
      setPincodes(res.data?.data || []);
    };
    fetchPincodes();
  }, []);

  const getPincodeValue = (pincodeID) =>
    pincodes.find(
      (p) => String(p.PincodeID) === String(pincodeID)
    )?.Pincode || "";

  // ---------------- Update cart item field ----------------
  const updateCartItem = (id, field, value) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.CartDetailsID === id
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  const totalQty = cartItems.reduce(
    (s, i) => s + i.Quantity,
    0
  );
  const totalAmt = cartItems.reduce(
    (s, i) =>
      s + (i.CalculatedAmount || i.Amount || 0),
    0
  );

  // ---------------- Confirm Order ----------------
  const confirmOrder = async () => {
    try {
      setLoading(true);
      const now = getCurrentDateTime();

      const payload = {
        TransactionID: 0,
        UserID: user.userId,
        StoreID: cartItems[0]?.StoreID,
        UserAddressID: state?.userAddressId,
        GrossTotal: totalAmt,
        TotalDiscounts: 0,
        Total: totalAmt,
        Cgst: 0,
        Sgst: 0,
        PaymentMode: state?.paymentMode,
        DeviceID: getDeviceId(),
        TransactionBy: "Customer",
        TransactionDate: now,
        CreatedBy: user.userId,
        CreatedDate: now,
        TransactionDetails: cartItems.map((i) => ({
          TransactionID: 0,
          StoreID: i.StoreID,
          StoreProductID: i.StoreProductID,
          Quantity: i.Quantity,
          Rate: i.Rate,
          Amount: i.CalculatedAmount || i.Amount,
          Discounts: i.Discounts || 0,
          Descriptions: i.GrindDescription || "",
          GrindDescription: i.CustomGrindDesc || "",
          GrindTypeID: i.GrindTypeID || null,
          CreatedBy: user.userId,
          UpdatedBy: user.userId,
          UpdatedDate: now,
        })),
      };

      console.log("FINAL TRANSACTION PAYLOAD 👉", payload);
      await httpPost("/transactions", payload);
      setShowSuccess(true);
    } catch (err) {
      console.error(
        "ORDER FAILED ❌",
        err.response?.data || err
      );
    } finally {
      setLoading(false);
    }
  };

  return (
  <div className="ordersum-container">
    <div className="checkout-grid">

      {/* LEFT */}
      <div className="left-column">

        {/* COMBINED CARD */}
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
              <p><small>Landmark: {state.address.Landmark}</small></p>
            )}
            <p>
              {state?.address?.TownCity}, {state?.address?.State} -{" "}
              {getPincodeValue(state?.address?.PincodeID)}
            </p>
          </div>
        </div>

        {/* ORDER SUMMARY */}
        <div className="card order-summary">
          <h3>Order Summary</h3>

          <div className="summary-table-wrapper">
            <table className="summary-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                {cartItems.map((item) => (
                  <tr key={item.CartDetailsID}>
                    <td>
                      {item.ProductName}
                      {(item.GrindDescription || item.CustomGrindDesc) && (
                        <div className="grind-inline">
                          <p>{item.GrindDescription}</p>
                        </div>
                      )}
                    </td>
                    <td>{item.Quantity}</td>
                    <td>₹{item.CalculatedAmount || item.Amount}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td>{totalQty}</td>
                  <td>₹{totalAmt}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      {/* RIGHT (UNCHANGED SCROLL) */}
      <div className="card right-column">
        <h3 className="order-items-title">Order Items</h3>

        {cartItems.map((item) => (
          <div className="order-item" key={item.CartDetailsID}>
            <img
              src={`${API_BASE_URL_Image}${item.ProfileUrl}`}
              className="order-img"
              alt=""
            />
            <div className="order-info">
              <h4>{item.ProductName}</h4>
              <p>Qty: {item.Quantity}</p>

              {item.CategoryName?.toLowerCase().includes("atta") && (
                <div className="grind-section">
                  <select
                    className="grind-dropdown"
                    value={item.GrindDescription}
                    onChange={(e) =>
                      updateCartItem(item.CartDetailsID, "GrindDescription", e.target.value)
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
                    value={item.CustomGrindDesc}
                    onChange={(e) =>
                      updateCartItem(item.CartDetailsID, "CustomGrindDesc", e.target.value)
                    }
                  />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>

    <button className="confirm-btn" onClick={confirmOrder} disabled={loading}>
      {loading ? "Placing Order..." : "Confirm Order"}
    </button>

    {showSuccess && (
      <div className="order-success-popup">
        <div className="success-content">
          <h3>🎉 Order Confirmed</h3>
          <button onClick={() => navigate("/")}>Continue Shopping</button>
        </div>
      </div>
    )}
  </div>
);
};

export default OrderSum;
