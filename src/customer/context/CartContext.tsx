
// import React, { createContext, useContext, useEffect, useState } from "react";
// import { httpPost, httpGet, httpDelete, getDeviceId } from "../../services/http.service";
// import { toast } from "react-toastify";

// const CartContext = createContext(null);

// export const CartProvider = ({ children }) => {
//   const [cartItems, setCartItems] = useState([]);
//   const [userId, setUserId] = useState(null);
//   const [pincodeId, setPincodeId] = useState(() => localStorage.getItem("pincodeId"));
//   const deviceId = getDeviceId();

//   // Sync authentication state
//   const syncAuth = () => {
//     const user = JSON.parse(localStorage.getItem("user"));
//     setUserId(user?.userId || null);
//   };

//   useEffect(() => {
//     syncAuth();
//     window.addEventListener("authChanged", syncAuth);
//     return () => window.removeEventListener("authChanged", syncAuth);
//   }, []);

//   // Sync pincode changes
//   useEffect(() => {
//     const handler = () => {
//       setPincodeId(localStorage.getItem("pincodeId"));
//     };
//     window.addEventListener("pincodeChanged", handler);
//     return () => window.removeEventListener("pincodeChanged", handler);
//   }, []);

//   // Normalize cart items (merge duplicates)
//   const normalizeCart = (items = []) => {
//     const map = {};
//     items.forEach((item) => {
//       if (map[item.StoreProductID]) {
//         map[item.StoreProductID].Quantity += item.Quantity;
//       } else {
//         map[item.StoreProductID] = { ...item };
//       }
//     });
//     return Object.values(map);
//   };

//   // Fetch cart data
//   const fetchCart = async () => {
//     try {  
//       const res = await httpGet(`/customerCart/getcartbyuniqueid/${userId}/${deviceId}`);
//       const data = Array.isArray(res.data.data) ? res.data.data : [];
//       setCartItems(normalizeCart(data));
//     } catch {
//       setCartItems([]);
//     }
//   };

//   useEffect(() => {
//     fetchCart();
//   }, [userId, deviceId, pincodeId]);

//   // Add item to cart
//   const addToCart = async (product) => {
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
//       await fetchCart();
//       toast.success("✅ Added to cart");
//     } catch {
//       toast.error("❌ Add to cart failed");
//     }
//   };

//   // Update quantity (+ or -)
//   const updateQuantity = async (product, operator) => {
//     // For minus button, just prevent going below 1 - don't remove the item
//     if (operator === "minus" && product.Quantity <= 1) {
//       toast.info("Minimum quantity is 1");
//       return; // Just return without doing anything
//     }

//     const payload = {
//       CartDetailsID: product.CartDetailsID,
//       UserID: userId,
//       CreatedBy: userId,
//       UpdatedBy: userId,
//       StoreID: product.StoreID,
//       StoreProductID: product.StoreProductID,
//       Quantity: 1,
//       Operator: operator,
//       DeviceID: deviceId,
//       IsDeleted: 0,
//     };

//     try {
//       await httpPost(`/customerCart`, payload);
//       await fetchCart();
//       toast.success(operator === "add" ? "✅ Quantity increased" : "✅ Quantity decreased");
//     } catch {
//       toast.error("❌ Quantity update failed");
//     }
//   };

//   // Remove item from cart - this should ONLY be called by the Remove button
//   const removeFromCart = async (product) => {
//     try {
//       await httpDelete(`/customerCart/${product.CartDetailsID}`);
//       await fetchCart();
//       toast.success("🗑️ Removed from cart");
//     } catch {
//       toast.error("❌ Failed to remove item");
//     }
//   };

//   return (
//     <CartContext.Provider
//       value={{
//         cartItems,
//         cartCount: cartItems.length,
//         addToCart,
//         updateQuantity,
//         removeFromCart,
//         fetchCart,
//       }}
//     >
//       {children}
//     </CartContext.Provider>
//   );
// };

// export const useCart = () => useContext(CartContext);

// import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
// import { httpPost, httpGet, httpDelete, getDeviceId } from "../../services/http.service";
// import { toast } from "react-toastify";

// const CartContext = createContext(null);

