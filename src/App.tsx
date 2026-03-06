import React, { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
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
import OrderSum from "./customer/pages/OrderSum";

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
import Orderdetails from "./admin/pages/Orderdetails";
import StoreManagement from "./admin/pages/StoreManagement";
import RoleManagement from "./admin/pages/RoleManagement";
import OfferManagement from "./admin/pages/OfferManagement";
import PincodeManagement from "./admin/pages/PincodeManagement";
import StoreForm from "./admin/pages/StoreForm";
import StoreProducts from "./admin/pages/StoreProducts";
import MapPicker from "./admin/pages/MapPicker";
import UserManagement from "./admin/pages/UserManagement";
import StoreUsers from "./admin/pages/StoreUsers";
import AddStoreProducts from "./admin/pages/AddStoreProducts";
import ModuleManagement from "./admin/pages/ModuleManagement";
import Tabs from "./admin/pages/ModulePermissions/Tabs";
import MyStoreProducts from "./admin/pages/MyStoreProducts";
import AddMyStoreProducts from "./admin/pages/AddMyStoreProducts";
import AddProduct from "./admin/pages/AddProduct";
import Addtransactions from "./admin/pages/Addtransactions";
import VendorManagement from "./admin/pages/VendorManagement";
import VendorForm from "./admin/pages/VendorForm";
import VendorUsers from "./admin/pages/VendorUsers";
import DeliveryPartner from "./admin/pages/DeliveryPartner";
import DeliveryPartnerManagement from "./admin/pages/DeliveryPartnerManagement";
import DeliveryPartnerForm from "./admin/pages/DeliveryPartnerForm";
import PurchaseOrderPage from "./admin/pages/PurchaseOrder";
import PurchaseOrderForm from "./admin/pages/PurchaseOrderForm";
import AddProductForm from "./admin/pages/AddProductForm";
import VersionManagement from "./admin/pages/VersionManagement";
import DistanceRate from "./admin/pages/DistanceRate";
import SaleSummary from "./admin/pages/SaleSummary";
import SalesDetails from "./admin/pages/SalesDetails";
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
    <>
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
        {/* <Route path="/orderdetails/:storeId" element={<Orderdetails />} /> */}
        <Route path="/delivered" element={<Delivered />} />
        <Route path="/stores" element={<StoreManagement />} />
        <Route path="/rolemanagement" element={<RoleManagement />} />
        <Route path="/pincodemanagement" element={<PincodeManagement />} />
        <Route path="/offermanagement" element={<OfferManagement />} />
        <Route path="/products/add" element={<ProductForm mode="ADD" />} />
        <Route path="/products/edit/:id" element={<ProductForm mode="EDIT" />} />
        <Route path="/store/add" element={<StoreForm mode="ADD" />} />
        <Route path="/store/edit/:id" element={<StoreForm mode="EDIT" />} />
        <Route path="/usermanagement" element={<UserManagement />} />
        <Route path="/store/:storeId/users" element={<StoreUsers />} />
        <Route path="/modulemanagement" element={<ModuleManagement permissions={['View', 'Add', 'Edit', 'Delete', 'Settings']} />} />
        <Route path="/store/:storeId/products" element={<StoreProducts />} />
        <Route path="/store/:storeId/products/add" element={<AddStoreProducts />} />
        <Route path="/tabs/:moduleId" element={<Tabs />} />
        <Route path="/my-store/products" element={<MyStoreProducts />} />
        <Route path="/my-store/products/add" element={<AddMyStoreProducts />} />
        {/* <Route path="/map-picker" element={<MapPicker />} /> */}
        <Route path="/transaction/add" element={<Addtransactions />} />
        <Route path="/transaction/:storeId/add-product" element={<AddProduct />} />
        {/* <Route path="/transaction/:id" element={<Addtransactions/>} />
      <Route path="/transaction/:id/add-product" element={<AddProduct />} /> */}
        <Route path="/vendormanagement" element={<VendorManagement />} />
        <Route path="/vendors/add" element={<VendorForm mode="ADD" />} />
        <Route path="/vendors/edit/:id" element={<VendorForm mode="EDIT" />} />
        <Route path="/vendors/:id/users" element={<VendorUsers />} />
        {/* Delivery Partner Routes */}
        <Route path="/delivery-partner" element={<DeliveryPartner />} />
        <Route path="/delivery-partner-management/:id" element={<DeliveryPartnerManagement />} />
        <Route path="/delivery-partner/add" element={<DeliveryPartnerForm mode="ADD" />} />
        <Route path="/delivery-partner/edit/:id" element={<DeliveryPartnerForm mode="EDIT" />} />
        <Route path="/PurchaseOrder" element={<PurchaseOrderPage />} />
        <Route path="/PurchaseOrderForm/add" element={<PurchaseOrderForm />} />
        <Route path="/AddProductForm/add" element={<AddProductForm />} />
        <Route path="/Sale-Summary" element={<SaleSummary />} />
        <Route path="/sales-details" element={<SalesDetails />} />
        <Route path="/distance-rate" element={<DistanceRate />} />
        <Route path="/version" element={<VersionManagement />} />
      </Routes>

      {/* Toast Container for notifications */}
      <ToastContainer
        position="bottom-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
    </>
  );
};

export default App;
