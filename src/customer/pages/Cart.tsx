// import React from "react";
// import { useCart } from "../context/CartContext";
// import "../styles/cart.css";
// import { API_BASE_URL_Image } from "../../services/http.service";
// import { useNavigate } from "react-router-dom";
// import { FaHome } from "react-icons/fa";

// const Cart = () => {
//   const {
//     cartItems,
//     updateQuantity,
//     removeFromCart,
//   } = useCart();
  
//   const navigate = useNavigate();

//   const totalItems = cartItems.reduce(
//     (sum, item) => sum + item.Quantity,
//     0
//   );

//   const totalAmount = cartItems.reduce(
//     (sum, item) =>
//       sum + (Number(item.CalculatedAmount) * item.Quantity),
//     0
//   );

// const handleProceedToBuy = () => {
//   const token = localStorage.getItem("token");
//   if (!token) {
//     window.dispatchEvent(new CustomEvent('openLoginModal', { detail: { from: 'cart' } }));
//     return;
//   }
//   navigate("/Checkout", { 
//     state: { 
//       fromCart: true,  
//       cartItems: cartItems 
//     } 
//   });
// };

//   if (cartItems.length === 0) {
//     return (
//       <div className="cart-empty">
//         <h2>Your cart is empty 🛒</h2>
//         <p>Add some products to continue</p>
//       </div>
//     );
//   }

//   return (
//     <div className="cart-container">
//       {/* LEFT – CART ITEMS */}
//       <div className="cart-items">
//         <div className="cart-header">
//           <h2>My Cart</h2>
//           <button className="home-btn" onClick={() => navigate("/")} title="Go to Home">
//             <FaHome />
//           </button>
//         </div>

//         {cartItems.map((item) => (
//           <div className="cart-item" key={item.StoreProductID}>
//             <img
//               src={
//                             item.ProfileUrl
//                               ? API_BASE_URL_Image + item.ProfileUrl
//                               : "/products/default.png"
//                           }
//               alt={item.ProductName}
//               className="cart-item-img"
//             />

//             <div className="cart-item-info">
//               <h4>{item.ProductName}</h4>

//               <div className="cart-price">
//                 ₹{item.CalculatedAmount}
//               </div>

//               <div className="cart-actions">
//                 <button
//                   onClick={() =>
//                     updateQuantity(item, "minus")
//                   }
//                   disabled={item.Quantity <= 1}
//                 >
//                   −
//                 </button>

//                 <span>{item.Quantity}</span>

//                 <button
//                   onClick={() =>
//                     updateQuantity(item, "add")
//                   }
//                 >
//                   +
//                 </button>

//                 <button
//                   className="remove-btn"
//                   onClick={() =>
//                     removeFromCart(item)
//                   }
//                 >
//                   Remove
//                 </button>
//               </div>
//             </div>

//             <div className="cart-item-total">
//               ₹{ Number(item.CalculatedAmount) * item.Quantity}
//             </div>
//           </div>
//         ))}
//       </div>

//       {/* RIGHT – SUMMARY */}
//       <div className="cart-summary">
//         <h3>Cart Summary</h3>

//         <div className="summary-row">
//           <span>Total Items</span>
//           <span>{totalItems}</span>
//         </div>

//         <div className="summary-row total">
//           <span>Total</span>
//           <span>₹ {totalAmount.toFixed(2)}</span>
//         </div>

//         <button className="checkout-btn" onClick={handleProceedToBuy}>
//           Proceed To Buy
//         </button>
//       </div>
//     </div>
//   );
// };

// export default Cart;
// import React, { useState, useEffect } from "react";
// import { useCart } from "../context/CartContext";
// import "../styles/cart.css";
// import { API_BASE_URL_Image } from "../../services/http.service";
// import { useNavigate } from "react-router-dom";
// import { FaHome, FaCheckCircle, FaExclamationTriangle } from "react-icons/fa";

// const Cart = () => {
//   const {
//     cartItems,
//     updateQuantity,
//     removeFromCart,
//     getGroupedCartItems,
//     loading,
//     selectedPincode
//   } = useCart();
  
//   const navigate = useNavigate();
//   const [showPincodeMessage, setShowPincodeMessage] = useState(false);
//   const [messagePincode, setMessagePincode] = useState("");
  
//   const { available, unavailable } = getGroupedCartItems();
//   const currentPincode = selectedPincode || "Not selected";

//   // Listen for pincode change message
//   useEffect(() => {
//     const handleShowMessage = (event) => {
//       setMessagePincode(event.detail.pincode);
//       setShowPincodeMessage(true);
      
