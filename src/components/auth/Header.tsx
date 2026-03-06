
// import React, { useState, useEffect, useRef } from "react";
// import "../../customer/styles/header.css"; //  STYLES
// import logo from "../../images/logo.png";
// import Pincode from "./Pincode";
// import { MdLocationOn } from "react-icons/md";
// import { FiSearch } from "react-icons/fi";
// import { useNavigate } from "react-router-dom";
// import { useCart } from "../../customer/context/CartContext";

// /* AUTH COMPONENTS */
// import Login from "./Login";
// import Signup from "./Signup";

// type HeaderProps = {
//   searchQuery: string;
//   setSearchQuery: (query: string) => void;
// };

// const Header = ({ searchQuery, setSearchQuery }: HeaderProps) => {
//   const navigate = useNavigate();
//   const { cartItems = [] } = useCart();
//   const cartCount = cartItems.length;

//   /* ================= USER ================= */
//   const [user, setUser] = useState(null);
  
//   // Separate state for desktop and mobile dropdowns
//   const [showDesktopDropdown, setShowDesktopDropdown] = useState(false);
//   const [showMobileDropdown, setShowMobileDropdown] = useState(false);
  
//   // Separate refs for desktop and mobile
//   const desktopDropdownRef = useRef<HTMLDivElement>(null);
//   const mobileDropdownRef = useRef<HTMLDivElement>(null);

//   // ================= PINCODE TOOLTIP =================
//   const [showTooltip, setShowTooltip] = useState(false);

//   // ================= BUY NOW PENDING ACTION =================
//   const [pendingBuyNow, setPendingBuyNow] = useState(null);

//   //  READ USER ONLY WHEN NEEDED (NO AUTO LOGIN)
//   const loadUserFromStorage = () => {
//     const stored = localStorage.getItem("user");
//     setUser(stored ? JSON.parse(stored) : null);
//   };

//   useEffect(() => {
//     loadUserFromStorage();
//   }, []);

//   // Handle outside click for desktop dropdown
//   useEffect(() => {
//     const handleOutsideClick = (e: MouseEvent) => {
//       if (desktopDropdownRef.current && !desktopDropdownRef.current.contains(e.target as Node)) {
//         setShowDesktopDropdown(false);
//       }
//     };
//     document.addEventListener("mousedown", handleOutsideClick);
//     return () => document.removeEventListener("mousedown", handleOutsideClick);
//   }, []);

//   // Handle outside click for mobile dropdown
//   useEffect(() => {
//     const handleOutsideClick = (e: MouseEvent) => {
//       if (mobileDropdownRef.current && !mobileDropdownRef.current.contains(e.target as Node)) {
//         setShowMobileDropdown(false);
//       }
//     };
//     document.addEventListener("mousedown", handleOutsideClick);
//     return () => document.removeEventListener("mousedown", handleOutsideClick);
//   }, []);

//   /* ================= LISTEN FOR OPEN LOGIN MODAL EVENT ================= */
//   useEffect(() => {
//     const handleOpenLoginModal = (event: CustomEvent) => {
//       console.log("Open login modal event received:", event.detail);
//       if (event.detail) {
//         setPendingBuyNow(event.detail);
//       }
//       setAuthMode("login");
//     };

//     window.addEventListener('openLoginModal', handleOpenLoginModal as EventListener);
//     return () => {
//       window.removeEventListener('openLoginModal', handleOpenLoginModal as EventListener);
//     };
//   }, []);

//   /* ================= PINCODE ================= */
//   const [showPincodeModal, setShowPincodeModal] = useState(false);
//   const [selectedPincode, setSelectedPincode] = useState(
//     localStorage.getItem("pincode") || ""
//   );
//   const [selectedAddress, setSelectedAddress] = useState(
//     localStorage.getItem("address") || ""
//   );

