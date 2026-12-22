import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import "../styles/productDetail.css";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { API_BASE_URL_Image, httpGet } from "../../services/http.service";
import { toast } from "react-toastify";

const ProductDetail = () => {
  const location = useLocation();
  const { productName, productId } = location.state || {};
  const navigate = useNavigate();

  const pincodeId = localStorage.getItem("pincodeId");
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const userId = user?.userId || null;

  const { cartItems, addToCart, updateQuantity } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [product, setProduct] = useState<any>(null);
  const [galleryImages, setGalleryImages] = useState<any[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  // Local state for quantity and price
  const [localQuantity, setLocalQuantity] = useState(1);
  const [localPrice, setLocalPrice] = useState(0);

  // Find if product is in cart and get its quantity
  const cartItem = cartItems.find(
    (item: any) => item.StoreProductID === product?.StoreProductID
  );
  const isInCart = !!cartItem;
  
  // Use cart quantity if product is in cart, otherwise use local quantity
  const displayQuantity = isInCart ? cartItem.Quantity : localQuantity;
  const displayPrice = isInCart 
    ? Number(product?.CalculatedAmount) * cartItem.Quantity 
    : localPrice;

  /* ================= HELPERS ================= */
  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return isNaN(date.getTime())
      ? ""
      : date.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
  };

  /* ================= FETCH PRODUCT ================= */
  useEffect(() => {
    if (!productId || !pincodeId) return;

    const fetchProduct = async () => {
      try {
        const res = await httpGet(`/products/productsbyname/${encodeURIComponent(productName)}/${pincodeId}`);

        const productData = res.data?.data?.[0] || null;
        setProduct(productData);
        
        setLocalPrice(productData?.CalculatedAmount || 0);
        setLocalQuantity(1);

        if (productData?.ProductID) {
          const imgRes = await httpGet(`/productImages/${productData.ProductID}`);
          const images = imgRes.data?.data || [];
          setGalleryImages(images);
          setActiveImageIndex(0);
        }
      } catch (err) {
        console.error("Product fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [productId, pincodeId, productName]);

  /* ================= FETCH REVIEWS ================= */
  useEffect(() => {
    if (!product?.ProductID) return;

    const fetchReviews = async () => {
      try {
        setReviewsLoading(true);
        const res = await httpGet(`/reviews/getreviewbyproductuserid/${product.ProductID}/${userId || 0}`);
        setReviews(Array.isArray(res.data?.data) ? res.data.data : []);
      } catch (err) {
        console.error("Review fetch error:", err);
        setReviews([]);
      } finally {
        setReviewsLoading(false);
      }
    };

    fetchReviews();
  }, [product?.ProductID, userId]);

  /* ================= OPEN LOGIN MODAL ================= */
  const openLoginModal = (productData = null) => {
    const event = new CustomEvent('openLoginModal', { 
      detail: productData 
    });
    window.dispatchEvent(event);
  };

  /* ================= QUANTITY HANDLERS ================= */
  const handleIncrement = () => {
    if (isInCart) {
      // If product is in cart, update cart quantity
      updateQuantity(cartItem, "add");
    } else {
      // Otherwise update local state
      setLocalQuantity(prev => prev + 1);
      if (product) {
        setLocalPrice(prev => Number(product.CalculatedAmount) * (localQuantity + 1));
      }
    }
  };

  const handleDecrement = () => {
    if (isInCart) {
      // If product is in cart, update cart quantity
      if (cartItem.Quantity <= 1) return;
      updateQuantity(cartItem, "minus");
    } else {
      // Otherwise update local state
      if (localQuantity <= 1) return;
      setLocalQuantity(prev => prev - 1);
      if (product) {
        setLocalPrice(prev => Number(product.CalculatedAmount) * (localQuantity - 1));
      }
    }
  };

  /* ================= WISHLIST HANDLER ================= */
  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product);
  };

  /* ================= ADD TO CART ================= */
  const handleAddToCart = async () => {
    // Pass the selected quantity directly to addToCart
    await addToCart(product, localQuantity);
    
    toast.success(`${localQuantity} item(s) added to cart!`);
  };

  /* ================= BUY NOW ================= */
  const handleBuyNow = () => {
    const token = localStorage.getItem("token");
    if (!token) {
      openLoginModal({
        product: {
          StoreID: product.StoreID,
          StoreProductID: product.StoreProductID,
          ProductName: product.ProductName,
          Quantity: isInCart ? cartItem.Quantity : localQuantity,
          Rate: product.Rate,
          Amount: isInCart ? Number(product.CalculatedAmount) * cartItem.Quantity : localPrice,
          CalculatedAmount: isInCart ? Number(product.CalculatedAmount) * cartItem.Quantity : localPrice,
          ProfileUrl: product.ProfileUrl,
          CategoryName: product.CategoryName,
        }
      });
      return;
    }

    navigate("/Checkout", {
      state: {
        isBuyNow: true,
        product: {
          ...product,
          Quantity: isInCart ? cartItem.Quantity : localQuantity,
          Amount: isInCart ? Number(product.CalculatedAmount) * cartItem.Quantity : localPrice,
          CalculatedAmount: isInCart ? Number(product.CalculatedAmount) * cartItem.Quantity : localPrice
        },
      },
    });
  };

  /* ================= IMAGE GALLERY HANDLERS ================= */
  const handlePrevImage = () => {
    setActiveImageIndex((prev) => 
      prev === 0 ? allImages.length - 1 : prev - 1
    );
  };

  const handleNextImage = () => {
    setActiveImageIndex((prev) => 
      prev === allImages.length - 1 ? 0 : prev + 1
    );
  };

  const handleThumbnailClick = (index: number) => {
    setActiveImageIndex(index);
  };

  const getFullImageUrl = (imageUrl: string) => {
    if (!imageUrl) return '';
    const baseUrl = API_BASE_URL_Image.endsWith('/') ? API_BASE_URL_Image : API_BASE_URL_Image + '/';
    const cleanImageUrl = imageUrl.startsWith('/') ? imageUrl.substring(1) : imageUrl;
    return baseUrl + cleanImageUrl;
  };

  const allImages = [];
  
  if (product?.ProfileUrl) {
    allImages.push({ 
      ImageUrl: product.ProfileUrl, 
      isProfile: true,
      source: 'profile'
    });
  }
  
  if (galleryImages.length > 0) {
    const galleryWithoutProfile = galleryImages.filter(
      img => img.ImageUrl !== product?.ProfileUrl
    );
    allImages.push(...galleryWithoutProfile);
  }

  const hasMultipleImages = allImages.length > 1;

  const getActiveImageUrl = () => {
    if (allImages.length > 0 && allImages[activeImageIndex]) {
      return getFullImageUrl(allImages[activeImageIndex].ImageUrl);
    }
    return 'https://via.placeholder.com/300x300?text=No+Image';
  };

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((acc: number, r: any) => acc + (r.Rating5 || 0), 0) / reviews.length).toFixed(1)
    : 0;

  // ========== PRICE CALCULATIONS FOR TRANSPARENCY ==========
  // Use Discounts field directly (it's percentage)
  const discountPercentage = product?.Discounts || 0;
  
  // Calculate savings amount
  const savingsPerUnit = product ? Number(product.Rate) - Number(product.CalculatedAmount) : 0;
  const totalSavings = savingsPerUnit * (isInCart ? cartItem.Quantity : localQuantity);
  
  // Calculate GST breakdown - ONLY if GST exists
  const gstRate = (product?.Cgst || 0) + (product?.Sgst || 0);
  const hasGst = gstRate > 0;
  
  let priceAfterDiscount = 0;
  let gstAmount = 0;
  
  if (hasGst && product) {
    const mrpTotal = Number(product.Rate || 0) * (isInCart ? cartItem.Quantity : localQuantity);
    const discountAmount = (mrpTotal * discountPercentage) / 100;
    priceAfterDiscount = mrpTotal - discountAmount;
    gstAmount = displayPrice - priceAfterDiscount;
  }

  if (!product) return <p className="spd-error-text">Product not found</p>;

  return (
    <div className="spd-container">
      <div className="spd-breadcrumb">
        <span className="spd-breadcrumb-home" onClick={() => navigate("/")}>
          <i className="fas fa-home"></i> Home
        </span>
        <span className="spd-breadcrumb-separator">›</span>
        <span className="spd-breadcrumb-current">{product.ProductName}</span>
      </div>

      <div className="spd-main-wrapper">
        <div className="spd-image-section">
          <div className="spd-image-main-container">
            <img 
              src={getActiveImageUrl()} 
              alt={product.ProductName}
              className="spd-image-main"
              onError={(e) => {
                e.currentTarget.src = 'https://via.placeholder.com/300x300?text=Image+Not+Found';
              }}
            />
            
            <button 
              className={`spd-wishlist-btn ${isWishlisted(product?.StoreProductID) ? 'spd-wishlist-active' : ''}`}
              onClick={handleWishlistToggle}
            >
              {isWishlisted(product?.StoreProductID) ? "❤️" : "♡"}
            </button>
            
            {hasMultipleImages && (
              <>
                <button className="spd-arrow spd-left-arrow" onClick={handlePrevImage}>
                  ❮
                </button>
                <button className="spd-arrow spd-right-arrow" onClick={handleNextImage}>
                  ❯
                </button>
              </>
            )}
          </div>

          {hasMultipleImages && (
            <div className="spd-image-counter">
              {activeImageIndex + 1} / {allImages.length}
            </div>
          )}

          {hasMultipleImages && (
            <div className="spd-thumbnail-gallery">
              {allImages.map((img: any, idx: number) => {
                const url = getFullImageUrl(img.ImageUrl);
                return (
                  <div
                    key={idx}
                    className={`spd-thumbnail-item ${activeImageIndex === idx ? 'spd-thumbnail-item-active' : ''}`}
                    onClick={() => handleThumbnailClick(idx)}
                  >
                    <img 
                      src={url} 
                      alt={`${product.ProductName} - ${idx + 1}`}
                      onError={(e) => {
                        e.currentTarget.src = 'https://via.placeholder.com/50x50?text=Error';
                      }}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="spd-info-section">
          <h1 className="spd-product-title">{product.ProductName}</h1>
          
          <div className="spd-meta-info">
            <span className="spd-unit-badge">
              {product.SubProduct} {product.Unit}
            </span>
            <span className="spd-brand-info">
              <i className="fas fa-tag"></i>
              <span className="spd-brand-name">{product.BrandName || "SaptaDhanya"}</span>
            </span>
          </div>

          <div className="spd-description-box">
            {product.Descriptions || "No description available"}
          </div>

          {/* ===== PRICING SECTION WITH CONDITIONAL GST BREAKDOWN ===== */}
          <div className="spd-pricing-section">
            <div className="spd-price-row">
              <span className="spd-current-price">₹{displayPrice}</span>
              {Number(product.Rate) > Number(product.CalculatedAmount) && (
                <>
                  <span className="spd-old-price">₹{Number(product.Rate) * (isInCart ? cartItem.Quantity : localQuantity)}</span>
                  <span className="spd-save-badge">{discountPercentage}% OFF</span>
                </>
              )}
            </div>
            
            {/* GST Breakdown - ONLY shows when GST > 0 */}
            {hasGst && (
              <div className="spd-gst-note">
                ₹{priceAfterDiscount.toFixed(2)} + ₹{gstAmount.toFixed(2)} GST ({gstRate}%)
              </div>
            )}
            
            {Number(product.Rate) > Number(product.CalculatedAmount) && (
              <div className="spd-savings-detail">
                Save ₹{totalSavings.toFixed(2)}
              </div>
            )}

            {/* ===== DELIVERY CHARGES MESSAGE - EXACTLY AS REQUESTED ===== */}
            <div className="spd-delivery-charges">
              <i className="fas fa-truck"></i>
              <span>Delivery charges: ₹0 to ₹40 (depending on your location)</span>
            </div>
          </div>

          <div className="spd-qty-section">
            <div className="spd-qty-control">
              <button 
                type="button"
                className="spd-qty-btn"
                onClick={handleDecrement}
                disabled={isInCart ? cartItem.Quantity <= 1 : localQuantity <= 1}
              > − </button>
              <span className="spd-qty-value">{displayQuantity}</span>
              <button 
                type="button"
                className="spd-qty-btn"
                onClick={handleIncrement}
              > + </button>
            </div>
          </div>

          <div className="spd-action-row">
            {!isInCart ? (
              <button className="spd-cart-button" onClick={handleAddToCart}>
                <i className="fas fa-shopping-cart"></i>
                Add to Cart
              </button>
            ) : (
              <button
                className="spd-cart-button"
                onClick={() => navigate("/cart")}
              >
                <i className="fas fa-shopping-cart"></i>
                Go to Cart
              </button>
            )}

            <button className="spd-buy-button" onClick={handleBuyNow}>
              <i className="fas fa-bolt"></i>
              Buy Now
            </button>
          </div>
        </div>
      </div>

      <div className="spd-reviews-container">
        <div className="spd-reviews-header">
          <h2>Customer Reviews</h2>
        </div>

        {reviewsLoading ? (
          <div className="spd-loading">Loading reviews...</div>
        ) : reviews.length === 0 ? (
          <div className="spd-no-reviews">
            <i className="fas fa-comment"></i>
            <p>No reviews yet. Be the first to review this product!</p>
          </div>
        ) : (
          <div className="spd-reviews-grid">
            {reviews.slice(0, 2).map((r: any) => (
              <div key={r.ReviewID} className="spd-review-item">
                <div className="spd-review-header">
                  <div className="spd-reviewer-details">
                    <div className="spd-reviewer-avatar">
                      {r.FullName?.charAt(0) || "U"}
                    </div>
                    <div>
                      <h4 className="spd-reviewer-name">{r.FullName}</h4>
                      <div className="spd-review-stars">
                        {"★".repeat(r.Rating5 || 0)}
                        {"☆".repeat(5 - (r.Rating5 || 0))}
                      </div>
                    </div>
                  </div>
                  <span className="spd-review-date">{formatDate(r.ReviewDate)}</span>
                </div>
                <p className="spd-review-content">
                  {r.ReviewText || "No review text provided."}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDetail;