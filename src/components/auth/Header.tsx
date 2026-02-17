import React, { useState, useEffect, useRef } from "react";
import "../../customer/styles/header.css"; //  STYLES
import logo from "../../images/logo.png";
import Pincode from "./Pincode";
import { MdLocationOn } from "react-icons/md";
import { FiSearch } from "react-icons/fi"; // Added search icon import
import { useNavigate } from "react-router-dom";
import { useCart } from "../../customer/context/CartContext";

/* AUTH COMPONENTS */
import Login from "./Login";
import Signup from "./Signup";
// import ForgotPassword from "./ForgotPassword";

type HeaderProps = {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
};

const Header = ({ searchQuery, setSearchQuery }: HeaderProps) => {
  const navigate = useNavigate();
  const { cartItems = [] } = useCart();
  const cartCount = cartItems.length;

  /* ================= USER ================= */
  const [user, setUser] = useState(null);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const dropdownRef = useRef(null);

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

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  /* ================= LISTEN FOR OPEN LOGIN MODAL EVENT ================= */
  useEffect(() => {
    const handleOpenLoginModal = (event: CustomEvent) => {
      console.log("Open login modal event received:", event.detail);
      // Store the product data for after login
      if (event.detail) {
        setPendingBuyNow(event.detail);
      }
      // Open login modal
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

  // Get short display - "N-2 , CIDCO" (first two parts)
  const getShortDisplay = () => {
    if (!selectedAddress) return "Change Address";

    // Address format: "N-2 , CIDCO, Chh. Sambhajinagar, Maharashtra"
    // We want to show: "N-2 , CIDCO"

    const parts = selectedAddress.split(',');
    if (parts.length >= 2) {
      // Return first two parts: "N-2 , CIDCO"
      return `${parts[0].trim()}, ${parts[1].trim()}`;
    } else if (parts.length === 1) {
      return parts[0].trim();
    }
    return selectedAddress;
  };

  // Get full address for tooltip - UPDATED TO SHOW FULL PINCODE
  const getFullAddress = () => {
    if (!selectedAddress || !selectedPincode) return "Please select an address";

    // Make sure pincode is displayed in full (6 digits)
    const fullPincode = selectedPincode.toString();
    // Ensure address doesn't already have pincode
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

  /* ================= HANDLE LOGIN SUCCESS ================= */
  const handleLoginSuccess = () => {
    loadUserFromStorage();
    setAuthMode(null);
    
    // Check if there's a pending buy now action
    if (pendingBuyNow) {
      console.log("Processing pending buy now:", pendingBuyNow);
      const { product } = pendingBuyNow;
      
      // Clear the pending action
      setPendingBuyNow(null);
      
      // Navigate to checkout with the product
      setTimeout(() => {
        navigate("/Checkout", {
          state: {
            isBuyNow: true,
            product: { ...product, Quantity: 1 },
          },
        });
      }, 100); // Small delay to ensure modal closes properly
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
      case "forgot":
        return (
          <></>
          // <ForgotPassword
          //   onBackToLogin={() => setAuthMode("login")}
          // />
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

  // Tooltip handlers
  const handlePincodeMouseEnter = () => {
    if (selectedAddress && selectedPincode) {
      setShowTooltip(true);
    }
  };

  const handlePincodeMouseLeave = () => {
    setShowTooltip(false);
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

          {/* SEARCH */}
          <div className="header-search-wrapper">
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
          <div className="header-icons" style={{ display: "flex", gap: "15px" }}>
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

              {/* TOOLTIP - Shows full address with complete pincode */}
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
              style={{ cursor: "pointer", padding: "4px 6px", borderRadius: "6px" }}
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
              style={{ cursor: "pointer", padding: "4px 6px", borderRadius: "6px" }}
              onMouseEnter={addHoverEffect}
              onMouseLeave={removeHoverEffect}
              onMouseDown={pressEffect}
              onMouseUp={releaseEffect}
            >
              🛒
              <span className="cart-badge">{cartCount}</span>
            </div>

            {/* USER */}
            {!user ? (
              <div
                className="user"
                onClick={() => setAuthMode("login")}
                style={{ cursor: "pointer", padding: "4px 6px", borderRadius: "6px" }}
              >
                👤
              </div>
            ) : (
              <div ref={dropdownRef} style={{ position: "relative" }}>
                <div
                  className="user-menu-trigger"
                  onClick={() => setShowUserDropdown((p) => !p)}
                >
                  <span className="user-name">
                    Hi, {user?.name?.split(" ")[0]}
                  </span>
                  <span className={`caret ${showUserDropdown ? "open" : ""}`}></span>
                </div>

                {showUserDropdown && (
                  <div className="user-dropdown">
                    <div onClick={() => navigate("/profile")}>My Profile</div>
                    <div onClick={() => {
                      navigate("/profile", { state: { activeTab: "orders" } });
                      setShowUserDropdown(false);
                    }}>
                      My Orders
                    </div>
                    <div
                      onClick={() => {
                        localStorage.removeItem("user");
                        localStorage.removeItem("token");
                        setUser(null);
                        setShowUserDropdown(false);
                        navigate("/");
                      }}
                      className="logout"
                    >
                      Logout
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* PINCODE MODAL */}
          {showPincodeModal && (
            <Pincode
              onClose={() => setShowPincodeModal(false)}
              onSelect={handlePincodeSelect}
            />
          )}
        </div>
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