import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { httpGet, API_BASE_URL_Image } from "../../services/http.service";
import "../styles/orderDetails.css";

const OrderDetails = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // ✅ read from state
  const { OrderID, CreatedDate, DeliveryStatus } = location.state || {};

  const [orderDetails, setOrderDetails] = useState<any>(null);
  const [shippingAddress, setShippingAddress] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  /* ================= REDIRECT IF NO DATA ================= */
  useEffect(() => {
    if (!OrderID) {
      navigate("/profile", { replace: true });
    }
  }, [OrderID]);

  /* ================= FETCH DATA ================= */
  useEffect(() => {
    if (!OrderID) return;

    const fetchData = async () => {
      try {
        const [orderRes, addressRes] = await Promise.all([
          httpGet(`/transactions/getordertransaction/${OrderID}`),
          httpGet(`/transactions/getuseraddressbytransactionid/${OrderID}`),
        ]);

        const oData = orderRes.data?.data;
        if (oData) {
          setOrderDetails(Array.isArray(oData) ? oData[0] : oData);
        }

        const aData = addressRes.data?.data;
        if (aData?.length) {
          setShippingAddress(aData[0]);
        }
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [OrderID]);

  /* ================= LOADING ================= */
  if (loading) return <div className="loading">Loading...</div>;

  if (!orderDetails) return <div className="error">Order not found</div>;

  const displayDate = CreatedDate || orderDetails.CreatedDate;
  const displayStatus =
    DeliveryStatus || orderDetails.DeliveryStatus || "Order Confirmed";

  return (
    <div className="order-details-container">
      <div className="order-card">
        {/* PRODUCT */}
        <div className="order-info-section">
          {orderDetails.ProfileUrl ? (
            <img
              src={`${API_BASE_URL_Image}${orderDetails.ProfileUrl}`}
              alt="product"
              className="product-image"
            />
          ) : (
            <div className="product-placeholder">No Image</div>
          )}

          <div>
            <h2>{orderDetails.ProductName}</h2>
            <p>Amount: ₹{orderDetails.CalculatedAmount || orderDetails.Amount}</p>
            <p>Qty: {orderDetails.Quantity}</p>
            <p>
              Ordered Date:{" "}
              {displayDate
                ? new Date(displayDate).toLocaleDateString("en-GB")
                : "N/A"}
            </p>
            <p>Status: {displayStatus}</p>
          </div>
        </div>

        {/* ADDRESS */}
        <div className="shipping-section">
          <h4>Shipping Address</h4>
          {shippingAddress ? (
            <>
              <p>{shippingAddress.FullName}</p>
              <p>
                {shippingAddress.FlatHouseNoBuilding},{" "}
                {shippingAddress.AreaStreetSectorVillage}
              </p>
              <p>
                {shippingAddress.TownCity}, {shippingAddress.State}
              </p>
              <p>Phone: {shippingAddress.MobileNumber}</p>
            </>
          ) : (
            <p>No address found</p>
          )}
        </div>

        {/* BACK */}
        <button onClick={() => navigate(-1)} className="back-btn">
          ← Back
        </button>
      </div>
    </div>
  );
};

export default OrderDetails;