//       setTimeout(() => {
//         setShowPincodeMessage(false);
//       }, 3000);
//     };

//     window.addEventListener('showPincodeMessage', handleShowMessage);
//     return () => window.removeEventListener('showPincodeMessage', handleShowMessage);
//   }, []);

//   const totalItems = cartItems.reduce(
//     (sum, item) => sum + item.Quantity,
//     0
//   );

//   // Calculate unit price (CalculatedAmount is total price, so divide by quantity)
//   const getUnitPrice = (item) => {
//     return Number(item.CalculatedAmount) / item.Quantity;
//   };

//   // Calculate total amount using the total price from API (CalculatedAmount)
//   const totalAmount = available.reduce(
//     (sum, item) =>
//       sum + Number(item.CalculatedAmount),
//     0
//   );

//   const handleProceedToBuy = () => {
//     const token = localStorage.getItem("token");
//     if (!token) {
//       window.dispatchEvent(new CustomEvent('openLoginModal', { detail: { from: 'cart' } }));
//       return;
//     }
    
//     navigate("/Checkout", { 
//       state: { 
//         fromCart: true,  
//         cartItems: available 
//       } 
//     });
//   };

//   if (cartItems.length === 0 && !loading) {
//     return (
//       <div className="cart-empty">
//         <h2>Your cart is empty 🛒</h2>
//         <p>Add some products to continue</p>
//       </div>
//     );
//   }

//   return (
//     <div className="cart-container">
//       {/* Pincode Change Message */}
//       {showPincodeMessage && (
//         <div className="pincode-update-message">
//           <FaExclamationTriangle size={20} />
//           <span>Cart updated for pincode: <strong>{messagePincode}</strong></span>
//         </div>
//       )}

//       {/* LEFT – CART ITEMS */}
//       <div className="cart-items">
//         <div className="cart-header">
//           <h2>My Cart</h2>
//           <button className="home-btn" onClick={() => navigate("/")} title="Go to Home">
//             <FaHome />
//           </button>
//         </div>

//         {/* Current Pincode Info */}
//         <div className="cart-pincode-info">
//           <span className="delivering-to">Delivering to:</span>
//           <span className="current-pincode">Pincode: {currentPincode}</span>
//         </div>

//         {loading && (
//           <div className="loading-overlay">
//             <div className="loading-spinner">Updating cart...</div>
//           </div>
//         )}

//         {/* Available Items */}
//         {available.length > 0 && (
//           <>
//             <h3 className="cart-section-title">
//               <FaCheckCircle color="#10b981" size={18} />
//               Available Items ({available.length})
//             </h3>
//             {available.map((item) => {
//               const unitPrice = getUnitPrice(item);
//               return (
//                 <div className="cart-item" key={item.StoreProductID}>
//                   <img
//                     src={
//                       item.ProfileUrl
//                         ? API_BASE_URL_Image + item.ProfileUrl
//                         : "/products/default.png"
//                     }
//                     alt={item.ProductName}
//                     className="cart-item-img"
//                   />

//                   <div className="cart-item-info">
//                     <h4>{item.ProductName}</h4>
//                     <div className="cart-price">₹{unitPrice.toFixed(2)}</div>

//                     <div className="availability-badge available">
//                       <span className="available-dot"></span>
//                       Available in your area
//                     </div>

//                     <div className="cart-actions">
//                       <button
//                         onClick={() => updateQuantity(item, "minus")}
//                         disabled={item.Quantity <= 1}
//                       >
//                         −
//                       </button>
//                       <span>{item.Quantity}</span>
//                       <button onClick={() => updateQuantity(item, "add")}>+</button>
//                       <button className="remove-btn" onClick={() => removeFromCart(item)}>
//                         Remove
//                       </button>
//                     </div>
//                   </div>

//                   <div className="cart-item-total">
//                     ₹{Number(item.CalculatedAmount).toFixed(2)}
//                   </div>
//                 </div>
//               );
//             })}
//           </>
//         )}

//         {/* Unavailable Items */}
//         {unavailable.length > 0 && (
//           <>
//             <h3 className="cart-section-title unavailable-title">
//               <FaExclamationTriangle color="#ef4444" size={18} />
//               Items Not Available in Your Area ({unavailable.length})
//             </h3>
//             {unavailable.map((item) => {
//               const unitPrice = getUnitPrice(item);
//               return (
//                 <div className="cart-item unavailable-item" key={item.StoreProductID}>
//                   <img
//                     src={
//                       item.ProfileUrl
//                         ? API_BASE_URL_Image + item.ProfileUrl
//                         : "/products/default.png"
//                     }
//                     alt={item.ProductName}
//                     className="cart-item-img disabled-img"
//                   />

