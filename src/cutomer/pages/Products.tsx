
import React, { useEffect, useState, useMemo } from "react";
import "../styles/categories.css";
import { API_BASE_URL_Image, httpGet } from "../../services/http.service";
import Pincode from "../../components/auth/Pincode";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";
import { useNavigate } from "react-router-dom";
import PopularProducts from "./PopularProducts";
import { ProductsProps } from "../types/products";

// Global event system for sharing sort option
const sortEventHandlers = new Set<(option: string) => void>();

function triggerSortChange(option: string) {
  sortEventHandlers.forEach((handler) => handler(option));
}



const Products: React.FC<ProductsProps> = ({
  searchQuery = "",
  showCategoriesOnly = false,
  onCategoryClick,
  activeCategory,
}) => {
  const [categories, setCategories] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [showPincodeModal, setShowPincodeModal] = useState(false);
  const [showPopularOnly, setShowPopularOnly] = useState(false);

  // Initialize with localStorage value
  const [sortOption, setSortOption] = useState(() => {
    return localStorage.getItem("productSortOption") || "default";
  });

  const pincodeId = localStorage.getItem("pincodeId");
  const { toggleWishlist, isWishlisted } = useWishlist();
  const { cartItems, addToCart } = useCart();
  const navigate = useNavigate();

  /* ================= SETUP SORT EVENT LISTENER ================= */
  useEffect(() => {
    console.log("Setting up sort event listener in Products component", sortOption);
    const handleGlobalSortChange = (newOption) => {
      if (newOption !== sortOption) {
        setSortOption(newOption);
        localStorage.setItem("productSortOption", newOption);
      }
    };

    sortEventHandlers.add(handleGlobalSortChange);

    return () => {
      sortEventHandlers.delete(handleGlobalSortChange);
    };
  }, [sortOption]);

  /* ================= FETCH CATEGORIES ================= */
  useEffect(() => {
    httpGet(`/categories/getCategoryWithProducts/${pincodeId}`).then((res) => {
      const fetchedCats = res.data.data || [];
      setCategories([{ CategoryID: "popular", CategoryName: "Popular" }, ...fetchedCats]);
    });
  }, []);

  /* ================= FETCH PRODUCTS ================= */
  const loadAllProducts = async () => {
    const res = await httpGet(`/products/getProductsByPincodeId/${pincodeId}`);
    setAllProducts(res.data.data || []);
  };

  const loadCategoryProducts = async (categoryId) => {
    let res;
    if (categoryId === "popular") {    
      setAllProducts([]); // Clear regular products
      setShowPopularOnly(true);
      return;
    } else {
      setShowPopularOnly(false);
      res = await httpGet(`/products/getProductsByCategory/${categoryId}/${pincodeId}`);
    }
    console.log("Products for category", categoryId, res.data.data);
    setAllProducts(res.data.data || []);
  };

  useEffect(() => {
    if (!pincodeId) setShowPincodeModal(true);
    else loadAllProducts();
  }, [pincodeId]);

  // Load products when activeCategory changes
  useEffect(() => {
    if (activeCategory === "all") {
      setShowPopularOnly(false);
      loadAllProducts();
    } else if (activeCategory) {
      loadCategoryProducts(activeCategory);
    }
  }, [activeCategory]);

  /* ================= SORTING & FILTERING LOGIC ================= */
  const displayProducts = useMemo(() => {

    console.log("showCategoriesOnly111111111111111111111", showCategoriesOnly, showPopularOnly, "and searchQuery", searchQuery);
    if (showCategoriesOnly || showPopularOnly) {
      // Navbar doesn't need to sort products
      return [];
    }

    // First filter by search query
    let filtered = allProducts.filter((p) =>
      p.ProductName?.toLowerCase().includes(searchQuery.toLowerCase()),
    );

    // Apply sorting based on sortOption
    let sorted = [...filtered];

    switch (sortOption) {
      case "lowToHigh":
        sorted.sort((a, b) => {
          const priceA = parseFloat(a.CalculatedAmount) || 0;
          const priceB = parseFloat(b.CalculatedAmount) || 0;
          return priceA - priceB;
        });
        break;

      case "highToLow":
        sorted.sort((a, b) => {
          const priceA = parseFloat(a.CalculatedAmount) || 0;
          const priceB = parseFloat(b.CalculatedAmount) || 0;
          return priceB - priceA;
        });
        break;

      case "aToZ":
        sorted.sort((a, b) => {
          const nameA = (a.ProductName || "").toLowerCase();
          const nameB = (b.ProductName || "").toLowerCase();
          return nameA.localeCompare(nameB);
        });
        break;

      default:
        // No sorting for "default" option
        break;
    }

    return sorted;
  }, [allProducts, searchQuery, sortOption, showCategoriesOnly, showPopularOnly]);

  /* ================= HANDLE SORT CHANGE ================= */
  const handleSortChange = (option) => {
    // Update localStorage
    localStorage.setItem("productSortOption", option);

    // Update local state
    setSortOption(option);

    // Trigger global event for other instances
    triggerSortChange(option);
  };

  const isInCart = (id) => cartItems.some((i) => i.StoreProductID === id);

  /* ================= RENDER ONLY CATEGORIES NAVBAR ================= */
  if (showCategoriesOnly) {
    return (
      <div className="sticky-categories-wrapper">
        <nav className="category-navbar">
          <div className="category-nav-container">
            <div className="category-list-scroll">
              <div
                className={`nav-item ${activeCategory === "all" ? "active" : ""}`}
                onClick={() => onCategoryClick("all")}
              >
                <span>All</span>
              </div>

              {categories.map((cat) => (
                <div
                  key={cat.CategoryID}
                  className={`nav-item ${activeCategory === cat.CategoryID ? "active" : ""
                    }`}
                  onClick={() => onCategoryClick(cat.CategoryID)}
                >
                  <span>{cat.CategoryName}</span>
                </div>
              ))}
            </div>

            {/* SORT FILTER SECTION */}
            <div className="sort-filter-wrapper">
              <div className="sort-container">
                <span className="sort-icon">⇅</span>
                <select
                  className="sort-select"
                  value={sortOption}
                  onChange={(e) => handleSortChange(e.target.value)}
                >
                  <option value="default">Sort By</option>
                  <option value="lowToHigh">Price: Low to High</option>
                  <option value="highToLow">Price: High to Low</option>
                  <option value="aToZ">Name: A to Z</option>
                </select>
              </div>
            </div>
          </div>
        </nav>
      </div>
    );
  }

  /* ================= RENDER FULL PRODUCTS COMPONENT ================= */
  return (
    <div className="page-layout">
      {/* ================= PRODUCTS GRID ================= */}
      <main className="products-area">
        {/* DYNAMIC CATEGORY TITLE */}
        {!showPopularOnly && (
          <div className="category-header-title">
            <h2>
              {activeCategory === "all" || !activeCategory
                ? "All Products"
                : categories.find(
                  (c) => String(c.CategoryID) === String(activeCategory),
                )?.CategoryName || "Products"}
            </h2>
          </div>
        )}

        {/* PINCODE WARNING */}
        {!pincodeId && (
          <div className="pincode-warning">
            Please select your pincode to view products.
          </div>
        )}

        {/* SEARCH TITLE */}
        {searchQuery.trim() !== "" && (
          <div className="search-title">Search results for "{searchQuery}"</div>
        )}

        {/* SHOW POPULAR PRODUCTS ONLY WHEN POPULAR CATEGORY IS SELECTED */}
        {showPopularOnly ? (
          <PopularProducts />
        ) : (
          <>
            {/* REGULAR PRODUCTS GRID - First 8 products only */}
            {displayProducts.length > 0 ? (
              <>
                <div className="products-grid">
                  {displayProducts.slice(0, 8).map((product) => (
                    <div
                      className="product-card"
                      key={product.StoreProductID}
                      onClick={() =>
                        navigate("/product-details", {
                          state: {
                            productName: product.ProductName,
                            productId: product.StoreProductID, // (recommended extra)
                          },
                        })
                      }

                    >
                      <button
                        className="wishlist-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWishlist(product);
                        }}
                      >
                        {isWishlisted(product.StoreProductID) ? "❤️" : "♡"}
                      </button>

                      {/* ADD DISCOUNT BADGE HERE - TOP LEFT CORNER */}
                      {product.Rate !== product.CalculatedAmount && (
                        <div className="product-discount-badge">
                          {Math.round(
                            ((product.Rate - product.CalculatedAmount) /
                              product.Rate) *
                            100,
                          )}
                          % OFF
                        </div>
                      )}

                      <div className="product-img">
                        <img
                          src={
                            product.ProfileUrl
                              ? API_BASE_URL_Image + product.ProfileUrl
                              : "/products/default.png"
                          }
                          alt={product.ProductName}
                        />
                      </div>

                      <div className="product-info">
                        <h4 className="product-name">{product.ProductName}</h4>

                        {/* WEIGHT/UNIT FIELD - ADDED */}
                        <span className="product-unit">
                          ({product.Quantity} {product.Unit})
                        </span>

                        <div className="price-row">
                          <span className="offer-price">
                            ₹{product.CalculatedAmount}
                          </span>
                          {product.Rate !== product.CalculatedAmount && (
                            <span className="original-price">₹{product.Rate}</span>
                          )}
                        </div>

                        {/* <div className="product-actions">
                          {isInCart(product.StoreProductID) ? (
                            <button
                              className="add-cart-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate("/cart");
                              }}
                            >
                              Go to Cart
                            </button>
                          ) : (
                            <button
                              className="add-cart-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                addToCart(product);
                              }}
                            >
                              Add to Cart
                            </button>
                          )}

                          <button
                            className="buy-now-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate("/Checkout", {
                                state: {
                                  isBuyNow: true,
                                  product: { ...product, Quantity: 1 },
                                },
                              });
                            }}
                          >
                            Buy Now
                          </button>
                        </div> */}
                      </div>
                    </div>
                  ))}
                </div>

                {/* POPULAR PRODUCTS SECTION - Show only when not searching and on "All Products" */}
                {searchQuery.trim() === "" && activeCategory === "all" && (
                  <PopularProducts />
                )}

                {/* REMAINING PRODUCTS AFTER POPULAR SECTION */}
                {displayProducts.length > 8 && (
                  <>
                    <div className="category-header-title" style={{ marginTop: '40px' }}>
                      <h2>More Products</h2>
                    </div>
                    <div className="products-grid">
                      {displayProducts.slice(8).map((product) => (
                        <div
                          className="product-card"
                          key={product.StoreProductID}
                          onClick={() =>
                            navigate(
                              `/productdetail/${encodeURIComponent(product.ProductName)}`,
                            )
                          }
                        >
                          <button
                            className="wishlist-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleWishlist(product);
                            }}
                          >
                            {isWishlisted(product.StoreProductID) ? "❤️" : "♡"}
                          </button>

                          {/* ADD DISCOUNT BADGE HERE - TOP LEFT CORNER */}
                          {product.Rate !== product.CalculatedAmount && (
                            <div className="product-discount-badge">
                              {Math.round(
                                ((product.Rate - product.CalculatedAmount) /
                                  product.Rate) *
                                100,
                              )}
                              % OFF
                            </div>
                          )}

                          <div className="product-img">
                            <img
                              src={
                                product.ProfileUrl
                                  ? API_BASE_URL_Image + product.ProfileUrl
                                  : "/products/default.png"
                              }
                              alt={product.ProductName}
                            />
                          </div>

                          <div className="product-info">
                            <h4 className="product-name">{product.ProductName}</h4>

                            {/* WEIGHT/UNIT FIELD - ADDED */}
                            <span className="product-unit">
                              ({product.Quantity} {product.Unit})
                            </span>

                            <div className="price-row">
                              <span className="offer-price">
                                ₹{product.CalculatedAmount}
                              </span>
                              {product.Rate !== product.CalculatedAmount && (
                                <span className="original-price">₹{product.Rate}</span>
                              )}
                            </div>

                            <div className="product-actions">
                              {isInCart(product.StoreProductID) ? (
                                <button
                                  className="add-cart-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate("/cart");
                                  }}
                                >
                                  Go to Cart
                                </button>
                              ) : (
                                <button
                                  className="add-cart-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    addToCart(product);
                                  }}
                                >
                                  Add to Cart
                                </button>
                              )}

                              <button
                                className="buy-now-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate("/Checkout", {
                                    state: {
                                      isBuyNow: true,
                                      product: { ...product, Quantity: 1 },
                                    },
                                  });
                                }}
                              >
                                Buy Now
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="no-results">
                <h3>No products found</h3>
                <p>Try adjusting your search or filter</p>
              </div>
            )}
          </>
        )}
      </main>

      {showPincodeModal && (
        <Pincode
          onClose={() => setShowPincodeModal(false)}
          onSelect={() => setShowPincodeModal(false)}
        />
      )}
    </div>
  );
};

export default Products;