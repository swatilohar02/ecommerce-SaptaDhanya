
import {useRef, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet } from "../../services/http.service";
import { useParams, useLocation } from "react-router-dom";
import {
  Filter,
  X,
  Tags,
  Store,
  Package,
  Wheat,
  Receipt
} from "lucide-react";

const AddProduct = () => {

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);

  const [qty, setQty] = useState(1);

  const [pincodeId, setPincodeId] = useState<string | null>(null);

  const { storeId } = useParams();
  const location = useLocation();
  const editProduct = location.state?.editProduct;
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingTransaction, setLoadingTransaction] = useState(false);
  const [rate, setRate] = useState(0);
  const [discountPercent, setDiscountPercent] = useState(0);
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
  const isEditMode = !!editProduct;
  const updatedProduct = location.state?.updatedProduct;
  const existingProducts = location.state?.allProducts || [];
  const [categorySearch, setCategorySearch] = useState("");
  const [brandSearch, setBrandSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  /* ---------------- PAGE LOAD APIS ---------------- */
  useEffect(() => {
  const handleClickOutside = (event: MouseEvent) => {
    if (
      dropdownRef.current &&
      !dropdownRef.current.contains(event.target as Node)
    ) {
      setDropdownOpen(false);
    }
  };

  document.addEventListener("mousedown", handleClickOutside);

  return () => {
    document.removeEventListener("mousedown", handleClickOutside);
  };
}, []);

  useEffect(() => {
    const loadData = async () => {
      if (!storeId) {
        console.log("No storeId");
        return;
      }

      try {
        console.log("Store ID from params:", storeId);

        const storeRes = await httpGet(`/stores/${storeId}`);
        console.log("FULL STORE RESPONSE:", storeRes.data);

        const storeArray = storeRes?.data?.data;

        if (!storeArray || storeArray.length === 0) {
          console.log("No store found for this ID");
          return;
        }

        const storeData = storeArray[0];
        const pincode = storeData?.PincodeID;

        if (!pincode) {
          console.log("No Pincode found in store");
          return;
        }

        const [brandRes, productRes, categoryRes] = await Promise.all([
          httpGet("/brand"),
          httpGet(`/products/getProductsByPincodeId/${pincode}/${storeId}`),
          httpGet("/categories")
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
  }, [storeId]);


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



  useEffect(() => {
    let filtered = [...allProducts];

    // Filter by category
    if (selectedCategory) {
      filtered = filtered.filter(
        p => Number(p.CategoryID) === Number(selectedCategory)
      );
    }

    // Filter by brand
    if (selectedBrand) {
      filtered = filtered.filter(
        p => Number(p.BrandID) === Number(selectedBrand)
      );
    }

    //Filter by search
    if (searchTerm.trim() !== "") {
      const query = searchTerm.toLowerCase();

      filtered = filtered.filter(p =>
        (p.ProductName || "").toLowerCase().includes(query)
      );
    }

    setProducts(filtered);

    //  Reset selected product if it no longer exists
    if (
      selectedProduct &&
      !filtered.some(p => p.ProductID === selectedProduct.ProductID)
    ) {
      setSelectedProduct(null);
    }

  }, [selectedCategory, selectedBrand, searchTerm, allProducts]);

  // useeffect for atta
  useEffect(() => {
    if (!selectedCategory) {
      setShowGrindFields(false);
      setSelectedGrindType(null);
      setGrindDescription("");
      return;
    }

    const category = categories.find(
      (c) => c.CategoryID === selectedCategory
    );

    const categoryName = category?.CategoryName;

    const shouldShow =
      categoryName === "Atta" ||
      categoryName === "Atta - Multigrain";

    if (shouldShow) {
      fetchGrindTypes();
    } else {
      setShowGrindFields(false);
      setSelectedGrindType(null);
      setGrindDescription("");
    }

  }, [selectedCategory]);

  //for edit
  useEffect(() => {
    if (!editProduct) return;

    console.log("Editing Product:", editProduct);

    setQty(editProduct.Quantity || 1);
    setRate(editProduct.Rate || 0);
    setDiscountPercent(editProduct.DiscountPercent || 0);
    setSelectedGrindType(editProduct.GrindTypeID || null);
    setGrindDescription(editProduct.GrindDescription || "");

    // Preselect product from dropdown
    const matchedProduct = allProducts.find(
      p => p.ProductID === editProduct.ProductID
    );

    if (matchedProduct) {
      setSelectedProduct(matchedProduct);
      setSelectedCategory(matchedProduct.CategoryID);
      setSelectedBrand(matchedProduct.BrandID);
    }

  }, [editProduct, allProducts]);

  useEffect(() => {
    if (!updatedProduct) return;

    setProducts(prev =>
      prev.map(p =>
        p.ProductID === updatedProduct.ProductID ? updatedProduct : p
      )
    );


    navigate(location.pathname, { replace: true, state: {} });

  }, [updatedProduct]);

  // functions
  //clearfilter
  const handleClearFilters = () => {
    setSelectedCategory(null);
    setSelectedBrand(null);
    setCategorySearch("");
    setBrandSearch("");
  };
  //productselection(dropdown)
  const handleProductSelect = (productId: number) => {
    const product = products.find(p => p.ProductID === productId);
    if (!product) return;

    setSelectedProduct(product);
    setRate(Number(product.Rate || 0));
    setDiscountPercent(Number(product.Discounts || 0));
    setCgstPercent(Number(product.Cgst || 0));
    setSgstPercent(Number(product.Sgst || 0));
  };

  //categoryclick
  const handleCategoryClick = (categoryId: number) => {
    setSelectedCategory(prev =>
      prev === categoryId ? null : categoryId
    );
  };
  // brandclick
  const handleBrandClick = (brandId: number) => {
    setSelectedBrand(prev =>
      prev === brandId ? null : brandId
    );
  };

  // function for grind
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

  // function for add product button
  const handleAddProduct = async () => {
    if (!selectedProduct) {
      alert("Please select a product");
      return;
    }

    try {
      const productPayload = {
        StoreProductID: selectedProduct.StoreProductID,
        ProductID: selectedProduct.ProductID,
        ProductName: selectedProduct.ProductName,
        CategoryID: selectedProduct.CategoryID,
        CategoryName: selectedProduct.CategoryName,
        Quantity: qty,
        Rate: rate,
        Unit: selectedProduct.Unit,
        DiscountPercent: discountPercent,
        DiscountAmount: discountAmount,
        Subtotal: subtotal,
        Amount: totalAmount,
        NetAmount: totalAmount,
        Cgst: cgstPercent,
        Sgst: sgstPercent,
        GrindTypeID: showGrindFields ? selectedGrindType : 0,
        GrindDescription: showGrindFields ? grindDescription : "",
        Descriptions: selectedProduct.Descriptions || ""
      };

      console.log("Sending Product:", productPayload);



      // Navigate to Transaction page with data
      if (isEditMode) {
        navigate(`/transaction/add`, {
          state: {
            updatedProduct: productPayload,
            allProducts: location.state?.allProducts
          }
        });
      } else {
        navigate(`/transaction/add`, {
          state: {
            product: productPayload,
            allProducts: existingProducts
          }
        });
      }

    } catch (err) {
      console.error("Error adding product:", err);
    }
  };

  return (
    <div className="flex h-screen ">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-6 py-4 w-full max-w-9xl mx-auto">

            {/* HEADER */}
            <div className="sticky top-16 z-30
              before:absolute before:inset-0
              before:backdrop-blur-md
              before:bg-white/90 dark:before:bg-gray-900/90
              before:-z-10">

              <div className="sticky top-0 z-40 flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">

              <h1 className="text-xl md:text-2xl text-white font-bold">
                  Add Product
                </h1>

                <input
                  type="text"
                  placeholder="🔍 Search product"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="border rounded px-3 py-2 w-full sm:w-60 h-9 text-sm
             focus:outline-none focus:ring-2 focus:ring-white  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />

              </div>
            </div>

            {/* MAIN GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">

              {/* LEFT SIDE — PRODUCT UI */}
              <div className="lg:col-span-2 space-y-6">

                {/* SEARCH */}
                {/* <input
                  placeholder="Search products..."
                  className="w-full border rounded px-3 py-2"
                /> */}

                {/* FILTERS */}
                <div className="bg-white rounded-xl shadow p-4  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2 font-bold">
                      <Filter size={18} className="text-green-600" />
                      Filters
                    </div>

                    <button
                      onClick={handleClearFilters}
                      className="flex items-center gap-1 text-sm text-red-500 hover:text-red-700"
                    >
                      <X size={16} />
                      Clear Filters
                    </button>
                  </div>

                  {/* CATEGORY */}
                  <div className="mb-4">
                    <div className="flex items-center justify-left mb-2 ">
                      <p className="font-medium flex items-center gap-2">
                        <Tags size={16} className="text-green-600" />
                        Category
                      </p>

                      <input
                        type="text"
                        placeholder="🔍 Search Category"
                        value={categorySearch}
                        onChange={(e) => setCategorySearch(e.target.value)}
                        className="border rounded px-2 py-1 text-sm w-45  ml-4  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {categories
                        .filter((c: any) =>
                          c.CategoryName.toLowerCase().includes(categorySearch.toLowerCase())
                        )
                        .map((c: any) => (
                          <span
                            key={c.CategoryID}
                            onClick={() => handleCategoryClick(c.CategoryID)}
                            className={`border px-3 py-1 rounded text-sm cursor-pointer
        ${selectedCategory === c.CategoryID
                                ? "bg-green-600 text-white"
                                : "hover:bg-green-100"
                              }`}
                          >
                            {c.CategoryName}
                          </span>
                        ))}
                    </div>
                  </div>

                  {/* BRAND */}
                  <div>
                    <div className="flex items-center justify-left mb-2">
                      <p className="font-medium flex items-center gap-2">
                        <Store size={16} className="text-green-600" />
                        Brand
                      </p>

                      <input
                        type="text"
                        placeholder="🔍 Search brand"
                        value={brandSearch}
                        onChange={(e) => setBrandSearch(e.target.value)}
                        className="border rounded px-2 py-1 text-sm w-45  ml-4  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {brands
                        .filter((b: any) =>
                          b.BrandName.toLowerCase().includes(brandSearch.toLowerCase())
                        )
                        .map((b: any) => (
                          <span
                            key={b.BrandID}
                            onClick={() => handleBrandClick(b.BrandID)}
                            className={`border px-3 py-1 rounded text-sm cursor-pointer 
        ${selectedBrand === b.BrandID
                                ? "bg-green-600 text-white "
                                : "hover:bg-green-100 "
                              }`}
                          >
                            {b.BrandName}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>

                {/* PRODUCT DETAILS */}
                <div className="bg-white rounded-xl shadow p-4  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100">
                  <h2 className="font-bold mb-3 flex items-center gap-2">
                    <Package size={18} className="text-green-600" />
                    Product Details
                  </h2>

                  <div className="relative" ref={dropdownRef}>
                    <div
                      className="w-full border rounded px-3 py-2 cursor-pointer bg-white  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                      onClick={() => setDropdownOpen(!dropdownOpen)}
                    >
                      {selectedProduct
                        ? `${selectedProduct.ProductName} — ₹${selectedProduct.Rate} • ${selectedProduct.SubProduct} ${selectedProduct.Unit}`
                        : "Select Product"}
                    </div>

                    {dropdownOpen && (
                      <div className="absolute left-0 right-0 mt-1 bg-white border rounded shadow max-h-60 overflow-y-auto z-50  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100">
                        {products.map((p) => (
                          <div
                            key={p.ProductID}
                            onClick={() => {
                              handleProductSelect(p.ProductID);
                              setDropdownOpen(false);
                            }}
                            className="px-3 py-1 hover:bg-green-200 cursor-pointer"
                          >
                            {p.ProductName} — ₹{p.Rate} • {p.SubProduct} {p.Unit}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-6 mt-1">
                    <button
                      onClick={() => setQty(q => Math.max(1, q - 1))}
                      className="w-8 h-8 border rounded text-xl bg-green-600 hover:bg-green-700"
                    >
                      −
                    </button>

                    <span className="text-xl">{qty}</span>

                    <button
                      onClick={() => setQty(q => q + 1)}
                      className="w-8 h-8 border rounded text-xl bg-green-600 hover:bg-green-700"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* RIGHT SIDE — AMOUNT SUMMARY and grind */}
              <div className="lg:col-span-1 ">
                {showGrindFields && (
                  <div className="bg-white rounded-xl shadow p-4 mb-4  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100">
                    <h2 className="font-bold mb-2 flex items-center gap-2 ">
                      <Wheat size={18} className="text-green-600" />
                      Grind Options
                    </h2>

                    {loadingGrind ? (
                      <p>Loading grind types...</p>
                    ) : (
                      <>
                        {/* Grind Types */}
                        <div className="flex flex-wrap gap-2 mb-2 ">
                          {grindTypes.map((g: any) => (
                            <span
                              key={g.grindTypeID}
                              onClick={() => setSelectedGrindType(g.grindTypeID)}
                              className={`border px-3 py-1 rounded text-sm cursor-pointer  
                ${selectedGrindType === g.grindTypeID
                                  ? "bg-green-600 text-white "
                                  : "hover:bg-gray-100"}
              `}
                            >
                              {g.grindTypeName}
                            </span>
                          ))}
                        </div>

                        {/* Grind Description Field */}
                        <div>
                          <label className="block text-sm font-medium mb-1  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100">
                            Grind Description
                          </label>

                          <textarea
                            value={grindDescription}
                            onChange={(e) => setGrindDescription(e.target.value)}
                            placeholder="Enter grind description..."
                            className="w-full border rounded px-2 py-1 text-sm
                       focus:outline-none focus:ring-2 focus:ring-green-500  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                            rows={2}
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}
                <div className="bg-white rounded-xl shadow p-4 sticky  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100">
                  <h2 className="font-bold mb-3 flex items-center gap-2">
                    <Receipt size={18} className="text-green-600" />
                    Amount Summary
                  </h2>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>₹{subtotal.toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between">
                      <span>Discount</span>
                      <span>₹{discountAmount.toFixed(2)} ({discountPercent}%)</span>
                    </div>

                    <div className="flex justify-between font-semibold text-lg pt-2">
                      <span>Total Amount</span>
                      <span>₹{totalAmount.toFixed(2)}</span>
                    </div>
                  </div>

                  <button
                    onClick={handleAddProduct}
                    className="mt-4 w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded"
                  >
                    Add Product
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