//                   <div className="cart-item-info">
//                     <h4>{item.ProductName}</h4>

//                     <div className="unavailable-message">
//                       <span className="pincode-warning">
//                         This product is from different location
//                       </span>
//                       <span className="not-deliverable">Not deliverable to {currentPincode}</span>
//                     </div>

//                     <div className="cart-price muted">₹{unitPrice.toFixed(2)}</div>

//                     <div className="cart-actions disabled">
//                       <button disabled>−</button>
//                       <span>{item.Quantity}</span>
//                       <button disabled>+</button>
//                       <button className="remove-btn" onClick={() => removeFromCart(item)}>
//                         Remove
//                       </button>
//                     </div>
//                   </div>

//                   <div className="cart-item-total muted">
//                     ₹{Number(item.CalculatedAmount).toFixed(2)}
//                   </div>
//                 </div>
//               );
//             })}
//           </>
//         )}
//       </div>

//       {/* RIGHT – SUMMARY */}
//       <div className="cart-summary">
//         <h3>Cart Summary</h3>

//         <div className="summary-row">
//           <span>Total Items</span>
//           <span>{totalItems}</span>
//         </div>

//         {unavailable.length > 0 && (
//           <div className="summary-row warning">
//             <span>Items not available at {currentPincode}</span>
//             <span>{unavailable.length}</span>
//           </div>
//         )}

//         <div className="summary-row">
//           <span>Delivery to</span>
//           <span className="summary-pincode">Pincode: {currentPincode}</span>
//         </div>

//         <div className="summary-row total">
//           <span>Total (Available Items)</span>
//           <span>₹ {totalAmount.toFixed(2)}</span>
//         </div>

//         <button 
//           className={`checkout-btn ${available.length === 0 ? 'disabled' : ''}`}
//           onClick={handleProceedToBuy}
//           disabled={available.length === 0}
//         >
//           {available.length === 0 
//             ? "No Available Items to Checkout" 
//             : "Proceed To Buy"}
//         </button>

//         {unavailable.length > 0 && (
//           <p className="checkout-note">
//             * Only available items will be processed for checkout
//           </p>
//         )}

//         {available.length > 0 && unavailable.length === 0 && (
//           <p className="delivery-note">
//             <FaCheckCircle size={14} />
//             All items are available for delivery to your pincode
//           </p>
//         )}
//       </div>
//     </div>
//   );
// };

// export default Cart;

import React, { useState, useEffect } from "react";
import { useCart } from "../context/CartContext";
import "../styles/cart.css";
import { API_BASE_URL_Image } from "../../services/http.service";
import { useNavigate } from "react-router-dom";
import { FaHome, FaCheckCircle, FaExclamationTriangle } from "react-icons/fa";

