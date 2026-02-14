


import React, { createContext, useContext, useEffect, useState } from "react";
import { httpPost, httpGet, httpPut ,httpDelete, getDeviceId } from "../../services/http.service";
import { useWishlist } from "./WishlistContext";
import { toast } from "react-toastify";

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {

  /* ================= AUTH SYNC ================= */
  const [cartItems, setCartItems] = useState([]);
  const [userId, setUserId] = useState(null);
  const deviceId = getDeviceId();
  const { toggleWishlist } = useWishlist();

  const syncAuth = () => {
    const user = JSON.parse(localStorage.getItem("user"));
    setUserId(user?.userId || null);
  };

  useEffect(() => {
    syncAuth();
    window.addEventListener("authChanged", syncAuth);
    return () => window.removeEventListener("authChanged", syncAuth);
  }, []);

  /* ================= NORMALIZE CART ================= */
  const normalizeCart = (items = []) => {
    const map = {};
    items.forEach((item) => {
      if (map[item.StoreProductID]) {
        map[item.StoreProductID].Quantity += item.Quantity;
      } else {
        map[item.StoreProductID] = { ...item };
      }
    });
    return Object.values(map);
  };

  /* ================= FETCH CART ================= */
  const fetchCart = async () => {
    try {
      const res = await httpGet(`/customerCart/getcartbyuniqueid/${userId}/${deviceId}`);
      const data = Array.isArray(res.data.data) ? res.data.data : [];
      setCartItems(normalizeCart(data));
      console.log("Cart Items:", data);
    } catch (err) {
      console.error("Fetch cart failed", err);
      setCartItems([]);
    }
  };



const [pincodeId, setPincodeId] = useState<string | null>(
  localStorage.getItem("pincodeId")
);

useEffect(() => {
  const handler = () => {
    setPincodeId(localStorage.getItem("pincodeId"));
  };

  window.addEventListener("pincodeChanged", handler);
  return () => window.removeEventListener("pincodeChanged", handler);
}, []);

useEffect(() => {
  fetchCart();
}, [userId, deviceId, pincodeId]);


  /* ================= ADD TO CART ================= */

    const addToCart = async (product) => {
  // if (!userId) {
  //   toast.info("Please login first 🔒");
  //   return;
  // }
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
      await fetchCart();
      toast.success("Added to cart 🛒");
    } catch (err) {
      console.error("Add cart error", err);
      toast.error("Add to cart failed");
    }
  };

  /* ================= UPDATE QUANTITY (+ / -) ================= */
  const updateQuantity = async (product, operator) => {
    console.log("Updating quantity for", product, "with operator", operator);
    if (operator === "minus" && product.Quantity <= 1) {
      return removeFromCart(product);
    }

    const payload = {
      CartDetailsID: product.CartDetailsID,
      UserID: userId,
      CreatedBy: userId,
      UpdatedBy: userId,
      StoreID: product.StoreID,
      StoreProductID: product.StoreProductID,
      Quantity: 1,
      Operator: operator, // "add" | "minus"
      DeviceID: deviceId,
      IsDeleted: 0,
    };

    try {
      await httpPost(`/customerCart`, payload);
      await fetchCart();
    } catch (err) {
      console.error("Update quantity error", err);
      toast.error("Quantity update failed");
    }
  };

  /* ================= REMOVE FROM CART ================= */
  const removeFromCart = async (product) => {
    try {
      await httpDelete(`/customerCart/${product.CartDetailsID}`);
      await fetchCart();
      toast.success("Removed from cart");
    } catch (err) {
      console.error("Remove cart error", err);
      toast.error("Failed to remove item");
    }
  };

  /* ================= MOVE TO WISHLIST ================= */
  const moveToWishlist = async (product) => {
    try {
      await toggleWishlist(product);
      await removeFromCart(product);
      toast.success("Moved to wishlist ❤️");
    } catch (err) {
      console.error("Move to wishlist error", err);
      toast.error("Failed to move to wishlist");
    }
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount: cartItems.length,
        addToCart,
        updateQuantity,
        removeFromCart,
        fetchCart,
        moveToWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