//   useEffect(() => {
//     const pincode = localStorage.getItem("pincode");
//     const address = localStorage.getItem("address");
//     if (!pincode || !address) setShowPincodeModal(true);
//   }, []);

//   const handlePincodeSelect = (item) => {
//     setSelectedPincode(item.Pincode);
//     setSelectedAddress(item.Address);
//     localStorage.setItem("pincode", item.Pincode);
//     localStorage.setItem("address", item.Address);
//     setShowPincodeModal(false);
//   };

//   const getShortDisplay = () => {
//     if (!selectedAddress) return "Change Address";
//     const parts = selectedAddress.split(',');
//     if (parts.length >= 2) {
//       return `${parts[0].trim()}, ${parts[1].trim()}`;
//     } else if (parts.length === 1) {
//       return parts[0].trim();
//     }
//     return selectedAddress;
//   };

//   const getFullAddress = () => {
//     if (!selectedAddress || !selectedPincode) return "Please select an address";
//     const fullPincode = selectedPincode.toString();
//     if (selectedAddress.includes(fullPincode)) {
//       return selectedAddress;
//     }
//     return `${selectedAddress}, ${fullPincode}`;
//   };

//   /* ================= AUTH ================= */
//   const [authMode, setAuthMode] = useState(null);

//   const handleOverlayClick = (e) => {
//     if (e.target.id === "auth-overlay") setAuthMode(null);
//   };

//   const handleLoginSuccess = () => {
//     loadUserFromStorage();
//     setAuthMode(null);
    
//     if (pendingBuyNow) {
//       console.log("Processing pending buy now:", pendingBuyNow);
//       const { product } = pendingBuyNow;
//       setPendingBuyNow(null);
//       setTimeout(() => {
//         navigate("/Checkout", {
//           state: {
//             isBuyNow: true,
//             product: { ...product, Quantity: 1 },
//           },
//         });
//       }, 100);
//     }
//   };

//   const renderAuthComponent = () => {
//     switch (authMode) {
//       case "login":
//         return (
//           <Login
//             onSuccess={handleLoginSuccess}
//             onCreateAccount={() => setAuthMode("signup")}
//             onForgotPassword={() => setAuthMode("forgot")}
//           />
//         );
//       case "signup":
//         return (
//           <Signup
//             onSuccess={() => {
//               loadUserFromStorage();
//               setAuthMode(null);
//             }}
//             onLoginClick={() => setAuthMode("login")}
//           />
//         );
//       default:
//         return null;
//     }
//   };

//   /* ================= UI EFFECTS ================= */
//   const addHoverEffect = (e) => {
//     e.currentTarget.style.transform = "translateY(-2px)";
//     e.currentTarget.style.boxShadow = "0 8px 18px rgba(0,0,0,0.25)";
//     e.currentTarget.style.transition = "all 0.25s ease";
//   };
//   const removeHoverEffect = (e) => {
//     e.currentTarget.style.transform = "translateY(0)";
//     e.currentTarget.style.boxShadow = "0 4px 10px rgba(0,0,0,0.15)";
//   };
//   const pressEffect = (e) => {
//     e.currentTarget.style.transform = "scale(0.96)";
//   };
//   const releaseEffect = (e) => {
//     e.currentTarget.style.transform = "translateY(-2px)";
//   };

//   const handlePincodeMouseEnter = () => {
//     if (selectedAddress && selectedPincode) {
//       setShowTooltip(true);
//     }
//   };

//   const handlePincodeMouseLeave = () => {
//     setShowTooltip(false);
//   };

//   // Navigation handlers
//   const handleProfileClick = () => {
//     navigate("/profile");
//     setShowDesktopDropdown(false);
//     setShowMobileDropdown(false);
//   };

//   const handleOrdersClick = () => {
//     navigate("/profile", { state: { activeTab: "orders" } });
//     setShowDesktopDropdown(false);
//     setShowMobileDropdown(false);
//   };

