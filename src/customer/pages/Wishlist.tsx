// import React, { useEffect, useState } from "react";
// import { httpGet, httpDelete, httpPost, API_BASE_URL_Image, getDeviceId } from "../../services/http.service";
// import { useCart } from "../context/CartContext";
// import { toast } from "react-toastify";
// import "../styles/wishlist.css";
// import { FaHome } from "react-icons/fa";
// import { useNavigate } from "react-router-dom";

// interface WishlistProduct {
//   wishlistID: number;
//   StoreProductID: number;
//   StoreID: number;
//   ProductName: string;
//   ProfileUrl: string;
//   Quantity: number;
//   Unit: string;
//   Rate: number;
// }

// const Wishlist: React.FC = () => {
//   const [wishlistItems, setWishlistItems] = useState<WishlistProduct[]>([]);
//   const [userId, setUserId] = useState(0);
//   const deviceId = getDeviceId();
//   const navigate = useNavigate();

//   const getUserID = () => {
//     const user = JSON.parse(localStorage.getItem("user") || "null");
//     setUserId(user?.userId || 0);
//   };

//   /* ================= LOAD WISHLIST ================= */

//   const loadWishlist = async () => {  
//     console.log("user wishlist--",userId,deviceId)
//     const res = await httpGet(`/wishlist/getwishlistbyuserid/${userId}?deviceUniqueId=${deviceId}`);
//     setWishlistItems(res.data.data || []);
//   };

//   useEffect(() => {
//     getUserID();
//     loadWishlist();
//     window.addEventListener("wishlistChanged", loadWishlist);
//     return () =>
//       window.removeEventListener("wishlistChanged", loadWishlist);
//   }, []);

//   /* ================= HANDLERS ================= */

//   const handleMoveToCart = async (product) => {
//     console.log("add to cart method wishlist",product)
//     const payload = {
//       CartDetailsID: 0,
//       UserID: userId,
//       CreatedBy: userId,
//       UpdatedBy: userId,
//       StoreID: product.StoreID,
//       StoreProductID: product.StoreProductID,
//       Quantity: 1,
//       Operator: "add",
//       DeviceID: deviceId,
//       IsDeleted: 0,
//     };

//     try {
//       await httpPost(`/customerCart`, payload);    
//       toast.success("Added to cart 🛒");
//     } catch (err) {
//       console.error("Add cart error", err);
//       toast.error("Add to cart failed");
//     }
//     await httpDelete(`/wishList/${product.wishlistID}`);
//     await loadWishlist();
//   };

//   const handleRemoveFromWishlist = async (wishlistID: number) => {
//     try {
//       await httpDelete(`/wishList/${wishlistID}`);
      
//       // Add toast success message here
//       toast.success("🗑️ Removed from wishlist");
      
//       // Update local state immediately for instant UI update
//       setWishlistItems(prevItems => 
//         prevItems.filter(item => item.wishlistID !== wishlistID)
//       );
      
//       // Also refresh from server to ensure sync
//       await loadWishlist();
      
//       // Dispatch custom event to notify other components
//       window.dispatchEvent(new Event("wishlistChanged"));
      
//     } catch (err) {
//       console.error("Delete wishlist error", err);
//       toast.error("❌ Failed to remove from wishlist");
//     }
//   };

//   /* ================= EMPTY STATE ================= */

//   if (!wishlistItems.length) {
//     return (
//       <div className="wishlist-empty">
//         <h2>Your wishlist is empty ❤️</h2>
//         <p>Save your favorite items here</p>
//         <button className="home-btn" onClick={() => navigate('/')} title="Go to Home">
//           <FaHome />
//         </button>
//       </div>
//     );
//   }

//   /* ================= UI ================= */

//   return (
//     <div className="wishlist-container">
//       <div className="wishlist-header">
//         <h2 className="wishlist-title">My Wishlist</h2>
//         <button className="home-btn" onClick={() => navigate('/')} title="Go to Home">
//           <FaHome />
//         </button>
//       </div>
//       <div className="wishlist-grid">
//         {wishlistItems.map((item) => (
//           <div
//             className="wishlist-card"
//             key={`${item.StoreProductID}-${item.StoreID}`}
//           >
//             {/* ❤️ Icon */}
//             <button
//               className="wishlist-heart"
//               title="Wishlisted"
//             >
//               ❤️
//             </button>

//             <div className="wishlist-img">
//               <img
//                 src={`${API_BASE_URL_Image}${item.ProfileUrl}`}
//                 alt={item.ProductName}
//               />
//             </div>

//             <div className="wishlist-info">
//               <h3 className="wishlist-name">{item.ProductName}</h3>

//               <span className="wishlist-unit">
//                 ({item.Quantity} {item.Unit})
//               </span>

//               <div className="wishlist-price">
//                 ₹ {item.Rate}
//               </div>

//               <div className="wishlist-actions">
//                 {/* MOVE TO CART */}
//                 <button
//                   className="wishlist-cart-btn"
//                   onClick={() => handleMoveToCart(item)}
//                 >
//                   <i className="fas fa-shopping-cart"></i>
//                   Move to Cart
//                 </button>

//                 {/* REMOVE */}
//                 <button
//                   className="wishlist-remove-btn"
//                   onClick={() => handleRemoveFromWishlist(item.wishlistID)}
//                   title="Remove"
//                 >
//                   🗑️
//                 </button>
//               </div>
//             </div>
//           </div>
//         ))}
//       </div>
//     </div>
//   );
// };

