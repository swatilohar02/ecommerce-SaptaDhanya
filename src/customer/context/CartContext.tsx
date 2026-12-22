import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { httpPost, httpGet, httpDelete, getDeviceId } from "../../services/http.service";
import { toast } from "react-toastify";

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {

  const [cartItems, setCartItems] = useState([]);
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(false);

  const deviceId = getDeviceId();
  const pincodeId = localStorage.getItem("pincodeId");

  // -----------------------------
  // Fetch Cart
  // -----------------------------
  const fetchCart = useCallback(async () => {

    if (!deviceId) return;

    setLoading(true);

    try {

      console.log("Fetching cart with", { userId, deviceId, pincodeId });

      const url = `/customerCart/getcartbyuniqueid/${userId || "null"}/${deviceId}/${pincodeId || "null"}`;

      const res = await httpGet(url);

      const data = Array.isArray(res?.data?.data) ? res.data.data : [];

      setCartItems(data);

      localStorage.setItem("cartBackup", JSON.stringify(data));

    } catch (error) {

      console.error("Cart fetch failed", error);

      const backup = localStorage.getItem("cartBackup");

      if (backup) {
        setCartItems(JSON.parse(backup));
      }

    } finally {
      setLoading(false);
    }

  }, [userId, deviceId, pincodeId]);

  // -----------------------------
  // Sync Login State
  // -----------------------------
  useEffect(() => {

    const syncAuth = () => {

      const userId = JSON.parse(localStorage.getItem("userId"));

      setUserId(userId || null);

      console.log("Auth synced userId:", userId);

    };

    syncAuth();

    window.addEventListener("authChanged", syncAuth);

    return () => window.removeEventListener("authChanged", syncAuth);

  }, []);

  // -----------------------------
  // Fetch cart when user changes
  // -----------------------------
  useEffect(() => {

    fetchCart();

  }, [userId, fetchCart]);

  // -----------------------------
  // Pincode Change Listener
  // -----------------------------
  useEffect(() => {

    const handlePincodeChange = () => {
      fetchCart();
    };

    window.addEventListener("pincodeChanged", handlePincodeChange);

    return () => {
      window.removeEventListener("pincodeChanged", handlePincodeChange);
    };

  }, [fetchCart]);

  // -----------------------------
  // Group items by availability
  // -----------------------------
  const getGroupedCartItems = () => {

    return {
      available: cartItems.filter((i) => i.IsAvailable === 1),
      unavailable: cartItems.filter((i) => i.IsAvailable === 0),
    };

  };

  // -----------------------------
  // Add to Cart
  // -----------------------------
  const addToCart = async (product, quantity = 1) => {

    try {

      const payload = {
        CartDetailsID: 0,
        UserID: userId,
        StoreID: product.StoreID,
        StoreProductID: product.StoreProductID,
        Quantity: quantity,
        Operator: "add",
        DeviceID: deviceId,
      };

      await httpPost(`/customerCart`, payload);

      await fetchCart();

      toast.success(`${quantity} item(s) added to cart`);

    } catch {

      toast.error("Add to cart failed");

    }

  };

  // -----------------------------
// Update Quantity
// -----------------------------
const updateQuantity = async (product, operator) => {
  let newQuantity = product.Quantity;
  
  if (operator === "minus") {
    if (product.Quantity <= 1) {
      toast.info("Minimum quantity is 1");
      return;
    }
    newQuantity = product.Quantity - 1;
  } else if (operator === "add") {
    newQuantity = product.Quantity + 1;
  }

  try {
    const payload = {
      CartDetailsID: product.CartDetailsID,
      UserID: userId,
      StoreID: product.StoreID,
      StoreProductID: product.StoreProductID,
      Quantity: newQuantity,  // ✅ Use the calculated new quantity
      Operator: operator,
      DeviceID: deviceId,
    };

    await httpPost(`/customerCart`, payload);
    await fetchCart();
  } catch {
    toast.error("Quantity update failed");
  }
};

  // -----------------------------
  // Remove Item
  // -----------------------------
  const removeFromCart = async (product) => {

    try {

      await httpDelete(`/customerCart/${product.CartDetailsID}`);

      await fetchCart();

      toast.success("Removed from cart");

    } catch {

      toast.error("Remove failed");

    }

  };

  return (

    <CartContext.Provider
      value={{
        cartItems,
        cartCount: cartItems.length,
        loading,
        fetchCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        getGroupedCartItems,
      }}
    >
      {children}
    </CartContext.Provider>

  );

};

export const useCart = () => useContext(CartContext);