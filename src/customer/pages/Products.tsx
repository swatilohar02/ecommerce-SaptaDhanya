import React, {
  useEffect,
  useState,
  useMemo,
  useRef,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import "../styles/categories.css";
import { API_BASE_URL_Image, httpGet } from "../../services/http.service";
import Pincode from "../../components/auth/Pincode";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";
import { useNavigate } from "react-router-dom";
import PopularProducts from "./PopularProducts";
import { ProductsProps } from "../types/products";
import { toast } from "react-toastify";
import saptaDhanyaLogo from "../../saptadhanya-logo.png";

// ✅ Exact Play Store URL
const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.sculptortech.saptadhanya";

// Global event system for sharing sort option
const sortEventHandlers = new Set<(option: string) => void>();

function triggerSortChange(option: string) {
  sortEventHandlers.forEach((handler) => handler(option));
}

// Helper to sort a product list
const sortProductList = (list: any[], option: string) => {
  if (option === "default") return list;

  const sorted = [...list];

  switch (option) {
    case "lowToHigh":
      sorted.sort(
        (a, b) =>
          (parseFloat(a.CalculatedAmount) || 0) -
          (parseFloat(b.CalculatedAmount) || 0)
      );
      break;

    case "highToLow":
      sorted.sort(
        (a, b) =>
          (parseFloat(b.CalculatedAmount) || 0) -
          (parseFloat(a.CalculatedAmount) || 0)
      );
      break;

    case "aToZ":
      sorted.sort((a, b) =>
        (a.ProductName || "")
          .toLowerCase()
          .localeCompare((b.ProductName || "").toLowerCase())
      );
      break;

    default:
      break;
  }

  return sorted;
};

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
  const [mobileDropdownOpen, setMobileDropdownOpen] = useState<
    string | number | null
  >(null);

  // Sort dropdown states
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);
  const sortDropdownRef = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const [sortMenuPos, setSortMenuPos] = useState<{
    top: number;
    right: number;
  }>({ top: 0, right: 0 });

  // Fixed-position dropdown coordinates (prevents clipping/overlap)
  const [dropdownCoords, setDropdownCoords] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const hoveredItemRef = useRef<HTMLElement | null>(null);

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

  // Stable category navbar position (below main header)
  const [categoryNavHeight, setCategoryNavHeight] = useState(54);
  const [categoryTop, setCategoryTop] = useState(88);
  const categoryNavRef = useRef<HTMLDivElement>(null);

  const pincodeId = localStorage.getItem("pincodeId");
  const { toggleWishlist, isWishlisted } = useWishlist();
  const { cartItems, addToCart } = useCart();
  const navigate = useNavigate();
  const dropdownTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const categoryScrollRef = useRef<HTMLDivElement>(null);

  // Keep category navbar height & top offset updated so it stays below header and never hides
  useEffect(() => {
    if (!showCategoriesOnly) return;

    const updateNavMetrics = () => {
      // Update navbar height
      if (categoryNavRef.current) {
        setCategoryNavHeight(categoryNavRef.current.offsetHeight || 54);
      }

      // Find main header above the category bar
      const headerSelectors = [
        "header",
        ".header",
        ".main-header",
        ".site-header",
        ".top-header",
        ".navbar",
        '[class*="header"]',
      ];
      let headerEl: Element | null = null;
      for (const sel of headerSelectors) {
        headerEl = document.querySelector(sel);
        if (headerEl) break;
      }

      if (headerEl) {
        const rect = headerEl.getBoundingClientRect();
        // If header is fixed/sticky, rect.bottom stays ~88;
        // if static and scrolled away, Math.max(0, rect.bottom) -> 0 so bar sticks to top
        setCategoryTop(Math.max(0, Math.round(rect.bottom)));
      } else {
        // Fallback: keep it near top below typical header
        setCategoryTop((prev) => (prev > 0 ? prev : 88));
      }
    };

    updateNavMetrics();
    window.addEventListener("resize", updateNavMetrics);
    window.addEventListener("scroll", updateNavMetrics, { passive: true });
    return () => {
      window.removeEventListener("resize", updateNavMetrics);
      window.removeEventListener("scroll", updateNavMetrics);
    };
  }, [showCategoriesOnly, categories.length, hasPopularProducts]);

  // Update sort dropdown menu position
  const updateSortMenuPosition = useCallback(() => {
    if (!sortDropdownRef.current) return;
    const rect = sortDropdownRef.current.getBoundingClientRect();
    setSortMenuPos({
      top: rect.bottom + 8,
      right: Math.max(12, window.innerWidth - rect.right),
    });
  }, []);

  // Close sort dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        sortDropdownRef.current &&
        !sortDropdownRef.current.contains(target) &&
        (!sortMenuRef.current || !sortMenuRef.current.contains(target))
      ) {
        setSortDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Reposition sort menu on resize/scroll while open
  useEffect(() => {
    if (!sortDropdownOpen) return;
    updateSortMenuPosition();

    window.addEventListener("resize", updateSortMenuPosition);
    window.addEventListener("scroll", updateSortMenuPosition, true);
    return () => {
      window.removeEventListener("resize", updateSortMenuPosition);
      window.removeEventListener("scroll", updateSortMenuPosition, true);
    };
  }, [sortDropdownOpen, updateSortMenuPosition]);

  // Recalculate category dropdown position on window resize/scroll
  useEffect(() => {
    if (!hoveredCategory && !mobileDropdownOpen) return;

    const updatePos = () => {
      if (hoveredItemRef.current) {
        const rect = hoveredItemRef.current.getBoundingClientRect();
        const menuWidth = 300;
        const left = Math.min(
          Math.max(12, rect.left),
          Math.max(12, window.innerWidth - menuWidth - 12)
        );
        setDropdownCoords({
          top: rect.bottom + 8,
          left,
        });
      }
    };

    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", updatePos, true);
    return () => {
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", updatePos, true);
    };
  }, [hoveredCategory, mobileDropdownOpen]);

  // Scroll categories left/right using arrow buttons
  const scrollCategoryList = (direction: "left" | "right") => {
    if (!categoryScrollRef.current) return;
    setHoveredCategory(null);
    setDropdownCoords(null);
    const scrollAmount = 260;
    categoryScrollRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  // Calculate fixed dropdown position for a nav item
  const computeDropdownPosition = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const menuWidth = 300;
    const left = Math.min(
      Math.max(12, rect.left),
      Math.max(12, window.innerWidth - menuWidth - 12)
    );
    return {
      top: rect.bottom + 8,
      left,
    };
  };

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
      setSortOption(newOption);
      localStorage.setItem("productSortOption", newOption);
    };

    sortEventHandlers.add(handleGlobalSortChange);

    return () => {
      sortEventHandlers.delete(handleGlobalSortChange);
    };
  }, [showCategoriesOnly]);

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
          const categoriesToSet = [...fetchedCats];

          if (hasPopular) {
            categoriesToSet.unshift({
              CategoryID: "popular",
              CategoryName: "Popular",
            });
          }

          setCategories(categoriesToSet);
          setHasPopularProducts(hasPopular);
        });
      }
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
        `/products/getpopularproducts?pincodeID=${pincodeId}&startDate=${startDate}&endDate=${endDate}`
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
        `/categories/getCategoryWithProducts/${pincodeId}`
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
          `/products/getProductsByCategory/${cat.CategoryID}/${pincodeId}`
        )
          .then((res) => res.data.data || [])
          .catch(() => [])
      );

      const results = await Promise.all(promises);
      const allProductsList = results
        .flat()
        .filter(
          (product, index, self) =>
            index ===
            self.findIndex((p) => p.StoreProductID === product.StoreProductID)
        );

      // ✅ Always use latest sort option from storage
      const latestSort =
        localStorage.getItem("productSortOption") || sortOption;
      const orderedList = sortProductList(allProductsList, latestSort);

      setAllProducts(allProductsList);
      setCurrentPage(1);
      setDisplayedProducts(orderedList.slice(0, productsPerPage));
      setHasMore(orderedList.length > productsPerPage);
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
          `/products/getProductsByCategory/${categoryId}/${pincodeId}`
        );
        const products = res.data.data || [];

        // ✅ Always use latest sort option from storage
        const latestSort =
          localStorage.getItem("productSortOption") || sortOption;
        const orderedList = sortProductList(products, latestSort);

        setAllProducts(products);
        setCurrentPage(1);
        setDisplayedProducts(orderedList.slice(0, productsPerPage));
        setHasMore(orderedList.length > productsPerPage);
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

  // ✅ Re-sort full allProducts and reset pagination whenever sortOption changes
  useEffect(() => {
    if (allProducts.length > 0) {
      const ordered = sortProductList(allProducts, sortOption);
      setCurrentPage(1);
      setDisplayedProducts(ordered.slice(0, productsPerPage));
      setHasMore(ordered.length > productsPerPage);
    }
  }, [sortOption, allProducts, productsPerPage]);

  /* ================= INFINITE SCROLL LOGIC ================= */
  const loadMoreProducts = useCallback(() => {
    if (loadingMore || !hasMore) return;

    setLoadingMore(true);

    setTimeout(() => {
      const nextPage = currentPage + 1;
      const startIndex = currentPage * productsPerPage;
      const endIndex = nextPage * productsPerPage;

      const latestSort =
        localStorage.getItem("productSortOption") || sortOption;
      const orderedAll = sortProductList(allProducts, latestSort);
      const moreProducts = orderedAll.slice(startIndex, endIndex);

      if (moreProducts.length > 0) {
        setDisplayedProducts((prev) => [...prev, ...moreProducts]);
        setCurrentPage(nextPage);
        setHasMore(endIndex < orderedAll.length);
      } else {
        setHasMore(false);
      }

      setLoadingMore(false);
    }, 500);
  }, [
    currentPage,
    productsPerPage,
    allProducts,
    loadingMore,
    hasMore,
    sortOption,
  ]);

  useEffect(() => {
    if (showCategoriesOnly || !hasMore || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadMoreProducts();
        }
      },
      { threshold: 0.5 }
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
    e?: React.MouseEvent<HTMLDivElement>
  ) => {
    // Only handle hover on desktop
    if (window.innerWidth <= 768) return;

    if (dropdownTimeoutRef.current) {
      clearTimeout(dropdownTimeoutRef.current);
    }

    if (e?.currentTarget) {
      hoveredItemRef.current = e.currentTarget;
      setDropdownCoords(computeDropdownPosition(e.currentTarget));
    }

    // ✅ Open dropdown immediately on hover
    setHoveredCategory(categoryId);

    if (categoryProducts[categoryId]) {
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
            `/products/getpopularproducts?pincodeID=${pincodeId}&startDate=${startDate}&endDate=${endDate}`
          );
          products = res.data?.data || res.data || [];
        } catch (error) {
          console.log("Popular products API failed");
          products = [];
        }
      } else if (categoryId !== "all") {
        const res = await httpGet(
          `/products/getProductsByCategory/${categoryId}/${pincodeId}`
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
  };

  const handleCategoryLeave = () => {
    if (dropdownTimeoutRef.current) {
      clearTimeout(dropdownTimeoutRef.current);
    }
    dropdownTimeoutRef.current = setTimeout(() => {
      setHoveredCategory(null);
      setDropdownCoords(null);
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
      setDropdownCoords(null);
    }, 200);
  };

  /* ================= MOBILE DROPDOWN TOGGLE ================= */
  const toggleMobileDropdown = async (
    categoryId: string | number,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    e.preventDefault();

    if (mobileDropdownOpen === categoryId) {
      setMobileDropdownOpen(null);
      setDropdownCoords(null);
      return;
    }

    setMobileDropdownOpen(null);

    if (e?.currentTarget) {
      hoveredItemRef.current = e.currentTarget as HTMLElement;
      setDropdownCoords(
        computeDropdownPosition(e.currentTarget as HTMLElement)
      );
    }

    // ✅ Open immediately
    setTimeout(() => {
      setMobileDropdownOpen(categoryId);
    }, 50);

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
              `/products/getpopularproducts?pincodeID=${pincodeId}&startDate=${startDate}&endDate=${endDate}`
            );
            products = res.data?.data || res.data || [];
          } catch (error) {
            console.log("Popular products API failed");
            products = [];
          }
        } else if (categoryId !== "all") {
          const res = await httpGet(
            `/products/getProductsByCategory/${categoryId}/${pincodeId}`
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
  };

  const closeMobileDropdown = () => {
    setMobileDropdownOpen(null);
    setDropdownCoords(null);
  };

  /* ================= HANDLE SORT CHANGE ================= */
  const handleSortChange = (option: string) => {
    console.log("Sort option selected:", option);
    localStorage.setItem("productSortOption", option);
    setSortOption(option);
    triggerSortChange(option);
    setSortDropdownOpen(false);
  };

  const isInCart = (id: number) =>
    cartItems.some((i: any) => i.StoreProductID === id);

  // Helper to render dropdown content for either hover or mobile
  const renderDropdownContent = (
    categoryId: string | number,
    title: string,
    isMobile: boolean
  ) => {
    const isPopular = categoryId === "popular";
    const list = categoryProducts[categoryId] || [];

    const fallbackTop =
      categoryNavRef.current
        ? categoryNavRef.current.getBoundingClientRect().bottom + 8
        : 100;
    const fallbackLeft = 20;

    return (
      <div
        className="category-dropdown-menu"
        onMouseEnter={handleDropdownEnter}
        onMouseLeave={handleDropdownLeave}
        style={{
          display: "block",
          visibility: "visible",
          opacity: 1,
          pointerEvents: "auto",
          position: "fixed",
          top: dropdownCoords ? `${dropdownCoords.top}px` : `${fallbackTop}px`,
          left: dropdownCoords ? `${dropdownCoords.left}px` : `${fallbackLeft}px`,
          zIndex: 2147483647,
          background: "#fff",
          borderRadius: "12px",
          boxShadow: "0 12px 32px rgba(0,0,0,0.16)",
          border: "1px solid #e5e7eb",
          width: isMobile ? "280px" : "320px",
          maxHeight: "420px",
          overflowY: "auto",
        }}
      >
        <style>{`
          .category-dropdown-menu,
          .category-dropdown-menu .dropdown-content,
          .category-dropdown-menu .products-list {
            display: block !important;
            visibility: visible !important;
            opacity: 1 !important;
          }
        `}</style>

        <div
          className="dropdown-content"
          style={{ display: "block", visibility: "visible", opacity: 1 }}
        >
          <div
            className="dropdown-header"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "12px 16px",
              borderBottom: "1px solid #f3f4f6",
            }}
          >
            <h4 style={{ margin: 0, fontSize: "15px", fontWeight: 600 }}>
              {title}
            </h4>
            <span
              className="dropdown-all-link"
              style={{
                fontSize: "13px",
                color: "#10b981",
                cursor: "pointer",
                fontWeight: 500,
              }}
              onClick={(e) => {
                e.stopPropagation();
                setHoveredCategory(null);
                setMobileDropdownOpen(null);
                setDropdownCoords(null);
                setTimeout(() => {
                  onCategoryClick && onCategoryClick(categoryId);
                }, 10);
              }}
            >
              View All
            </span>
          </div>

          {loadingCategories[categoryId] ? (
            <div
              className="dropdown-loading"
              style={{
                padding: "20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <div className="loading-spinner-small"></div>
              <span>Loading products...</span>
            </div>
          ) : (
            <div
              className="products-list"
              style={{ display: "block", visibility: "visible", opacity: 1 }}
            >
              {list.length > 0 ? (
                list.map((product: any, index: number) => (
                  <div
                    key={product.StoreProductID || index}
                    className="product-dropdown-item"
                    style={{
                      padding: "10px 16px",
                      cursor: "pointer",
                      borderBottom: "1px solid #f9fafb",
                    }}
                    onClick={() => {
                      navigate("/product-details", {
                        state: {
                          productName: product.ProductName,
                          productId: product.StoreProductID,
                        },
                      });
                      setHoveredCategory(null);
                      setMobileDropdownOpen(null);
                      setDropdownCoords(null);
                    }}
                  >
                    <div
                      className="product-dropdown-info"
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "10px",
                      }}
                    >
                      <span className="product-dropdown-name">
                        {product.ProductName || `Product ${index + 1}`}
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
                ))
              ) : (
                <div
                  className="no-products-message"
                  style={{
                    padding: "16px",
                    textAlign: "center",
                    color: "#6b7280",
                  }}
                >
                  {isPopular
                    ? "No popular products found"
                    : "No products found in this category"}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  /* ================= RENDER ONLY CATEGORIES NAVBAR ================= */
  if (showCategoriesOnly) {
    const activeDropdownCategory =
      mobileDropdownOpen !== null ? mobileDropdownOpen : hoveredCategory;

    const activeDropdownTitle = (() => {
      if (activeDropdownCategory === "popular") return "Popular";
      const found = categories.find(
        (c: any) => String(c.CategoryID) === String(activeDropdownCategory)
      );
      return found?.CategoryName || "Products";
    })();

    const sortOptionsList = [
      { label: "Price: Low to High", value: "lowToHigh" },
      { label: "Price: High to Low", value: "highToLow" },
      { label: "Name: A to Z", value: "aToZ" },
      { label: "Clear sort", value: "default" },
    ];

    return (
      <>
        {/* Spacer to reserve space for fixed category bar */}
        <div
          style={{
            height: `${categoryNavHeight}px`,
            width: "100%",
            flexShrink: 0,
          }}
        />

        <div
          className="sticky-categories-wrapper"
          ref={categoryNavRef}
          style={{
            position: "fixed",
            top: `${categoryTop}px`,
            left: 0,
            right: 0,
            width: "100%",
            maxWidth: "100%",
            overflow: "visible",
            boxSizing: "border-box",
            background: "#fff",
            zIndex: 9990,
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.06)",
          }}
        >
          <style>{`
            .sticky-categories-wrapper .category-navbar {
              width: 100%;
              max-width: 100%;
              overflow: visible;
              box-sizing: border-box;
              padding: 0 !important;
              margin: 0 !important;
              background: #fff;
              border-bottom: 1px solid #f3f4f6;
            }
            .sticky-categories-wrapper .category-nav-container {
              max-width: 1280px;
              width: 100%;
              margin: 0 auto;
              padding: 8px 16px;
              box-sizing: border-box;
              display: flex !important;
              flex-direction: row !important;
              align-items: center !important;
              flex-wrap: nowrap !important;
              gap: 8px !important;
              overflow: visible !important;
            }
            .sticky-categories-wrapper .category-list-scroll {
              display: flex !important;
              flex-direction: row !important;
              flex-wrap: nowrap !important;
              align-items: center;
              gap: 20px;
              overflow-x: auto !important;
              overflow-y: hidden !important;
              scrollbar-width: none;
              -ms-overflow-style: none;
              flex: 1 1 0% !important;
              min-width: 0 !important;
              max-width: 100%;
              padding: 4px 2px;
              margin: 0 !important;
              white-space: nowrap;
              scroll-behavior: smooth;
            }
            .sticky-categories-wrapper .category-list-scroll::-webkit-scrollbar {
              display: none;
            }
            .sticky-categories-wrapper .nav-item {
              flex: 0 0 auto !important;
              white-space: nowrap;
              cursor: pointer;
            }
            .category-scroll-btn:hover {
              background: #f3f4f6 !important;
            }
            .sort-dropdown-menu button:hover {
              background: #f3f4f6 !important;
            }
          `}</style>

          <nav className="category-navbar">
            <div className="category-nav-container">
              {/* LEFT ARROW BUTTON */}
              <button
                type="button"
                className="category-scroll-btn left"
                onClick={() => scrollCategoryList("left")}
                aria-label="Scroll categories left"
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "50%",
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flex: "0 0 34px",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
                  fontSize: "18px",
                  color: "#374151",
                  lineHeight: 1,
                  padding: 0,
                }}
              >
                ‹
              </button>

              {/* HORIZONTALLY SCROLLABLE CATEGORIES */}
              <div
                className="category-list-scroll"
                ref={categoryScrollRef}
              >
                <div
                  className={`nav-item ${
                    activeCategory === "all" ? "active" : ""
                  }`}
                  onClick={() => onCategoryClick && onCategoryClick("all")}
                  onMouseEnter={() => {
                    setHoveredCategory(null);
                    setDropdownCoords(null);
                  }}
                >
                  <span>All</span>
                </div>

                {hasPopularProducts && (
                  <div
                    className={`nav-item ${
                      activeCategory === "popular" ? "active" : ""
                    }`}
                    onClick={(e) => {
                      if (window.innerWidth <= 768) {
                        toggleMobileDropdown("popular", e);
                      } else {
                        onCategoryClick && onCategoryClick("popular");
                      }
                    }}
                    onMouseEnter={(e) =>
                      handleCategoryHover("popular", "Popular", e)
                    }
                    onMouseLeave={handleCategoryLeave}
                    style={{ position: "relative" }}
                  >
                    <span className="nav-item-content">
                      <span>Popular</span>
                      <span
                        className={`mobile-dropdown-arrow ${
                          mobileDropdownOpen === "popular" ? "open" : ""
                        }`}
                      >
                        ▼
                      </span>
                    </span>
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
                      onClick={(e) => {
                        if (window.innerWidth <= 768) {
                          toggleMobileDropdown(cat.CategoryID, e);
                        } else {
                          onCategoryClick && onCategoryClick(cat.CategoryID);
                        }
                      }}
                      onMouseEnter={(e) =>
                        handleCategoryHover(cat.CategoryID, cat.CategoryName, e)
                      }
                      onMouseLeave={handleCategoryLeave}
                      style={{ position: "relative" }}
                    >
                      <span className="nav-item-content">
                        <span>{cat.CategoryName}</span>
                        <span
                          className={`mobile-dropdown-arrow ${
                            mobileDropdownOpen === cat.CategoryID ? "open" : ""
                          }`}
                        >
                          ▼
                        </span>
                      </span>
                    </div>
                  ))}
              </div>

              {/* RIGHT ARROW BUTTON */}
              <button
                type="button"
                className="category-scroll-btn right"
                onClick={() => scrollCategoryList("right")}
                aria-label="Scroll categories right"
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "50%",
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flex: "0 0 34px",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
                  fontSize: "18px",
                  color: "#374151",
                  lineHeight: 1,
                  padding: 0,
                }}
              >
                ›
              </button>

              {/* SORT BY BUTTON ON THE SAME LINE */}
              <div
                className="custom-sort-wrapper"
                ref={sortDropdownRef}
                style={{
                  position: "relative",
                  flex: "0 0 auto",
                  marginLeft: "4px",
                }}
              >
                <button
                  type="button"
                  className="custom-sort-btn"
                  onClick={() => {
                    if (!sortDropdownOpen) {
                      updateSortMenuPosition();
                    }
                    setSortDropdownOpen((prev) => !prev);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "#fff",
                    border: "1px solid #e5e7eb",
                    borderRadius: "10px",
                    padding: "6px 12px",
                    fontSize: "14px",
                    fontWeight: 500,
                    cursor: "pointer",
                    color: "#1f2937",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                    whiteSpace: "nowrap",
                  }}
                >
                  <span className="sort-icon">⇅</span>
                  <span>Sort By</span>
                  <span style={{ fontSize: "10px", marginLeft: "2px" }}>
                    ▼
                  </span>
                </button>
              </div>
            </div>
          </nav>

          {/* ✅ CATEGORY DROPDOWN RENDERED IN PORTAL SO IT IS NEVER HIDDEN */}
          {activeDropdownCategory !== null &&
            createPortal(
              renderDropdownContent(
                activeDropdownCategory,
                activeDropdownTitle,
                mobileDropdownOpen !== null
              ),
              document.body
            )}
        </div>

        {/* SORT BY DROPDOWN MENU (OUTSIDE OVERFLOW CONTAINER) */}
        {sortDropdownOpen && (
          <div
            ref={sortMenuRef}
            className="sort-dropdown-menu"
            style={{
              position: "fixed",
              top: `${sortMenuPos.top}px`,
              right: `${sortMenuPos.right}px`,
              background: "#fff",
              border: "1px solid #e5e7eb",
              borderRadius: "10px",
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
              minWidth: "200px",
              zIndex: 10001,
              padding: "6px 0",
            }}
          >
            {sortOptionsList.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleSortChange(option.value)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  width: "100%",
                  textAlign: "left",
                  padding: "10px 16px",
                  background:
                    sortOption === option.value
                      ? "#f3f4f6"
                      : "transparent",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "14px",
                  color: "#1f2937",
                  fontWeight: sortOption === option.value ? 600 : 400,
                }}
              >
                <span>{option.label}</span>
                {sortOption === option.value && (
                  <span style={{ color: "#10b981", fontSize: "14px" }}>
                    ✓
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </>
    );
  }

  /* ================= RENDER FULL PRODUCTS COMPONENT ================= */

  const filteredProducts = useMemo(() => {
    if (searchQuery.trim() === "") {
      return displayedProducts;
    }

    return displayedProducts.filter((p) =>
      p.ProductName?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [displayedProducts, searchQuery]);

  // ✅ Always sort according to selected sortOption
  const sortedProducts = useMemo(() => {
    return sortProductList(filteredProducts, sortOption);
  }, [filteredProducts, sortOption]);

  return (
    <div
      className="page-layout"
      style={{ maxWidth: "100%", overflowX: "hidden" }}
    >
      <main className="products-area">
        {!pincodeId && (
          <div className="pincode-warning">
            Please select your pincode to view products.
          </div>
        )}

        {searchQuery.trim() !== "" && (
          <div className="search-title">
            Search results for "{searchQuery}"
          </div>
        )}

        {showPopularOnly ? (
          <div>
            <PopularProducts sortOption={sortOption} />
          </div>
        ) : (
          <>
            {hasPopularProducts &&
              searchQuery.trim() === "" &&
              activeCategory === "all" && (
                <PopularProducts sortOption={sortOption} />
              )}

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
                            String(c.CategoryID) === String(activeCategory)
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
                  ></div>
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

      {/* ✅ Floating SaptaDhanya Play Store Button (Medium Size) */}
      <PlayStoreFloatingButton />
    </div>
  );
};

/* ================= FLOATING PLAY STORE BUTTON (MEDIUM SIZE & ATTRACTIVE UI) ================= */
const PlayStoreFloatingButton: React.FC = () => {
  const handleClick = () => {
    window.open(PLAY_STORE_URL, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <style>{`
        @keyframes sdWavePulse {
          0% {
            transform: scale(0.95);
            opacity: 0.8;
          }
          70% {
            transform: scale(1.48);
            opacity: 0;
          }
          100% {
            transform: scale(1.48);
            opacity: 0;
          }
        }
        @keyframes sdSpinGlow {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
        @keyframes sdBounceSubtle {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-3px);
          }
        }
        .sd-floating-playstore-btn {
          position: fixed;
          right: 22px;
          bottom: 22px;
          width: 72px;
          height: 72px;
          border-radius: 50%;
          border: none;
          background: transparent;
          padding: 0;
          cursor: pointer;
          z-index: 9998;
          display: flex;
          align-items: center;
          justify-content: center;
          outline: none;
          animation: sdBounceSubtle 3.2s ease-in-out infinite;
          transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .sd-floating-playstore-btn:hover {
          animation-play-state: paused;
          transform: scale(1.08);
        }
        .sd-floating-playstore-btn:active {
          transform: scale(0.96);
        }

        /* Dual Wave Ripple Rings */
        .sd-wave-ring-1,
        .sd-wave-ring-2 {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(16, 185, 129, 0.45) 0%, rgba(13, 75, 53, 0.25) 70%);
          pointer-events: none;
          animation: sdWavePulse 2.6s ease-out infinite;
        }
        .sd-wave-ring-2 {
          animation-delay: 1.3s;
          background: radial-gradient(circle, rgba(250, 204, 21, 0.35) 0%, rgba(13, 75, 53, 0.18) 70%);
        }

        /* Rotating Gradient Glow Ring */
        .sd-rotating-glow {
          position: absolute;
          width: 72px;
          height: 72px;
          border-radius: 50%;
          background: conic-gradient(
            from 0deg,
            #10b981,
            #facc15,
            #f97316,
            #10b981
          );
          animation: sdSpinGlow 5s linear infinite;
          opacity: 0.85;
          filter: blur(0.8px);
          z-index: 0;
        }

        /* Outer White Ring */
        .sd-outer-ring {
          width: 70px;
          height: 70px;
          border-radius: 50%;
          background: #ffffff;
          border: 2px solid rgba(255, 255, 255, 0.95);
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          z-index: 1;
          box-sizing: border-box;
        }

        /* Inner Rich Green Circle */
        .sd-inner-circle {
          width: 58px;
          height: 58px;
          border-radius: 50%;
          background: linear-gradient(145deg, #115e3f 0%, #083322 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          box-shadow: inset 0 1.5px 6px rgba(255, 255, 255, 0.2),
            inset 0 -2px 6px rgba(0, 0, 0, 0.45),
            0 2px 8px rgba(0, 0, 0, 0.22);
          overflow: visible;
        }

        .sd-logo-img {
          width: 36px;
          height: 36px;
          object-fit: contain;
          filter: drop-shadow(0 1.5px 4px rgba(0, 0, 0, 0.35));
          transition: transform 0.3s ease;
        }
        .sd-floating-playstore-btn:hover .sd-logo-img {
          transform: scale(1.06);
        }

        /* Google Play Badge */
        .sd-play-badge {
          position: absolute;
          right: -2px;
          bottom: -2px;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #ffffff;
          border: 1.5px solid #10b981;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
          z-index: 3;
        }
        .sd-play-svg {
          width: 11px;
          height: 11px;
          display: block;
        }

        /* Hover Tooltip Pill */
        .sd-hover-label {
          position: absolute;
          right: 82px;
          top: 50%;
          transform: translateY(-50%) translateX(10px);
          background: linear-gradient(135deg, #0d4b35 0%, #063021 100%);
          color: #ffffff;
          padding: 7px 12px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 600;
          white-space: nowrap;
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.22);
          border: 1px solid rgba(250, 204, 21, 0.5);
          opacity: 0;
          pointer-events: none;
          transition: all 0.28s ease;
          display: flex;
          align-items: center;
          gap: 6px;
          z-index: 4;
        }
        .sd-hover-label::after {
          content: "";
          position: absolute;
          right: -5px;
          top: 50%;
          transform: translateY(-50%) rotate(45deg);
          width: 8px;
          height: 8px;
          background: #063021;
        }
        .sd-floating-playstore-btn:hover .sd-hover-label {
          opacity: 1;
          transform: translateY(-50%) translateX(0);
        }
        .sd-label-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #22c55e;
          box-shadow: 0 0 6px #22c55e;
          display: inline-block;
        }

        @media (max-width: 640px) {
          .sd-floating-playstore-btn {
            right: 14px;
            bottom: 14px;
            width: 62px;
            height: 62px;
          }
          .sd-rotating-glow {
            width: 62px;
            height: 62px;
          }
          .sd-outer-ring {
            width: 60px;
            height: 60px;
          }
          .sd-inner-circle {
            width: 50px;
            height: 50px;
          }
          .sd-logo-img {
            width: 30px;
            height: 30px;
          }
          .sd-play-badge {
            width: 18px;
            height: 18px;
          }
          .sd-play-svg {
            width: 9px;
            height: 9px;
          }
          .sd-hover-label {
            display: none;
          }
        }
      `}</style>

      <button
        type="button"
        className="sd-floating-playstore-btn"
        aria-label="Download SaptaDhanya app from Play Store"
        title="Download SaptaDhanya App on Play Store"
        onClick={handleClick}
      >
        <span className="sd-wave-ring-1" />
        <span className="sd-wave-ring-2" />
        <span className="sd-rotating-glow" />

        <span className="sd-hover-label">
          <span className="sd-label-dot" />
          Download App on Play Store
        </span>

        <span className="sd-outer-ring">
          <span className="sd-inner-circle">
            <img
              src={saptaDhanyaLogo}
              alt="SaptaDhanya"
              className="sd-logo-img"
            />
            <span className="sd-play-badge">
              {/* Official Google Play colorful triangle SVG */}
              <svg
                className="sd-play-svg"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M3.6 2.3C3.3 2.6 3.1 3.1 3.1 3.7V20.3C3.1 20.9 3.3 21.4 3.6 21.7L3.7 21.8L13.1 12.4V12L3.7 2.2L3.6 2.3Z"
                  fill="#00D2FF"
                />
                <path
                  d="M16.2 15.5L13.1 12.4V12L16.2 8.9L16.3 9L20 11.1C21.1 11.7 21.1 12.7 20 13.3L16.3 15.4L16.2 15.5Z"
                  fill="#FFCE00"
                />
                <path
                  d="M16.3 15.4L13.1 12.2L3.6 21.7C4 22.1 4.6 22.1 5.3 21.7L16.3 15.4Z"
                  fill="#FF3A44"
                />
                <path
                  d="M16.3 9L5.3 2.7C4.6 2.3 4 2.3 3.6 2.7L13.1 12.2L16.3 9Z"
                  fill="#00F076"
                />
              </svg>
            </span>
          </span>
        </span>
      </button>
    </>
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
        })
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
  const savingsAmount =
    (product.Rate || 0) - (product.CalculatedAmount || 0);
  const hasDiscount =
    product.Discounts > 0 && product.Rate !== product.CalculatedAmount;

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
            <span className="offer-price">
              ₹{product.CalculatedAmount}
            </span>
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