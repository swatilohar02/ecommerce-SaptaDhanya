import React, { createContext, useContext, useEffect, useState } from "react";
import { httpPost, httpDelete, httpGet, getDeviceId } from "../../services/http.service";
import { toast } from "react-toastify";

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [userId, setUserId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const deviceId = getDeviceId();

  // Sync authentication state
  const syncAuth = () => {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    setUserId(user?.userId || null);
  };

  useEffect(() => {
    syncAuth();
    window.addEventListener("authChanged", syncAuth);
    window.addEventListener("storage", (e) => {
      if (e.key === "user" || e.key === "token") {
        syncAuth();
      }
    });
    return () => {
      window.removeEventListener("authChanged", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  useEffect(() => {
    fetchWishlist();
  }, [userId]);

  // Fetch wishlist data
  const fetchWishlist = async () => {
    try {
      setIsLoading(true);
      
      try {
        const res = await httpGet(`/wishlist/getwishlistbyuserid/${userId || 0}?deviceUniqueId=${deviceId}`);
        
        let data = [];
        if (res.data?.data) {
          data = Array.isArray(res.data.data) ? res.data.data : [];
        } else if (Array.isArray(res.data)) {
          data = res.data;
        }
        
        setWishlistItems(data);
      } catch (error) {
        setWishlistItems([]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Add item to wishlist
  const addToWishlist = async (product) => {
    const payload = {
      BrandID: product.BrandID || 0,
      CreatedBy: userId || 0,
      DeviceUniqueID: deviceId,
      StoreProductID: product.StoreProductID,
      UpdatedBy: userId || 0,
      UserID: userId || 0,
    };

    try {
      setIsLoading(true);
      const response = await httpPost(`/wishList`, payload);
      
      if (response.status === 200 || response.status === 201 || response.data?.success === "1") {
        toast.success("❤️ Added to wishlist");
        
        const newWishlistItem = {
          wishlistID: response.data?.wishlistID || Date.now(),
          StoreProductID: product.StoreProductID,
          ...product
        };
        
        setWishlistItems(prevItems => [...prevItems, newWishlistItem]);
        await fetchWishlist();
      } else {
        toast.error("❌ Failed to add to wishlist");
      }
    } catch (error) {
      toast.error("❌ Failed to add to wishlist");
    } finally {
      setIsLoading(false);
    }
  };

  // Remove item from wishlist
  const removeFromWishlist = async (wishlistID) => {
    const removedItem = wishlistItems.find(item => item.wishlistID === wishlistID);
    
    setWishlistItems(prevItems => 
      prevItems.filter(item => item.wishlistID !== wishlistID)
    );

    try {
      setIsLoading(true);
      
      const response = await httpDelete(`/wishlist/${wishlistID}`);
      
      if (response.status === 200 || response.status === 204 || response.data?.success === "1") {
        toast.success("🗑️ Removed from wishlist");
        await fetchWishlist();
      } else {
        if (removedItem) {
          setWishlistItems(prevItems => [...prevItems, removedItem]);
        }
        toast.error("❌ Failed to remove from wishlist");
      }
    } catch (error) {
      try {
        await httpDelete(`/wishList/${wishlistID}`);
        toast.success("🗑️ Removed from wishlist");
        await fetchWishlist();
      } catch (error2) {
        if (removedItem) {
          setWishlistItems(prevItems => [...prevItems, removedItem]);
        }
        toast.error("❌ Failed to remove from wishlist");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Toggle wishlist item
  const toggleWishlist = async (product) => {
    const existing = wishlistItems.find(
      (item) => item.StoreProductID === product.StoreProductID
    );

    if (existing) {
      await removeFromWishlist(existing.wishlistID);
    } else {
      await addToWishlist(product);
    }
  };

  // Check if product is wishlisted
  const isWishlisted = (storeProductId) => {
    return wishlistItems.some((item) => item.StoreProductID === storeProductId);
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        toggleWishlist,
        addToWishlist,
        removeFromWishlist,
        isWishlisted,
        fetchWishlist,
        isLoading,
        wishlistCount: wishlistItems.length,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);