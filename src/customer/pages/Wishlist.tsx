import React, { useEffect, useState } from "react";
import { httpGet, httpDelete, httpPost, httpPut, API_BASE_URL_Image, getDeviceId } from "../../services/http.service";
import { useCart } from "../context/CartContext";
import { toast } from "react-toastify";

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

  const getUserID = () => {
    const user = JSON.parse(localStorage.getItem("user"));
    setUserId(user?.userId || 0);
  };

  /* ================= LOAD WISHLIST ================= */

  const loadWishlist = async () => {  
    console.log("user wishlist--",userId,deviceId)
    const res = await httpGet(`/wishlist/getwishlistbyuserid/${userId}?deviceUniqueId=${deviceId}`);
    setWishlistItems(res.data.data || []);
  };

  useEffect(() => {
    getUserID();
    loadWishlist();
    window.addEventListener("wishlistChanged", loadWishlist);
    return () =>
      window.removeEventListener("wishlistChanged", loadWishlist);
  }, []);

  /* ================= HANDLERS ================= */

  const handleMoveToCart = async (product) => {
    console.log("add to cart method wishlist",product)
    const payload = {
      CartDetailsID: 0,
      UserID: userId,
      CreatedBy: userId,
      UpdatedBy: userId,
      StoreID: product.StoreID,
      StoreProductID: product.StoreProductID,
      Quantity: 1,
      Operator: "add",
      DeviceID: deviceId,
      IsDeleted: 0,
    };

    try {
      await httpPost(`/customerCart`, payload);    
      toast.success("Added to cart 🛒");
    } catch (err) {
      console.error("Add cart error", err);
      toast.error("Add to cart failed");
    }
    await httpDelete(`/wishList/${product.wishlistID}`);
    await loadWishlist();
  };

  const handleRemoveFromWishlist = async (wishlistID: number) => {
    try {
      await httpDelete(`/wishList/${wishlistID}`);
      
      // Add toast success message here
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
      <h2 style={{ textAlign: "center", marginTop: "40px" }}>
        Your Wishlist is empty
      </h2>
    );
  }

  /* ================= UI ================= */

  return (
    <div className="products-grid">
      {wishlistItems.map((item) => (
        <div
          className="product-card"
          key={`${item.StoreProductID}-${item.StoreID}`}
        >
          {/* ❤️ */}
          <button
            title="Wishlisted"
            style={{
              position: "absolute",
              top: "10px",
              right: "10px",
              background: "transparent",
              border: "none",
              fontSize: "18px",
            }}
          >
            ❤️
          </button>

          <div className="product-img">
            <img
              src={`${API_BASE_URL_Image}${item.ProfileUrl}`}
              alt={item.ProductName}
            />
          </div>

          <div className="product-info">
            <h3>{item.ProductName}</h3>

            <span
              style={{
                fontSize: "12px",
                fontWeight: "bold",
              }}
            >
              ({item.Quantity} {item.Unit})
            </span>

            <div className="price-row">
              <span>₹ {item.Rate}</span>
            </div>

            <div
              className="product-actions"
              style={{ display: "flex", gap: "10px" }}
            >
              {/* MOVE TO CART */}
              <button
                onClick={() => handleMoveToCart(item)}
                style={{
                  border: "none",
                  padding: "6px 12px",
                  borderRadius: "10px",
                  backgroundColor: "#eedaa7",
                  cursor: "pointer",
                }}
              >
                Move to Cart
              </button>

              {/* REMOVE */}
              <button
                onClick={() => handleRemoveFromWishlist(item.wishlistID)}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                🗑️
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default Wishlist;