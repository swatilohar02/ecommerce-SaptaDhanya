
import React, { createContext, useContext, useEffect, useState } from "react";
import { httpPost, httpGet, httpDelete, getDeviceId } from "../../services/http.service";
import { toast } from "react-toastify";

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [userId, setUserId] = useState(null);
  const [pincodeId, setPincodeId] = useState(() => localStorage.getItem("pincodeId"));
  const deviceId = getDeviceId();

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

  // Sync pincode changes
  useEffect(() => {
    const handler = () => {
      setPincodeId(localStorage.getItem("pincodeId"));
    };
    window.addEventListener("pincodeChanged", handler);
    return () => window.removeEventListener("pincodeChanged", handler);
  }, []);

  // Normalize cart items (merge duplicates)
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

  // Fetch cart data
  const fetchCart = async () => {
    try {  
      const res = await httpGet(`/customerCart/getcartbyuniqueid/${userId}/${deviceId}`);
      const data = Array.isArray(res.data.data) ? res.data.data : [];
      setCartItems(normalizeCart(data));
    } catch {
      setCartItems([]);
    }
  };

  useEffect(() => {
    fetchCart();
  }, [userId, deviceId, pincodeId]);

  // Add item to cart
  const addToCart = async (product) => {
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
      toast.success("✅ Added to cart");
    } catch {
      toast.error("❌ Add to cart failed");
    }
  };

  // Update quantity (+ or -)
  const updateQuantity = async (product, operator) => {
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
      Operator: operator,
      DeviceID: deviceId,
      IsDeleted: 0,
    };

    try {
      await httpPost(`/customerCart`, payload);
      await fetchCart();
      toast.success(operator === "add" ? "✅ Quantity increased" : "✅ Quantity decreased");
    } catch {
      toast.error("❌ Quantity update failed");
    }
  };

  // Remove item from cart
  const removeFromCart = async (product) => {
    try {
      await httpDelete(`/customerCart/${product.CartDetailsID}`);
      await fetchCart();
      toast.success("🗑️ Removed from cart");
    } catch {
      toast.error("❌ Failed to remove item");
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
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);