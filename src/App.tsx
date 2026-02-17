
// import React, { useEffect } from "react";
// import { Routes, Route, useLocation } from "react-router-dom";

// import PublicLayout from "./components/layout/PublicLayout";
// import Cart from "./customer/pages/Cart";
// import Wishlist from "./customer/pages/Wishlist";
// import Products from "./customer/pages/Products";
// import Login from "./components/auth/Login";
// import Signup from "./components/auth/Signup";

// /* Admin */
// import Dashboard from "./admin/pages/Dashboard";
// import BrandManagement from "./admin/pages/BrandManagement";
// import CategoryManagement from "./admin/pages/CategoryManagement";
// import ProductManagement from "./admin/pages/ProductManagement";
// import { v4 as uuidv4 } from "uuid";
// import "./css/style.css";
// import "./charts/ChartjsConfig.jsx";
// import Header from "./components/auth/Header";
// import ProfilePage from "./customer/pages/Profilepage";
// import OrderDetails from "./customer/pages/OrderDetails";
// import Checkout from "./customer/pages/Checkout";
// import ProductDetail from "./customer/pages/ProductDetail";


// const App: React.FC = () => {
//   const location = useLocation();

//   useEffect(() => {
//     window.scrollTo({ top: 0 });
//   }, [location.pathname]);

//   useEffect(() => {
//     let deviceId = localStorage.getItem("deviceId");

//     if (!deviceId) {
//       deviceId = uuidv4();
//       localStorage.setItem("deviceId", deviceId);
//     }
//   },[]);

//   return (
//     <>
//       {/* <Header
//         searchQuery={""}
//         setSearchQuery={function (query: string): void {
//           throw new Error("Function not implemented.");
//         }}
//       /> */}

//       <Routes>
//         {/* 🌍 PUBLIC ROUTES */}
//         <Route element={<PublicLayout />}>
//           <Route index element={<div />} /> {/* Empty div because Products is already in PublicLayout */}

//           <Route path="login" element={<Login />} />
//           <Route path="signup" element={<Signup />} />
//            <Route path="/cart" element={<Cart />} />
//         <Route path="/profile" element={<ProfilePage />} />
//         <Route path="/order-details/:id" element={<OrderDetails />} />
//         <Route path='/checkout' element={<Checkout />} />
//         <Route path="/product-details" element={<ProductDetail />} />
//         <Route path="/wishlist" element={<Wishlist />} />
//         </Route>

       


//         {/* 🔐 ADMIN ROUTES */}
//         <Route path="/admin" element={<Dashboard />} />
//         <Route path="/brands" element={<BrandManagement />} />
//         <Route path="/categories" element={<CategoryManagement />} />
//         <Route path="/productmanagement" element={<ProductManagement />} />
//       </Routes>
//     </>
//   );
// };

// export default App;


import React, { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";

import PublicLayout from "./components/layout/PublicLayout";

/* Customer pages */
import Cart from "./customer/pages/Cart";
import Wishlist from "./customer/pages/Wishlist";
import Login from "./components/auth/Login";
import Signup from "./components/auth/Signup";
import ProfilePage from "./customer/pages/Profilepage";
import OrderDetails from "./customer/pages/OrderDetails";
import Checkout from "./customer/pages/Checkout";
import ProductDetail from "./customer/pages/ProductDetail";

/* Admin */
import Dashboard from "./admin/pages/Dashboard";
import BrandManagement from "./admin/pages/BrandManagement";
import CategoryManagement from "./admin/pages/CategoryManagement";
import ProductManagement from "./admin/pages/ProductManagement";
import ProductForm from "./admin/pages/ProductForm";
import Orderstatusandrolemap from "./admin/pages/Orderstatusandrolemap";
import "./css/style.css";
import "./charts/ChartjsConfig.jsx";
import Delivered from "./admin/pages/Delivered";
import Orderdetails from "./admin/pages/OrderDetails";
import StoreManagement from "./admin/pages/StoreManagement";
import RoleManagement from "./admin/pages/RoleManagement";
import OfferManagement from "./admin/pages/OfferManagement";
import PincodeManagement from "./admin/pages/PincodeManagement";
import StoreForm from "./admin/pages/StoreForm";
import OrderSum from "./customer/pages/OrderSum";
// import MapPicker from "./admin/pages/MapPicker";

const App: React.FC = () => {
  const location = useLocation();

  /* Scroll top on page change */
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  /* Create device id once */
  useEffect(() => {
    let deviceId = localStorage.getItem("deviceId");
    if (!deviceId) {
      deviceId = uuidv4();
      localStorage.setItem("deviceId", deviceId);
    }
  }, []);

  return (
    <Routes>
      {/* 🌍 PUBLIC CUSTOMER ROUTES */}
      <Route element={<PublicLayout />}>
        <Route index element={<div />} />

        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />
        <Route path="cart" element={<Cart />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="order-details/:id" element={<OrderDetails />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="product-details" element={<ProductDetail />} />
        <Route path="wishlist" element={<Wishlist />} />
       <Route path="ordersum" element={<OrderSum />} />
      </Route>

      {/* 🔐 ADMIN ROUTES */}
      <Route path="/admin" element={<Dashboard />} />
      <Route path="/brands" element={<BrandManagement />} />
      <Route path="/categories" element={<CategoryManagement />} />
      <Route path="/categorymodal" element={<CategoryManagement />} />
      <Route path="/productmanagement" element={<ProductManagement />} />
      <Route path="/orderstatusandrolemap" element={<Orderstatusandrolemap />} />
      <Route path="/orderdetails" element={<Orderdetails />} />
      <Route path="/delivered" element={<Delivered />} />
      <Route path="/stores" element={<StoreManagement />} />
      <Route path="/rolemanagement" element={<RoleManagement />} />
      <Route path="/pincodemanagement" element={<PincodeManagement />} />
      <Route path="/offermanagement" element={<OfferManagement />} />
      <Route path="/products/add" element={<ProductForm mode="ADD" />} />
      <Route path="/products/edit/:id" element={<ProductForm mode="EDIT" />} />
      <Route path="/store/add" element={<StoreForm mode="ADD" />} />
      <Route path="/store/edit/:id" element={<StoreForm mode="EDIT" />} />
      {/* <Route path="/map-picker" element={<MapPicker />} /> */}
    </Routes>
  );
};

export default App;
