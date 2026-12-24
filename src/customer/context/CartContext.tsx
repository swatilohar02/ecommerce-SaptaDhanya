import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { httpPost, httpGet, httpDelete, getDeviceId } from "../../services/http.service";
import { toast } from "react-toastify";

const CartContext = createContext(null);

// -------------------------------------------------
// 0. Validate that a candidate really is a UserID
//    Rejects names ("Jayesh Wakle"), empty, "null", etc.
//    Accepts: 42, "42", "a1b2-c3d4", "USR123"
// -------------------------------------------------
const isValidUserId = (val) => {
  if (val === null || val === undefined) return false;

  const s = String(val).trim();

  if (!s) return false;
  if (s === "null" || s === "undefined" || s === "NaN") return false;

  // A person's name contains whitespace → NOT an ID
  if (/\s/.test(s)) return false;

  // Too long to be an ID
  if (s.length > 64) return false;

  return true;
};

// -------------------------------------------------
// 1. Decode JWT token to extract userId claim
//    Tries multiple claim names, validates each.
//    Skips claims that look like a name.
// -------------------------------------------------
const getUserIdFromToken = () => {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;

    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(atob(base64));

    // Log once so you can see what claims exist
    if (typeof window !== "undefined" && !window.__jwtLogged) {
      window.__jwtLogged = true;
      console.log("JWT claims (decoded):", decoded);
    }

    // Order matters: known ID claims first, then fallbacks.
    // "sub" and "nameid" are checked LAST because they often hold names.
    const candidates = [
      decoded.UserID,
      decoded.userId,
      decoded.userid,
      decoded.user_id,
      decoded.Id,
      decoded.id,
      decoded.UserCode,
      decoded.userCode,
      decoded.userid_fk,
      decoded.uid,
      decoded.nameid, // often a name — validated below
      decoded.sub,    // often a name — validated below
    ];

    for (const c of candidates) {
      if (isValidUserId(c)) return c;
    }

    return null;
  } catch {
    return null;
  }
};

// -------------------------------------------------
// 2. Robust userId reader
//    Tries multiple localStorage keys, handles
//    JSON strings, plain strings, and objects.
//    Validates each candidate; skips name-like values.
//    Falls back to JWT token.
// -------------------------------------------------
const getStoredUserId = () => {
  const keys = ["userId", "UserID", "userid", "user_id", "user", "authUser"];

  for (const key of keys) {
    const raw = localStorage.getItem(key);
    if (!raw) continue;

    try {
      const parsed = JSON.parse(raw);

      if (parsed === null || parsed === undefined) continue;

      // Object form: { UserID: 5, Name: "Jayesh Wakle", ... }
      if (typeof parsed === "object") {
        const candidates = [
          parsed.UserID,
          parsed.userId,
          parsed.userid,
          parsed.user_id,
          parsed.Id,
          parsed.id,
          parsed.UserCode,
          parsed.userCode,
        ];

        for (const c of candidates) {
          if (isValidUserId(c)) return c;
        }
        // No valid numeric ID in this object — keep looking
        continue;
      }

      // Primitive (number or string) — validate, don't blindly accept
      if (isValidUserId(parsed)) return parsed;

      // This candidate is invalid (e.g. "Jayesh Wakle") — log and keep looking
      console.warn(`getStoredUserId: ignored invalid value from "${key}":`, parsed);

    } catch {
      // Plain string (e.g. UUID) — JSON.parse threw. Validate raw.
      if (isValidUserId(raw)) return raw;
      console.warn(`getStoredUserId: ignored invalid raw value from "${key}":`, raw);
    }
  }

  // Last resort: decode the JWT
  const fromToken = getUserIdFromToken();
  if (fromToken) return fromToken;

  return null;
};

// -------------------------------------------------
// 3. Global debug helper
//    Run `debugCartAuth()` in DevTools console.
// -------------------------------------------------
if (typeof window !== "undefined") {

  window.debugCartAuth = () => {
    console.group("=== CART AUTH DEBUG ===");
    console.log("localStorage keys          :", Object.keys(localStorage));
    console.log("localStorage.userId        :", localStorage.getItem("userId"));
    console.log("localStorage.user          :", localStorage.getItem("user"));
    console.log("localStorage.token (head)  :", (localStorage.getItem("token") || "").substring(0, 30));
    console.log("getStoredUserId()          :", getStoredUserId());
    console.log("getUserIdFromToken()       :", getUserIdFromToken());
    console.log("deviceId                   :", getDeviceId());
    console.log("pincodeId                  :", localStorage.getItem("pincodeId"));

    const token = localStorage.getItem("token");
    if (token) {
      try {
        const decoded = JSON.parse(atob(token.split(".")[1]));
        console.log("JWT claims (full)          :", decoded);
      } catch {
        console.log("JWT: could not decode");
      }
    }

    console.groupEnd();
  };

  // Manual override for testing:
  //   window.setCartUserId(42)
  window.setCartUserId = (id) => {
    localStorage.setItem("userId", String(id));
    window.dispatchEvent(new Event("authChanged"));
    console.log("Cart UserID set to:", id);
  };
}

