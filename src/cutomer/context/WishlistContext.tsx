
//evening(deleteapiused)
import React, { createContext, useContext, useEffect, useState } from "react";
import { httpPost, httpDelete, httpGet, httpPut, getDeviceId } from "../../services/http.service";
import { toast } from "react-toastify";

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [userId, setUserId] = useState(null);

  /* ================= AUTH SYNC ================= */
  const syncAuth = () => {
    const user = JSON.parse(localStorage.getItem("user"));
    setUserId(user?.userId || null);
  };

  useEffect(() => {
    syncAuth();
    window.addEventListener("authChanged", syncAuth);
    return () => window.removeEventListener("authChanged", syncAuth);
  }, []);

  useEffect(() => {
  if (userId !== undefined) {
    fetchWishlist();
  }
}, [userId]);


  /* ================= FETCH WISHLIST ================= */
  const fetchWishlist = async () => {
    // if (!userId) {
    //   setWishlistItems([]);
    //   return;
    // }
console.log("Fetching wishlist for userId:", userId);
    try {
      const res = await httpGet(`/wishlist/getwishlistbyuserid/${userId}?deviceUniqueId=${getDeviceId()}`);
      const data = Array.isArray(res.data.data) ? res.data.data : [];
      setWishlistItems(data);
    } catch (err) {
      console.error("Fetch wishlist error", err);
      setWishlistItems([]);
    }
    console.log("Wishlist Items:", wishlistItems);
  };


  /* ================= ADD TO WISHLIST ================= */

  const addToWishlist = async (product) => {
  // if (!userId) {
  //   toast.info("Please login first 🔒");
  //   return;
  // }
    const payload = {
      wishlistID: 0,
      UserID: userId,
      CreatedBy: userId,
      UpdatedBy: userId,

      StoreProductID: product.StoreProductID,
      ProductID: product.ProductID || 0,
      ProductName: product.ProductName || "",
      BrandID: product.BrandID || 0,

      ProfileUrl: product.ProfileUrl || "",
      Quantity: product.Quantity || 0,
      Unit: product.Unit || "",
      SubProduct: product.SubProduct || 0,

      IsDeleted: 0,
    };

    try {
      await httpPost(`/customer/addtowishlist`, payload);
      toast.success("Added to wishlist ❤️");
      await fetchWishlist(); 
    } catch (err) {
      console.error("Add wishlist error", err);
      toast.error("Failed to add to wishlist");
    }
  };

  /* ================= REMOVE FROM WISHLIST ================= */
  const removeFromWishlist = async (wishlistID) => {
    try {
      await httpDelete(`/customer/removewishlistitem/${wishlistID}`);
      toast.success("Removed from wishlist");
      await fetchWishlist(); 
    } catch (err) {
      console.error("Delete wishlist error", err);
      toast.error("Failed to remove from wishlist");
    }
  };

  /* ================= TOGGLE (USED BY UI) ================= */
  const toggleWishlist = async (product) => {
    const existing = wishlistItems.find(
      (i) => i.StoreProductID === product.StoreProductID
    );

    if (existing) {
      await removeFromWishlist(existing.wishlistID);
    } else {
      await addToWishlist(product);
    }
  };

  /* ================= HELPERS ================= */
  const isWishlisted = (storeProductId) =>
    wishlistItems.some(
      (i) => i.StoreProductID === storeProductId
    );

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        toggleWishlist,
        addToWishlist,
        removeFromWishlist,
        isWishlisted,
        fetchWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
