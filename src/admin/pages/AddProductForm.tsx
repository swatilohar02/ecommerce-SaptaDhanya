
import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet } from "../../services/http.service";

const AddProduct = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  // const { storeId } = useParams();
  const location = useLocation();

  // States
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [qty, setQty] = useState(1);

  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [rate, setRate] = useState(0);
  const [discountPercent, setDiscountPercent] = useState(5.0); // Default to 5.0%
  const [cgstPercent, setCgstPercent] = useState(0);
  const [sgstPercent, setSgstPercent] = useState(0);

  const [subtotal, setSubtotal] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);

  const [grindTypes, setGrindTypes] = useState<any[]>([]);
  const [selectedGrindType, setSelectedGrindType] = useState<number | null>(null);
  const [showGrindFields, setShowGrindFields] = useState(false);
  const [loadingGrind, setLoadingGrind] = useState(false);
  const [grindDescription, setGrindDescription] = useState("");

  const editProduct = location.state?.editProduct;
  const isEditMode = !!editProduct;

  const storeId = localStorage.getItem("storeId");
  /* ---------------- PAGE LOAD APIS ---------------- */
  useEffect(() => {
    const loadData = async () => {
      try {
        const [brandRes, productRes, categoryRes] = await Promise.all([
          httpGet("/brand"),
          httpGet(`/products/${storeId}`), 
          httpGet("/categories"),
        ]);

        setBrands(brandRes?.data?.data || []);
        setAllProducts(productRes?.data?.data || []);
        setProducts(productRes?.data?.data || []);
        setCategories(categoryRes?.data?.data || []);
      } catch (err) {
        console.error("API ERROR:", err);
      }
    };
    loadData();
  }, []);

  /* ---------------- CALCULATIONS ---------------- */
  useEffect(() => {
    if (!selectedProduct) return;

    const sub = rate * qty;
    const discAmt = (sub * discountPercent) / 100;
    const taxable = sub - discAmt;
    const cgst = (taxable * cgstPercent) / 100;
    const sgst = (taxable * sgstPercent) / 100;
    const final = taxable + cgst + sgst;

    setSubtotal(sub);
    setDiscountAmount(discAmt);
    setTotalAmount(final);
  }, [qty, rate, discountPercent, cgstPercent, sgstPercent, selectedProduct]);

 /* ---------------- FILTER LOGIC ---------------- */
useEffect(() => {
  let filtered = [...allProducts];

  if (selectedCategory !== null) {
    filtered = filtered.filter(
      (p) => Number(p.CategoryID) === Number(selectedCategory)
    );
  }

  if (selectedBrand !== null) {
    filtered = filtered.filter(
      (p) => Number(p.BrandID) === Number(selectedBrand)
    );
  }

  const query = searchTerm.trim().toLowerCase();

  if (query) {
    filtered = filtered.filter((p) => {
      const productName = String(p.ProductName || "").toLowerCase();
      const productCode = String(p.ProductCode || p.Code || "").toLowerCase();
      const categoryName = String(p.CategoryName || "").toLowerCase();
      const brandName = String(p.BrandName || "").toLowerCase();

      return (
        productName.includes(query) ||
        productCode.includes(query) ||
        categoryName.includes(query) ||
        brandName.includes(query)
      );
    });
  }

  setProducts(filtered);
}, [selectedCategory, selectedBrand, searchTerm, allProducts]);

