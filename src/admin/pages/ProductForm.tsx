//storechange option in edit??

import { useEffect, useState,useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import type { Product } from "../types/Product";
import {
//   httpDelete,
  httpGet,
  httpPost,
  httpPut,
  httpUploadImage,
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

const STORE_ID =
  loggedInUser?.StoreID ??
  loggedInUser?.storeId ??
  loggedInUser?.storeID ??
  0;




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

const [categoryModalOpen, setCategoryModalOpen] = useState(false);
const reloadCategories = async () => {
  const c = await apiCategories();
  setCategories(c);
};


  const isValidNumber = (val: string) =>
  val === "" || /^[0-9]*\.?[0-9]*$/.test(val);

const isPositiveNumber = (val: string) =>
  val !== "" && Number(val) > 0;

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

const handleNumberChange = (
  field: keyof typeof errors,
  value: string
) => {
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

  if (!productData.Rate || productData.Rate <= 0)
    e.Rate = "Rate is mandatory";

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
    CreatedBy: 1,
    UpdatedBy: 1,
  });
  
const showPopup = (message: string) => {
  setPopupMessage(message);
  setTimeout(() => setPopupMessage(""), 5000); 
};

const finalStoreId =
  productData.StoreID && productData.StoreID > 0
    ? productData.StoreID
    : STORE_ID;

  /* ================= API HELPERS (UNCHANGED) ================= */

  const apiGetProducts = async () => {
  const res = await httpGet(`/products/${STORE_ID}`);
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
const apiUploadProductImage = async (
  productID: number,
  file: File
) => {
  const imagePath = await httpUploadImage(
    productID,
    file,
    "product"
  );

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
    loadDropdowns();

    if (mode === "EDIT" && id) {
      (async () => {
        const res = await httpGet(`/products/${STORE_ID}`);
        const p = res?.data?.data?.find(
          (x: Product) => x.ProductID === Number(id)
        );

        if (p) {
          setProductData({
            ...p,
            ProductName: String(p.ProductName ?? ""),
            SubProduct: Number(p.SubProduct ?? ""),
            Unit: String(p.Unit ?? ""),
          });

          if (p.ProfileUrl) {
            setImagePreview(
              `http://56.152.66.148.host.secureserver.net:7000/api/getimage/${p.ProfileUrl}`
            );
          }
        }
      })();
    }
  }, [mode, id]);

  /* ================= PRICE ================= */

  const discountedPrice =
     productData.Discounts > 0
      ? productData.Rate -
        (productData.Rate * productData.Discounts) / 100
      : productData.Rate;

  const totalPrice =
  (discountedPrice +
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
    CreatedBy: 1,
    UpdatedBy: 1,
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
   setImagePreview(
  `http://56.152.66.148.host.secureserver.net:7000/api/getimage/${p.ProfileUrl}`
);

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

//   const handleNext = async () => {
//   if (mode === "ADD") {
//     const res = await apiCreateProduct({
//       ...productData,
//       StoreID: STORE_ID,
//       ProfileUrl: "",
//       CreatedDate: toMySQLDateTime(),
//       UpdatedDate: toMySQLDateTime(),
//     });

//     const productId = res?.data?.ProductID;

//     if (!productId) {
//       alert("Product created but ProductID not returned");
//       return;
//     }

//     setCreatedProductId(productId);

//     setProductData(prev => ({
//       ...prev,
//       ProductID: productId,
//     }));
//   }

//   setStep(2);


// };

  /* ================= IMAGE UPLOAD ================= */

// const handleFinalSave = async (closeAfterSave: boolean) => {
//   if (!productData.ProductID) {
//     alert("ProductID missing");
//     return;
//   }

//   let profileUrl = productData.ProfileUrl;

//   // Upload image if new
//   if (imageFile) {
//     profileUrl = await httpUploadImage(
//       productData.ProductID,
//       imageFile,
//       "product"
//     );
//   }

//   // Save / Update product
//   await apiUpdateProduct({
//     ProductID: productData.ProductID,
//     StoreID: finalStoreId,
//     CategoryID: productData.CategoryID,
//     BrandID: productData.BrandID,
//     ProductName: productData.ProductName,
//     SubProduct: productData.SubProduct,
//     Descriptions: productData.Descriptions,
//     Rate: productData.Rate,
//     Unit: productData.Unit,
//     Quantity: productData.Quantity,
//     Discounts: productData.Discounts,
//     Cgst: productData.Cgst,
//     Sgst: productData.Sgst,
//     VendorInfoID: productData.VendorInfoID ?? 0,
//     IsReturnable: productData.IsReturnable,
//     IsCancellable: productData.IsCancellable,
//     IsDeleted: 0,
//     ProfileUrl: profileUrl,
//     UpdatedBy: 1,
//     UpdatedDate: toMySQLDateTime(),
//   });

//   showPopup(
//     closeAfterSave
//       ? "Product saved successfully"
//       : "Product saved. You can continue editing."
//   );

//   // ONLY close form if required
//   if (closeAfterSave) {
//     setTimeout(() => {
//       navigate("/productmanagement");
//     }, 500);
//   }
// };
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
      CreatedBy: 1,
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
    UpdatedBy: 1,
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

const isStep2Complete =
  productData.Rate > 0;

const isStep3Complete = true;

const isStep4Complete =
  Boolean(imageFile || imagePreview);

/* ALL STEPS TOGETHER (for Save buttons) */
const isFormComplete =
  isStep1Complete &&
  isStep2Complete &&
  isStep3Complete &&
  isStep4Complete;


  /* ================= UI ================= */

 
   
  return (
    <div>
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50dark:bg-gray-900 ml-6 mr-4 ">
          {/* <div className="px-6 py-4 max-w-9xl mx-auto"> */}
            
        {/* HEADER */}
        
       <div className="sticky top-16 z-30
             before:absolute before:inset-0
             before:backdrop-blur-md 
             before:bg-white/90 dark:before:bg-gray-900/90
             before:-z-10">

  <div className="flex flex-col sm:flex-row sm:justify-center bg-green-700 dark:bg-gray-800sm:items-center gap-4 px-6 py-4">
    <h1 className="text-xl md:text-2xl text-white  dark:text-gray-100 font-bold ">
  {mode === "ADD" ? "Add Product" : "Edit Product"}
</h1>

            {/* ================= BREADCRUMB ================= */}
{/* <div className="px-4 py-2 bg-gray-50 border-b">
  <nav className="text-sm text-gray-600 flex items-center space-x-2">
    
    <span
      onClick={() => navigate("/productmanagement")}
      className="cursor-pointer text-blue-700 hover:underline font-medium"
    >
      Product Management
    </span>

    <span className="text-gray-800">→</span>

    <span className="capitalize font-medium text-gray-800">
      {mode === "ADD" ? "Add" : "Edit"}
    </span>

  </nav>
</div> */}
            </div>
 
            {/* ================= STEPPER ================= */}
<div className="flex items-center px-6 py-4 bg-gray-50 border-b  dark:bg-gray-900">
  {[
    { id: 1, label: "Product Details" },
    { id: 2, label: "Pricing & Quantity" },
    { id: 3, label: "Settings" },
    { id: 4, label: "Product Image" },
  ].map((s, i) => (
    <div key={s.id} className="flex items-center">
      
      {/* Step Circle */}
      <div
        onClick={() => setStep(s.id as Step)}
        className={`w-8 h-8 flex items-center justify-center rounded-full cursor-pointer
        ${step >= s.id ? "bg-green-700 text-white" : "bg-gray-300"}`}
      >
        {s.id}
      </div>

      {/* Step Label */}
      <span
        onClick={() => setStep(s.id as Step)}
        className={`ml-2 mr-4 text-sm cursor-pointer whitespace-nowrap
        ${step >= s.id ? "text-green-700 font-medium" : "text-gray-500"}`}
      >
        {s.label}
      </span>

      {/* Connector Line */}
      {i < 3 && (
        <div
          className={`w-12 h-[2px] ${
           step >= (s.id as number) + 1
 ? "bg-green-700" : "bg-gray-300"
          }`}
        />
      )}
    </div>
  ))}
</div>

      {/* ================= STEP 1 ================= */}
      {step === 1 && (
        
        <div className="bg-blue-50 rounded-xl border shadow-sm p-6 space-y-6 ">

      <div className="grid grid-cols-2 gap-4">

 
 {/* Category */}
<div className="space-y-1 relative">
  <label className="text-xs font-medium text-gray-600">
    Category
  </label>

  {/* SELECT BOX */}
  {/* category */}
  <div
    onClick={() => setCategoryOpen(prev => !prev)}
    className="border h-10 rounded px-3 flex items-center justify-between cursor-pointer bg-white"
  >
    <span className={productData.CategoryID ? "" : "text-gray-500"}>
      {productData.CategoryID
        ? categories.find(c => c.CategoryID === productData.CategoryID)?.CategoryName
        : "Select Category"}
    </span>
    <span className="text-gray-500">▾</span>
  </div>

  {/* DROPDOWN */}
  {categoryOpen && (
  <div className="absolute z-50 mt-1 w-full bg-white border rounded shadow max-h-48 overflow-y-auto">

    {/* ADD CATEGORY */}
    <div
      onClick={() => {
        setCategoryOpen(false);
        setCategoryModalOpen(true);
      }}
      className="px-3 py-2 font-medium text-green-700 hover:bg-green-50 cursor-pointer"
    >
      + Add Category
    </div>

    <hr />

    {categories.map(c => (
      <div
        key={c.CategoryID}
        onClick={() => {
          setProductData({ ...productData, CategoryID: c.CategoryID });
          setCategoryOpen(false);
        }}
        className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
      >
        {c.CategoryName}
      </div>
    ))}
  </div>
)}
</div>

  {/* Brand */}
<div className="space-y-1 relative">
  <label className="text-xs font-medium text-gray-600">
    Brand
  </label>

  {/* SELECT BOX */}
  <div
    onClick={() => setBrandOpen(prev => !prev)}
    className="border h-10 rounded px-3 flex items-center justify-between cursor-pointer bg-white"
  >
    <span className={productData.BrandID ? "" : "text-gray-500"}>
      {productData.BrandID
        ? brands.find(b => b.BrandID === productData.BrandID)?.BrandName
        : "Select Brand"}
    </span>
    <span className="text-gray-500">▾</span>
  </div>

  {/* DROPDOWN */}
  {brandOpen && (
    <div className="absolute z-50 mt-1 w-full bg-white border rounded shadow max-h-48 overflow-y-auto">
      {brands.map(b => (
        <div
          key={b.BrandID}
          onClick={() => {
            setProductData({
              ...productData,
              BrandID: b.BrandID,
            });
            setBrandOpen(false);
          }}
          className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
        >
          {b.BrandName}
        </div>
      ))}
    </div>
  )}
</div>


  {/* Product Name */}
  <div className="space-y-1">
    <label className="text-xs font-medium text-gray-600">
  Product Name
  {stepErrors.ProductName && (
    <span className="text-red-500 ml-1">*</span>
  )}
</label>


    <input
      value={productData.ProductName}
      onChange={e =>
        setProductData({
          ...productData,
          ProductName: e.target.value,
        })
      }
      className="border h-10 rounded px-3 w-full"
    />
   
  </div>

  {/* SubProduct */}
  <div className="space-y-1">
  <label className="text-xs font-medium text-gray-600">
  Weight
  {stepErrors.SubProduct && (
    <span className="text-red-500 ml-1">*</span>
  )}
</label>


  <input
    value={productData.SubProduct}
    onChange={e =>
      handleNumberChange("SubProduct", e.target.value)
    }
    className={`border h-10 rounded px-3 w-full
      ${errors.SubProduct ? "border-red-500" : ""}`}
  />

  {errors.SubProduct && (
    <p className="text-xs text-red-600">
      {errors.SubProduct}
    </p>
  )}
</div>


 

  {/* Unit */}
  <div className="space-y-1">
    <label className="text-xs font-medium text-gray-600">
  Unit
  {stepErrors.Unit && (
    <span className="text-red-500 ml-1">*</span>
  )}
</label>

    <select
      value={productData.Unit}
      onChange={e =>
        setProductData({
          ...productData,
          Unit: e.target.value,
        })
      }
      className="border h-10 rounded px-3 w-full"
    >
      <option value="">Select Unit</option>
      <option value="kg">Kg</option>
      <option value="gm">Gram</option>
      <option value="ltr">Litre</option>
      <option value="Doz">Dozen</option>
    </select>
  </div>


{/* Product Exists Warning */}
{checkingProduct && (
  <p className="text-sm text-gray-500">
    Checking product availability...
  </p>
)}
 {productExists && (
  <div className="mt-3 text-sm text-red-600 flex items-center gap-2">
    ⚠️ Product already exists with the same Category, Brand, Name, Weight and Unit.
  </div>
)}


</div>
<div className="flex justify-end">
   

 <button
  onClick={() => {
    setShowDuplicateError(false);
    if (!validateStep1()) return;
    setStep(2);
  }}
  disabled={!isStep1Complete}
  className={`px-6 py-2 rounded text-white ${
    !isStep1Complete
      ? "bg-gray-400 cursor-not-allowed"
      : "bg-green-700 hover:bg-green-800"
  }`}
>
  Next
</button>
</div>

</div>

      )}

      {/* ================= STEP 2 ================= */}
      {step === 2 && (
        <div className="bg-blue-50 rounded-xl border shadow-sm p-6 space-y-4">

         <div className="space-y-1">
  <label className="text-xs font-medium text-gray-600">
    Product Description
  </label>
  <textarea
    value={productData.Descriptions}
    onChange={e =>
      setProductData({ ...productData, Descriptions: e.target.value })
    }
    className="border rounded px-3 py-2 w-full"
  />
</div>


          <div className="grid grid-cols-3 gap-4">
<div className="space-y-1">
 <label className="text-xs font-medium text-gray-600">
  Rate
  {stepErrors.Rate && (
    <span className="text-red-500 ml-1">*</span>
  )}
</label>


  <input
    value={productData.Rate}
    onChange={e =>
      handleNumberChange("Rate", e.target.value)
    }
    className={`border h-10 rounded px-3 w-full
      ${errors.Rate ? "border-red-500" : ""}`}
  />

  {errors.Rate && (
    <p className="text-xs text-red-600">{errors.Rate}</p>
  )}
</div>

<div className="space-y-1">
  <label className="text-xs font-medium text-gray-600">Quantity</label>

  <input
    value={productData.Quantity}
    onChange={e =>
      handleNumberChange("Quantity", e.target.value)
    }
    className={`border h-10 rounded px-3 w-full
      ${errors.Quantity ? "border-red-500" : ""}`}
  />

  {errors.Quantity && (
    <p className="text-xs text-red-600">{errors.Quantity}</p>
  )}
</div>

 <div className="space-y-1">
  <label className="text-xs font-medium text-gray-600">
    Discount %
  </label>

  <input
    value={productData.Discounts}
    onChange={e =>
      handleNumberChange("Discounts", e.target.value)
    }
    className={`border h-10 rounded px-3 w-full
      ${errors.Discounts ? "border-red-500" : ""}`}
  />

  {errors.Discounts && (
    <p className="text-xs text-red-600">{errors.Discounts}</p>
  )}
</div>


<div className="space-y-1">
  <label className="text-xs font-medium text-gray-600">
    CGST %
  </label>

  <input
    value={productData.Cgst}
    onChange={e =>
      handleNumberChange("Cgst", e.target.value)
    }
    className={`border h-10 rounded px-3 w-full
      ${errors.Cgst ? "border-red-500" : ""}`}
  />

  {errors.Cgst && (
    <p className="text-xs text-red-600">{errors.Cgst}</p>
  )}
</div>

          <div className="space-y-1">
  <label className="text-xs font-medium text-gray-600">
    SGST %
  </label>

  <input
    value={productData.Sgst}
    onChange={e =>
      handleNumberChange("Sgst", e.target.value)
    }
    className={`border h-10 rounded px-3 w-full
      ${errors.Sgst ? "border-red-500" : ""}`}
  />

  {errors.Sgst && (
    <p className="text-xs text-red-600">{errors.Sgst}</p>
  )}
</div>

<div className="space-y-1">
  <label className="text-xs font-medium text-gray-600">
    Total Price
  </label>

  <input
    value={`₹ ${totalPrice}`}
    disabled
    className="bg-gray-100 h-10 rounded px-3 font-semibold w-full cursor-not-allowed"
  />
</div>

          </div>

          <div className="flex justify-between">
            <button onClick={() => setStep(1)}className="
  px-6 py-2 rounded
  text-gray-700 bg-gray-300
  border border-gray-300
  transition-all duration-200
  hover:bg-gray-200 hover:border-gray-400
  hover:shadow-sm
  active:scale-95
"
>Back
</button>
 
 <button
  onClick={() => {
    if (!validateStep2()) return;
    setStep(3);
  }}
  disabled={!isStep2Complete}
  className={`px-6 py-2 rounded text-white ${
    !isStep2Complete
      ? "bg-gray-400 cursor-not-allowed"
      : "bg-green-700 hover:bg-green-800"
  }`}
>
  Next
</button>



          </div>
        </div>
      )}

      {/* ================= STEP 3 ================= */}
     {step === 3 && (
   <div className="bg-blue-50 rounded-xl border shadow-sm p-6 space-y-6">


    <div className="flex gap-6">
      <label className="flex items-center justify-between border rounded-lg px-4 py-1 bg-gray-200">
  <span className="text-sm font-medium text-gray-700">
    Returnable Product
  </span>

  <button
    onClick={() =>
      setProductData({
        ...productData,
        IsReturnable: productData.IsReturnable ? 0 : 1,
      })
    }
    className={` ml-2 w-11 h-6 rounded-full transition ${
      productData.IsReturnable ? "bg-yellow-400" : "bg-gray-400"
    }`}
  >
    <span
      className={`block w-5 h-5 bg-white rounded-full shadow transform transition ${
        productData.IsReturnable ? "translate-x-5" : "translate-x-1"
      }`}
    />
  </button>
</label>


    <label className="flex items-center justify-between border rounded-lg px-4 py-3 bg-gray-200">
  <span className="text-sm font-medium text-gray-700">
    Cancellable Product
  </span>

  <button
    onClick={() =>
      setProductData({
        ...productData,
        IsCancellable: productData.IsCancellable ? 0 : 1,
      })
    }
    className={`ml-2 w-11 h-6 rounded-full transition ${
      productData.IsCancellable ? "bg-yellow-400" : "bg-gray-400"
    }`}
  >
    <span
      className={`block w-5 h-5 bg-white rounded-full shadow transform transition ${
        productData.IsCancellable ? "translate-x-5" : "translate-x-1"
      }`}
    />
  </button>
</label>

     <label className="flex items-center justify-between border rounded-lg px-4 py-3 bg-gray-200">
  <span className="text-sm font-medium text-gray-700">
    Vendor Product
  </span>

  <button
    type="button"
    onClick={() => setIsVendorProduct(!isVendorProduct)}
    className={`ml-2 w-11 h-6 rounded-full transition ${
      isVendorProduct ? "bg-yellow-400" : "bg-gray-400"
    }`}
  >
    <span
      className={`block w-5 h-5 bg-white rounded-full shadow transform transition ${
        isVendorProduct ? "translate-x-5" : "translate-x-1"
      }`}
    />
  </button>
</label>

    </div>

   {/* Vendor & Store (Side by Side) */}
<div className="grid grid-cols-2 gap-4">

  {isVendorProduct && (
  <div className="space-y-1 relative">
    <label className="text-xs font-medium text-gray-600">
      Vendor
    </label>

    {/* SELECT BOX */}
    <div
      onClick={() => setVendorOpen(prev => !prev)}
      className="border h-10 rounded px-3 flex items-center justify-between cursor-pointer bg-white"
    >
      <span className={productData.VendorInfoID ? "" : "text-gray-500"}>
        {productData.VendorInfoID
          ? vendors.find(v => v.VendorInfoID === productData.VendorInfoID)?.VendorName
          : "Select Vendor"}
      </span>

      <span className="text-gray-500">▾</span>
    </div>

    {/* DROPDOWN */}
    {vendorOpen && (
      <div className="absolute z-50 mt-1 w-full bg-white border rounded shadow max-h-48 overflow-y-auto">
        {vendors
          .filter(v => v.IsProductSeller === 1)
          .map(v => (
            <div
              key={v.VendorInfoID}
              onClick={() => {
                setProductData({
                  ...productData,
                  VendorInfoID: v.VendorInfoID,
                });
                setVendorOpen(false);
              }}
              className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
            >
              {v.VendorName}
            </div>
          ))}
      </div>
    )}
  </div>
)}

  <div className="space-y-1 relative">
  <label className="text-xs font-medium text-gray-600">
    Store
    {stepErrors.StoreID && (
      <span className="text-red-500 ml-1">*</span>
    )}
  </label>

  {/* SELECT BOX */}
  <div
    onClick={() => setStoreOpen(prev => !prev)}
    className="border h-10 rounded px-3 flex items-center justify-between cursor-pointer bg-white"
  >
    <span className={productData.StoreID ? "" : "text-gray-500"}>
      {productData.StoreID
        ? stores.find(s => s.StoreID === productData.StoreID)?.StoreName
        : "Select Store"}
    </span>

    <span className="text-gray-500">▾</span>
  </div>

  {/* DROPDOWN */}
  {storeOpen && (
    <div className="absolute z-50 mt-1 w-full bg-white border rounded shadow max-h-48 overflow-y-auto">
      {stores.map(s => (
        <div
          key={s.StoreID}
          onClick={() => {
            setProductData({
              ...productData,
              StoreID: s.StoreID,
            });
            setStoreOpen(false);
          }}
          className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
        >
          {s.StoreName}
        </div>
      ))}
    </div>
  )}
</div>

</div>


    <div className="flex justify-between">
      <button onClick={() => setStep(2)}className="
  px-6 py-2 rounded
  text-gray-700 bg-gray-300
  border border-gray-300
  transition-all duration-200
  hover:bg-gray-200 hover:border-gray-400
  hover:shadow-sm
  active:scale-95
"
>Back</button>
      
 <button
  onClick={() => {
    validateStep3(); // optional, but keeps structure consistent
    setStep(4);
  }}
  className="px-6 py-2 rounded text-white bg-green-700 hover:bg-green-800"
>
  Next
</button>


    </div>
  </div>
)}


     {/* ================= STEP 4 ================= */}
{step === 4 && (
  <div className="bg-blue-50 rounded-xl border shadow-sm p-6 space-y-6">

    <div>
      <h3 className="text-lg font-semibold text-gray-800">
        Product Images
      </h3>
      <p className="text-sm text-gray-500">
        Upload or change profile image of the product
      </p>
    </div>

    <div className="flex flex-col items-center justify-center">
      {imagePreview ? (
        <div className="relative">
          <img
            src={imagePreview}
            className="h-48 w-64 rounded-lg border object-cover"
          />
          {/* <button
            type="button"
            onClick={() => {
              setImageFile(null);
              setImagePreview(null);
            }}
            className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600"
          >
            ×
          </button> */}
        </div>
      ) : (
        <label
          className="flex flex-col items-center justify-center
                     border-2 border-dashed border-gray-300
                     rounded-xl p-6 w-[450px] h-35 mx-auto
                     cursor-pointer
                     hover:border-blue-500 hover:bg-blue-50
                     transition"
        >
          <span className="text-2xl">🖼️</span>
          <span className="text-sm font-medium mt-2 text-center">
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

      {/* Always allow changing the image */}
      {imagePreview && (
        <label
          className="mt-1 px-4 py-2 bg-green-500 text-white rounded cursor-pointer hover:bg-green-600"
        >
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

    {/*  INLINE ERROR BELOW BOX */}
    {imageError && (
      <p className="text-sm text-red-600 mt-2 text-center">
        {imageError}
      </p>
    )}

  <div className="flex justify-between">
  <button
    onClick={() => setStep(3)}
    className="px-6 py-2 rounded text-gray-700 bg-gray-300 border border-gray-300 hover:bg-gray-200"
  >
    Back
  </button>

  <div className="flex gap-3">
    {/* SAVE & CONTINUE */}
<button
  onClick={() => {
    if (!validateStep4()) return;
    handleFinalSave(false);
  }}
  disabled={!isFormComplete}
  className={`px-6 py-2 rounded text-white ${
    !isFormComplete
      ? "bg-gray-400 cursor-not-allowed"
      : "bg-green-700 hover:bg-green-800"
  }`}
>
  Save & Continue
</button>

{/* SAVE & CLOSE */}
<button
  onClick={() => {
    if (!validateStep4()) return;
    handleFinalSave(true);
  }}
  disabled={!isFormComplete}
  className={`px-6 py-2 rounded text-white ${
    !isFormComplete
      ? "bg-gray-400 cursor-not-allowed"
      : "bg-green-700 hover:bg-green-800"
  }`}
>
  {mode === "ADD" ? "Save & Close" : "Update Product"}
</button>

  </div>
</div>
</div>
)}

  </div>
</main>
</div>
</div>

<CategoryModal
  isOpen={categoryModalOpen}
  onClose={() => setCategoryModalOpen(false)}
  onSaved={async (newCategory) => {
    await reloadCategories(); 
    setProductData(prev => ({
      ...prev,
      CategoryID: newCategory.CategoryID,
    }));
  }}
/>


{popupMessage && (
  <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-green-500 text-white px-4 py-2 rounded shadow">
    {popupMessage}
  </div>
)}

</div>




);
};


export default ProductForm;