export const CartProvider = ({ children }) => {

  const [cartItems, setCartItems] = useState([]);
  const [userId, setUserId] = useState(() => getStoredUserId());
  const [loading, setLoading] = useState(false);

  const deviceId = getDeviceId();
  const pincodeId = localStorage.getItem("pincodeId");

  // -------------------------------------------------
  // Fetch Cart
  // -------------------------------------------------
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

  // -------------------------------------------------
  // Sync Login State
  // -------------------------------------------------
  useEffect(() => {

    const syncAuth = () => {

      const id = getStoredUserId();

      console.log("Auth synced userId:", id);

      setUserId(id);

    };

    syncAuth();

    window.addEventListener("authChanged", syncAuth);
    window.addEventListener("storage", syncAuth);

    return () => {
      window.removeEventListener("authChanged", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };

  }, []);

  // -------------------------------------------------
  // Fetch cart when user changes
  // -------------------------------------------------
  useEffect(() => {
    fetchCart();
  }, [userId, fetchCart]);

  // -------------------------------------------------
  // Pincode Change Listener
  // -------------------------------------------------
  useEffect(() => {

    const handlePincodeChange = () => {
      fetchCart();
    };

    window.addEventListener("pincodeChanged", handlePincodeChange);

    return () => {
      window.removeEventListener("pincodeChanged", handlePincodeChange);
    };

  }, [fetchCart]);

  // -------------------------------------------------
  // Group items by availability
  // -------------------------------------------------
  const getGroupedCartItems = () => {
    return {
      available: cartItems.filter((i) => i.IsAvailable === 1),
      unavailable: cartItems.filter((i) => i.IsAvailable === 0),
    };
  };

  // -------------------------------------------------
  // Helper: require a valid numeric userId before cart mutations
  // -------------------------------------------------
  const requireUserId = () => {

    const id = userId ?? getStoredUserId();

    if (!isValidUserId(id)) {

      console.warn(
        "requireUserId: stored userId is not a valid ID →",
        id,
        "| prompting login instead of sending a broken request."
      );

      window.dispatchEvent(
        new CustomEvent("openLoginModal", { detail: { from: "addToCart" } })
      );

      toast.error("Please log in again — your session is missing a valid User ID.");

      return null;
    }

    return id;

  };

  // -------------------------------------------------
  // Add to Cart
  // -------------------------------------------------
  const addToCart = async (product, quantity = 1) => {

    const currentUserId = requireUserId();
    if (!currentUserId) return;

    const payload = {
      CartDetailsID: 0,
      UserID: currentUserId,
      StoreID: product.StoreID,
      StoreProductID: product.StoreProductID,
      Quantity: quantity,
      Operator: "add",
      DeviceID: deviceId,
    };

    console.log("addToCart payload:", JSON.stringify(payload));

    try {

      const res = await httpPost(`/customerCart`, payload);

      console.log("addToCart response:", res?.data);

      await fetchCart();

      toast.success(`${quantity} item(s) added to cart`);

    } catch (err) {

      console.error("addToCart HTTP status :", err?.response?.status);
      console.error("addToCart error body :", err?.response?.data);
      console.error("addToCart payload was:", payload);

      toast.error(err?.response?.data?.message || "Add to cart failed");

    }

  };

  // -------------------------------------------------
  // Update Quantity
  // -------------------------------------------------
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

    const currentUserId = requireUserId();
    if (!currentUserId) return;

    const payload = {
      CartDetailsID: product.CartDetailsID,
      UserID: currentUserId,
      StoreID: product.StoreID,
      StoreProductID: product.StoreProductID,
      Quantity: newQuantity,
      Operator: operator,
      DeviceID: deviceId,
    };

    console.log("updateQuantity payload:", JSON.stringify(payload));

    try {

      const res = await httpPost(`/customerCart`, payload);

      console.log("updateQuantity response:", res?.data);

      await fetchCart();

    } catch (err) {

      console.error("updateQuantity HTTP status :", err?.response?.status);
      console.error("updateQuantity error body :", err?.response?.data);
      console.error("updateQuantity payload was:", payload);

      toast.error(err?.response?.data?.message || "Quantity update failed");

    }

  };

  // -------------------------------------------------
  // Remove Item
  // -------------------------------------------------
  const removeFromCart = async (product) => {

    try {

      await httpDelete(`/customerCart/${product.CartDetailsID}`);

      await fetchCart();

      toast.success("Removed from cart");

    } catch (err) {

      console.error("removeFromCart error:", err?.response?.data || err);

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