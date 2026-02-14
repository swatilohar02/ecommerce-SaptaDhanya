import React from "react";
import { useCart } from "../context/CartContext";
import "../styles/cart.css";
import { API_BASE_URL_Image } from "../../services/http.service";
import { useNavigate } from "react-router-dom";



const Cart = () => {
  const {
    cartItems,
    updateQuantity,
    removeFromCart,
  } = useCart();
  
  const navigate = useNavigate();

  const totalItems = cartItems.reduce(
    (sum, item) => sum + item.Quantity,
    0
  );

  const totalAmount = cartItems.reduce(
    (sum, item) =>
      sum + item.Quantity * Number(item.CalculatedAmount),
    0
  );

  const handleProceedToBuy = () => {
    const token = localStorage.getItem("token");
    if (!token) {
      window.dispatchEvent(new CustomEvent('openLoginModal', { detail: { from: 'cart' } }));
      return;
    }
    navigate("/Checkout", { state: { fromCart: true, cartItems } });
  };

  if (cartItems.length === 0) {
    return (
      <div className="cart-empty">
        <h2>Your cart is empty 🛒</h2>
        <p>Add some products to continue</p>
      </div>
    );
  }

  return (
    <div className="cart-container">
      {/* LEFT – CART ITEMS */}
      <div className="cart-items">
        <h2>My Cart</h2>

        {cartItems.map((item) => (
          <div className="cart-item" key={item.StoreProductID}>
            <img
              src={
                item.ProfileUrl
                  ? `${API_BASE_URL_Image} + item.ProfileUrl`
                  : "/products/default.png"
              }
              alt={item.ProductName}
              className="cart-item-img"
            />

            <div className="cart-item-info">
              <h4>{item.ProductName}</h4>

              <div className="cart-price">
                ₹{item.CalculatedAmount}
              </div>

              <div className="cart-actions">
                <button
                  onClick={() =>
                    updateQuantity(item, "minus")
                  }
                  disabled={item.Quantity <= 1}
                >
                  −
                </button>

                <span>{item.Quantity}</span>

                <button
                  onClick={() =>
                    updateQuantity(item, "add")
                  }
                >
                  +
                </button>

                <button
                  className="remove-btn"
                  onClick={() =>
                    removeFromCart(item)
                  }
                >
                  Remove
                </button>
              </div>
            </div>

            <div className="cart-item-total">
              ₹{item.Quantity * Number(item.CalculatedAmount)}
            </div>
          </div>
        ))}
      </div>

      {/* RIGHT – SUMMARY */}
      <div className="cart-summary">
        <h3>Cart Summary</h3>

        <div className="summary-row">
          <span>Total Items</span>
          <span>{totalItems}</span>
        </div>

        <div className="summary-row total">
          <span>Total</span>
          <span>₹ {totalAmount.toFixed(2)}</span>
        </div>

        <button className="checkout-btn" onClick={handleProceedToBuy}>
          Proceed To Buy
        </button>
      </div>
    </div>
  );
};

export default Cart;