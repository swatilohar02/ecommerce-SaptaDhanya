
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import "../styles/productDetail.css";
import { useCart } from "../context/CartContext";
import { API_BASE_URL_Image, httpGet } from "../../services/http.service";


const ProductDetail = () => {
  const location = useLocation();

  const { productName, productId } = location.state || {};
  const navigate = useNavigate();

  const pincodeId = localStorage.getItem("pincodeId");
  const user = JSON.parse(localStorage.getItem("user"));
  const userId = user?.userId || null;

  const { cartItems, addToCart, updateQuantity, fetchCart } = useCart();

  const [product, setProduct] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const [activeImage, setActiveImage] = useState("");
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  const [localQuantity, setLocalQuantity] = useState(1); // user controlled before add
  const [price, setPrice] = useState(0); // dynamic price after API

  /* ================= HELPERS ================= */
  const syncPriceFromCart = () => {
  const updatedItem = cartItems.find(
    (item) => item.StoreProductID === product?.StoreProductID
  );

  if (updatedItem) {
    setLocalQuantity(updatedItem.Quantity);
    setPrice(updatedItem.CalculatedAmount || updatedItem.Amount);
  }
};

  const formatDate = (dateString) => {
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

  // 🔹 ONLY for Buy Now price recalculation
const fetchPriceForQuantity = async (qty) => {
  try {

    const res = await httpGet(`/products/productsbyname/${encodeURIComponent(productId)}/${pincodeId}`);
    // const res = await axios.get(
    //   `${API_BASE_URL}/products/productsbyname/${encodeURIComponent(
    //     id
    //   )}/${pincodeId}`
    // );

    const productData = res.data?.data?.[0];
    if (productData) {
      // backend already calculates based on Quantity
      setPrice(productData.CalculatedAmount * qty);
    }
  } catch (err) {
    console.error("Price recalculation failed", err);
  }
};

  /* ================= FETCH PRODUCT ================= */
  useEffect(() => {
    if (!productId || !pincodeId) return;

    const fetchProduct = async () => {
      try {
        // const res = await axios.get(
        //   `${API_BASE_URL}/products/productsbyname/${encodeURIComponent(
        //     id
        //   )}/${pincodeId}`
        // );

        const res = await httpGet(`/products/productsbyname/${encodeURIComponent(productName)}/${pincodeId}`);

        const productData = res.data?.data?.[0] || null;
        setProduct(productData);
        setPrice(productData?.CalculatedAmount || 0);

        if (productData?.ProfileUrl) {
          setActiveImage(API_BASE_URL_Image + productData.ProfileUrl);
        }

        if (productData?.StoreProductID) {
          // const imgRes = await axios.get(
          //   `${API_BASE_URL}/productImages/${productData.StoreProductID}`
          // );

          const imgRes = await httpGet(`/productImages/${productData.StoreProductID}`);
          setGalleryImages(imgRes.data?.data || []);
        }
      } catch (err) {
        console.error("Product fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [productId, pincodeId]);

  /* ================= FETCH REVIEWS ================= */
  useEffect(() => {
    if (!product?.ProductID) return;

    const fetchReviews = async () => {
      try {
        setReviewsLoading(true);
        // const res = await getReviewsByProductId(product.ProductID, 0);
        const res = await httpGet(`/reviews/product/${product.ProductID}/0`);
        setReviews(Array.isArray(res.data?.data) ? res.data.data : []);
      } catch (err) {
        console.error("Review fetch error:", err);
        setReviews([]);
      } finally {
        setReviewsLoading(false);
      }
    };

    fetchReviews();
  }, [product?.ProductID]);

  /* ================= SYNC QUANTITY WITH CART ================= */
  const cartItem = cartItems.find(
    (item) => item.StoreProductID === product?.StoreProductID
  );

  useEffect(() => {
    if (cartItem) {
      setLocalQuantity(cartItem.Quantity);
      setPrice(cartItem.TotalAmount || cartItem.CalculatedAmount);
    }
  }, [cartItem]);

  useEffect(() => {
  if (product && cartItems.length > 0) {
    syncPriceFromCart();
  }
}, [cartItems]);

  /* ================= QUANTITY HANDLERS ================= */
  const handleIncrement = async () => {
  if (!userId) {
    navigate("/Login");
    return;
  }

  const newQuantity = localQuantity + 1;
  setLocalQuantity(newQuantity);

  if (cartItem) {
    await updateQuantity(cartItem, "add");
    await fetchCart();
  } else {
    // ✅ FIX: update price when NOT in cart
    setPrice(product.CalculatedAmount * newQuantity);
  }
};

  const handleDecrement = async () => {
  if (!userId) {
    navigate("/Login");
    return;
  }

  if (localQuantity === 1) return;

  const newQuantity = localQuantity - 1;
  setLocalQuantity(newQuantity);

  if (cartItem) {
    await updateQuantity(cartItem, "minus");
    await fetchCart();
  } else {
    // FIX: update price when NOT in cart
    setPrice(product.CalculatedAmount * newQuantity);
  }
};


  /* ================= ADD TO CART ================= */
  const handleAddToCart = async () => {
    if (!userId) {
      navigate("/Login");
      return;
    }

    // Update quantity to cart via API
    for (let i = 0; i < localQuantity; i++) {
      await addToCart(product);
    }

    await fetchCart();
  };
  //check if in cart
    const isInCart = cartItems.some(
    (item) => item.StoreProductID === product?.StoreProductID
  );

  /* ================= BUY NOW ================= */
  const handleBuyNow = () => {
  if (!userId) {
    navigate("/Login");
    return;
  }

  navigate("/Checkout", {
    state: {
      isBuyNow: true,
      product: {
        StoreID: product.StoreID,
        StoreProductID: product.StoreProductID,
        ProductName: product.ProductName,
        Quantity: localQuantity,
        Rate: product.Rate,
        Amount: price,
        CalculatedAmount: price,
        ProfileUrl: product.ProfileUrl,
        CategoryName: product.CategoryName,
      },
    },
  });
};


  if (!product) return <p className="error-text">Product not found</p>;

  return (
    <div className="product-detail-container">
      {/* BREADCRUMB */}
      <div className="breadcrumb">
        <span className="breadcrumb-home" onClick={() => navigate("/")}>
          🏠 Home
        </span>
        <span className="breadcrumb-separator">›</span>
        <span className="breadcrumb-current">{product.ProductName}</span>
      </div>

      <div className="product-detail-wrapper">
        {/* LEFT IMAGE */}
        <div className="image-section">
          <div className="main-image">
            <img src={activeImage} alt={product.ProductName} />
          </div>

          {galleryImages.length > 0 && (
            <div className="thumbnails">
              {galleryImages.map((img, idx) => {
                const url = API_BASE_URL_Image + img.ImageUrl;
                return (
                  <img
                    key={idx}
                    src={url}
                    className={activeImage === url ? "active" : ""}
                    onClick={() => setActiveImage(url)}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT INFO */}
        <div className="info-section">
          <h1>{product.ProductName}</h1>
          <span
            className="pd-unit"
            style={{ fontSize: "12px", fontWeight: "bold" }}
          >
            {product.Quantity} {product.Unit}
          </span>
          <p className="brand">{product.BrandName || "SaptaDhanya"}</p>

          <p className="description">
            {product.Descriptions || "No description available"}
          </p>

          <div className="pd-price-row">
            <span className="pd-price">₹{price}</span>
            {product.Rate > price && (
              <>
                <span className="pd-original-price">₹{product.Rate}</span>
                <span className="pd-discount">
                  {Math.round(((product.Rate - price) / product.Rate) * 100)}%
                  OFF
                </span>
              </>
            )}
          </div>

         {/* ALWAYS SHOW QUANTITY */}
          <div className="quantity-control">
            <button 
              type="button"
              onClick={handleDecrement}
              disabled={localQuantity <= 1}
            > − </button>
            <span>{localQuantity}</span>
            <button 
              type="button"
              onClick={handleIncrement}
            > + </button>
          </div>

          {/* ALWAYS SHOW ADD TO CART */}
          <div className="actions">
            {!isInCart ? (
              <button className="add-cart-btn" onClick={handleAddToCart}>
                🛒 Add to Cart
              </button>
            ) : (
              <button
                className="add-cart-btn"
                onClick={() => navigate("/cart")}
              >
                🛍 Go to Cart
              </button>
            )}

            <button className="buy-now-btn" onClick={handleBuyNow}>
              ⚡ Buy Now
            </button>
          </div>
        </div>
      </div>

      {/* REVIEWS */}
      <div className="reviews-section">
        <h2>Customer Reviews</h2>
        {!reviewsLoading && reviews.length === 0 && <p>No reviews yet</p>}

        <div className="reviews-grid">
          {reviews.map((r) => (
            <div key={r.ReviewID} className="review-card">
              <div className="review-header">
                <div style={{ display: "flex", gap: "10px" }}>
                  <div className="review-avatar">
                    {r.FullName?.charAt(0) || "U"}
                  </div>
                  <div>
                    <h4 className="review-name">{r.FullName}</h4>
                    <div className="review-stars">
                      {"★".repeat(r.Rating5 || 0)}
                      {"☆".repeat(5 - (r.Rating5 || 0))}
                    </div>
                  </div>
                </div>
                <span className="review-date">{formatDate(r.ReviewDate)}</span>
              </div>
              <p className="review-text">
                {r.ReviewText || "No review text provided."}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;


