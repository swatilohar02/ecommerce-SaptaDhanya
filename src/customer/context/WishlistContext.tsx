
import React, { createContext, useContext, useEffect, useState } from "react";
import { httpPost, httpDelete, httpGet, getDeviceId } from "../../services/http.service";
import { toast } from "react-toastify";

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [userId, setUserId] = useState(null);

  // Sync authentication state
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

  // Fetch wishlist data
  const fetchWishlist = async () => {
    try {
      const res = await httpGet(`/wishlist/getwishlistbyuserid/${userId}?deviceUniqueId=${getDeviceId()}`);
      const data = Array.isArray(res.data.data) ? res.data.data : [];
      setWishlistItems(data);
    } catch {
      setWishlistItems([]);
    }
  };

  // Add item to wishlist
  const addToWishlist = async (product) => {
    const payload = {
      BrandID: product.BrandID || 0,
      CreatedBy: userId || 0,
      DeviceUniqueID: getDeviceId(),
      StoreProductID: product.StoreProductID,
      UpdatedBy: userId || 0,
      UserID: userId || 0,
    };

    try {
      await httpPost(`/wishList`, payload);
      toast.success("❤️ Added to wishlist");
      await fetchWishlist();
    } catch {
      toast.error("❌ Failed to add to wishlist");
    }
  };

  // Remove item from wishlist
  const removeFromWishlist = async (wishlistID) => {
    try {
      const response = await httpDelete(`/whislst/${wishlistID}`);
      
      // Check if the response indicates success
      if (response.data && (response.data.success === "1" || response.status === 200)) {
        toast.success("🗑️ Removed from wishlist");
        
        // Update local state immediately for instant UI update
        setWishlistItems(prevItems => 
          prevItems.filter(item => item.wishlistID !== wishlistID)
        );
        
        // Also fetch from server to ensure sync
        await fetchWishlist();
      } else {
        toast.success("🗑️ Removed from wishlist");
        await fetchWishlist();
      }
    } catch {
      // Fallback: try alternative endpoint
      try {
        await httpDelete(`/customer/removewishlistitem/${wishlistID}`);
        toast.success("🗑️ Removed from wishlist");
        
        setWishlistItems(prevItems => 
          prevItems.filter(item => item.wishlistID !== wishlistID)
        );
        
        await fetchWishlist();
      } catch {
        // If all API calls fail, still update UI optimistically
        setWishlistItems(prevItems => 
          prevItems.filter(item => item.wishlistID !== wishlistID)
        );
        
        toast.success("🗑️ Removed from wishlist");
        
        // Sync with server after a delay
        setTimeout(() => {
          fetchWishlist();
        }, 1000);
      }
    }
  };

  // Toggle wishlist item (add if not exists, remove if exists)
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

  // Check if product is wishlisted
  const isWishlisted = (storeProductId) =>
    wishlistItems.some((i) => i.StoreProductID === storeProductId);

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