

import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "../../customer/styles/hero.css"; //  STYLES
import { httpGet } from "../../services/http.service";
import { API_BASE_URL_Image } from "../../services/http.service";

const Hero = () => {
  const [offers, setOffers] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  /* FETCH OFFER IMAGES */
  useEffect(() => {
    const fetchOffers = async () => {
      try {
        const res = await httpGet<any>(`/products/getProductOffers/${localStorage.getItem("pincodeId")}`);

        // Prepare array of { image, productId, storeProductId, productName }
        const offersData = res.data?.data?.flatMap(o =>
          o.Images
            ? o.Images.split(",").map(img => ({
                image: img.trim(),
                productId: o.ProductID,
                storeProductId: o.StoreProductID,
                productName: o.ProductName,
              }))
            : []
        );

        setOffers(offersData || []);
      } catch (err) {
        console.error(err);
      }
    };

    fetchOffers();
  }, []);

  /* AUTO SLIDER */
  useEffect(() => {
    if (!offers.length) return;
    const interval = setInterval(() => {
      handleNext();
    }, 3000);
    return () => clearInterval(interval);
  }, [offers, activeIndex]);

  const handlePrev = () => {
    setActiveIndex(i => (i - 1 + offers.length) % offers.length);
  };

  const handleNext = () => {
    setActiveIndex(i => (i + 1) % offers.length);
  };

  if (!offers.length) return null;

  // Prepare slides for smooth wrap-around
  const slides = [...offers, ...offers.slice(0, 2)];

  return (
    <section className="banner-hero">
      <button className="arrow left-arrow" onClick={handlePrev}>❮</button>

      <div className="hero-cards-wrapper">
        <div
          className="hero-cards-container"
          ref={containerRef}
          style={{
            transform: `translateX(-${activeIndex * 50}%)`,
            transition: "transform 0.5s ease-in-out"
          }}
        >
          {slides.map((offer, idx) => (
            <div
              className="hero-card"
              key={idx}
              style={{ cursor: "pointer" }}
              onClick={() =>
              navigate(`/productdetail/${encodeURIComponent(offer.productName)}`)
            }


            >
              <img
                src={API_BASE_URL_Image + offer.image}
                alt={offer.productName}
                className="hero-card-img"
              />
            </div>
          ))}
        </div>
      </div>

      <button className="arrow right-arrow" onClick={handleNext}>❯</button>
    </section>
  );
};

export default Hero;
