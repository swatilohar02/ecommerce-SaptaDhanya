import React, { useEffect, useState, useRef } from "react";
import Pincode from "../../components/auth/Pincode";
import { API_BASE_URL_Image, httpGet } from "../../services/http.service";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";
import { useNavigate } from "react-router-dom";
import "../styles/PopularProducts.css";

// Icons for the modern design
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { FaFire, FaBolt, FaHeart, FaRegHeart } from "react-icons/fa";

const PopularProducts = () => {
  const [popularProducts, setPopularProducts] = useState([]);
  const [showPincodeModal, setShowPincodeModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [addCartSuccess, setAddCartSuccess] = useState(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  
  
  const scrollContainerRef = useRef(null);
  const pincodeId = localStorage.getItem("pincodeId");
  const { toggleWishlist, isWishlisted } = useWishlist();
  const { cartItems, addToCart } = useCart();
  const navigate = useNavigate();

  /* ================= FETCH POPULAR PRODUCTS ================= */
  useEffect(() => {
    if (!pincodeId) {
      setShowPincodeModal(true);
      setLoading(false);
    } else {
      loadPopularProducts();
    }
  }, [pincodeId]);

  const loadPopularProducts = async () => {
    try {
      setLoading(true);
      const endDateObj = new Date();
      const startDateObj = new Date();
      startDateObj.setDate(endDateObj.getDate() - 30); // Last 30 days
      
      const endDate = endDateObj.toISOString().split('T')[0];
      const startDate = startDateObj.toISOString().split('T')[0];

      const res = await httpGet<any>(`/products/getpopularproducts?pincodeID=${pincodeId}&startDate=${startDate}&endDate=${endDate}`);
      
      const products = res.data?.data || res.data || [];
      
      const mappedProducts = products.map(product => {
        // Normalize IDs to ensure WishlistContext.addToWishlist receives the correct keys
        // The context requires: StoreProductID, ProductID, ProductName, ProfileUrl, Quantity, Unit
        return {
          ...product,
          StoreProductID: product.StoreProductID || product.storeProductID || 0,
          ProductID: product.ProductID || product.productID || 0,
          ProductName: product.ProductName || product.productName || "",
          ProfileUrl: product.ProfileUrl || product.profileUrl || "",
          Quantity: product.Quantity || product.quantity || 0,
          Unit: product.Unit || product.unit || "",
          Rate: product.Rate || product.rate || 0,
          CalculatedAmount: product.CalculatedAmount || product.calculatedAmount || 0,
          BrandID: product.BrandID || product.brandID || 0,
          SubProduct: product.SubProduct || product.subProduct || 0,
        };
      });
      
      setPopularProducts(mappedProducts);
    } catch (error) {
      console.error("Error loading popular products:", error);
      setPopularProducts([]);
    } finally {
      setLoading(false);
    }
  };

  // Check if product is in cart - SAME AS Products.jsx
  const isInCart = (id) => {
    return cartItems.some((i) => i.StoreProductID === id);
  };

  /* ================= HANDLE ADD TO CART - SAME AS Products.jsx ================= */
  const handleAddToCart = (e, product) => {
    e.stopPropagation();
    e.preventDefault();
    
    addToCart(product);
   // setAddCartSuccess(`🎉 Added "${product.ProductName}" to cart!`);
    
    setTimeout(() => {
      setAddCartSuccess(null);
    }, 3000);
  };

  /* ================= HANDLE BUY NOW - SAME AS Products.jsx ================= */
  const handleBuyNow = (e, product) => {
    e.stopPropagation();
    e.preventDefault();  

    
    // Navigate to checkout
    navigate("/Checkout", {
      state: {
        isBuyNow: true,
        product: { ...product, Quantity: 1 },
      },
    });
  };

  // Carousel navigation - 4 products per slide
  const nextSlide = () => {
    if (currentSlide < Math.ceil(popularProducts.length / 4) - 1) {
      setCurrentSlide(currentSlide + 1);
    }
  };

  const prevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  const goToSlide = (index) => {
    setCurrentSlide(index);
  };

  /* ================= RENDER MODERN POPULAR PRODUCTS ================= */
  return (
    <div className="modern-popular-section">
      {/* SECTION HEADER WITH BADGE */}
      <div className="section-header-modern">
        <div className="header-content">
          <div className="title-badge">
            <FaFire className="fire-icon" />
            <span>TRENDING NOW</span>
          </div>
          <h2 className="main-title">
            Popular <span className="highlight">Products</span>
          </h2>
          <p className="section-subtitle">
            Most loved by our customers this week
          </p>
        </div>
        
        <div className="carousel-controls">
          <button className="nav-btn prev-btn" onClick={prevSlide} disabled={currentSlide === 0}>
            <FiChevronLeft />
          </button>
          <div className="slide-indicators">
            {Array.from({ length: Math.ceil(popularProducts.length / 4) }).slice(0, 5).map((_, idx) => (
              <span 
                key={idx} 
                className={`indicator ${currentSlide === idx ? 'active' : ''}`}
                onClick={() => goToSlide(idx)}
              />
            ))}
          </div>
          <button 
            className="nav-btn next-btn" 
            onClick={nextSlide} 
            disabled={currentSlide >= Math.ceil(popularProducts.length / 4) - 1}
          >
            <FiChevronRight />
          </button>
        </div>
      </div>

      {/* SUCCESS MESSAGE */}
      {addCartSuccess && (
        <div className="modern-success-message">
          <div className="success-content">
            <FaBolt className="bolt-icon" />
            {addCartSuccess}
          </div>
        </div>
      )}

      {/* PINCODE WARNING */}
      {!pincodeId && (
        <div className="modern-pincode-warning">
          <div className="warning-icon">📍</div>
          <div>
            <h3>Select Your Location</h3>
            <p>Please set your pincode to see popular products near you</p>
          </div>
        </div>
      )}

      {/* LOADING STATE */}
      {loading && (
        <div className="modern-loading">
          <div className="loading-spinner"></div>
          <h3>Discovering Popular Products</h3>
          <p>Finding what's trending in your area...</p>
        </div>
      )}

      {/* MODERN CAROUSEL - 4 PRODUCTS PER ROW */}
      {!loading && popularProducts.length > 0 ? (
        <div className="modern-carousel-container">
          <div 
            className="modern-carousel" 
            ref={scrollContainerRef}
            style={{ 
              transform: `translateX(-${currentSlide * 100}%)`,
              transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
          >
            {Array.from({ length: Math.ceil(popularProducts.length / 4) }).map((_, slideIndex) => (
              <div className="modern-slide" key={slideIndex}>
                <div className="modern-grid-four">
                  {popularProducts.slice(slideIndex * 4, slideIndex * 4 + 4).map((product, index) => {
                    const storeProductID = product.StoreProductID;
                    const inCart = isInCart(storeProductID);
                    const isLiked = isWishlisted(storeProductID);
                    
                    const rate = parseFloat(product.Rate) || 0;
                    const calculatedAmount = parseFloat(product.CalculatedAmount) || rate;
                    const hasDiscount = rate > 0 && calculatedAmount > 0 && rate > calculatedAmount;
                    const discountPercent = hasDiscount 
                      ? Math.round(((rate - calculatedAmount) / rate) * 100)
                      : 0;
                    
                    const displayPrice = calculatedAmount > 0 ? calculatedAmount : rate;
                    
                    const quantity = product.Quantity || 1;
                    const unit = product.Unit || "unit";
                    
                    return (
                      <div 
                        className="modern-product-card" 
                        key={`${slideIndex}-${storeProductID}-${index}`}
                        onClick={() => {
                          if (product.ProductName) {
                            navigate(`/productdetail/${encodeURIComponent(product.ProductName)}`);
                          }
                        }}
                      >
                        {/* CARD BADGE */}
                        <div className="card-badge">
                          <FaFire className="badge-icon" />
                          <span>POPULAR</span>
                        </div>

                        {/* WISHLIST BUTTON */}
                        <button
                          className={`modern-wishlist-btn ${isLiked ? 'active' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWishlist(product);
                          }}
                        >
                          {isLiked ? <FaHeart className="heart-icon liked" /> : <FaRegHeart className="heart-icon" />}
                        </button>

                        {/* DISCOUNT BADGE */}
                        {hasDiscount && discountPercent > 0 && (
                          <div className="modern-discount-badge">
                            <span className="discount-percent">{discountPercent}% OFF</span>
                          </div>
                        )}

                        {/* PRODUCT IMAGE */}
                        <div className="modern-product-img">
                          <div className="image-wrapper">
                            <img
                              src={
                                product.ProfileUrl
                                  ? `${API_BASE_URL_Image}${product.ProfileUrl}`
                                  : ""
                              }
                              alt={product.ProductName || `Product ${index + 1}`}
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = "";
                              }}
                              loading="lazy"
                            />
                          </div>
                        </div>

                        {/* PRODUCT INFO */}
                        <div className="modern-product-info">
                          {/* PRODUCT NAME - Left Aligned */}
                          <h3 className="modern-product-name">
                            {product.ProductName || product.name || `Product ${index + 1}`}
                          </h3>

                          {/* WEIGHT/QUANTITY */}
                          <div className="modern-product-specs">
                            <span className="weight-badge">
                              {quantity} {unit}
                            </span>
                          </div>

                          {/* PRICE SECTION */}
                          <div className="modern-price-section">
                            <div className="price-main">
                              <span className="price-currency">₹</span>
                              <span className="price-amount">{displayPrice % 1 === 0 ? displayPrice : displayPrice.toFixed(2)}</span>
                            </div>
                            
                            {/* M.R.P and Save on the same line */}
                            {hasDiscount && rate > 0 && rate !== displayPrice && (
                              <div className="price-details-row">
                                <div className="original-price-modern">
                                  <span className="original-label">M.R.P.</span>
                                  <span className="strike-price">₹{rate % 1 === 0 ? rate : rate.toFixed(2)}</span>
                                </div>
                                <div className="price-save">
                                  <span className="save-amount">
                                    Save ₹{(rate - displayPrice).toFixed(2)}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* ACTION BUTTONS - SAME AS Products.js */}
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
                              // <button
                              //   className="add-cart-modern"
                              //   onClick={(e) => handleAddToCart(e, product)}
                              // >
                              //   🛒 Add to Cart
                              // </button>
                               <button
                                  className="add-cart-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    addToCart(product);
                                  }}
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
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : !loading && pincodeId ? (
        <div className="modern-no-results">
          <div className="no-results-icon">🔥</div>
          <h3>No Trending Products Found</h3>
          <p>Popular products will appear here based on your location</p>
          <button className="refresh-btn" onClick={loadPopularProducts}>
            Refresh Popular Products
          </button>
        </div>
      ) : null}

      {showPincodeModal && (
        <Pincode
          onClose={() => setShowPincodeModal(false)}
          onSelect={() => {
            setShowPincodeModal(false);
            loadPopularProducts();
          }}
        />
      )}
    </div>
  );
};

export default PopularProducts;