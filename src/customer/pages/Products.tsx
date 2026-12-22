import React, {
    useEffect,
    useState,
    useMemo,
    useRef,
    useCallback,
  } from "react";
  import "../styles/categories.css";
  import { API_BASE_URL_Image, httpGet } from "../../services/http.service";
  import Pincode from "../../components/auth/Pincode";
  import { useWishlist } from "../context/WishlistContext";
  import { useCart } from "../context/CartContext";
  import { useNavigate } from "react-router-dom";
  import PopularProducts from "./PopularProducts";
  import { ProductsProps } from "../types/products";
  import { toast } from "react-toastify";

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
    const [categories, setCategories] = useState<any[]>([]);
    const [allProducts, setAllProducts] = useState<any[]>([]);
    const [showPincodeModal, setShowPincodeModal] = useState(false);
    const [showPopularOnly, setShowPopularOnly] = useState(false);
    const [hoveredCategory, setHoveredCategory] = useState<
      string | number | null
    >(null);
    const [categoryProducts, setCategoryProducts] = useState<
      Record<string | number, any[]>
    >({});
    const [loadingCategories, setLoadingCategories] = useState<
      Record<string | number, boolean>
    >({});
    const [mobileDropdownOpen, setMobileDropdownOpen] = useState<string | number | null>(null);

    // State to track if popular products exist
    const [hasPopularProducts, setHasPopularProducts] = useState<boolean>(false);

    // Infinite scroll states
    const [displayedProducts, setDisplayedProducts] = useState<any[]>([]);
    const [productsPerPage, setProductsPerPage] = useState(12);
    const [currentPage, setCurrentPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);

    // Initialize with localStorage value
    const [sortOption, setSortOption] = useState(() => {
      return localStorage.getItem("productSortOption") || "default";
    });

    const pincodeId = localStorage.getItem("pincodeId");
    const { toggleWishlist, isWishlisted } = useWishlist();
    const { cartItems, addToCart } = useCart();
    const navigate = useNavigate();
    const dropdownTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const observerRef = useRef<IntersectionObserver | null>(null);
    const loadMoreRef = useRef<HTMLDivElement>(null);

    // WRAPPER FUNCTION FOR WISHLIST WITH TOAST
    const handleWishlistToggle = (product: any, e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      console.log("Wishlist toggle clicked for:", product);
      toggleWishlist(product);
    };

    // WRAPPER FUNCTION FOR ADD TO CART WITH TOAST
    const handleAddToCart = (product: any, e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      console.log("Add to cart clicked for:", product);
      addToCart(product);
    };

    /* ================= SETUP SORT EVENT LISTENER ================= */
    useEffect(() => {
      console.log("Products component mounted");
      const handleGlobalSortChange = (newOption: string) => {
        if (newOption !== sortOption) {
          setSortOption(newOption);
          localStorage.setItem("productSortOption", newOption);
        }
      };

      sortEventHandlers.add(handleGlobalSortChange);

      return () => {
        sortEventHandlers.delete(handleGlobalSortChange);
      };
    }, [sortOption, showCategoriesOnly]);

    /* ================= READ SORT OPTION FROM STORAGE ================= */
    useEffect(() => {
      if (!showCategoriesOnly) {
        const savedSort = localStorage.getItem("productSortOption");
        if (savedSort && savedSort !== sortOption) {
          setSortOption(savedSort);
        }
      }
    }, [showCategoriesOnly]);

    /* ================= FETCH CATEGORIES ================= */
    useEffect(() => {
      if (!pincodeId) return;

      httpGet(`/categories/getCategoryWithProducts/${pincodeId}`).then(
        (res: any) => {
          const fetchedCats = res.data.data || [];

          checkPopularProducts().then((hasPopular) => {
            const categoriesToSet = fetchedCats;

            if (hasPopular) {
              categoriesToSet.unshift({
                CategoryID: "popular",
                CategoryName: "Popular",
              });
            }

            setCategories(categoriesToSet);
            setHasPopularProducts(hasPopular);
          });
        },
      );
    }, [pincodeId]);

    /* ================= CHECK IF POPULAR PRODUCTS EXIST ================= */
    const checkPopularProducts = async (): Promise<boolean> => {
      if (!pincodeId) return false;

      try {
        const endDate = new Date().toISOString().split("T")[0];
        const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0];

        const res = await httpGet(
          `/products/getpopularproducts?pincodeID=${pincodeId}&startDate=${startDate}&endDate=${endDate}`,
        );
        const popularProducts = res.data?.data || res.data || [];

        return popularProducts.length > 0;
      } catch (error) {
        console.log("Failed to check popular products:", error);
        return false;
      }
    };

    /* ================= FETCH PRODUCTS ================= */
    const loadAllProducts = async () => {
      try {
        const categoriesRes = await httpGet(
          `/categories/getCategoryWithProducts/${pincodeId}`,
        );
        const categoriesList = categoriesRes.data.data || [];

        if (categoriesList.length === 0) {
          setAllProducts([]);
          setDisplayedProducts([]);
          setHasMore(false);
          return;
        }

        const promises = categoriesList.map((cat: any) =>
          httpGet(
            `/products/getProductsByCategory/${cat.CategoryID}/${pincodeId}`,
          )
            .then((res) => res.data.data || [])
            .catch(() => []),
        );

        const results = await Promise.all(promises);
        const allProductsList = results
          .flat()
          .filter(
            (product, index, self) =>
              index ===
              self.findIndex((p) => p.StoreProductID === product.StoreProductID),
          );

        setAllProducts(allProductsList);
        setHasMore(allProductsList.length > 0);

        setCurrentPage(1);
        setDisplayedProducts(allProductsList.slice(0, productsPerPage));
        setHasMore(allProductsList.length > productsPerPage);
      } catch (error) {
        console.error("Failed to load all products:", error);
        setAllProducts([]);
        setDisplayedProducts([]);
        setHasMore(false);
      }
    };

    const loadCategoryProducts = async (categoryId: string | number) => {
      if (categoryId === "popular") {
        setAllProducts([]);
        setDisplayedProducts([]);
        setShowPopularOnly(true);
        setHasMore(false);
        return;
      } else {
        setShowPopularOnly(false);
        try {
          const res = await httpGet(
            `/products/getProductsByCategory/${categoryId}/${pincodeId}`,
          );
          const products = res.data.data || [];
          setAllProducts(products);
          setHasMore(products.length > 0);

          setCurrentPage(1);
          setDisplayedProducts(products.slice(0, productsPerPage));
          setHasMore(products.length > productsPerPage);
        } catch (error) {
          setAllProducts([]);
          setDisplayedProducts([]);
          setHasMore(false);
        }
      }
    };

    useEffect(() => {
      if (showCategoriesOnly) {
        return;
      }

      if (!pincodeId) {
        setShowPincodeModal(true);
      } else {
        loadAllProducts();
      }
    }, [pincodeId, showCategoriesOnly]);

    useEffect(() => {
      if (showCategoriesOnly) {
        return;
      }

      if (activeCategory === "all") {
        setShowPopularOnly(false);
        loadAllProducts();
      } else if (activeCategory) {
        loadCategoryProducts(activeCategory);
      }
    }, [activeCategory, showCategoriesOnly]);

    /* ================= INFINITE SCROLL LOGIC ================= */
    const loadMoreProducts = useCallback(() => {
      if (loadingMore || !hasMore) return;

      setLoadingMore(true);

      setTimeout(() => {
        const nextPage = currentPage + 1;
        const startIndex = currentPage * productsPerPage;
        const endIndex = nextPage * productsPerPage;

        const moreProducts = allProducts.slice(startIndex, endIndex);

        if (moreProducts.length > 0) {
          setDisplayedProducts((prev) => [...prev, ...moreProducts]);
          setCurrentPage(nextPage);
          setHasMore(endIndex < allProducts.length);
        } else {
          setHasMore(false);
        }

        setLoadingMore(false);
      }, 500);
    }, [currentPage, productsPerPage, allProducts, loadingMore, hasMore]);

    useEffect(() => {
      if (showCategoriesOnly || !hasMore || loadingMore) return;

      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting && hasMore && !loadingMore) {
            loadMoreProducts();
          }
        },
        { threshold: 0.5 },
      );

      if (loadMoreRef.current) {
        observer.observe(loadMoreRef.current);
      }

      observerRef.current = observer;

      return () => {
        if (observerRef.current) {
          observerRef.current.disconnect();
        }
      };
    }, [hasMore, loadingMore, loadMoreProducts, showCategoriesOnly]);

    /* ================= HOVER DROPDOWN LOGIC (DESKTOP) ================= */
    const handleCategoryHover = async (
      categoryId: string | number,
      categoryName: string,
    ) => {
      // Only handle hover on desktop
      if (window.innerWidth <= 768) return;
      
      if (dropdownTimeoutRef.current) {
        clearTimeout(dropdownTimeoutRef.current);
      }

      if (categoryProducts[categoryId]) {
        setHoveredCategory(categoryId);
        return;
      }

      setLoadingCategories((prev) => ({
        ...prev,
        [categoryId]: true,
      }));

      try {
        let products = [];

        if (categoryId === "popular") {
          try {
            const endDate = new Date().toISOString().split("T")[0];
            const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
              .toISOString()
              .split("T")[0];

            const res = await httpGet(
              `/products/getpopularproducts?pincodeID=${pincodeId}&startDate=${startDate}&endDate=${endDate}`,
            );
            products = res.data?.data || res.data || [];
          } catch (error) {
            console.log("Popular products API failed");
            products = [];
          }
        } else if (categoryId !== "all") {
          const res = await httpGet(
            `/products/getProductsByCategory/${categoryId}/${pincodeId}`,
          );
          products = res.data.data || [];
        }

        setCategoryProducts((prev) => ({
          ...prev,
          [categoryId]: products.slice(0, 10),
        }));

        setHoveredCategory(categoryId);
      } catch (error) {
        setCategoryProducts((prev) => ({
          ...prev,
          [categoryId]: [],
        }));
        setHoveredCategory(categoryId);
      } finally {
        setLoadingCategories((prev) => ({
          ...prev,
          [categoryId]: false,
        }));
      }
    };

    const handleCategoryLeave = () => {
      if (dropdownTimeoutRef.current) {
        clearTimeout(dropdownTimeoutRef.current);
      }
      dropdownTimeoutRef.current = setTimeout(() => {
        setHoveredCategory(null);
      }, 200);
    };

    const handleDropdownEnter = () => {
      if (dropdownTimeoutRef.current) {
        clearTimeout(dropdownTimeoutRef.current);
      }
    };

    const handleDropdownLeave = () => {
      if (dropdownTimeoutRef.current) {
        clearTimeout(dropdownTimeoutRef.current);
      }
      dropdownTimeoutRef.current = setTimeout(() => {
        setHoveredCategory(null);
      }, 200);
    };

    /* ================= MOBILE DROPDOWN TOGGLE ================= */
    const toggleMobileDropdown = async (categoryId: string | number, e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      
      if (mobileDropdownOpen === categoryId) {
        setMobileDropdownOpen(null);
        return;
      }
      
      setMobileDropdownOpen(null);
      
      if (!categoryProducts[categoryId]) {
        setLoadingCategories((prev) => ({
          ...prev,
          [categoryId]: true,
        }));

        try {
          let products = [];

          if (categoryId === "popular") {
            try {
              const endDate = new Date().toISOString().split("T")[0];
              const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
                .toISOString()
                .split("T")[0];

              const res = await httpGet(
                `/products/getpopularproducts?pincodeID=${pincodeId}&startDate=${startDate}&endDate=${endDate}`,
              );
              products = res.data?.data || res.data || [];
            } catch (error) {
              console.log("Popular products API failed");
              products = [];
            }
          } else if (categoryId !== "all") {
            const res = await httpGet(
              `/products/getProductsByCategory/${categoryId}/${pincodeId}`,
            );
            products = res.data.data || [];
          }

          setCategoryProducts((prev) => ({
            ...prev,
            [categoryId]: products.slice(0, 10),
          }));
        } catch (error) {
          setCategoryProducts((prev) => ({
            ...prev,
            [categoryId]: [],
          }));
        } finally {
          setLoadingCategories((prev) => ({
            ...prev,
            [categoryId]: false,
          }));
        }
      }
      
      setTimeout(() => {
        setMobileDropdownOpen(categoryId);
      }, 50);
    };

    const closeMobileDropdown = () => {
      setMobileDropdownOpen(null);
    };

    /* ================= HANDLE SORT CHANGE ================= */
    const handleSortChange = (option: string) => {
      console.log("Sort option selected:", option);
      localStorage.setItem("productSortOption", option);
      setSortOption(option);
      triggerSortChange(option);

      if (option !== "default" && onCategoryClick) {
        onCategoryClick("all");
      }
    };

    const isInCart = (id: number) =>
      cartItems.some((i: any) => i.StoreProductID === id);

    /* ================= RENDER ONLY CATEGORIES NAVBAR ================= */
    if (showCategoriesOnly) {
      return (
        <div className="sticky-categories-wrapper">
          <nav className="category-navbar">
            <div className="category-nav-container">
              <div className="category-list-scroll">
                <div
                  className={`nav-item ${activeCategory === "all" ? "active" : ""}`}
                  onClick={() => onCategoryClick && onCategoryClick("all")}
                  onMouseEnter={() => setHoveredCategory(null)}
                >
                  <span>All</span>
                </div>

                {hasPopularProducts && (
                  <div
                    className={`nav-item ${
                      activeCategory === "popular" ? "active" : ""
                    }`}
                    onClick={() => {
                      if (window.innerWidth <= 768) {
                        toggleMobileDropdown("popular", event as any);
                      } else {
                        onCategoryClick && onCategoryClick("popular");
                      }
                    }}
                    onMouseEnter={() => handleCategoryHover("popular", "Popular")}
                    onMouseLeave={handleCategoryLeave}
                    style={{ position: "relative" }}
                  >
                    <span className="nav-item-content">
                      <span>Popular</span>
                      <span className={`mobile-dropdown-arrow ${mobileDropdownOpen === "popular" ? "open" : ""}`}>▼</span>
                    </span>

                    {hoveredCategory === "popular" && window.innerWidth > 768 && (
                      <div
                        className="category-dropdown-menu"
                        onMouseEnter={handleDropdownEnter}
                        onMouseLeave={handleDropdownLeave}
                      >
                        <div className="dropdown-content">
                          <div className="dropdown-header">
                            <h4>Popular</h4>
                            <span
                              className="dropdown-all-link"
                              onClick={(e) => {
                                e.stopPropagation();
                                setHoveredCategory(null);
                                setTimeout(() => {
                                  onCategoryClick && onCategoryClick("popular");
                                }, 10);
                              }}
                            >
                              View All
                            </span>
                          </div>

                          {loadingCategories["popular"] ? (
                            <div className="dropdown-loading">
                              <div className="loading-spinner-small"></div>
                              <span>Loading products...</span>
                            </div>
                          ) : (
                            <div className="products-list">
                              {categoryProducts["popular"]?.length > 0 ? (
                                categoryProducts["popular"].map(
                                  (product: any, index: number) => (
                                    <div
                                      key={product.StoreProductID || index}
                                      className="product-dropdown-item"
                                      onClick={() => {
                                        navigate("/product-details", {
                                          state: {
                                            productName: product.ProductName,
                                            productId: product.StoreProductID,
                                          },
                                        });
                                        setHoveredCategory(null);
                                      }}
                                    >
                                      <div className="product-dropdown-info">
                                        <span className="product-dropdown-name">
                                          {product.ProductName ||
                                            `Product ${index + 1}`}
                                        </span>
                                        <span className="product-dropdown-price">
                                          ₹
                                          {product.CalculatedAmount ||
                                            product.Rate ||
                                            "N/A"}
                                        </span>
                                      </div>
                                      {product.SubProduct && product.Unit && (
                                        <div className="product-dropdown-specs">
                                          {product.SubProduct} {product.Unit}
                                        </div>
                                      )}
                                    </div>
                                  ),
                                )
                              ) : (
                                <div className="no-products-message">
                                  No popular products found
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {mobileDropdownOpen === "popular" && window.innerWidth <= 768 && (
                      <div className="mobile-category-dropdown active">
                        <div className="dropdown-content">
                          <div className="dropdown-header">
                            <h4>Popular</h4>
                            <span
                              className="dropdown-all-link"
                              onClick={(e) => {
                                e.stopPropagation();
                                setMobileDropdownOpen(null);
                                setTimeout(() => {
                                  onCategoryClick && onCategoryClick("popular");
                                }, 10);
                              }}
                            >
                              View All
                            </span>
                          </div>

                          {loadingCategories["popular"] ? (
                            <div className="dropdown-loading">
                              <div className="loading-spinner-small"></div>
                              <span>Loading products...</span>
                            </div>
                          ) : (
                            <div className="products-list">
                              {categoryProducts["popular"]?.length > 0 ? (
                                categoryProducts["popular"].map(
                                  (product: any, index: number) => (
                                    <div
                                      key={product.StoreProductID || index}
                                      className="product-dropdown-item"
                                      onClick={() => {
                                        navigate("/product-details", {
                                          state: {
                                            productName: product.ProductName,
                                            productId: product.StoreProductID,
                                          },
                                        });
                                        setMobileDropdownOpen(null);
                                      }}
                                    >
                                      <div className="product-dropdown-info">
                                        <span className="product-dropdown-name">
                                          {product.ProductName ||
                                            `Product ${index + 1}`}
                                        </span>
                                        <span className="product-dropdown-price">
                                          ₹
                                          {product.CalculatedAmount ||
                                            product.Rate ||
                                            "N/A"}
                                        </span>
                                      </div>
                                      {product.SubProduct && product.Unit && (
                                        <div className="product-dropdown-specs">
                                          {product.SubProduct} {product.Unit}
                                        </div>
                                      )}
                                    </div>
                                  ),
                                )
                              ) : (
                                <div className="no-products-message">
                                  No popular products found
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {categories
                  .filter((cat: any) => cat.CategoryID !== "popular")
                  .map((cat: any) => (
                    <div
                      key={cat.CategoryID}
                      className={`nav-item ${
                        activeCategory === cat.CategoryID ? "active" : ""
                      }`}
                      onClick={() => {
                        if (window.innerWidth <= 768) {
                          toggleMobileDropdown(cat.CategoryID, event as any);
                        } else {
                          onCategoryClick && onCategoryClick(cat.CategoryID);
                        }
                      }}
                      onMouseEnter={() =>
                        handleCategoryHover(cat.CategoryID, cat.CategoryName)
                      }
                      onMouseLeave={handleCategoryLeave}
                      style={{ position: "relative" }}
                    >
                      <span className="nav-item-content">
                        <span>{cat.CategoryName}</span>
                        <span className={`mobile-dropdown-arrow ${mobileDropdownOpen === cat.CategoryID ? "open" : ""}`}>▼</span>
                      </span>

                      {hoveredCategory === cat.CategoryID && window.innerWidth > 768 && (
                        <div
                          className="category-dropdown-menu"
                          onMouseEnter={handleDropdownEnter}
                          onMouseLeave={handleDropdownLeave}
                        >
                          <div className="dropdown-content">
                            <div className="dropdown-header">
                              <h4>{cat.CategoryName}</h4>
                              <span
                                className="dropdown-all-link"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setHoveredCategory(null);
                                  setTimeout(() => {
                                    onCategoryClick &&
                                      onCategoryClick(cat.CategoryID);
                                  }, 10);
                                }}
                              >
                                View All
                              </span>
                            </div>

                            {loadingCategories[cat.CategoryID] ? (
                              <div className="dropdown-loading">
                                <div className="loading-spinner-small"></div>
                                <span>Loading products...</span>
                              </div>
                            ) : (
                              <div className="products-list">
                                {categoryProducts[cat.CategoryID]?.length > 0 ? (
                                  categoryProducts[cat.CategoryID].map(
                                    (product: any, index: number) => (
                                      <div
                                        key={product.StoreProductID || index}
                                        className="product-dropdown-item"
                                        onClick={() => {
                                          navigate("/product-details", {
                                            state: {
                                              productName: product.ProductName,
                                              productId: product.StoreProductID,
                                            },
                                          });
                                          setHoveredCategory(null);
                                        }}
                                      >
                                        <div className="product-dropdown-info">
                                          <span className="product-dropdown-name">
                                            {product.ProductName ||
                                              `Product ${index + 1}`}
                                          </span>
                                          <span className="product-dropdown-price">
                                            ₹
                                            {product.CalculatedAmount ||
                                              product.Rate ||
                                              "N/A"}
                                          </span>
                                        </div>
                                        {product.SubProduct && product.Unit && (
                                          <div className="product-dropdown-specs">
                                            {product.SubProduct} {product.Unit}
                                          </div>
                                        )}
                                      </div>
                                    ),
                                  )
                                ) : (
                                  <div className="no-products-message">
                                    No products found in this category
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {mobileDropdownOpen === cat.CategoryID && window.innerWidth <= 768 && (
                        <div className="mobile-category-dropdown active">
                          <div className="dropdown-content">
                            <div className="dropdown-header">
                              <h4>{cat.CategoryName}</h4>
                              <span
                                className="dropdown-all-link"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setMobileDropdownOpen(null);
                                  setTimeout(() => {
                                    onCategoryClick &&
                                      onCategoryClick(cat.CategoryID);
                                  }, 10);
                                }}
                              >
                                View All
                              </span>
                            </div>

                            {loadingCategories[cat.CategoryID] ? (
                              <div className="dropdown-loading">
                                <div className="loading-spinner-small"></div>
                                <span>Loading products...</span>
                              </div>
                            ) : (
                              <div className="products-list">
                                {categoryProducts[cat.CategoryID]?.length > 0 ? (
                                  categoryProducts[cat.CategoryID].map(
                                    (product: any, index: number) => (
                                      <div
                                        key={product.StoreProductID || index}
                                        className="product-dropdown-item"
                                        onClick={() => {
                                          navigate("/product-details", {
                                            state: {
                                              productName: product.ProductName,
                                              productId: product.StoreProductID,
                                            },
                                          });
                                          setMobileDropdownOpen(null);
                                        }}
                                      >
                                        <div className="product-dropdown-info">
                                          <span className="product-dropdown-name">
                                            {product.ProductName ||
                                              `Product ${index + 1}`}
                                          </span>
                                          <span className="product-dropdown-price">
                                            ₹
                                            {product.CalculatedAmount ||
                                              product.Rate ||
                                              "N/A"}
                                          </span>
                                        </div>
                                        {product.SubProduct && product.Unit && (
                                          <div className="product-dropdown-specs">
                                            {product.SubProduct} {product.Unit}
                                          </div>
                                        )}
                                      </div>
                                    ),
                                  )
                                ) : (
                                  <div className="no-products-message">
                                    No products found in this category
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
              </div>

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

    const filteredProducts = useMemo(() => {
      if (searchQuery.trim() === "") {
        return displayedProducts;
      }

      return displayedProducts.filter((p) =>
        p.ProductName?.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }, [displayedProducts, searchQuery]);

    const sortedProducts = useMemo(() => {
      if (showPopularOnly) {
        return filteredProducts;
      }

      console.log("Sorting products with option:", sortOption);

      if (sortOption === "default") {
        return filteredProducts;
      }

      let sorted = [...filteredProducts];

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
          break;
      }

      return sorted;
    }, [filteredProducts, sortOption, showPopularOnly]);

    return (
      <div className="page-layout">
        <main className="products-area">
          {!pincodeId && (
            <div className="pincode-warning">
              Please select your pincode to view products.
            </div>
          )}

          {searchQuery.trim() !== "" && (
            <div className="search-title">Search results for "{searchQuery}"</div>
          )}

          {showPopularOnly ? (
            <div>
              <PopularProducts sortOption={sortOption} />
            </div>
          ) : (
            <>
              {hasPopularProducts &&
                searchQuery.trim() === "" &&
                activeCategory === "all" && 
                <PopularProducts sortOption={sortOption} />}

              {sortedProducts.length > 0 || loadingMore ? (
                <>
                  {!showPopularOnly &&
                    searchQuery.trim() === "" &&
                    activeCategory !== "all" &&
                    activeCategory && (
                      <div className="category-header-title">
                        <h2>
                          {categories.find(
                            (c: any) =>
                              String(c.CategoryID) === String(activeCategory),
                          )?.CategoryName || "Products"}
                        </h2>
                      </div>
                    )}

                  <div className="products-grid">
                    {sortedProducts.map((product: any) => (
                      <ProductCard
                        key={product.StoreProductID}
                        product={product}
                        isInCart={isInCart}
                        toggleWishlist={handleWishlistToggle}
                        isWishlisted={isWishlisted}
                        addToCart={handleAddToCart}
                        navigate={navigate}
                      />
                    ))}
                  </div>

                  {hasMore && (
                    <div
                      ref={loadMoreRef}
                      className="load-more-trigger"
                      style={{
                        height: "50px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        margin: "20px 0",
                      }}
                    >
                      {loadingMore && (
                        <div className="loading-spinner">
                          <div className="loading-spinner-small"></div>
                          <span style={{ marginLeft: "10px" }}>
                            Loading more products...
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {!hasMore && sortedProducts.length > 0 && (
                    <div
                      className="no-more-products"
                      style={{
                        textAlign: "center",
                        padding: "20px",
                        color: "#666",
                        fontSize: "14px",
                      }}
                    >
                      
                    </div>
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

  /* ================= REUSABLE PRODUCT CARD COMPONENT ================= */
  interface ProductCardProps {
    product: any;
    isInCart: (id: number) => boolean;
    toggleWishlist: (product: any, e: React.MouseEvent) => void;
    isWishlisted: (id: number) => boolean;
    addToCart: (product: any, e: React.MouseEvent) => void;
    navigate: (path: string, state?: any) => void;
  }

 const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isInCart,
  toggleWishlist,
  isWishlisted,
  addToCart,
  navigate,
}) => {
  const handleBuyNow = (e: React.MouseEvent) => {
    e.stopPropagation();
    const token = localStorage.getItem("token");
    if (!token) {
      window.dispatchEvent(
        new CustomEvent("openLoginModal", {
          detail: { product, from: "products" },
        }),
      );
      return;
    }
    navigate("/Checkout", {
      state: {
        isBuyNow: true,
        product: { ...product, Quantity: 1 },
      },
    });
  };

  const handleCardClick = () => {
    navigate("/product-details", {
      state: {
        productName: product.ProductName,
        productId: product.StoreProductID,
      },
    });
  };

  // Calculate savings amount
  const savingsAmount = (product.Rate || 0) - (product.CalculatedAmount || 0);
  const hasDiscount = product.Discounts > 0 && product.Rate !== product.CalculatedAmount;

  return (
    <div className="product-card" onClick={handleCardClick}>
      <button
        className="wishlist-btn"
        onClick={(e) => toggleWishlist(product, e)}
      >
        {isWishlisted(product.StoreProductID) ? "❤️" : "♡"}
      </button>

      {hasDiscount && (
        <div className="product-discount-badge">
          {product.Discounts}% OFF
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

        <span className="product-unit">
          ({product.SubProduct} {product.Unit})
        </span>

        <div className="price-row">
          <div className="price-left">
            <span className="offer-price">₹{product.CalculatedAmount}</span>
            {product.Rate !== product.CalculatedAmount && (
              <span className="original-price">₹{product.Rate}</span>
            )}
          </div>
          {hasDiscount && (
            <div className="savings-text">
              Save ₹{savingsAmount.toFixed(2)}
            </div>
          )}
        </div>

        <div className="product-actions">
          {isInCart(product.StoreProductID) ? (
            <button
              className="add-cart-btn go-to-cart-btn"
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
              onClick={(e) => addToCart(product, e)}
            >
              Add to Cart
            </button>
          )}

          <button className="buy-now-btn" onClick={handleBuyNow}>
            Buy Now
          </button>
        </div>
      </div>
    </div>
  );
};

  export default Products;