// export const CartProvider = ({ children }) => {
//   const [cartItems, setCartItems] = useState([]);
//   const [userId, setUserId] = useState(null);
//   const [selectedPincodeId, setSelectedPincodeId] = useState(() => localStorage.getItem("pincodeId"));
//   const [selectedPincode, setSelectedPincode] = useState(() => localStorage.getItem("pincode"));
//   const [loading, setLoading] = useState(false);
//   const [initialFetchDone, setInitialFetchDone] = useState(false);
//   const deviceId = getDeviceId();
//   const fetchTimeoutRef = useRef(null);

//   // Sync authentication state
//   const syncAuth = () => {
//     const user = JSON.parse(localStorage.getItem("user"));
//     setUserId(user?.userId || null);
//   };

//   useEffect(() => {
//     syncAuth();
//     window.addEventListener("authChanged", syncAuth);
//     return () => window.removeEventListener("authChanged", syncAuth);
//   }, []);

//   // Listen for pincode changes
//   useEffect(() => {
//     const handlePincodeChange = () => {
//       const newPincodeId = localStorage.getItem("pincodeId");
//       const newPincode = localStorage.getItem("pincode");
      
//       setSelectedPincodeId(newPincodeId);
//       setSelectedPincode(newPincode);
      
//       if (fetchTimeoutRef.current) {
//         clearTimeout(fetchTimeoutRef.current);
//       }
      
//       window.dispatchEvent(new CustomEvent('showPincodeMessage', { 
//         detail: { pincode: newPincode } 
//       }));
      
//       fetchTimeoutRef.current = setTimeout(() => {
//         fetchCart();
//       }, 100);
//     };

//     window.addEventListener("pincodeChanged", handlePincodeChange);
//     return () => {
//       window.removeEventListener("pincodeChanged", handlePincodeChange);
//       if (fetchTimeoutRef.current) {
//         clearTimeout(fetchTimeoutRef.current);
//       }
//     };
//   }, []);

//   // Normalize cart items (merge duplicates) - FIXED to prevent quantity doubling
//   const normalizeCart = (items = []) => {
//     const map = {};
//     items.forEach((item) => {
//       const key = item.StoreProductID;
//       if (map[key]) {
//         // If duplicate found, use the maximum quantity (don't add)
//         map[key].Quantity = Math.max(map[key].Quantity, item.Quantity);
//         // Use the larger CalculatedAmount (total price)
//         map[key].CalculatedAmount = Math.max(map[key].CalculatedAmount, item.CalculatedAmount);
//       } else {
//         map[key] = { ...item };
//       }
//     });
//     return Object.values(map);
//   };

//   // Fetch cart data
//   const fetchCart = useCallback(async () => {
//     // Don't fetch if no deviceId
//     if (!deviceId) return;
    
//     setLoading(true);
//     try {  
//       const url = `/customerCart/getcartbyuniqueid/${userId || 'null'}/${deviceId}/${PincodeId || 'null'}`;
//       console.log("Fetching cart from URL:", url);
//       const res = await httpGet(url);
      
//       // Handle the specific response format: [Array(products), {metadata}]
//       let cartData = [];
//       if (Array.isArray(res.data)) {
//         // The first element of the array contains the products
//         cartData = res.data[0] || [];
//         console.log("Extracted cart data from array:", cartData);
//       } else if (res.data && res.data.data) {
//         cartData = Array.isArray(res.data.data) ? res.data.data : [];
//       }
      
//       console.log("Final cart data to process:", cartData);
      
//       if (cartData.length > 0) {
//         const normalizedCart = normalizeCart(cartData);
//         setCartItems(normalizedCart);
//         localStorage.setItem("cartBackup", JSON.stringify(normalizedCart));
//         console.log("Normalized cart:", normalizedCart);
//       } else {
//         const backup = localStorage.getItem("cartBackup");
//         if (backup) {
//           setCartItems(JSON.parse(backup));
//         }
//       }
//     } catch (error) {
//       console.error("Error fetching cart:", error);
//       const backup = localStorage.getItem("cartBackup");
//       if (backup) {
//         setCartItems(JSON.parse(backup));
//       }
//     } finally {
//       setLoading(false);
//       setInitialFetchDone(true);
//     }
//   }, [userId, deviceId, PincodeId]);

