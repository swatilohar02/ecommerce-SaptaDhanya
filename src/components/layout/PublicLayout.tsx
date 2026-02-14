
import React, { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Hero from "../auth/Hero";
import Pincode from "../auth/Pincode";
import Products from "../../customer/pages/Products";
import Header from "../auth/Header";

const PublicLayout: React.FC = () => {
  const location = useLocation();

  const [showPincode, setShowPincode] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | number>("all");
  
  // State for search query
  const [searchQuery, setSearchQuery] = useState("");

  /* 🔐 Show pincode popup ONLY if not selected */
  useEffect(() => {
    const pincodeId = localStorage.getItem("pincodeId");
    if (!pincodeId) {
      setShowPincode(true);
    }
  }, []);

  const handlePincodeSelect = () => {
    setShowPincode(false);
    window.dispatchEvent(new Event("pincodeChanged"));
  };

  /* ✅ Homepage check */
  const isHomePage = location.pathname === "/";

  return (
    <>
      {showPincode && (
        <Pincode
          onSelect={handlePincodeSelect}
          onClose={() => setShowPincode(false)}
        />
      )}

      {/* Header with search functionality */}
      <Header searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

      {/* Show only on HOME */}
      {isHomePage && (
        <>
          {/* Categories navbar - always visible */}
          <Products
            showCategoriesOnly={true}
            activeCategory={activeCategory}
            onCategoryClick={setActiveCategory}
            searchQuery={searchQuery}
          />

          {/* Hero section - HIDDEN when searching */}
          {searchQuery.trim() === "" && <Hero />}

          {/* Product grid - always visible, filters based on search */}
          <Products
            showCategoriesOnly={false}
            activeCategory={activeCategory}
            onCategoryClick={setActiveCategory}
            searchQuery={searchQuery}
          />
        </>
      )}

      {/* Other pages render here */}
      <Outlet />
    </>
  );
};

export default PublicLayout;