//   const handleLogoutClick = () => {
//     localStorage.removeItem("user");
//     localStorage.removeItem("token");
//     setUser(null);
//     setShowDesktopDropdown(false);
//     setShowMobileDropdown(false);
//     navigate("/");
//   };

//   return (
//     <>
//       <header className="header">
//         <div className="header-container">
//           {/* LOGO */}
//           <div
//             className="header-logo"
//             onClick={() => (window.location.href = "/")}
//             style={{ cursor: "pointer" }}
//           >
//             <img src={logo} alt="SaptaDhanya" />
//           </div>

//           {/* SEARCH - Desktop */}
//           <div className="header-search-wrapper desktop-search">
//             <div
//               className="hero-search"
//               onMouseEnter={addHoverEffect}
//               onMouseLeave={removeHoverEffect}
//               onMouseDown={pressEffect}
//               onMouseUp={releaseEffect}
//             >
//               <span className="search-icon"></span>
//               <input
//                 placeholder="What are you looking for.."
//                 value={searchQuery}
//                 onChange={(e) => setSearchQuery(e.target.value)}
//               />
//               <button className="search-btn">
//                 <FiSearch size={18} />
//               </button>
//             </div>
//           </div>

//           {/* RIGHT ICONS */}
//           <div className="header-icons">
//             {/* PINCODE WITH TOOLTIP */}
//             <div
//               className="pincode-wrapper"
//               onMouseEnter={handlePincodeMouseEnter}
//               onMouseLeave={handlePincodeMouseLeave}
//               style={{ position: "relative" }}
//             >
//               <button
//                 className="pincode-btn"
//                 onClick={() => setShowPincodeModal(true)}
//                 style={{ borderRadius: "6px" }}
//               >
//                 <MdLocationOn size={25} color="#1a73e8" />
//                 <span className="pincode-text">
//                   {selectedAddress ? getShortDisplay() : "Change Address"}
//                 </span>
//               </button>

//               {/* TOOLTIP */}
//               {showTooltip && selectedAddress && (
//                 <div className="pincode-tooltip">
//                   {getFullAddress()}
//                 </div>
//               )}
//             </div>

//             {/* WISHLIST */}
//             <div
//               className="wishlist"
//               onClick={() => navigate("/wishlist")}
//               onMouseEnter={addHoverEffect}
//               onMouseLeave={removeHoverEffect}
//               onMouseDown={pressEffect}
//               onMouseUp={releaseEffect}
//             >
//               ❤️
//             </div>

//             {/* CART */}
//             <div
//               className="cart"
//               onClick={() => navigate("/cart")}
//               onMouseEnter={addHoverEffect}
//               onMouseLeave={removeHoverEffect}
//               onMouseDown={pressEffect}
//               onMouseUp={releaseEffect}
//             >
//               🛒
//               <span className="cart-badge">{cartCount}</span>
//             </div>
//           </div>

//           {/* USER - Desktop */}
//           {!user ? (
//             <div
//               className="user desktop-user"
//               onClick={() => setAuthMode("login")}
//             >
//               👤
//             </div>
//           ) : (
//             <div className="user desktop-user has-user" ref={desktopDropdownRef} style={{ position: "relative" }}>
//               <div
//                 className="user-menu-trigger"
//                 onClick={(e) => {
//                   e.stopPropagation();
//                   setShowDesktopDropdown(!showDesktopDropdown);
//                   setShowMobileDropdown(false);
//                 }}
//               >
//                 <span className="user-name">
//                   <span>Hi, {user?.name?.split(" ")[0]}</span>
//                   <span className={`caret ${showDesktopDropdown ? "open" : ""}`}></span>
//                 </span>
//               </div>

//               {showDesktopDropdown && (
//                 <div className="user-dropdown">
//                   <div onClick={handleProfileClick}>My Profile</div>
//                   <div onClick={handleOrdersClick}>My Orders</div>
//                   <div onClick={handleLogoutClick} className="logout">Logout</div>
//                 </div>
//               )}
//             </div>
//           )}

