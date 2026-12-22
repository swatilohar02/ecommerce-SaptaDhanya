
//storechange option in edit??

import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import type { Product } from "../types/Product";
import {
  //   httpDelete,
  httpGet,
  httpPost,
  httpPut,
  httpUploadImage, httpGetImageUrl
} from "../../services/http.service";
import { getLoggedInUser } from "../../services/http.service";
import CategoryModal from "../pages/CategoryModal";
// import { useLocation } from "react-router-dom";

interface Category {
  CategoryID: number;
  CategoryName: string;
}
interface Brand {
  BrandID: number;
  BrandName: string;
}
interface Vendor {
  VendorInfoID: number;
  VendorName: string;
  StoreID: number;
  IsProductSeller: number;
}
interface Store {
  StoreID: number;
  StoreName: string;
}
interface DropdownProps {
  options: { label: string; value: any }[];
  value: any;
  onChange: (val: any) => void;
  placeholder?: string;
  className?: string;
}

type Mode = "ADD" | "EDIT";
type Step = 1 | 2 | 3 | 4;

const loggedInUser = getLoggedInUser();

const storeId = localStorage.getItem("storeId");
const userId = JSON.parse(localStorage.getItem("user") || "{}")?.userId;

const toMySQLDateTime = () => {
  const d = new Date();
  return d.toISOString().slice(0, 19).replace("T", " ");
};