//   // Load from localStorage on initial mount (fast initial render)
//   useEffect(() => {
//     const backup = localStorage.getItem("cartBackup");
//     if (backup) {
//       try {
//         const parsedBackup = JSON.parse(backup);
//         if (parsedBackup.length > 0) {
//           setCartItems(parsedBackup);
//         }
//       } catch (e) {
//         console.error("Error parsing cart backup:", e);
//       }
//     }
//   }, []);

//   // Initial fetch from API
//   useEffect(() => {
//     if (!initialFetchDone && deviceId) {
//       fetchCart();
//     }
//   }, [deviceId, initialFetchDone, fetchCart]);

//   // Fetch when user changes
//   useEffect(() => {
//     if (userId) {
//       fetchCart();
//     }
//   }, [userId]);

//   // Check if product is available in selected pincode
//   const isProductAvailable = (product) => {
//     if (!selectedPincodeId) return false;
//     const productPincodeId = product.PincodeID?.toString();
//     return productPincodeId === selectedPincodeId;
//   };

//   // Get product's original pincode ID
//   const getProductPincodeId = (product) => {
//     return product.PincodeID?.toString() || "Unknown";
//   };

//   // Group cart items by availability
//   const getGroupedCartItems = () => {
//     const available = [];
//     const unavailable = [];

//     cartItems.forEach(item => {
//       if (isProductAvailable(item)) {
//         available.push(item);
//       } else {
//         unavailable.push({
//           ...item,
//           originalPincodeId: getProductPincodeId(item)
//         });
//       }
//     });

//     return { available, unavailable };
//   };

//   // Add item to cart
//   const addToCart = async (product) => {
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
//       await fetchCart();
//       toast.success("✅ Added to cart");
//     } catch {
//       toast.error("❌ Add to cart failed");
//     }
//   };

//   // Update quantity
//   const updateQuantity = async (product, operator) => {
//     if (operator === "minus" && product.Quantity <= 1) {
//       toast.info("Minimum quantity is 1");
//       return;
//     }

//     const payload = {
//       CartDetailsID: product.CartDetailsID,
//       UserID: userId,
//       CreatedBy: userId,
//       UpdatedBy: userId,
//       StoreID: product.StoreID,
//       StoreProductID: product.StoreProductID,
//       Quantity: 1,
//       Operator: operator,
//       DeviceID: deviceId,
//       IsDeleted: 0,
//     };

//     try {
//       await httpPost(`/customerCart`, payload);
//       await fetchCart();
//       toast.success(operator === "add" ? "✅ Quantity increased" : "✅ Quantity decreased");
//     } catch {
//       toast.error("❌ Quantity update failed");
//     }
//   };

//   // Remove from cart
//   const removeFromCart = async (product) => {
//     try {
//       await httpDelete(`/customerCart/${product.CartDetailsID}`);
//       await fetchCart();
//       toast.success("🗑️ Removed from cart");
//     } catch {
//       toast.error("❌ Failed to remove item");
//     }
//   };

//   return (
//     <CartContext.Provider
//       value={{
//         cartItems,
//         cartCount: cartItems.length,
//         addToCart,
//         updateQuantity,
//         removeFromCart,
//         fetchCart,
//         loading,
//         isProductAvailable,
//         getProductPincodeId,
//         getGroupedCartItems,
//         selectedPincodeId,
//         selectedPincode
//       }}
//     >
//       {children}
//     </CartContext.Provider>
//   );
// };

// export const useCart = () => useContext(CartContext);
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
  const addToCart = async (product) => {

    try {

      const payload = {
        CartDetailsID: 0,
        UserID: userId,
        StoreID: product.StoreID,
        StoreProductID: product.StoreProductID,
        Quantity: 1,
        Operator: "add",
        DeviceID: deviceId,
      };

      await httpPost(`/customerCart`, payload);

      await fetchCart();

      toast.success("Added to cart");

    } catch {

      toast.error("Add to cart failed");

    }

  };

  // -----------------------------
  // Update Quantity
  // -----------------------------
  const updateQuantity = async (product, operator) => {

    if (operator === "minus" && product.Quantity <= 1) {

      toast.info("Minimum quantity is 1");

      return;

    }

    try {

      const payload = {
        CartDetailsID: product.CartDetailsID,
        UserID: userId,
        StoreID: product.StoreID,
        StoreProductID: product.StoreProductID,
        Quantity: 1,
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