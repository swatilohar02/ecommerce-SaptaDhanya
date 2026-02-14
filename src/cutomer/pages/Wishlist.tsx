import React, { useEffect, useState } from "react";
import {
  getWishlist,
  updateWishlist,
  deleteWishlistItem,
  updateCart,
  getUser,
  WishlistItem,
} from "../../services/customer.service";

const API_BASE_URL_Image =
  "http://56.152.66.148.host.secureserver.net:7000/api/getimage/";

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
  const user = getUser();

  /* ================= LOAD WISHLIST ================= */

  const loadWishlist = async () => {
    if (!user) return;
    const res = await getWishlist(user.userId);
    setWishlistItems(res.data || []);
  };

  useEffect(() => {
    loadWishlist();
    window.addEventListener("wishlistChanged", loadWishlist);
    return () =>
      window.removeEventListener("wishlistChanged", loadWishlist);
  }, []);

  /* ================= HANDLERS ================= */

  const handleMoveToCart = async (item: WishlistProduct) => {
    await updateCart({
      StoreProductID: item.StoreProductID,
      Quantity: 1,
    });

    await deleteWishlistItem(item.wishlistID);
  };

  const handleRemoveFromWishlist = async (
    wishlistID: number
  ) => {
    await deleteWishlistItem(wishlistID);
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
                onClick={() =>
                  handleRemoveFromWishlist(item.wishlistID)
                }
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
