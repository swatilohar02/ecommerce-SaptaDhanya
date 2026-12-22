import React, { useEffect, useState, useRef } from "react";
import Pincode from "../../components/auth/Pincode";
import { API_BASE_URL_Image, httpGet } from "../../services/http.service";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";
import { useNavigate } from "react-router-dom";
import "../styles/PopularProducts.css";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { FaFire, FaBolt } from "react-icons/fa";

interface Product {
  StoreProductID: number;
  ProductID: number;
  ProductName: string;
  ProfileUrl: string;
  Quantity: number;
  Unit: string;
  Rate: number;
  CalculatedAmount: number;
  BrandID: number;
  SubProduct: number;
  StoreID?: number;
  VendorInfoID?: number;
  originalStoreProductID?: number;
  originalProductID?: number;
}

interface PopularProductsProps {
  sortOption?: string;  // ADD THIS
}

const PopularProducts: React.FC<PopularProductsProps> = ({ sortOption = "default" }) => {  // ADD sortOption prop
  const [state, setState] = useState({
    products: [] as Product[],
    showPincodeModal: false,
    loading: true,
    addCartSuccess: null as string | null,
    currentSlide: 0,
    loadedImages: {} as Record<string | number, boolean>,
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const pincodeId = localStorage.getItem("pincodeId");
  const { toggleWishlist, isWishlisted } = useWishlist();
  const { cartItems, addToCart } = useCart();
  const navigate = useNavigate();

  // Helper functions
  const updateState = (updates: Partial<typeof state>) => {
    setState(prev => ({ ...prev, ...updates }));
  };

  const getProductId = (product: Product, slideIndex: number, index: number) => 
    product.originalStoreProductID || `${slideIndex}-${index}`;

  const isInCart = (product: Product) => 
    cartItems.some(item => item.StoreProductID === product.originalStoreProductID);

  const getPriceInfo = (product: Product) => {
    const rate = parseFloat(product.Rate.toString()) || 0;
    const calculated = parseFloat(product.CalculatedAmount.toString()) || rate;
    const hasDiscount = rate > 0 && calculated > 0 && rate > calculated;
    const discountPercent = hasDiscount ? Math.round(((rate - calculated) / rate) * 100) : 0;
    const displayPrice = calculated > 0 ? calculated : rate;
    
    return { rate, calculated, hasDiscount, discountPercent, displayPrice };
  };

  // ADD THIS: Sort products function
  const sortProducts = (products: Product[], option: string): Product[] => {
    if (option === "default") return products;
    
    const sorted = [...products];
    
    switch (option) {
      case "lowToHigh":
        sorted.sort((a, b) => {
          const priceA = parseFloat(a.CalculatedAmount.toString()) || 0;
          const priceB = parseFloat(b.CalculatedAmount.toString()) || 0;
          return priceA - priceB;
        });
        break;
        
      case "highToLow":
        sorted.sort((a, b) => {
          const priceA = parseFloat(a.CalculatedAmount.toString()) || 0;
          const priceB = parseFloat(b.CalculatedAmount.toString()) || 0;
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
  };

  // API call
  const loadProducts = async () => {
    try {
      updateState({ loading: true, loadedImages: {} });
      if (!pincodeId) return;

      const endDate = new Date().toISOString().split('T')[0];
      const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      const res = await httpGet<any>(`/products/getpopularproducts?pincodeID=${pincodeId}&startDate=${startDate}&endDate=${endDate}`);
      const apiProducts = res.data?.data || res.data || [];

      const mapped = apiProducts.map((p: any) => ({
        originalStoreProductID: p.StoreProductID || p.storeProductID || 0,
        originalProductID: p.ProductID || p.productID || 0,
        StoreID: p.StoreID || 3,
        StoreProductID: p.StoreProductID || p.storeProductID || 0,
        ProductID: p.ProductID || p.productID || 0,
        ProductName: p.ProductName || p.productName || "",
        ProfileUrl: p.ProfileUrl || p.profileUrl || "",
        Quantity: p.Quantity || p.quantity || 1,
        Unit: p.Unit || p.unit || "piece",
        Rate: p.Rate || p.rate || 0,
        CalculatedAmount: p.CalculatedAmount || p.calculatedAmount || 0,
        BrandID: p.BrandID || p.brandID || 0,
        SubProduct: p.SubProduct || p.subProduct || 0,
        VendorInfoID: p.VendorInfoID || p.vendorInfoID || 0,
      }));

      // Sort products based on sortOption
      const sortedProducts = sortProducts(mapped, sortOption);
      
      updateState({ products: sortedProducts, loading: false });
    } catch {
      updateState({ products: [], loading: false });
    }
  };

  // Re-sort when sortOption changes
  useEffect(() => {
    if (state.products.length > 0 && sortOption !== "default") {
      const resortedProducts = sortProducts(state.products, sortOption);
      updateState({ products: resortedProducts, currentSlide: 0 });
    }
  }, [sortOption]);

  // Image handlers
  const handleImageLoad = (id: string | number) => 
    updateState({ loadedImages: { ...state.loadedImages, [id]: true } });

  const handleImageError = (id: string | number) => 
    updateState({ loadedImages: { ...state.loadedImages, [id]: false } });

  // Product actions
  const handleCartAction = async (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    const storeId = product.originalStoreProductID || 0;

    if (!storeId) {
      alert("Product information incomplete.");
      return;
    }

    const cartProduct = {
      StoreID: product.StoreID || 3,
      StoreProductID: storeId,
      ProductID: product.originalProductID || 0,
      ProductName: product.ProductName,
      ProfileUrl: product.ProfileUrl,
      Quantity: product.Quantity,
      Unit: product.Unit,
      Rate: product.Rate,
      CalculatedAmount: product.CalculatedAmount,
      BrandID: product.BrandID,
      SubProduct: product.SubProduct,
      VendorInfoID: product.VendorInfoID,
    };

    try {
      await addToCart(cartProduct);
      setTimeout(() => updateState({ addCartSuccess: null }), 3000);
    } catch (error: any) {
      if (error.response?.data?.message?.includes("REFERENCES")) {
        alert("Please visit product detail page.");
        product.ProductName && navigate(`/product-details`, {
          state: {
            productName: product.ProductName,
            productId: product.originalStoreProductID || product.StoreProductID
          }
        });
      } else {
        alert("Failed to add to cart.");
      }
    }
  };

  const handleWishlist = async (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    const storeId = product.originalStoreProductID || 0;

    if (!storeId) {
      alert("Product information incomplete.");
      return;
    }

    const wishlistProduct = {
      StoreProductID: storeId,
      ProductID: product.originalProductID || 0,
      ProductName: product.ProductName,
      ProfileUrl: product.ProfileUrl,
      Quantity: product.Quantity,
      Unit: product.Unit,
      BrandID: product.BrandID,
      SubProduct: product.SubProduct,
      StoreID: product.StoreID || 3,
      Rate: product.Rate,
      CalculatedAmount: product.CalculatedAmount,
      VendorInfoID: product.VendorInfoID,
    };

    try {
      await toggleWishlist(wishlistProduct);
    } catch (error: any) {
      if (error.response?.data?.message?.includes("REFERENCES")) {
        alert("Please visit product detail page.");
        product.ProductName && navigate(`/product-details`, {
          state: {
            productName: product.ProductName,
            productId: product.originalStoreProductID || product.StoreProductID
          }
        });
      } else {
        alert("Failed to update wishlist.");
      }
    }
  };

  const handleBuyNow = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    const storeId = product.originalStoreProductID || 0;
    if (!storeId) { alert("Product information incomplete."); return; }
    const token = localStorage.getItem("token");
    if (!token) { window.dispatchEvent(new CustomEvent('openLoginModal', { detail: { product, from: 'popular' } })); return; }
    const checkoutProduct = { StoreID: product.StoreID || 3, StoreProductID: storeId, ProductID: product.originalProductID || 0, ProductName: product.ProductName, ProfileUrl: product.ProfileUrl, Quantity: 1, Unit: product.Unit, Rate: product.Rate, CalculatedAmount: product.CalculatedAmount, BrandID: product.BrandID, SubProduct: product.SubProduct, VendorInfoID: product.VendorInfoID };
    navigate("/Checkout", { state: { isBuyNow: true, product: checkoutProduct } });
  };

  const handleNavigate = (product: Product) => {
    if (product.ProductName) {
      navigate(`/product-details`, {
        state: {
          productName: product.ProductName,
          productId: product.originalStoreProductID || product.StoreProductID
        }
      });
    }
  };

  // Carousel controls
  const nextSlide = () => 
    state.currentSlide < Math.ceil(state.products.length / 4) - 1 && 
    updateState({ currentSlide: state.currentSlide + 1 });

  const prevSlide = () => 
    state.currentSlide > 0 && updateState({ currentSlide: state.currentSlide - 1 });

  const goToSlide = (index: number) => updateState({ currentSlide: index });

  // Effects
  useEffect(() => {
    if (!pincodeId) {
      updateState({ showPincodeModal: true, loading: false });
    } else {
      loadProducts();
    }
  }, [pincodeId]);

  // Render helpers
  const renderProductCard = (product: Product, slideIndex: number, index: number) => {
    const productId = getProductId(product, slideIndex, index);
    const imageUrl = product.ProfileUrl ? `${API_BASE_URL_Image}${product.ProfileUrl}` : "/products/default.png";
    const imageLoaded = state.loadedImages[productId];
    const { rate, calculated, hasDiscount, discountPercent, displayPrice } = getPriceInfo(product);
    const inCart = isInCart(product);
    const isLiked = isWishlisted(product.originalStoreProductID || 0);

    return (
      <div 
        className="modern-product-card" 
        key={productId} 
        onClick={() => handleNavigate(product)}
      >
        <div className="card-badge"><FaFire className="badge-icon" /><span>POPULAR</span></div>
        <button 
          className="wishlist-btn" 
          onClick={(e) => handleWishlist(e, product)}
        >
          {isLiked ? "❤️" : "♡"}
        </button>
        {hasDiscount && discountPercent > 0 && <div className="modern-discount-badge"><span>{discountPercent}% OFF</span></div>}
        
        <div className="modern-product-img">
          <div className="image-wrapper">
            <img 
              src={imageUrl} 
              alt={product.ProductName} 
              style={{ display: "none" }}
              onLoad={() => handleImageLoad(productId)} 
              onError={() => handleImageError(productId)} 
            />
            {imageLoaded === null ? <div className="image-placeholder" /> :
             imageLoaded ? <img src={imageUrl} alt={product.ProductName} loading="lazy" /> :
                          <img src="/products/default.png" alt={product.ProductName} />}
          </div>
        </div>

        <div className="modern-product-info">
          <h3 className="modern-product-name">{product.ProductName || `Product ${index + 1}`}</h3>
          <div className="modern-product-specs">
            <span className="weight-badge">({product.SubProduct} {product.Unit})</span>
          </div>
          
          <div className="modern-price-section">
            <div className="price-main">
              <span className="price-currency">₹</span>
              <span className="price-amount">
                {displayPrice % 1 === 0 ? displayPrice : displayPrice.toFixed(2)}
              </span>
            </div>
            
            {hasDiscount && rate !== displayPrice && (
              <div className="price-details-row">
                <div className="original-price-modern">
                  <span className="original-label">M.R.P.</span>
                  <span className="strike-price">
                    ₹{rate % 1 === 0 ? rate : rate.toFixed(2)}
                  </span>
                </div>
                <div className="price-save">
                  <span className="save-amount">
                    Save ₹{(rate - displayPrice).toFixed(2)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="modern-action-buttons">
            {inCart ? (
              <button 
                className="cart-added-btn" 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  navigate("/cart"); 
                }}
              >
                🛒 Go to Cart
              </button>
            ) : (
              <button 
                className="add-cart-modern" 
                onClick={(e) => handleCartAction(e, product)}
              >
                🛒 Add to Cart
              </button>
            )}
            <button 
              className="buy-now-modern" 
              onClick={(e) => handleBuyNow(e, product)}
            >
              ⚡ Buy Now
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderCarousel = () => {
    if (state.loading) return (
      <div className="modern-loading">
        <div className="loading-spinner"></div>
        <h3>Discovering Popular Products</h3>
        <p>Finding what's trending in your area...</p>
      </div>
    );

    if (!state.products.length && pincodeId) return null;

    return (
      <div className="modern-carousel-container">
        <div 
          className="modern-carousel" 
          ref={scrollRef}
          style={{ 
            transform: `translateX(-${state.currentSlide * 100}%)`, 
            transition: 'transform 0.5s ease' 
          }}
        >
          {Array.from({ length: Math.ceil(state.products.length / 4) }).map((_, slideIndex) => (
            <div className="modern-slide" key={slideIndex}>
              <div className="modern-grid-four">
                {state.products.slice(slideIndex * 4, slideIndex * 4 + 4).map((product, index) => 
                  renderProductCard(product, slideIndex, index)
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Hide entire section when no products and pincode is set
  if (pincodeId && !state.loading && state.products.length === 0) {
    return null;
  }

  return (
    <div className="modern-popular-section">
      <div className="section-header-modern">
        <div className="header-content">
          <div className="title-row">
            <h2 className="main-title">Popular <span className="highlight">Products </span></h2>
            <div className="title-badge"><FaFire className="fire-icon" /><span>TRENDING NOW</span></div>
          </div>
          <p className="section-subtitle">Most loved by our customers this week</p>
        </div>
        
        <div className="carousel-controls desktop-controls">
          <button 
            className="nav-btn prev-btn" 
            onClick={prevSlide} 
            disabled={state.currentSlide === 0}
          >
            <FiChevronLeft />
          </button>
          <div className="slide-indicators">
            {Array.from({ length: Math.ceil(state.products.length / 4) }).slice(0, 5).map((_, idx) => (
              <span 
                key={idx} 
                className={`indicator ${state.currentSlide === idx ? 'active' : ''}`}
                onClick={() => goToSlide(idx)} 
              />
            ))}
          </div>
          <button 
            className="nav-btn next-btn" 
            onClick={nextSlide} 
            disabled={state.currentSlide >= Math.ceil(state.products.length / 4) - 1}
          >
            <FiChevronRight />
          </button>
        </div>
      </div>

      {state.addCartSuccess && (
        <div className="modern-success-message">
          <div className="success-content"><FaBolt className="bolt-icon" />{state.addCartSuccess}</div>
        </div>
      )}

      {!pincodeId && (
        <div className="modern-pincode-warning">
          <div className="warning-icon">📍</div>
          <div><h3>Select Your Location</h3><p>Please set your pincode to see popular products near you</p></div>
        </div>
      )}

      {renderCarousel()}

      {state.showPincodeModal && (
        <Pincode 
          onClose={() => updateState({ showPincodeModal: false })} 
          onSelect={() => { 
            updateState({ showPincodeModal: false }); 
            loadProducts(); 
          }} 
        />
      )}
    </div>
  );
};

export default PopularProducts;