import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/orderSummary.css";

const OrderSummary = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const { address, productDetails, totalAmount } = location.state || {};
  const [paymentMethod, setPaymentMethod] = useState("UPI");

  const handlePlaceOrder = () => {
    const orderData = {
      address,
      productDetails,
      totalAmount,
      paymentMethod,
    };

    console.log("Order Placed:", orderData);
  };


  /* EDIT ADDRESS */
  const handleEditAddress = () => {
    navigate("/address", {
      state: {
        product: productDetails,
        address,
      },
    });
  };

  if (!address) {
    return <p className="empty-msg">No order data found.</p>;
  }

  return (
    <div className="order-page">
      <h2 className="page-title">Order Summary</h2>

      <div className="order-layout">
        {/* LEFT SECTION */}
        <div className="left-section">
          {/* ADDRESS CARD */}
          <div className="card">
            <div className="card-header">
              <h3>📍 Delivery Address</h3>

              {/* ✏️ EDIT BUTTON */}
              <button className="edit-btn" onClick={handleEditAddress}>
                Edit
              </button>
            </div>

            <p className="name">{address.fullName}</p>
            <p>
              {address.houseNo}, {address.area}, {address.city} -{" "}
              {address.pincode}
            </p>
            <p>Landmark: {address.landmark || "N/A"}</p>
            <p>Phone: {address.mobile}</p>
          </div>

          {/* PAYMENT CARD */}
          <div className="card">
            <h3>💳 Payment Method</h3>

            <label className="radio-box">
              <input
                type="radio"
                value="UPI"
                checked={paymentMethod === "UPI"}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              UPI (Google Pay / PhonePe)
            </label>

            <label className="radio-box">
              <input
                type="radio"
                value="COD"
                checked={paymentMethod === "COD"}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              Cash on Delivery
            </label>
          </div>
        </div>

        {/* RIGHT SECTION */}
        <div className="right-section">
          <div className="price-card">
            <h3>Price Details</h3>

            <div className="price-row">
              <span>Total Price</span>
              <span>₹{totalAmount}</span>
            </div>

            <div className="price-row">
              <span>Delivery</span>
              <span className="free">FREE</span>
            </div>

            <hr />

            <div className="price-row total">
              <span>Total Payable</span>
              <span>₹{totalAmount}</span>
            </div>

            <button className="place-order-btn" onClick={handlePlaceOrder}>
              Place Order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderSummary;