// export default Wishlist;
import React, { useEffect, useState } from "react";
import { httpGet, httpDelete, httpPost, API_BASE_URL_Image, getDeviceId } from "../../services/http.service";
import { useCart } from "../context/CartContext";
import { toast } from "react-toastify";
import "../styles/wishlist.css";
import { FaHome } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

interface WishlistProduct {
  wishlistID: number;
  StoreProductID: number;
  StoreID: number;
  ProductName: string;
  ProfileUrl: string;
  Quantity: number;
  Unit: string;
  Rate: number;
}

const Wishlist: React.FC = () => {
  const [wishlistItems, setWishlistItems] = useState<WishlistProduct[]>([]);
  const [userId, setUserId] = useState(0);
  const deviceId = getDeviceId();
  const navigate = useNavigate();
  
  // Get cart context functions
  const { addToCart } = useCart();

  const getUserID = () => {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    setUserId(user?.userId || 0);
  };

  /* ================= LOAD WISHLIST ================= */

  const loadWishlist = async () => {  
    console.log("user wishlist--",userId,deviceId);
    const res = await httpGet(`/wishlist/getwishlistbyuserid/${userId}?deviceUniqueId=${deviceId}`);
    setWishlistItems(res.data.data || []);
  };

  useEffect(() => {
    getUserID();
    loadWishlist();
    window.addEventListener("wishlistChanged", loadWishlist);
    return () =>
      window.removeEventListener("wishlistChanged", loadWishlist);
  }, [userId]);

  /* ================= HANDLERS ================= */

  const handleMoveToCart = async (product: WishlistProduct) => {
    console.log("Moving to cart from wishlist", product);
    
    try {
      // Create product object for addToCart function
      const cartProduct = {
        StoreID: product.StoreID,
        StoreProductID: product.StoreProductID,
        ProductName: product.ProductName,
        ProfileUrl: product.ProfileUrl,
        Quantity: product.Quantity,
        Unit: product.Unit,
        Rate: product.Rate,
        CalculatedAmount: product.Rate,
        BrandID: 0,
        SubProduct: 0,
      };
      
      // Use the addToCart function from CartContext
      await addToCart(cartProduct, 1);
      
      // Remove from wishlist
      await httpDelete(`/wishList/${product.wishlistID}`);
      
      // Refresh wishlist UI
      await loadWishlist();
      
      // Dispatch event to notify other components (Header, Cart page)
      window.dispatchEvent(new CustomEvent("cartUpdated", { detail: { action: "add" } }));
      window.dispatchEvent(new Event("wishlistChanged"));
      
      toast.success("Item moved to cart successfully! 🛒");
      
    } catch (err) {
      console.error("Move to cart error", err);
      toast.error("Failed to move item to cart");
    }
  };

  const handleRemoveFromWishlist = async (wishlistID: number) => {
    try {
      await httpDelete(`/wishList/${wishlistID}`);
      
      toast.success("🗑️ Removed from wishlist");
      
      // Update local state immediately for instant UI update
      setWishlistItems(prevItems => 
        prevItems.filter(item => item.wishlistID !== wishlistID)
      );
      
      // Also refresh from server to ensure sync
      await loadWishlist();
      
      // Dispatch custom event to notify other components
      window.dispatchEvent(new Event("wishlistChanged"));
      
    } catch (err) {
      console.error("Delete wishlist error", err);
      toast.error("❌ Failed to remove from wishlist");
    }
  };

  /* ================= EMPTY STATE ================= */

  if (!wishlistItems.length) {
    return (
      <div className="wishlist-empty">
        <h2>Your wishlist is empty ❤️</h2>
        <p>Save your favorite items here</p>
        <button className="home-btn" onClick={() => navigate('/')} title="Go to Home">
          <FaHome />
        </button>
      </div>
    );
  }

  /* ================= UI ================= */

  return (
    <div className="wishlist-container">
      <div className="wishlist-header">
        <h2 className="wishlist-title">My Wishlist</h2>
        <button className="home-btn" onClick={() => navigate('/')} title="Go to Home">
          <FaHome />
        </button>
      </div>
      <div className="wishlist-grid">
        {wishlistItems.map((item) => (
          <div
            className="wishlist-card"
            key={`${item.StoreProductID}-${item.StoreID}`}
          >
            <button
              className="wishlist-heart"
              title="Wishlisted"
            >
              ❤️
            </button>

            <div className="wishlist-img">
              <img
                src={`${API_BASE_URL_Image}${item.ProfileUrl}`}
                alt={item.ProductName}
              />
            </div>

            <div className="wishlist-info">
              <h3 className="wishlist-name">{item.ProductName}</h3>

              <span className="wishlist-unit">
                ({item.Quantity} {item.Unit})
              </span>

              <div className="wishlist-price">
                ₹ {item.Rate}
              </div>

              <div className="wishlist-actions">
                <button
                  className="wishlist-cart-btn"
                  onClick={() => handleMoveToCart(item)}
                >
                  <i className="fas fa-shopping-cart"></i>
                  Move to Cart
                </button>

                <button
                  className="wishlist-remove-btn"
                  onClick={() => handleRemoveFromWishlist(item.wishlistID)}
                  title="Remove"
                >
                  🗑️
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Wishlist;