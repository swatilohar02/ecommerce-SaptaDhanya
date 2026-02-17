import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "leaflet/dist/leaflet.css";

import App from "./App";
import ThemeProvider from "./utils/ThemeContext";
import { CartProvider } from "./customer/context/CartContext";
import { WishlistProvider } from "./customer/context/WishlistContext";

import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <WishlistProvider>
          <CartProvider>
            <App />
          </CartProvider>
        </WishlistProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
