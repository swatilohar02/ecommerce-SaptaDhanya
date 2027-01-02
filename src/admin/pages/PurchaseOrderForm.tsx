import { useEffect, useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet, httpPost, httpPut } from "../../services/http.service";

const PurchaseOrderForm: React.FC = () => {
  const processedProductRef = useRef<any>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<any>({});
  const [toast, setToast] = useState<{
  type: "success" | "error";
  message: string;
} | null>(null);

  // Form states
  const [orderDate, setOrderDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [supplierId, setSupplierId] = useState<number | "">("");
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [description, setDescription] = useState("");

  // Product states
  const [selectedItems, setSelectedItems] = useState<any[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [cgstPercent, setCgstPercent] = useState<number | "">(0);
  const [sgstPercent, setSgstPercent] = useState<number | "">(0);
  const [totalAmount, setTotalAmount] = useState(0);

  const userId = JSON.parse(localStorage.getItem("user") || "{}")?.userId;
  const storeId = localStorage.getItem("storeId");
  const editPurchase = location.state?.editPurchase;
  const isEditMode = Boolean(editPurchase);

// Receive selected product
useEffect(() => {
  const newProduct = location.state?.product;
  const existingItems = location.state?.existingItems;

  if (!newProduct || processedProductRef.current === newProduct) {
    return;
  }

  processedProductRef.current = newProduct;

  setSelectedItems((prev) => {
    const baseItems = existingItems || prev;
    const updatedList = [...baseItems, newProduct];

    const newSubtotal = updatedList.reduce(
      (acc, item) =>
        acc + Number(item.Amount || item.Subtotal || 0),
      0
    );

    setSubtotal(newSubtotal);
    return updatedList;
  });

  window.history.replaceState({}, document.title);
}, [location.state]);
// Load existing purchase for editing
useEffect(() => {
  const editPurchase = location.state?.editPurchase;

  if (!editPurchase) return;
httpGet(`/purchase/${editPurchase.PurchaseID}`)
.then(async (res) => {
  const purchase = res?.data?.data;

  if (!purchase) return;
  const productsRes = await httpGet(`/products/${storeId}`);
  const products = productsRes?.data?.data || [];

  setOrderDate(
    purchase.InvoiceDate
      ? String(purchase.InvoiceDate).split("T")[0]
      : ""
  );

  setInvoiceNumber(purchase.InvoiceNo || "");
  setSupplierId(Number(purchase.SupplierID));

  const items = (purchase.details || []).map((item: any) => ({
    PurchaseDetailID: Number(item.PurchaseDetailID),
    ProductID: Number(item.ProductID),
    ProductName:
  products.find(
    (p: any) => Number(p.ProductID) === Number(item.ProductID)
  )?.ProductName || "Product",
    ProductCode: item.ProductCode || "",
    Quantity: Number(item.Quantity || 0),
    Unit: item.Unit || "",
    Rate: Number(item.Rate || 0),
    DiscountAmount: Number(item.Discount || 0),
    Cgst: Number(item.Cgst || 0),
    Sgst: Number(item.Sgst || 0),
    Amount: Number(item.Amount || 0),
  }));

  setSelectedItems(items);

  const newSubtotal = items.reduce(
    (sum: number, item: any) => sum + item.Amount,
    0
  );

  setSubtotal(newSubtotal);
})
  .catch((error) => {
    console.error("Purchase Details Error:", error);
  });
  setOrderDate(
    editPurchase.InvoiceDate
      ? String(editPurchase.InvoiceDate).split("T")[0]
      : ""
  );

  setInvoiceNumber(editPurchase.InvoiceNo || "");
  setSupplierId(editPurchase.SupplierID ?? "");
  setDescription(editPurchase.Description || "");

}, [location.state?.editPurchase]);

  // Tax calculations
  useEffect(() => {
    const taxAmount =
      (subtotal * (Number(cgstPercent || 0) + Number(sgstPercent || 0))) / 100;

    setTotalAmount(subtotal + taxAmount);
  }, [subtotal, cgstPercent, sgstPercent]);

  // Fetch suppliers
  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        const res = await httpGet("/suppliers");
        if (res?.data?.data) {
          setSuppliers(res.data.data);
        }
      } catch (err) {
        console.error("Supplier fetch failed", err);
      }
    };

    fetchSuppliers();
  }, []);

  // Validation
  const validate = () => {
    const newErrors: any = {};

    if (!orderDate) newErrors.orderDate = "Order date is required";
    if (!invoiceNumber.trim())
      newErrors.invoiceNumber = "Invoice number is required";
    if (!supplierId) newErrors.supplierId = "Please select a supplier";
    if (selectedItems.length === 0)
      newErrors.items = "Please add at least one product";

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Save Purchase Order
const handleSave = async () => {
  if (!validate()) return;

  setLoading(true);

  try {
    const selectedSupplier = suppliers.find(
      (supplier: any) =>
        Number(supplier.SupplierID) === Number(supplierId)
    );

    const payload = {
      InvoiceNo: invoiceNumber,
      InvoiceDate: orderDate,
      SupplierID: Number(supplierId),
      SupplierName: selectedSupplier?.SupplierName || "",
      TotalQuantity: selectedItems.reduce(
        (sum, item) => sum + Number(item.Quantity || 0),
        0
      ),
      TotalAmount: totalAmount,
      Status: "Submitted",
      Source: "ERP",
      Description: description,
      CreatedBy: userId,

      details: selectedItems.map((item: any) => ({
        PurchaseDetailID: Number(item.PurchaseDetailID),  
        ProductID: Number(item.ProductID),
        ProductCode: item.ProductCode || item.Code || "",
        Quantity: Number(item.Quantity || 0),
        Unit: item.Unit || "",
        Rate: Number(item.Rate || 0),
        Discount: Number(item.DiscountAmount || 0),
        Cgst: Number(item.Cgst || 0),
        Sgst: Number(item.Sgst || 0),
        Amount: Number(item.Amount || 0),
        CreatedBY: userId,
      })),
    };

    console.log("Purchase Payload:", payload);

    if (location.state?.editPurchase?.PurchaseID) {
  await httpPut(
    `/purchase/${location.state.editPurchase.PurchaseID}`,
    payload
  );
} else {
  await httpPost("/purchase", payload);
}

setToast({
  type: "success",
  message: location.state?.editPurchase
    ? "Purchase Order Updated Successfully!"
    : "Purchase Order Created Successfully!",
});

setTimeout(() => {
  navigate("/PurchaseOrder");
}, 2000);

  } catch (err) {
    console.error("Purchase save failed:", err);
    setToast({
  type: "error",
  message: "Failed to save Purchase. Please try again.",
});
  } finally {
    setLoading(false);
  }
};

  // Remove product
  const removeItem = (index: number) => {
    const updatedItems = selectedItems.filter(
      (_, i) => i !== index
    );

    setSelectedItems(updatedItems);

    const newSubtotal = updatedItems.reduce(
      (acc, item) =>
        acc + Number(item.Amount || item.Subtotal || 0),
      0
    );

    setSubtotal(newSubtotal);
  };

  const selectedSupplier = suppliers.find(
    (supplier) => Number(supplier.SupplierID) === Number(supplierId)
  );

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {toast && (
  <div
    className={`fixed top-5 right-5 z-[9999] flex items-center gap-3 rounded-xl px-5 py-4 shadow-xl border
      ${
        toast.type === "success"
          ? "bg-white border-green-200 text-green-800"
          : "bg-white border-red-200 text-red-800"
      }`}
  >
    <div
      className={`flex h-9 w-9 items-center justify-center rounded-full text-white text-lg font-bold
        ${
          toast.type === "success"
            ? "bg-green-500"
            : "bg-red-500"
        }`}
    >
      {toast.type === "success" ? "✓" : "!"}
    </div>

    <div>
      <p className="font-semibold">
        {toast.type === "success" ? "Success" : "Error"}
      </p>
      <p className="text-sm text-gray-600">{toast.message}</p>
    </div>
  </div>
)}
      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />

        <main className="grow pb-12">
{/* Page Header */}
<div className="bg-gradient-to-r from-green-500 to-green-700 shadow-md">
  <div className="max-w-7xl mx-auto px-5 md:px-8 py-3">
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-xl border border-white/30 bg-white/10 text-white hover:bg-white/20 transition"
        >
          ←
        </button>

        <div>
          <p className="text-xs text-green-100 mb-1">
            Transactions / Purchase
          </p>

          <h1 className="text-lg font-bold text-white">
            {location.state?.editPurchase
  ? "Edit Purchase Order"
  : "Create Purchase Order"}
          </h1>

          <p className="text-xs text-green-100 mt-1">
            Add supplier details and purchase items.
          </p>
        </div>
      </div>

      <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-white text-green-700 text-sm font-semibold border border-white shadow-sm">
        ● New Purchase
      </span>

    </div>
  </div>
</div>

<div className="max-w-7xl mx-auto px-5 md:px-8 py-8 space-y-6">

            {/* Supplier & Invoice Details */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-100">
                <h2 className="text-lg font-bold text-slate-800">
                  Purchase Information
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Enter invoice and supplier information.
                </p>
              </div>

              <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Order Date <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-white text-slate-700 outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600"
                  />

                  {errors.orderDate && (
                    <p className="text-xs text-red-500 mt-1">
                      {errors.orderDate}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Invoice Number <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="Enter invoice number"
                    className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-white text-slate-700 outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600"
                  />

                  {errors.invoiceNumber && (
                    <p className="text-xs text-red-500 mt-1">
                      {errors.invoiceNumber}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Supplier <span className="text-red-500">*</span>
                  </label>

                  <select
                    value={supplierId}
                    onChange={(e) =>
                      setSupplierId(
                        e.target.value ? Number(e.target.value) : ""
                      )
                    }
                    className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-white text-slate-700 outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600"
                  >
                    <option value="">Select Supplier</option>

                    {suppliers.map((supplier) => (
                    <option
                      key={supplier.SupplierID}
                      value={supplier.SupplierID}
                     >
                    {supplier.SupplierName} (ID: {supplier.SupplierID})
                   </option>
                  ))}
                  </select>

                  {errors.supplierId && (
                    <p className="text-xs text-red-500 mt-1">
                      {errors.supplierId}
                    </p>
                  )}
                </div>
              </div>

              {selectedSupplier && (
                <div className="mx-6 mb-6 p-4 rounded-xl bg-green-50 border border-green-100">
                  <p className="text-xs font-semibold text-green-700 uppercase tracking-wide">
                    Selected Supplier
                  </p>
                  <p className="text-base font-bold text-slate-800 mt-1">
                    {selectedSupplier.SupplierName}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Supplier ID: {selectedSupplier.SupplierID}
                  </p>
                </div>
              )}
            </section>

            {/* Product Items */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Product Items
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Manage products included in this purchase.
                  </p>
                </div>

                <button
                  onClick={() =>
  navigate("/AddProductForm/add", {
    state: { existingItems: selectedItems },
  })
}
                  className="inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition shadow-sm"
                >
                  <span className="text-lg">+</span>
                  Add Product
                </button>
              </div>

              {selectedItems.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                      <tr>
                        <th className="px-6 py-4">Product</th>
                        <th className="px-6 py-4">Code</th>
                        <th className="px-6 py-4 text-center">Quantity</th>
                        <th className="px-6 py-4">Unit</th>
                        <th className="px-6 py-4 text-right">Rate</th>
                        <th className="px-6 py-4 text-right">Discount</th>
                        <th className="px-6 py-4 text-right">Amount</th>
                        <th className="px-6 py-4 text-center">Action</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {selectedItems.map((item, index) => (
                        <tr
                          key={`${item.ProductID}-${index}`}
                          className="hover:bg-slate-50 transition"
                        >
                          <td className="px-6 py-4 font-semibold text-slate-800">
                            {item.ProductName || "Product"}
                          </td>

                          <td className="px-6 py-4 text-slate-500">
                            {item.ProductCode || "-"}
                          </td>

                          <td className="px-6 py-4 text-center font-medium">
                            {item.Quantity || 0}
                          </td>

                          <td className="px-6 py-4 text-slate-600">
                            {item.Unit || "-"}
                          </td>

                          <td className="px-6 py-4 text-right">
                            ₹{Number(item.Rate || 0).toFixed(2)}
                          </td>

                          <td className="px-6 py-4 text-right text-red-500">
                            {Number(item.DiscountPercent || 0)}%
                          </td>

                          <td className="px-6 py-4 text-right font-bold text-slate-800">
                            ₹
                            {Number(
                              item.Amount || item.Subtotal || 0
                            ).toFixed(2)}
                          </td>

                          <td className="px-6 py-4 text-center">
                            <button
                              onClick={() => removeItem(index)}
                              className="px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 font-semibold transition"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="px-6 py-14 text-center">
                  <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center text-2xl">
                    📦
                  </div>

                  <h3 className="text-base font-bold text-slate-700">
                    No products added yet
                  </h3>

                  <p className="text-sm text-slate-500 mt-2">
                    Start by adding products to your purchase order.
                  </p>

                  <button
                    onClick={() => navigate("/AddProductForm/add")}
                    className="mt-5 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-sm transition"
                  >
                    + Add Your First Product
                  </button>
                </div>
              )}

              {errors.items && (
                <div className="px-6 pb-5">
                  <p className="text-sm text-red-500 font-medium">
                    {errors.items}
                  </p>
                </div>
              )}
            </section>

            {/* Tax & Order Summary */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              {/* Tax Settings */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                <h2 className="text-lg font-bold text-slate-800">
                  Tax Information
                </h2>

                <p className="text-sm text-slate-500 mt-1 mb-6">
                  Enter applicable tax percentages.
                </p>

                <div className="grid grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      CGST (%)
                    </label>

                    <input
                      type="number"
                      min="0"
                      value={cgstPercent}
                      onChange={(e) =>
                        setCgstPercent(Number(e.target.value))
                      }
                      className="w-full h-12 px-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      SGST (%)
                    </label>

                    <input
                      type="number"
                      min="0"
                      value={sgstPercent}
                      onChange={(e) =>
                        setSgstPercent(Number(e.target.value))
                      }
                      className="w-full h-12 px-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600"
                    />
                  </div>
                </div>
              </div>

              {/* Order Summary */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                <h2 className="text-lg font-bold text-slate-800 mb-6">
                  Order Summary
                </h2>

                <div className="space-y-4">
                  <div className="flex justify-between text-sm text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-semibold text-slate-800">
                      ₹{subtotal.toFixed(2)}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm text-slate-600">
                    <span>CGST ({cgstPercent}%)</span>
                    <span className="font-semibold text-slate-800">
                      ₹{((subtotal * Number(cgstPercent || 0)) / 100).toFixed(2)}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm text-slate-600">
                    <span>SGST ({sgstPercent}%)</span>
                    <span className="font-semibold text-slate-800">
                      ₹{((subtotal * Number(sgstPercent || 0)) / 100).toFixed(2)}
                    </span>
                  </div>

                  <div className="border-t border-dashed border-slate-200 pt-5 mt-5">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-800">
                        Grand Total
                      </span>

                      <span className="text-2xl font-bold text-green-700">
                        ₹{totalAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

{/* Description */}
<section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
  <h2 className="text-lg font-bold text-slate-800">
    Description
  </h2>

  <p className="text-sm text-slate-500 mt-1 mb-5">
    Add a description about this purchase.
  </p>

  <textarea
    value={description}
    onChange={(e) => setDescription(e.target.value)}
    placeholder="Enter purchase description..."
    rows={4}
    className="w-full p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600 resize-none text-sm"
  />
</section>

            {/* Footer Actions */}
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-7 py-3 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-100 transition"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={loading}
                className="px-8 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold shadow-sm transition disabled:bg-slate-400 disabled:cursor-not-allowed"
              >
                {loading
  ? (location.state?.editPurchase ? "Updating..." : "Saving...")
  : location.state?.editPurchase
    ? "Update Purchase Order →"
    : "Save Purchase Order →"}
              </button>
            </div>

          </div>
        </main>
      </div>
    </div>
  );
};

export default PurchaseOrderForm;