const ProductForm = ({ mode }: { mode: Mode }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  //   const location = useLocation();
  // const editStoreIdFromState = location.state?.storeId;
  // const [editStoreId, setEditStoreId] = useState<number | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [stores, setStores] = useState<Store[]>([]);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [createdProductId, setCreatedProductId] = useState<number | null>(null);
  const [isVendorProduct, setIsVendorProduct] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");

  const [productExists, setProductExists] = useState(false);
  const [checkingProduct, setCheckingProduct] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  const [vendorOpen, setVendorOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [brandOpen, setBrandOpen] = useState(false);
  const storeRef = useRef<HTMLDivElement>(null);
  const vendorRef = useRef<HTMLDivElement>(null);
  const categoryRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const reloadCategories = async () => {
    const c = await apiCategories();
    setCategories(c);
  };

  const isValidNumber = (val: string) =>
    val === "" || /^[0-9]*\.?[0-9]*$/.test(val);

  const isPositiveNumber = (val: string) => val !== "" && Number(val) > 0;

  const [stepErrors, setStepErrors] = useState<any>({});
  const [showDuplicateError, setShowDuplicateError] = useState(false);
  const [imageError, setImageError] = useState("");

  const [errors, setErrors] = useState({
    Rate: "",
    Quantity: "",
    Discounts: "",
    Cgst: "",
    Sgst: "",
    SubProduct: "",
  });

  const handleNumberChange = (field: keyof typeof errors, value: string) => {
    if (!isValidNumber(value)) {
      setErrors(prev => ({
        ...prev,
        [field]: "This must be a number",
      }));
      return;
    }

    setErrors(prev => ({
      ...prev,
      [field]: "",
    }));

    setProductData(prev => ({
      ...prev,
      [field]: value === "" ? 0 : Number(value),
    }));
  };

  const validateStep1 = () => {
    const e: any = {};

    if (!productData.CategoryID) e.CategoryID = "Category is required";
    if (!productData.BrandID) e.BrandID = "Brand is required";
    if (!productData.ProductName.trim()) e.ProductName = "Product name is required";
    if (!productData.SubProduct || Number(productData.SubProduct) <= 0)
      e.SubProduct = "Weight is required";
    if (!productData.Unit) e.Unit = "Unit is required";

    setStepErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = () => {
    const e: any = {};

    if (!productData.Rate || productData.Rate <= 0) e.Rate = "Rate is mandatory";

    setStepErrors(e);
    return Object.keys(e).length === 0;
  };

  // const validateStep3 = () => {
  //   const e: any = {};

  //   if (!productData.StoreID)
  //     e.StoreID = "Store selection is mandatory";

  //   setStepErrors(e);
  //   return Object.keys(e).length === 0;
  // };

  const validateStep3 = () => {
    setStepErrors({});
    return true;
  };

  const validateStep4 = () => {
    if (!imageFile && !imagePreview) {
      setImageError("Product image is mandatory");
      return false;
    }

    setImageError("");
    return true;
  };

  const [productData, setProductData] = useState<Product>({
    StoreID: 0,
    CategoryID: 0,
    BrandID: 0,
    ProductName: "",
    SubProduct: 0,
    Descriptions: "",
    Rate: 0,
    Unit: "",
    Quantity: 1,
    Discounts: 0,
    ProfileUrl: "",
    Cgst: 0,
    Sgst: 0,
    VendorInfoID: 0,
    IsReturnable: 0,
    IsCancellable: 0,
    IsDeleted: 0,
    CreatedBy: userId,
    UpdatedBy: userId,
  });

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 5000);
  };

  const finalStoreId = storeId
  // productData.StoreID && productData.StoreID > 0 ? productData.StoreID : STORE_ID;

  /* ================= API HELPERS (UNCHANGED) ================= */

  const apiGetProducts = async () => {
    const res = await httpGet(`/products/${storeId}`);
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  };

  const apiCreateProduct = async (data: any) => {
    const res = await httpPost(`/products`, data);
    return res?.data;
  };

  const apiUpdateProduct = async (data: any) => {
    return await httpPut(`/products`, data);
  };

  const apiCategories = async () => {
    const res = await httpGet(`/categories`);
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  };

  const apiBrands = async () => {
    const res = await httpGet(`/brand`);
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  };

  const apiCheckProduct = async (payload: any) => {
    const res = await httpPost(`/products/checkproduct`, payload);
    return res?.data;
  };
  const apiUploadProductImage = async (productID: number, file: File) => {
    const imagePath = await httpUploadImage(productID, file, "product");

    return imagePath; // string
  };

  const apiGetProductImages = async (productId: number) => {
    const res = await httpGet(`/productImages/${productId}`);
    return Array.isArray(res?.data?.data)
      ? res.data.data
      : Array.isArray(res?.data)
        ? res.data
        : [];
  };

  const apiVendors = async () => {
    const res = await httpGet(`/vendorInfo/getvendor/null`);
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  };

  const apiStores = async () => {
    const res = await httpGet(`/stores`);
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  };

  const loadDropdowns = async () => {
    const [c, b, v, s] = await Promise.all([
      apiCategories(),
      apiBrands(),
      apiVendors(),
      apiStores(),
    ]);
    setCategories(c);
    setBrands(b);
    setVendors(v);
    setStores(s);
  };

  useEffect(() => {
    if (!canCheckProduct || mode !== "ADD") {
      setProductExists(false);
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        setCheckingProduct(true);

        const res = await apiCheckProduct({
          brandId: String(productData.BrandID),
          categoryId: String(productData.CategoryID),
          productName: productData.ProductName.trim(),
          subProduct: productData.SubProduct,
          unit: productData.Unit.trim(),
        });

        // exists is 0 or 1
        setProductExists(res.exists === 1);
      } catch (err) {
        console.error("checkproduct failed", err);
        setProductExists(false);
      } finally {
        setCheckingProduct(false);
      }
    }, 500);

    return () => clearTimeout(timeout);
  }, [
    productData.BrandID,
    productData.CategoryID,
    productData.ProductName,
    productData.SubProduct,
    productData.Unit,
    mode,
  ]);
  /* ================= EDIT LOAD ================= */
  useEffect(() => {
  const handleClickOutside = (event: MouseEvent) => {
    if (storeRef.current && !storeRef.current.contains(event.target as Node)) {
      setStoreOpen(false);
    }
    if (vendorRef.current && !vendorRef.current.contains(event.target as Node)) {
      setVendorOpen(false);
    }
    if (categoryRef.current && !categoryRef.current.contains(event.target as Node)) {
      setCategoryOpen(false);
    }
    if (brandRef.current && !brandRef.current.contains(event.target as Node)) {
      setBrandOpen(false);
    }
  };

  document.addEventListener("mousedown", handleClickOutside);
  return () => {
    document.removeEventListener("mousedown", handleClickOutside);
  };
}, []);

  useEffect(() => {
    loadDropdowns();

    if (mode === "EDIT" && id) {
      (async () => {
        const res = await httpGet(`/products/${storeId}`);
        const p = res?.data?.data?.find((x: Product) => x.ProductID === Number(id));

        if (p) {
          setProductData({
            ...p,
            ProductName: String(p.ProductName ?? ""),
            SubProduct: Number(p.SubProduct ?? ""),
            Unit: String(p.Unit ?? ""),
          });

          if (p.ProfileUrl) {
            setImagePreview(httpGetImageUrl(p.ProfileUrl));
          }
        }
      })();
    }
  }, [mode, id]);

  /* ================= PRICE ================= */

  const discountedPrice =
    productData.Discounts > 0
      ? productData.Rate - (productData.Rate * productData.Discounts) / 100
      : productData.Rate;

  const totalPrice = (
    discountedPrice +
    (discountedPrice * (productData.Cgst + productData.Sgst)) / 100
  ).toFixed(2);

  /* ================= MODAL OPEN ================= */

  const openAdd = async () => {
    await loadDropdowns();

    //   setMode("ADD");
    setStep(1);

    setProductData({
      StoreID: 0,
      CategoryID: 0,
      BrandID: 0,
      ProductName: "",
      SubProduct: 0,
      Descriptions: "",
      Rate: 0,
      Unit: "",
      Quantity: 1,
      Discounts: 0,
      ProfileUrl: "",
      Cgst: 0,
      Sgst: 0,
      VendorInfoID: 0,
      IsReturnable: 0,
      IsCancellable: 0,
      IsDeleted: 0,
      CreatedBy: userId,
      UpdatedBy: userId,
    });

    //  IMPORTANT RESET
    setImageFile(null);
    setImagePreview(null);
    setCreatedProductId(null);

    //   setShowModal(true);
  };

  const openEdit = async (p: Product) => {
    await loadDropdowns();
    //   setMode("EDIT");
    setStep(1);

    setProductData({
      ...p,
      ProductName: String(p.ProductName ?? ""),
      SubProduct: Number(p.SubProduct ?? ""),
      Unit: String(p.Unit ?? ""),
    });

    // AUTO IMAGE PREVIEW
    if (p.ProfileUrl) {
      setImagePreview(httpGetImageUrl(p.ProfileUrl));
    } else {
      setImagePreview(null);
    }

    setImageFile(null);
    //   setShowModal(true);
  };

  /* ================= STEP 1 → NEXT ================= */
  const canCheckProduct =
    productData.BrandID &&
    productData.CategoryID &&
    productData.ProductName.trim() &&
    productData.SubProduct > 0 &&
    productData.Unit.trim();

  const handleFinalSave = async (closeAfterSave: boolean) => {
    let productId = productData.ProductID;

    // 🔹 CREATE PRODUCT (only once, ADD mode)
    if (mode === "ADD" && !productId) {
      const res = await apiCreateProduct({
        StoreID: finalStoreId,
        CategoryID: productData.CategoryID,
        BrandID: productData.BrandID,
        ProductName: productData.ProductName,
        SubProduct: productData.SubProduct,
        Descriptions: productData.Descriptions,
        Rate: productData.Rate,
        Unit: productData.Unit,
        Quantity: productData.Quantity,
        Discounts: productData.Discounts,
        Cgst: productData.Cgst,
        Sgst: productData.Sgst,
        VendorInfoID: productData.VendorInfoID ?? 0,
        IsReturnable: productData.IsReturnable,
        IsCancellable: productData.IsCancellable,
        IsDeleted: 0,
        ProfileUrl: "",
        CreatedBy: userId,
        CreatedDate: toMySQLDateTime(),
        UpdatedDate: toMySQLDateTime(),
      });

      productId = res?.ProductID || res?.data?.ProductID;

      if (!productId) {
        alert("Failed to create product");
        return;
      }

      // store ProductID locally
      setProductData(prev => ({
        ...prev,
        ProductID: productId,
      }));
    }

    // 🔹 IMAGE UPLOAD
    let profileUrl = productData.ProfileUrl;
    if (imageFile) {
      profileUrl = await httpUploadImage(productId!, imageFile, "product");
    }

    // 🔹 UPDATE PRODUCT
    await apiUpdateProduct({
      ProductID: productId,
      StoreID: finalStoreId,
      CategoryID: productData.CategoryID,
      BrandID: productData.BrandID,
      ProductName: productData.ProductName,
      SubProduct: productData.SubProduct,
      Descriptions: productData.Descriptions,
      Rate: productData.Rate,
      Unit: productData.Unit,
      Quantity: productData.Quantity,
      Discounts: productData.Discounts,
      Cgst: productData.Cgst,
      Sgst: productData.Sgst,
      VendorInfoID: productData.VendorInfoID ?? 0,
      IsReturnable: productData.IsReturnable,
      IsCancellable: productData.IsCancellable,
      IsDeleted: 0,
      ProfileUrl: profileUrl,
      UpdatedBy: userId,
      UpdatedDate: toMySQLDateTime(),
    });

    showPopup("Product saved successfully");

    if (closeAfterSave) {
      setTimeout(() => navigate("/productmanagement"), 500);
    }
  };

  /* ================= COMPLETION CHECKS ================= */

  const isStep1Complete =
    productData.CategoryID > 0 &&
    productData.BrandID > 0 &&
    productData.ProductName.trim() !== "" &&
    productData.SubProduct > 0 &&
    productData.Unit.trim() !== "" &&
    !productExists;

  const isStep2Complete = productData.Rate > 0;

  const isStep3Complete = true;

  const isStep4Complete = Boolean(imageFile || imagePreview);

  /* ALL STEPS TOGETHER (for Save buttons) */
  const isFormComplete = isStep1Complete && isStep2Complete && isStep3Complete && isStep4Complete;

  /* ================= UI ================= */

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 px-3 sm:px-4">
          {/* ===== STICKY PAGE HEADER - FIXED ===== */}
          <div className="sticky top-0 z-40 flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 mb-4 px-6 py-4">
            <h1 className="text-xl md:text-2xl text-white font-bold">
              {mode === "ADD" ? "Add New Product" : "Edit Product"}
            </h1>
          </div>

          {/* ===== STEPPER ===== */}
          <div className="px-3 sm:px-6 py-4 sm:py-6 bg-gray-50 border-b overflow-x-auto">
            <div className="flex items-center justify-center min-w-max sm:min-w-0 gap-1 sm:gap-2">
              {[
                { id: 1, label: "Product", icon: "📦" },
                { id: 2, label: "Pricing", icon: "💰" },
                { id: 3, label: "Settings", icon: "⚙️" },
                { id: 4, label: "Image", icon: "🖼️" },
              ].map((s, i) => (
                <div key={s.id} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      onClick={() => setStep(s.id as Step)}
                      className={`w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-full cursor-pointer transition-all duration-300 shadow-md text-sm sm:text-base
                      ${step >= s.id
                          ? "bg-gradient-to-r from-green-500 to-green-700 text-white scale-110"
                          : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                        }`}
                    >
                      <span className="text-sm sm:text-lg">{s.icon}</span>
                    </div>
                    <span
                      onClick={() => setStep(s.id as Step)}
                      className={`mt-1 text-[10px] sm:text-xs font-medium cursor-pointer transition-colors duration-200 whitespace-nowrap
                      ${step >= s.id ? "text-green-700" : "text-gray-500"}`}
                    >
                      {s.label}
                    </span>
                  </div>

                  {i < 3 && (
                    <div className="mx-1 sm:mx-4 flex flex-col items-center">
                      <div
                        className={`w-8 sm:w-16 h-1 rounded-full ${step >= s.id + 1 ? "bg-gradient-to-r from-green-500 to-green-700" : "bg-gray-300"
                          }`}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* STEP 1 */}
          {step === 1 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-4 sm:p-6 space-y-4 sm:space-y-6 m-3 sm:m-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 flex items-center gap-2">
                Product Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {/* Category */}
                <div ref={categoryRef} className="space-y-1 sm:space-y-2 relative">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <div
                    onClick={() => setCategoryOpen(prev => !prev)}
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full flex items-center justify-between cursor-pointer bg-white hover:border-green-500 transition-all duration-200 text-sm"
                  >
                    <span className={productData.CategoryID ? "text-gray-700 truncate" : "text-gray-400 truncate"}>
                      {productData.CategoryID
                        ? categories.find(c => c.CategoryID === productData.CategoryID)?.CategoryName
                        : "Select Category"}
                    </span>
                    <span className="text-gray-500 text-lg sm:text-xl">▾</span>
                  </div>

                  {categoryOpen && (
                    <div className="absolute z-50 mt-1 w-full bg-white border-2 border-gray-200 rounded-lg sm:rounded-xl shadow-xl max-h-48 sm:max-h-60 overflow-y-auto">
                      <div
                        onClick={() => {
                          setCategoryOpen(false);
                          setCategoryModalOpen(true);
                        }}
                        className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-medium text-green-700 hover:bg-green-50 cursor-pointer border-b border-gray-100"
                      >
                        + Add Category
                      </div>
                      {categories.map(c => (
                        <div
                          key={c.CategoryID}
                          onClick={() => {
                            setProductData({ ...productData, CategoryID: c.CategoryID });
                            setCategoryOpen(false);
                          }}
                          className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm hover:bg-gradient-to-r hover:from-green-50 hover:to-blue-50 cursor-pointer border-b border-gray-100 last:border-0 transition-all duration-150"
                        >
                          {c.CategoryName}
                        </div>
                      ))}
                    </div>
                  )}
                  {stepErrors.CategoryID && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {stepErrors.CategoryID}
                    </p>
                  )}
                </div>

                {/* Brand */}
               <div ref={brandRef} className="space-y-1 sm:space-y-2 relative">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Brand <span className="text-red-500">*</span>
                  </label>
                  <div
                    onClick={() => setBrandOpen(prev => !prev)}
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full flex items-center justify-between cursor-pointer bg-white hover:border-green-500 transition-all duration-200 text-sm"
                  >
                    <span className={productData.BrandID ? "text-gray-700 truncate" : "text-gray-400 truncate"}>
                      {productData.BrandID
                        ? brands.find(b => b.BrandID === productData.BrandID)?.BrandName
                        : "Select Brand"}
                    </span>
                    <span className="text-gray-500 text-lg sm:text-xl">▾</span>
                  </div>

                  {brandOpen && (
                    <div className="absolute z-50 mt-1 w-full bg-white border-2 border-gray-200 rounded-lg sm:rounded-xl shadow-xl max-h-48 sm:max-h-60 overflow-y-auto">
                      {brands.map(b => (
                        <div
                          key={b.BrandID}
                          onClick={() => {
                            setProductData({ ...productData, BrandID: b.BrandID });
                            setBrandOpen(false);
                          }}
                          className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm hover:bg-gradient-to-r hover:from-green-50 hover:to-blue-50 cursor-pointer border-b border-gray-100 last:border-0 transition-all duration-150"
                        >
                          {b.BrandName}
                        </div>
                      ))}
                    </div>
                  )}
                  {stepErrors.BrandID && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {stepErrors.BrandID}
                    </p>
                  )}
                </div>

                {/* Product Name */}
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Product Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter product name"
                    value={productData.ProductName}
                    onChange={e => setProductData({ ...productData, ProductName: e.target.value })}
                  />
                  {stepErrors.ProductName && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {stepErrors.ProductName}
                    </p>
                  )}
                </div>

                {/* Weight */}
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Weight <span className="text-red-500">*</span>
                  </label>
                  <input
                    className={`border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none ${errors.SubProduct ? "border-red-500" : ""}`}
                    placeholder="Enter weight"
                    value={productData.SubProduct}
                    onChange={e => handleNumberChange("SubProduct", e.target.value)}
                  />
                  {errors.SubProduct && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.SubProduct}
                    </p>
                  )}
                </div>

                {/* Unit */}
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Unit <span className="text-red-500">*</span>
                  </label>
                  <select
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none bg-white"
                    value={productData.Unit}
                    onChange={e => setProductData({ ...productData, Unit: e.target.value })}
                  >
                    <option value="">Select Unit</option>
                    <option value="kg">Kg</option>
                    <option value="gm">Gram</option>
                    <option value="ltr">Litre</option>
                    <option value="Doz">Dozen</option>
                  </select>
                  {stepErrors.Unit && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {stepErrors.Unit}
                    </p>
                  )}
                </div>

                {/* Product Exists Warning */}
                {checkingProduct && (
                  <p className="text-xs text-blue-500 col-span-1 sm:col-span-2">Checking product availability...</p>
                )}
                {productExists && (
                  <div className="text-xs text-red-500 flex items-center gap-2 col-span-1 sm:col-span-2 bg-red-50 p-2 rounded-lg">
                    <span>⚠️</span> Product already exists with the same Category, Brand, Name, Weight and Unit.
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row justify-between gap-3 pt-3 sm:pt-4 border-t border-gray-100">

                {/* Left empty for alignment (same as other steps) */}
                <div></div>

                {/* Right side buttons */}
                <div className="flex flex-col sm:flex-row gap-3">
                  {mode === "EDIT" && (
                    <button
                      onClick={() => handleFinalSave(true)}
                      disabled={!isFormComplete}
                      className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2 justify-center
                    ${!isFormComplete
                          ? "bg-gray-300 cursor-not-allowed"
                          : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                        }`}
                    >
                      Update ✓
                    </button>
                  )}

                  {/* NEXT BUTTON */}
                  <button
                    onClick={() => {
                      setShowDuplicateError(false);
                      if (!validateStep1()) return;
                      setStep(2);
                    }}
                    disabled={!isStep1Complete}
                    className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2
      ${!isStep1Complete
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
                      }`}
                  >
                    Next Step →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-4 sm:p-6 space-y-4 sm:space-y-6 m-3 sm:m-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 flex items-center gap-2">
                Pricing and Quantity
              </h2>

              <div className="space-y-1 sm:space-y-2">
                <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                  Product Description
                </label>
                <textarea
                  className="border-2 border-gray-200 h-20 sm:h-24 rounded-lg sm:rounded-xl px-3 sm:px-4 py-2 sm:py-3 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none resize-none"
                  placeholder="Enter product description (optional)"
                  value={productData.Descriptions}
                  onChange={e => setProductData({ ...productData, Descriptions: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Rate <span className="text-red-500">*</span>
                  </label>
                  <input
                    className={`border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none ${errors.Rate ? "border-red-500" : ""}`}
                    placeholder="Enter rate"
                    value={productData.Rate}
                    onChange={e => handleNumberChange("Rate", e.target.value)}
                  />
                  {errors.Rate && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.Rate}
                    </p>
                  )}
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Quantity
                  </label>
                  <input
                    className={`border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none ${errors.Quantity ? "border-red-500" : ""}`}
                    placeholder="Enter quantity"
                    value={productData.Quantity}
                    onChange={e => handleNumberChange("Quantity", e.target.value)}
                  />
                  {errors.Quantity && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.Quantity}
                    </p>
                  )}
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Discount %
                  </label>
                  <input
                    className={`border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none ${errors.Discounts ? "border-red-500" : ""}`}
                    placeholder="Enter discount"
                    value={productData.Discounts}
                    onChange={e => handleNumberChange("Discounts", e.target.value)}
                  />
                  {errors.Discounts && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.Discounts}
                    </p>
                  )}
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    CGST %
                  </label>
                  <input
                    className={`border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none ${errors.Cgst ? "border-red-500" : ""}`}
                    placeholder="Enter CGST"
                    value={productData.Cgst}
                    onChange={e => handleNumberChange("Cgst", e.target.value)}
                  />
                  {errors.Cgst && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.Cgst}
                    </p>
                  )}
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    SGST %
                  </label>
                  <input
                    className={`border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none ${errors.Sgst ? "border-red-500" : ""}`}
                    placeholder="Enter SGST"
                    value={productData.Sgst}
                    onChange={e => handleNumberChange("Sgst", e.target.value)}
                  />
                  {errors.Sgst && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.Sgst}
                    </p>
                  )}
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Total Price
                  </label>
                  <input
                    value={`₹ ${totalPrice}`}
                    disabled
                    className="bg-gray-100 border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm font-semibold cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-between gap-3 pt-3 sm:pt-4 border-t border-gray-100">
                <button
                  onClick={() => setStep(1)}
                  className="px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-sm sm:text-base text-gray-700 bg-gray-100 border-2 border-gray-200 transition-all duration-200 hover:bg-gray-200 hover:border-gray-300 hover:shadow-md active:scale-95 font-semibold flex items-center gap-2 justify-center"
                >
                  <span>←</span> Back
                </button>
                <div className="flex flex-col sm:flex-row gap-3">
                  {mode === "EDIT" && (
                    <button
                      onClick={() => handleFinalSave(true)}
                      disabled={!isFormComplete}
                      className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2 justify-center
  ${!isFormComplete
                          ? "bg-gray-300 cursor-not-allowed"
                          : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                        }`}
                    >
                      Update ✓
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (!validateStep2()) return;
                      setStep(3);
                    }}
                    disabled={!isStep2Complete}
                    className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2 justify-center
                    ${!isStep2Complete
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                      }`}
                  >
                    Next Step <span>→</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-4 sm:p-6 space-y-4 sm:space-y-6 m-3 sm:m-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 flex items-center gap-2">
                Settings
              </h2>

              <div className="flex flex-col sm:flex-row gap-3 sm:gap-6">
                <label className="flex items-center justify-between border-2 border-gray-200 rounded-lg sm:rounded-xl px-4 py-3 bg-gray-50 w-full sm:w-auto">
                  <span className="text-xs sm:text-sm font-semibold text-gray-700">Returnable</span>
                  <button
                    onClick={() =>
                      setProductData({
                        ...productData,
                        IsReturnable: productData.IsReturnable ? 0 : 1,
                      })
                    }
                    className={`ml-2 w-11 h-6 rounded-full transition ${productData.IsReturnable ? "bg-green-500" : "bg-gray-300"
                      }`}
                  >
                    <span
                      className={`block w-5 h-5 bg-white rounded-full shadow transform transition ${productData.IsReturnable ? "translate-x-5" : "translate-x-1"
                        }`}
                    />
                  </button>
                </label>

                <label className="flex items-center justify-between border-2 border-gray-200 rounded-lg sm:rounded-xl px-4 py-3 bg-gray-50 w-full sm:w-auto">
                  <span className="text-xs sm:text-sm font-semibold text-gray-700">Cancellable</span>
                  <button
                    onClick={() =>
                      setProductData({
                        ...productData,
                        IsCancellable: productData.IsCancellable ? 0 : 1,
                      })
                    }
                    className={`ml-2 w-11 h-6 rounded-full transition ${productData.IsCancellable ? "bg-green-500" : "bg-gray-300"
                      }`}
                  >
                    <span
                      className={`block w-5 h-5 bg-white rounded-full shadow transform transition ${productData.IsCancellable ? "translate-x-5" : "translate-x-1"
                        }`}
                    />
                  </button>
                </label>

                <label className="flex items-center justify-between border-2 border-gray-200 rounded-lg sm:rounded-xl px-4 py-3 bg-gray-50 w-full sm:w-auto">
                  <span className="text-xs sm:text-sm font-semibold text-gray-700">Vendor</span>
                  <button
                    type="button"
                    onClick={() => setIsVendorProduct(!isVendorProduct)}
                    className={`ml-2 w-11 h-6 rounded-full transition ${isVendorProduct ? "bg-green-500" : "bg-gray-300"
                      }`}
                  >
                    <span
                      className={`block w-5 h-5 bg-white rounded-full shadow transform transition ${isVendorProduct ? "translate-x-5" : "translate-x-1"
                        }`}
                    />
                  </button>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {isVendorProduct && (
                 <div ref={vendorRef} className="space-y-1 sm:space-y-2 relative">
                    <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                      Vendor
                    </label>
                    <div
                      onClick={() => setVendorOpen(prev => !prev)}
                      className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full flex items-center justify-between cursor-pointer bg-white hover:border-green-500 transition-all duration-200 text-sm"
                    >
                      <span className={productData.VendorInfoID ? "text-gray-700 truncate" : "text-gray-400 truncate"}>
                        {productData.VendorInfoID
                          ? vendors.find(v => v.VendorInfoID === productData.VendorInfoID)?.VendorName
                          : "Select Vendor"}
                      </span>
                      <span className="text-gray-500 text-lg sm:text-xl">▾</span>
                    </div>

                    {vendorOpen && (
                      <div className="absolute z-50 mt-1 w-full bg-white border-2 border-gray-200 rounded-lg sm:rounded-xl shadow-xl max-h-48 sm:max-h-60 overflow-y-auto">
                        {vendors
                          .filter(v => v.IsProductSeller === 1)
                          .map(v => (
                            <div
                              key={v.VendorInfoID}
                              onClick={() => {
                                setProductData({ ...productData, VendorInfoID: v.VendorInfoID });
                                setVendorOpen(false);
                              }}
                              className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm hover:bg-gradient-to-r hover:from-green-50 hover:to-blue-50 cursor-pointer border-b border-gray-100 last:border-0 transition-all duration-150"
                            >
                              {v.VendorName}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}

              <div ref={storeRef} className="space-y-1 sm:space-y-2 relative">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Store
                  </label>
                  <div
                    onClick={() => setStoreOpen(prev => !prev)}
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full flex items-center justify-between cursor-pointer bg-white hover:border-green-500 transition-all duration-200 text-sm"
                  >
                    <span className={productData.StoreID ? "text-gray-700 truncate" : "text-gray-400 truncate"}>
                      {productData.StoreID
                        ? stores.find(s => s.StoreID === productData.StoreID)?.StoreName
                        : "Select Store"}
                    </span>
                    <span className="text-gray-500 text-lg sm:text-xl">▾</span>
                  </div>

                  {storeOpen && (
                    <div className="absolute z-50 mt-1 w-full bg-white border-2 border-gray-200 rounded-lg sm:rounded-xl shadow-xl max-h-48 sm:max-h-60 overflow-y-auto">
                      {stores.map(s => (
                        <div
                          key={s.StoreID}
                          onClick={() => {
                            setProductData({ ...productData, StoreID: s.StoreID });
                            setStoreOpen(false);
                          }}
                          className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm hover:bg-gradient-to-r hover:from-green-50 hover:to-blue-50 cursor-pointer border-b border-gray-100 last:border-0 transition-all duration-150"
                        >
                          {s.StoreName}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-between gap-3 pt-3 sm:pt-4 border-t border-gray-100">
                <button
                  onClick={() => setStep(2)}
                  className="px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-sm sm:text-base text-gray-700 bg-gray-100 border-2 border-gray-200 transition-all duration-200 hover:bg-gray-200 hover:border-gray-300 hover:shadow-md active:scale-95 font-semibold flex items-center gap-2 justify-center"
                >
                  <span>←</span> Back
                </button>
                <div className="flex flex-col sm:flex-row gap-3">
                  {mode === "EDIT" && (
                    <button
                      onClick={() => handleFinalSave(true)}
                      disabled={!isFormComplete}
                      className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2 justify-center
  ${!isFormComplete
                          ? "bg-gray-300 cursor-not-allowed"
                          : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                        }`}
                    >
                      Update ✓
                    </button>
                  )}
                  <button
                    onClick={() => {
                      validateStep3();
                      setStep(4);
                    }}
                    className="px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 flex items-center gap-2 justify-center"
                  >
                    Next Step <span>→</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-4 sm:p-6 space-y-4 sm:space-y-6 m-3 sm:m-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 flex items-center gap-2">
                Product Image
              </h2>

              <div className="flex flex-col items-center justify-center">
                {imagePreview ? (
                  <div className="relative">
                    <img
                      src={imagePreview}
                      className="h-40 sm:h-48 w-full sm:w-64 rounded-lg border-2 border-gray-200 object-cover"
                    />
                  </div>
                ) : (
                  <label
                    className="flex flex-col items-center justify-center
                     border-2 border-dashed border-gray-300
                     rounded-xl p-6 w-full sm:w-[450px] mx-auto
                     cursor-pointer
                     hover:border-green-500 hover:bg-green-50
                     transition"
                  >
                    <span className="text-4xl">🖼️</span>
                    <span className="text-xs sm:text-sm font-medium mt-2 text-center text-gray-600">
                      Click to upload image
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (!file) return;

                        setImageFile(file);
                        setImagePreview(URL.createObjectURL(file));
                        setImageError("");
                      }}
                    />
                  </label>
                )}

                {imagePreview && (
                  <label className="mt-4 px-4 py-2 bg-gradient-to-r from-green-600 to-green-700 text-center text-white rounded-lg cursor-pointer hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 w-full sm:w-auto text-xs sm:text-sm font-semibold">
                    Change Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (!file) return;

                        setImageFile(file);
                        setImagePreview(URL.createObjectURL(file));
                        setImageError("");
                      }}
                    />
                  </label>
                )}
              </div>

              {imageError && (
                <p className="text-xs text-red-500 flex items-center gap-1 mt-2 text-center justify-center">
                  <span>⚠️</span> {imageError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row justify-between gap-3 pt-3 sm:pt-4 border-t border-gray-100">
                <button
                  onClick={() => setStep(3)}
                  className="px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-sm sm:text-base text-gray-700 bg-gray-100 border-2 border-gray-200 transition-all duration-200 hover:bg-gray-200 hover:border-gray-300 hover:shadow-md active:scale-95 font-semibold flex items-center gap-2 justify-center"
                >
                  <span>←</span> Back
                </button>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => {
                      if (!validateStep4()) return;
                      handleFinalSave(true);
                    }}
                    disabled={!isFormComplete}
                    className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2 justify-center
                    ${!isFormComplete
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                      }`}
                  >
                    {mode === "ADD" ? "Save & Close" : "Update"} <span>✓</span>
                  </button>
                  <button
                    onClick={() => {
                      if (!validateStep4()) return;
                      handleFinalSave(false);
                    }}
                    disabled={!isFormComplete}
                    className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2 justify-center
                    ${!isFormComplete
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                      }`}
                  >
                    Save & Continue
                  </button>


                </div>
              </div>
            </div>
          )}

          {/* Success Popup */}
          {popupMessage && (
            <div
              className="fixed bottom-5 left-1/2 -translate-x-1/2
              bg-gradient-to-r from-green-500 to-green-600 text-white px-4 sm:px-6 py-2 sm:py-3
              rounded-lg sm:rounded-xl shadow-2xl z-50 animate-bounce text-sm sm:text-base"
            >
              <div className="flex items-center gap-2">
                <span>✅</span>
                {popupMessage}
              </div>
            </div>
          )}
        </main>
      </div>

      <CategoryModal
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        onSaved={async newCategory => {
          await reloadCategories();
          setProductData(prev => ({
            ...prev,
            CategoryID: newCategory.CategoryID,
          }));
        }}
      />
    </div>
  );
};

export default ProductForm;