//           {/* MOBILE SEARCH & PROFILE WRAPPER */}
//           <div className="search-profile-wrapper">
//             {/* Mobile Search */}
//             <div className="header-search-wrapper mobile-search">
//               <div
//                 className="hero-search"
//                 onMouseEnter={addHoverEffect}
//                 onMouseLeave={removeHoverEffect}
//                 onMouseDown={pressEffect}
//                 onMouseUp={releaseEffect}
//               >
//                 <span className="search-icon"></span>
//                 <input
//                   placeholder="What are you looking for.."
//                   value={searchQuery}
//                   onChange={(e) => setSearchQuery(e.target.value)}
//                 />
//                 <button className="search-btn">
//                   <FiSearch size={18} />
//                 </button>
//               </div>
//             </div>

//             {/* USER - Mobile */}
//             {!user ? (
//               <div
//                 className="user mobile-user"
//                 onClick={() => setAuthMode("login")}
//               >
//                 👤
//               </div>
//             ) : (
//               <div className="user mobile-user has-user" ref={mobileDropdownRef} style={{ position: "relative" }}>
//                 <div
//                   className="user-menu-trigger"
//                   onClick={(e) => {
//                     e.stopPropagation();
//                     setShowMobileDropdown(!showMobileDropdown);
//                     setShowDesktopDropdown(false);
//                   }}
//                 >
//                   <span className="user-name">
//                     <span>Hi, {user?.name?.split(" ")[0]}</span>
//                     <span className={`caret ${showMobileDropdown ? "open" : ""}`}></span>
//                   </span>
//                 </div>

//                 {showMobileDropdown && (
//                   <div className="user-dropdown">
//                     <div onClick={handleProfileClick}>My Profile</div>
//                     <div onClick={handleOrdersClick}>My Orders</div>
//                     <div onClick={handleLogoutClick} className="logout">Logout</div>
//                   </div>
//                 )}
//               </div>
//             )}
//           </div>
//         </div>

//         {/* PINCODE MODAL */}
//         {showPincodeModal && (
//           <Pincode
//             onClose={() => setShowPincodeModal(false)}
//             onSelect={handlePincodeSelect}
//           />
//         )}
//       </header>

//       {/* AUTH MODAL */}
//       {authMode && (
//         <div
//           id="auth-overlay"
//           onClick={handleOverlayClick}
//           style={{
//             position: "fixed",
//             top: 0,
//             left: 0,
//             width: "100%",
//             height: "100%",
//             backgroundColor: "rgba(0,0,0,0.7)",
//             display: "flex",
//             justifyContent: "center",
//             alignItems: "center",
//             zIndex: 3000,
//             backdropFilter: "blur(8px)",
//           }}
//         >
//           <div style={{ position: "relative" }}>
//             <button
//               onClick={() => setAuthMode(null)}
//               style={{
//                 position: "absolute",
//                 top: "-40px",
//                 right: "-10px",
//                 background: "none",
//                 border: "none",
//                 color: "#fff",
//                 fontSize: "28px",
//                 cursor: "pointer",
//               }}
//             >
//               ✕
//             </button>
//             {renderAuthComponent()}
//           </div>
//         </div>
//       )}
//     </>
//   );
// };

// export default Header;
import React, { useState, useEffect, useRef } from "react";
import "../../customer/styles/header.css"; //  STYLES
import logo from "../../images/logo.png";
import Pincode from "./Pincode";
import { MdLocationOn } from "react-icons/md";
import { FiSearch } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useCart } from "../../customer/context/CartContext";

/* AUTH COMPONENTS */
import Login from "./Login";
import Signup from "./Signup";

type HeaderProps = {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
};

