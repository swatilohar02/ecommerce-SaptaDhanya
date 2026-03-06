import { useEffect, useMemo, useState } from "react";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { useNavigate } from "react-router-dom";
import { httpDelete, httpGet, httpPost, httpPut } from "../../services/http.service";

// Interfaces
interface PurchaseOrder {
  PurchaseID: number;
  StoreID?: number | null;
  OrderDate: string;
  InvoiceNo: string;
  SupplierID: number;
  SupplierName: string;
  TotalAmount: number;
  Cgst: number;
  Sgst: number;
  Description: string;
  CreatedBy?: number;
  UpdatedBy?: number;
  CreatedDate?: string;
  UpdatedDate?: string;
}

const PurchaseOrderManagement = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [viewOrder, setViewOrder] = useState<PurchaseOrder | null>(null); // State for View Modal
  const [popupMessage, setPopupMessage] = useState("");

  const showPopup = (msg: string) => {
    setPopupMessage(msg);
    setTimeout(() => setPopupMessage(""), 2500);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await httpGet("/purchaseOrder");
      setOrders(res?.data?.data || []);
    } catch (error) {
      console.error("Fetch Error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredOrders = orders.filter(order =>
    order.InvoiceNo?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const confirmProductDelete = async () => {
    if (deleteId === null) return;

    try {
      setLoading(true);
      await httpDelete(`/purchaseOrder/${deleteId}`);
      setOrders(orders.filter(order => order.PurchaseID !== deleteId));
      showPopup("Purchase order deleted successfully");
      setDeleteId(null);
    } catch (error) {
      console.error("Delete Error:", error);
      showPopup("Failed to delete purchase order");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-6 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">

            {/* HEADER UI */}
            <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
              <h1 className="text-xl md:text-2xl text-white font-bold">Purchase Management</h1>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="🔍 Search Invoice"
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                  className="border rounded px-3 py-2 w-60 h-9 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 outline-none"
                />
              </div>
            </div>

            {/* TABLE UI */}
            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5 mb-7 mt-4">
              <div className="overflow-x-auto">
                <table className="table-auto w-full">
                  <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                    <tr>
                      <th className="p-3 text-center w-12">#</th>
                      <th className="p-2 whitespace-nowrap text-left font-semibold">Date</th>
                      <th className="p-2 whitespace-nowrap text-left font-semibold">Invoice No</th>
                      <th className="p-2 whitespace-nowrap text-left font-semibold">Total Amount</th>
                      <th className="p-2 whitespace-nowrap text-center font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700">
                    {loading ? (
                      <tr><td colSpan={5} className="p-10 text-center text-gray-400">Loading...</td></tr>
                    ) : paginatedOrders.length === 0 ? (
                      <tr><td colSpan={5} className="p-8 text-center text-gray-400 italic">No orders found</td></tr>
                    ) : (
                      paginatedOrders.map((order, idx) => (
                        <tr key={order.PurchaseID} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition">
                          <td className="p-2 text-center text-gray-500">
                            {(currentPage - 1) * itemsPerPage + idx + 1}
                          </td>
                          <td className="p-2 text-gray-600 dark:text-gray-400">
                            {(order.OrderDate || "").split(' ')[0]}
                          </td>
                          <td className="p-2 font-medium text-gray-800 dark:text-gray-100">
                            {order.InvoiceNo}
                          </td>
                          <td className="p-2 font-bold text-green-600">
                            ₹{(order.TotalAmount || 0).toFixed(2)}
                          </td>
                          <td className="p-2 whitespace-nowrap text-center">
                            <div className="flex justify-center gap-3">
                              <button
                                onClick={() => setViewOrder(order)}
                                className="text-gray-500 hover:text-blue-600 transition transform hover:scale-110"
                                title="View Details"
                              >
                                👁️
                              </button>

                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* PAGINATION UI */}
            {totalPages >= 1 && (
              <div className="flex justify-between items-center px-6 pb-6">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => p - 1)}
                    className={`px-3 py-1 rounded ${currentPage === 1 ? "bg-gray-300 cursor-not-allowed" : "bg-green-600 text-white hover:bg-green-700"}`}
                  >
                    Prev
                  </button>
                  <button
                    disabled={currentPage === totalPages || totalPages === 0}
                    onClick={() => setCurrentPage(p => p + 1)}
                    className={`px-3 py-1 rounded ${currentPage === totalPages || totalPages === 0 ? "bg-gray-300 cursor-not-allowed" : "bg-green-600 text-white hover:bg-green-700"}`}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* VIEW DETAILS MODAL */}
        {viewOrder && (
          <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-[999] p-4 backdrop-blur-sm">
            <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-fadeIn">
              <div className="bg-green-700 p-4 flex justify-between items-center">
                <h3 className="text-white font-bold text-lg">Purchase Order Details</h3>
                <button onClick={() => setViewOrder(null)} className="text-white hover:bg-white/20 rounded-full w-8 h-8 flex items-center justify-center transition">✕</button>
              </div>
              <div className="p-6 grid grid-cols-2 gap-y-4 gap-x-6 text-sm">
                <div className="col-span-2 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg border border-gray-100 dark:border-gray-600">
                  <p className="text-xs text-gray-500 uppercase font-bold mb-1">Invoice Number</p>
                  <p className="text-lg font-black text-green-700 dark:text-green-400">{viewOrder.InvoiceNo}</p>
                </div>

                <div>
                  <p className="text-gray-500 font-semibold">Order Date</p>
                  <p className="dark:text-white">{viewOrder.OrderDate}</p>
                </div>
                <div className="col-span-2 border-t pt-3 mt-2">
                  <p className="text-gray-500 font-semibold">Tax Breakdown</p>
                  <div className="flex justify-between mt-1 text-gray-700 dark:text-gray-300">
                    <span>CGST: ₹{viewOrder.Cgst}</span>
                    <span>SGST: ₹{viewOrder.Sgst}</span>
                  </div>
                </div>
                <div className="col-span-2 bg-green-50 dark:bg-green-900/20 p-3 rounded-lg flex justify-between items-center">
                  <p className="font-bold text-green-800 dark:text-green-300">Total Amount</p>
                  <p className="text-xl font-black text-green-700">₹{viewOrder.TotalAmount.toFixed(2)}</p>
                </div>
                <div className="col-span-2 italic text-gray-500 border-t pt-3">
                  <p className="font-semibold not-italic">Description:</p>
                  <p>{viewOrder.Description || "No description provided."}</p>
                </div>
                <div className="col-span-2 text-[10px] text-gray-400 flex justify-between border-t pt-2">
                  <span>Created: {viewOrder.CreatedDate} (By: {viewOrder.CreatedBy})</span>
                  <span>Updated: {viewOrder.UpdatedDate}</span>
                </div>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-700 flex justify-end">
                <button
                  className="bg-green-700 text-white px-6 py-2 rounded-lg font-bold hover:bg-green-800 transition shadow-md"
                  onClick={() => setViewOrder(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DELETE CONFIRMATION MODAL */}
        {deleteId !== null && (
          <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[999]">
            <div className="bg-white dark:bg-gray-800 rounded-xl w-96 p-6">
              <h3 className="text-lg font-semibold mb-4 dark:text-white">Confirm Delete</h3>
              <p className="mb-4 text-gray-600 dark:text-gray-400">
                Are you sure you want to delete this purchase order? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition"
                  onClick={() => setDeleteId(null)}
                >
                  Cancel
                </button>
                <button
                  className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition"
                  onClick={confirmProductDelete}
                  disabled={loading}
                >
                  {loading ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* FLOATING ACTION BUTTON */}
        <button
          onClick={() => navigate("/PurchaseOrderForm/add")}
          className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
                         w-10 h-10 text-2xl font-bold rounded
                         shadow-lg flex items-center justify-center z-50"
        >
          +
        </button>
      </div>
    </div>
  );
};

export default PurchaseOrderManagement;