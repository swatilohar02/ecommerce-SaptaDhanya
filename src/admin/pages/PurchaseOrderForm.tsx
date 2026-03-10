
import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet, httpPost } from "../../services/http.service";

const PurchaseOrderForm: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<any>({});

  // --- Form States ---
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [supplierId, setSupplierId] = useState<number | "">("");
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [description, setDescription] = useState("");

  // Items & Totals
  const [selectedItems, setSelectedItems] = useState<any[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [cgstPercent, setCgstPercent] = useState(0);
  const [sgstPercent, setSgstPercent] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const userId = JSON.parse(localStorage.getItem("user") || "{}")?.userId;

  useEffect(() => {
    if (location.state?.product) {
      const newProduct = location.state.product;
      setSelectedItems((prev) => {
        const updatedList = [...prev, newProduct];
        // Calculate Subtotal using the "Amount" or "Subtotal" sent from AddProduct page
        const newSubtotal = updatedList.reduce((acc, item) => acc + (item.Amount || item.Subtotal || 0), 0);
        setSubtotal(newSubtotal);
        return updatedList;
      });
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // --- 2. DYNAMIC TAX CALCULATIONS ---
  useEffect(() => {
    const taxAmount = (subtotal * (cgstPercent + sgstPercent)) / 100;
    setTotalAmount(subtotal + taxAmount);
  }, [subtotal, cgstPercent, sgstPercent]);

  // --- 3. FETCH SUPPLIERS ---
  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        const res = await httpGet("/suppliers");
        if (res?.data?.data) setSuppliers(res.data.data);
      } catch (err) { console.error("Supplier fetch failed", err); }
    };
    fetchSuppliers();
  }, []);

  const validate = () => {
    let newErrors: any = {};
    if (!orderDate) newErrors.orderDate = "Required";
    if (!invoiceNumber.trim()) newErrors.invoiceNumber = "Required";
    if (!supplierId) newErrors.supplierId = "Supplier is required";
    if (selectedItems.length === 0) newErrors.items = "Add at least one product";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const payload = {
        StoreID: null,
        SupplierID: Number(supplierId),
        OrderDate: orderDate + " 00:00:00",
        InvoiceNo: invoiceNumber,
        TotalAmount: totalAmount,
        Cgst: cgstPercent,
        Sgst: sgstPercent,
        Description: description,
        CreatedBy: userId,
        UpdatedBy: userId,
        IsDeleted: 0,

      };

      await httpPost("/purchaseOrder", payload);
      navigate("/purchase-orders");
    } catch (err) {
      alert("Failed to save Purchase Order. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  const removeItem = (index: number) => {
    const itemToRemove = selectedItems[index];
    setSubtotal(prev => prev - (itemToRemove.Amount || itemToRemove.Subtotal || 0));
    setSelectedItems(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="flex flex-col flex-1 overflow-y-auto bg-gray-50">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <div className="sticky top-0 z-30">
          <div className="flex justify-left bg-gradient-to-r from-green-600 to-green-800 px-4 md:px-6 py-4 shadow-lg">
            <button onClick={() => navigate(-1)} className="mr-4 text-white hover:bg-white/20 rounded-full w-8 h-8 flex items-center justify-center transition">←</button>
            <h1 className="text-lg md:text-2xl text-white font-bold tracking-wide">
              Create Purchase Order
            </h1>
          </div>
        </div>
        <main className="grow pb-12">
          <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">

            {/* SECTION 1: GENERAL INFO */}
            <section className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase">Order Date</label>
                  <input type="date" value={orderDate} onChange={e => setOrderDate(e.target.value)} className="w-full h-11 border-b-2 focus:border-green-600 outline-none transition-all" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase">Invoice No</label>
                  <input type="text" value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} className="w-full h-11 border-b-2 focus:border-green-600 outline-none transition-all" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase">Supplier</label>
                  <select value={supplierId} onChange={e => setSupplierId(Number(e.target.value))} className="w-full h-11 border-b-2 focus:border-green-600 outline-none bg-white">
                    <option value="">Select Supplier</option>
                    {suppliers.map(s => <option key={s.SupplierID} value={s.SupplierID}>{s.SupplierName}</option>)}
                  </select>
                </div>
              </div>
            </section>

            {/* SECTION 2: PRODUCT ITEMS & TAXES */}
            <section className="bg-white rounded-xl shadow-sm border p-6 space-y-6">
              <div className="flex justify-between items-center pl-3">
                <h2 className="text-lg font-bold text-gray-800"> Product Items</h2>
                <button onClick={() => navigate("/AddProductForm/add")} className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-green-700 transition">
                  + Add Product
                </button>
              </div>



              {/* Tax Calculations */}
              <div className="bg-green-50 p-6 rounded-xl space-y-4">
                <div className="flex justify-between font-bold text-gray-700 text-lg">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">CGST (%)</label>
                    <input type="number" className="w-full h-11 px-4 rounded-lg border-2 border-white focus:border-green-500 outline-none shadow-sm transition-all"
                      value={cgstPercent} onChange={e => setCgstPercent(Number(e.target.value))} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">SGST (%)</label>
                    <input type="number" className="w-full h-11 px-4 rounded-lg border-2 border-white focus:border-green-500 outline-none shadow-sm transition-all"
                      value={sgstPercent} onChange={e => setSgstPercent(Number(e.target.value))} />
                  </div>
                </div>
                <div className="pt-4 border-t border-dashed border-green-200 flex justify-between items-center text-3xl font-black text-green-800">
                  <span>Total</span>
                  <span>₹{totalAmount.toFixed(2)}</span>
                </div>
              </div>
              {errors.items && <p className="text-xs text-red-500 font-bold">⚠️ {errors.items}</p>}
            </section>

            {/* SECTION 3: DESCRIPTION */}
            <section className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
              <h2 className="text-lg font-bold pl-3">Description</h2>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Write any additional notes or description here..."
                className="w-full h-32 p-4 rounded-xl border-2 border-gray-100 focus:border-green-500 outline-none resize-none text-sm transition-all shadow-inner"
              />
            </section>

            {/* Bottom Actions */}
            <div className="flex justify-end gap-4 pt-4 pb-10">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-8 py-3 text-gray-400 font-bold hover:text-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={loading}
                className={`px-10 py-3 rounded-xl font-bold shadow-lg transition-all active:scale-95 ${loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 text-white hover:bg-green-700'}`}
              >
                {loading ? "Posting..." : "Confirm & Create Order"}
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default PurchaseOrderForm;