const clearFilters = () => {
  setSelectedCategory(null);
  setSelectedBrand(null);
  setSearchTerm("");
};

  /* ---------------- GRIND LOGIC ---------------- */
  useEffect(() => {
    if (!selectedCategory) {
      setShowGrindFields(false);
      return;
    }
    const category = categories.find((c) => c.CategoryID === selectedCategory);
    if (category?.CategoryName === "Atta" || category?.CategoryName === "Atta - Multigrain") {
      fetchGrindTypes();
    } else {
      setShowGrindFields(false);
    }
  }, [selectedCategory, categories]);

  const fetchGrindTypes = async () => {
    try {
      setLoadingGrind(true);
      const res = await httpGet("/customerCart/grind");
      setGrindTypes(res?.data?.data || []);
      setShowGrindFields(true);
    } catch (err) {
      console.error("Failed to load grind types", err);
    } finally {
      setLoadingGrind(false);
    }
  };

  const handleProductSelect = (productId: number) => {
    const product = products.find((p) => p.ProductID === productId);
    if (!product) return;

    setSelectedProduct(product);
    setRate(Number(product.Rate || 0));
    setDiscountPercent(5.0);
    setCgstPercent(Number(product.Cgst || 0));
    setSgstPercent(Number(product.Sgst || 0));
  };

  const handleAddProduct = () => {
    if (!selectedProduct) {
      alert("Please select a product");
      return;
    }

    const productPayload = {
      ...selectedProduct,
      Quantity: qty,
      Rate: rate,
      DiscountPercent: discountPercent,
      DiscountAmount: discountAmount,
      Subtotal: subtotal,
      Amount: totalAmount,
      NetAmount: totalAmount,
      Cgst: cgstPercent,
      Sgst: sgstPercent,
      GrindTypeID: showGrindFields ? selectedGrindType : 0,
      GrindDescription: showGrindFields ? grindDescription : "",
    };

navigate("/PurchaseOrderForm/add", {
  state: {
    product: productPayload,
    activeStep: 1,
    existingItems: location.state?.existingItems || [],
  },
});
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-6 py-4 w-full max-w-9xl mx-auto">

            {/* HEADER */}
            <div className="sticky top-0 z-30 bg-green-700 px-6 py-4 shadow-lg flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
              <div className="flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="bg-white/20 hover:bg-white/40 text-white p-2 rounded-full transition-all">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                </button>
                <h1 className="text-xl md:text-2xl text-white font-bold">{isEditMode ? "Edit Product" : "Add Product"}</h1>
              </div>
              <input type="text" placeholder="🔍 Search product" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="border rounded px-3 py-2 w-full sm:w-60 h-9 text-sm focus:outline-none focus:ring-2 focus:ring-white" />
            </div>

            {/* MAIN GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
              <div className="lg:col-span-2 space-y-6">

                {/* FILTERS */}
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-4">
                  <div className="flex justify-between items-center mb-4 border-b pb-2">
                    <h2 className="font-bold dark:text-white">Filters</h2>
                    <button onClick={clearFilters} className="text-xs font-bold text-red-500 hover:text-red-700 uppercase tracking-wider">
                      Clear All
                    </button>
                  </div>

                  <div className="mb-4">
                    <p className="font-medium mb-2 text-sm text-gray-600 dark:text-gray-400">Category</p>
                    <div className="flex flex-wrap gap-2">
                      {categories.map((c) => (
                        <span key={c.CategoryID} onClick={() => setSelectedCategory(selectedCategory === c.CategoryID ? null : c.CategoryID)}
                          className={`px-3 py-1 rounded-full text-xs cursor-pointer border transition-all ${selectedCategory === c.CategoryID ? "bg-green-600 text-white border-green-600 shadow-md" : "bg-gray-50 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200"}`}>
                          {c.CategoryName}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="font-medium mb-2 text-sm text-gray-600 dark:text-gray-400">Brand</p>
                    <div className="flex flex-wrap gap-2">
                      {brands.map((b) => (
                        <span key={b.BrandID} onClick={() => setSelectedBrand(selectedBrand === b.BrandID ? null : b.BrandID)}
                          className={`px-3 py-1 rounded-full text-xs cursor-pointer border transition-all ${selectedBrand === b.BrandID ? "bg-green-600 text-white border-green-600 shadow-md" : "bg-gray-50 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200"}`}>
                          {b.BrandName}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

{/* SELECTION */}
<div className="bg-white dark:bg-gray-800 rounded-xl shadow p-5">
  <h2 className="font-bold mb-4 dark:text-white">
    Product Selection
  </h2>

  <div className="grid grid-cols-1 md:grid-cols-[1fr_150px] gap-4 items-end">

    {/* Product Dropdown */}
    <div>
      <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">
        Select Product
      </label>

      <select
        className="w-full h-12 border border-gray-300 rounded-lg px-4 bg-white dark:bg-gray-700 dark:text-white outline-none focus:ring-2 focus:ring-green-500"
        value={selectedProduct?.ProductID || ""}
        onChange={(e) => handleProductSelect(Number(e.target.value))}
      >
        <option value="">Choose a product...</option>

        {products.map((p) => (
          <option key={p.ProductID} value={p.ProductID}>
            {p.ProductName} — ₹{p.Rate} ({p.Unit})
          </option>
        ))}
      </select>
    </div>

    {/* Quantity */}
    <div>
      <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">
        Quantity
      </label>

      <div className="flex items-center justify-center gap-6 border border-slate-200 rounded-lg h-12 px-3 bg-slate-50 shadow-sm">

        <button
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          className="w-8 h-8 rounded-md bg-white dark:bg-gray-800 shadow text-lg hover:text-red-600"
        >
          −
        </button>

        <span className="font-semibold text-base text-slate-700">
          {qty}
        </span>

        <button
          onClick={() => setQty((q) => q + 1)}
          className="w-8 h-8 rounded-md bg-white dark:bg-gray-800 shadow text-lg hover:text-green-600"
        >
          +
        </button>

      </div>
    </div>

  </div>
  </div>
</div>

              {/* SUMMARY */}
              <div className="lg:col-span-1 space-y-6">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-6 sticky top-24 border-t-4 border-green-600">
                  <h2 className="font-bold mb-4 dark:text-white text-lg">Order Summary</h2>
                  <div className="space-y-4 text-sm">
                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>Subtotal</span>
                      <span className="font-semibold">₹{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>Discount (Fixed 5%)</span>
                      <span className="text-red-500 font-semibold">− ₹{discountAmount.toFixed(2)}</span>
                    </div>
                    <div className="border-t pt-4 flex justify-between items-center font-black text-xl dark:text-white">
                      <span>Total</span>
                      <span className="text-green-600">₹{totalAmount.toFixed(2)}</span>
                    </div>
                  </div>

                  <button onClick={handleAddProduct} className="mt-8 w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl shadow-lg transition-transform hover:scale-[1.02]">
                    Confirm & Add
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AddProduct;