const Header = ({ searchQuery, setSearchQuery }: HeaderProps) => {
  const navigate = useNavigate();
  const { cartItems = [], loading } = useCart(); // Added loading here
  const cartCount = cartItems.length;

  /* ================= USER ================= */
  const [user, setUser] = useState(null);
  
  // Separate state for desktop and mobile dropdowns
  const [showDesktopDropdown, setShowDesktopDropdown] = useState(false);
  const [showMobileDropdown, setShowMobileDropdown] = useState(false);
  
  // Separate refs for desktop and mobile
  const desktopDropdownRef = useRef<HTMLDivElement>(null);
  const mobileDropdownRef = useRef<HTMLDivElement>(null);

  // ================= PINCODE TOOLTIP =================
  const [showTooltip, setShowTooltip] = useState(false);

  // ================= BUY NOW PENDING ACTION =================
  const [pendingBuyNow, setPendingBuyNow] = useState(null);

  //  READ USER ONLY WHEN NEEDED (NO AUTO LOGIN)
  const loadUserFromStorage = () => {
    const stored = localStorage.getItem("user");
    setUser(stored ? JSON.parse(stored) : null);
  };

  useEffect(() => {
    loadUserFromStorage();
  }, []);

  // Handle outside click for desktop dropdown
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (desktopDropdownRef.current && !desktopDropdownRef.current.contains(e.target as Node)) {
        setShowDesktopDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Handle outside click for mobile dropdown
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (mobileDropdownRef.current && !mobileDropdownRef.current.contains(e.target as Node)) {
        setShowMobileDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  /* ================= LISTEN FOR OPEN LOGIN MODAL EVENT ================= */
  useEffect(() => {
    const handleOpenLoginModal = (event: CustomEvent) => {
      console.log("Open login modal event received:", event.detail);
      if (event.detail) {
        setPendingBuyNow(event.detail);
      }
      setAuthMode("login");
    };

    window.addEventListener('openLoginModal', handleOpenLoginModal as EventListener);
    return () => {
      window.removeEventListener('openLoginModal', handleOpenLoginModal as EventListener);
    };
  }, []);

  /* ================= PINCODE ================= */
  const [showPincodeModal, setShowPincodeModal] = useState(false);
  const [selectedPincode, setSelectedPincode] = useState(
    localStorage.getItem("pincode") || ""
  );
  const [selectedAddress, setSelectedAddress] = useState(
    localStorage.getItem("address") || ""
  );

  useEffect(() => {
    const pincode = localStorage.getItem("pincode");
    const address = localStorage.getItem("address");
    if (!pincode || !address) setShowPincodeModal(true);
  }, []);

  const handlePincodeSelect = (item) => {
    setSelectedPincode(item.Pincode);
    setSelectedAddress(item.Address);
    localStorage.setItem("pincode", item.Pincode);
    localStorage.setItem("address", item.Address);
    setShowPincodeModal(false);
  };

  const getShortDisplay = () => {
    if (!selectedAddress) return "Change Address";
    const parts = selectedAddress.split(',');
    if (parts.length >= 2) {
      return `${parts[0].trim()}, ${parts[1].trim()}`;
    } else if (parts.length === 1) {
      return parts[0].trim();
    }
    return selectedAddress;
  };

  const getFullAddress = () => {
    if (!selectedAddress || !selectedPincode) return "Please select an address";
    const fullPincode = selectedPincode.toString();
    if (selectedAddress.includes(fullPincode)) {
      return selectedAddress;
    }
    return `${selectedAddress}, ${fullPincode}`;
  };

  /* ================= AUTH ================= */
  const [authMode, setAuthMode] = useState(null);

  const handleOverlayClick = (e) => {
    if (e.target.id === "auth-overlay") setAuthMode(null);
  };

  const handleLoginSuccess = () => {
    loadUserFromStorage();
    setAuthMode(null);
    
    if (pendingBuyNow) {
      console.log("Processing pending buy now:", pendingBuyNow);
      const { product } = pendingBuyNow;
      setPendingBuyNow(null);
      setTimeout(() => {
        navigate("/Checkout", {
          state: {
            isBuyNow: true,
            product: { ...product, Quantity: 1 },
          },
        });
      }, 100);
    }
  };

  const renderAuthComponent = () => {
    switch (authMode) {
      case "login":
        return (
          <Login
            onSuccess={handleLoginSuccess}
            onCreateAccount={() => setAuthMode("signup")}
            onForgotPassword={() => setAuthMode("forgot")}
          />
        );
      case "signup":
        return (
          <Signup
            onSuccess={() => {
              loadUserFromStorage();
              setAuthMode(null);
            }}
            onLoginClick={() => setAuthMode("login")}
          />
        );
      default:
        return null;
    }
  };

  /* ================= UI EFFECTS ================= */
  const addHoverEffect = (e) => {
    e.currentTarget.style.transform = "translateY(-2px)";
    e.currentTarget.style.boxShadow = "0 8px 18px rgba(0,0,0,0.25)";
    e.currentTarget.style.transition = "all 0.25s ease";
  };
  const removeHoverEffect = (e) => {
    e.currentTarget.style.transform = "translateY(0)";
    e.currentTarget.style.boxShadow = "0 4px 10px rgba(0,0,0,0.15)";
  };
  const pressEffect = (e) => {
    e.currentTarget.style.transform = "scale(0.96)";
  };
  const releaseEffect = (e) => {
    e.currentTarget.style.transform = "translateY(-2px)";
  };

  const handlePincodeMouseEnter = () => {
    if (selectedAddress && selectedPincode) {
      setShowTooltip(true);
    }
  };

  const handlePincodeMouseLeave = () => {
    setShowTooltip(false);
  };

  // Navigation handlers
  const handleProfileClick = () => {
    navigate("/profile");
    setShowDesktopDropdown(false);
    setShowMobileDropdown(false);
  };

  const handleOrdersClick = () => {
    navigate("/profile", { state: { activeTab: "orders" } });
    setShowDesktopDropdown(false);
    setShowMobileDropdown(false);
  };

  const handleLogoutClick = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    setUser(null);
    setShowDesktopDropdown(false);
    setShowMobileDropdown(false);
    navigate("/");
  };

  return (
    <>
      <header className="header">
        <div className="header-container">
          {/* LOGO */}
          <div
            className="header-logo"
            onClick={() => (window.location.href = "/")}
            style={{ cursor: "pointer" }}
          >
            <img src={logo} alt="SaptaDhanya" />
          </div>

          {/* SEARCH - Desktop */}
          <div className="header-search-wrapper desktop-search">
            <div
              className="hero-search"
              onMouseEnter={addHoverEffect}
              onMouseLeave={removeHoverEffect}
              onMouseDown={pressEffect}
              onMouseUp={releaseEffect}
            >
              <span className="search-icon"></span>
              <input
                placeholder="What are you looking for.."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button className="search-btn">
                <FiSearch size={18} />
              </button>
            </div>
          </div>

          {/* RIGHT ICONS */}
          <div className="header-icons">
            {/* PINCODE WITH TOOLTIP */}
            <div
              className="pincode-wrapper"
              onMouseEnter={handlePincodeMouseEnter}
              onMouseLeave={handlePincodeMouseLeave}
              style={{ position: "relative" }}
            >
              <button
                className="pincode-btn"
                onClick={() => setShowPincodeModal(true)}
                style={{ borderRadius: "6px" }}
              >
                <MdLocationOn size={25} color="#1a73e8" />
                <span className="pincode-text">
                  {selectedAddress ? getShortDisplay() : "Change Address"}
                </span>
              </button>

              {/* TOOLTIP */}
              {showTooltip && selectedAddress && (
                <div className="pincode-tooltip">
                  {getFullAddress()}
                </div>
              )}
            </div>

            {/* WISHLIST */}
            <div
              className="wishlist"
              onClick={() => navigate("/wishlist")}
              onMouseEnter={addHoverEffect}
              onMouseLeave={removeHoverEffect}
              onMouseDown={pressEffect}
              onMouseUp={releaseEffect}
            >
              ❤️
            </div>

            {/* CART */}
            <div
              className="cart"
              onClick={() => navigate("/cart")}
              onMouseEnter={addHoverEffect}
              onMouseLeave={removeHoverEffect}
              onMouseDown={pressEffect}
              onMouseUp={releaseEffect}
            >
              🛒
              <span className="cart-badge">{cartCount}</span>
            </div>
          </div>

          {/* USER - Desktop */}
          {!user ? (
            <div
              className="user desktop-user"
              onClick={() => setAuthMode("login")}
            >
              👤
            </div>
          ) : (
            <div className="user desktop-user has-user" ref={desktopDropdownRef} style={{ position: "relative" }}>
              <div
                className="user-menu-trigger"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDesktopDropdown(!showDesktopDropdown);
                  setShowMobileDropdown(false);
                }}
              >
                <span className="user-name">
                  <span>Hi, {user?.name?.split(" ")[0]}</span>
                  <span className={`caret ${showDesktopDropdown ? "open" : ""}`}></span>
                </span>
              </div>

              {showDesktopDropdown && (
                <div className="user-dropdown">
                  <div onClick={handleProfileClick}>My Profile</div>
                  <div onClick={handleOrdersClick}>My Orders</div>
                  <div onClick={handleLogoutClick} className="logout">Logout</div>
                </div>
              )}
            </div>
          )}

          {/* MOBILE SEARCH & PROFILE WRAPPER */}
          <div className="search-profile-wrapper">
            {/* Mobile Search */}
            <div className="header-search-wrapper mobile-search">
              <div
                className="hero-search"
                onMouseEnter={addHoverEffect}
                onMouseLeave={removeHoverEffect}
                onMouseDown={pressEffect}
                onMouseUp={releaseEffect}
              >
                <span className="search-icon"></span>
                <input
                  placeholder="What are you looking for.."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button className="search-btn">
                  <FiSearch size={18} />
                </button>
              </div>
            </div>

            {/* USER - Mobile */}
            {!user ? (
              <div
                className="user mobile-user"
                onClick={() => setAuthMode("login")}
              >
                👤
              </div>
            ) : (
              <div className="user mobile-user has-user" ref={mobileDropdownRef} style={{ position: "relative" }}>
                <div
                  className="user-menu-trigger"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMobileDropdown(!showMobileDropdown);
                    setShowDesktopDropdown(false);
                  }}
                >
                  <span className="user-name">
                    <span>Hi, {user?.name?.split(" ")[0]}</span>
                    <span className={`caret ${showMobileDropdown ? "open" : ""}`}></span>
                  </span>
                </div>

                {showMobileDropdown && (
                  <div className="user-dropdown">
                    <div onClick={handleProfileClick}>My Profile</div>
                    <div onClick={handleOrdersClick}>My Orders</div>
                    <div onClick={handleLogoutClick} className="logout">Logout</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* PINCODE MODAL */}
        {showPincodeModal && (
          <Pincode
            onClose={() => setShowPincodeModal(false)}
            onSelect={handlePincodeSelect}
          />
        )}
      </header>

      {/* AUTH MODAL */}
      {authMode && (
        <div
          id="auth-overlay"
          onClick={handleOverlayClick}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0,0,0,0.7)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 3000,
            backdropFilter: "blur(8px)",
          }}
        >
          <div style={{ position: "relative" }}>
            <button
              onClick={() => setAuthMode(null)}
              style={{
                position: "absolute",
                top: "-40px",
                right: "-10px",
                background: "none",
                border: "none",
                color: "#fff",
                fontSize: "28px",
                cursor: "pointer",
              }}
            >
              ✕
            </button>
            {renderAuthComponent()}
          </div>
        </div>
      )}
    </>
  );
};

export default Header;