const Cart = () => {
  const {
    cartItems,
    updateQuantity,
    removeFromCart,
    getGroupedCartItems,
    loading
  } = useCart();

  const navigate = useNavigate();
  const [showPincodeMessage, setShowPincodeMessage] = useState(false);
  const [messagePincode, setMessagePincode] = useState("");

  const { available, unavailable } = getGroupedCartItems();

  const currentPincode = localStorage.getItem("pincode") || "Not selected";

  useEffect(() => {
    const handleShowMessage = (event) => {
      setMessagePincode(event.detail.pincode);
      setShowPincodeMessage(true);

      setTimeout(() => setShowPincodeMessage(false), 3000);
    };

    window.addEventListener("showPincodeMessage", handleShowMessage);
    return () => window.removeEventListener("showPincodeMessage", handleShowMessage);
  }, []);

  const totalItems = cartItems.reduce((sum, item) => sum + item.Quantity, 0);

  const totalAmount = available.reduce(
    (sum, item) => sum + Number(item.CalculatedAmount),
    0
  );

  const getUnitPrice = (item) =>
    Number(item.CalculatedAmount) / item.Quantity;

  const handleProceedToBuy = () => {
    const token = localStorage.getItem("token");

    if (!token) {
      window.dispatchEvent(
        new CustomEvent("openLoginModal", { detail: { from: "cart" } })
      );
      return;
    }

    navigate("/Checkout", {
      state: { fromCart: true, cartItems: available },
    });
  };

  if (cartItems.length === 0 && !loading) {
    return (
      <div className="cart-empty">
        <h2>Your cart is empty 🛒</h2>
        <p>Add some products to continue</p>
      </div>
    );
  }

  return (
    <div className="cart-container">

      {/* PINCODE MESSAGE */}
      {showPincodeMessage && (
        <div className="pincode-update-message">
          <FaExclamationTriangle size={20} />
          <span>
            Cart updated for pincode <strong>{messagePincode}</strong>
          </span>
        </div>
      )}

      {/* LEFT SIDE */}
      <div className="cart-items">

        <div className="cart-header">
          <h2>My Cart</h2>
          <button className="home-btn" onClick={() => navigate("/")}>
            <FaHome />
          </button>
        </div>

        <div className="cart-pincode-info">
          Delivering to: <strong>{currentPincode}</strong>
        </div>

        {loading && (
          <div className="loading-overlay">
            <div className="loading-spinner">Updating cart...</div>
          </div>
        )}

        {/* AVAILABLE ITEMS */}
        {available.length > 0 && (
          <>
            <h3 className="cart-section-title">
              <FaCheckCircle color="#10b981" /> Available ({available.length})
            </h3>

            {available.map((item) => (
              <div className="cart-item" key={item.StoreProductID}>
                <img
                  src={
                    item.ProfileUrl
                      ? API_BASE_URL_Image + item.ProfileUrl
                      : "/products/default.png"
                  }
                  alt={item.ProductName}
                  className="cart-item-img"
                />

                <div className="cart-item-info">
                  <h4>{item.ProductName}</h4>

                  <div className="cart-price">
                    ₹{getUnitPrice(item).toFixed(2)}
                  </div>

                  <div className="availability-badge available">
                    Available in your area
                  </div>

                  <div className="cart-actions">
                    <button
                      onClick={() => updateQuantity(item, "minus")}
                      disabled={item.Quantity <= 1}
                    >
                      −
                    </button>

                    <span>{item.Quantity}</span>

                    <button onClick={() => updateQuantity(item, "add")}>
                      +
                    </button>

                    <button
                      className="remove-btn"
                      onClick={() => removeFromCart(item)}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="cart-item-total">
                  ₹{Number(item.CalculatedAmount).toFixed(2)}
                </div>
              </div>
            ))}
          </>
        )}

        {/* UNAVAILABLE ITEMS */}
        {unavailable.length > 0 && (
          <>
            <h3 className="cart-section-title unavailable-title">
              <FaExclamationTriangle color="#ef4444" /> Not Deliverable (
              {unavailable.length})
            </h3>

            {unavailable.map((item) => (
              <div
                className="cart-item unavailable-item"
                key={item.StoreProductID}
              >
                <img
                  src={
                    item.ProfileUrl
                      ? API_BASE_URL_Image + item.ProfileUrl
                      : "/products/default.png"
                  }
                  alt={item.ProductName}
                  className="cart-item-img disabled-img"
                />

                <div className="cart-item-info">
                  <h4>{item.ProductName}</h4>

                  <div className="unavailable-message">
                    Not deliverable to {currentPincode}
                  </div>

                  <div className="cart-price muted">
                    ₹{getUnitPrice(item).toFixed(2)}
                  </div>

                  <div className="cart-actions disabled">
                    <button disabled>−</button>
                    <span>{item.Quantity}</span>
                    <button disabled>+</button>

                    <button
                      className="remove-btn"
                      onClick={() => removeFromCart(item)}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="cart-item-total muted">
                  ₹{Number(item.CalculatedAmount).toFixed(2)}
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      {/* RIGHT SIDE SUMMARY */}
      <div className="cart-summary">
        <h3>Cart Summary</h3>

        <div className="summary-row">
          <span>Total Items</span>
          <span>{totalItems}</span>
        </div>

        {unavailable.length > 0 && (
          <div className="summary-row warning">
            <span>Unavailable Items</span>
            <span>{unavailable.length}</span>
          </div>
        )}

        <div className="summary-row">
          <span>Delivery Pincode</span>
          <span>{currentPincode}</span>
        </div>

        <div className="summary-row total">
          <span>Total (Available)</span>
          <span>₹ {totalAmount.toFixed(2)}</span>
        </div>

        <button
          className={`checkout-btn ${available.length === 0 ? "disabled" : ""}`}
          disabled={available.length === 0}
          onClick={handleProceedToBuy}
        >
          {available.length === 0
            ? "No Items Available"
            : "Proceed To Buy"}
        </button>

        {unavailable.length > 0 && (
          <p className="checkout-note">
            Only available items will be processed for checkout
          </p>
        )}
      </div>
    </div>
  );
};

export default Cart;