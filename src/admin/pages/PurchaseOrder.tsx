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
  InvoiceDate?: string;
  SupplierID: number;
  SupplierName: string;
  TotalQuantity?: number;
  Status?: string;
  Source?: string;
  TotalAmount: number;
  Cgst: number;
  Sgst: number;
  Description: string;
  CreatedBy?: number;
  UpdatedBy?: number;
  CreatedDate?: string;
  UpdatedDate?: string;
}
const formatDateTime = (date: string | null | undefined) => {
  if (!date) return "-";

  return new Date(date).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
};
const PurchaseOrderManagement = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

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
      const res = await httpGet("/purchase");
      console.log("Purchase API Response:", res?.data);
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

{/* PURCHASE MANAGEMENT HEADER */}
<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-[#219e58] px-8 py-6 rounded-t-xl">

  <h1 className="text-2xl font-bold text-white">
    Purchase Management
  </h1>

  <div className="relative w-full sm:w-80">
    <input
      type="text"
      placeholder="Search invoice number..."
      value={searchTerm}
      onChange={(e) => {
        setSearchTerm(e.target.value);
        setCurrentPage(1);
      }}
      className="w-full bg-white text-gray-700 border border-gray-200 rounded-lg pl-10 pr-4 py-3 text-sm outline-none focus:ring-2 focus:ring-green-200"
    />

    <svg
      className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      />
    </svg>
  </div>

</div>

            {/* CHANGE 1: Card - changed rounded-xl to rounded-b-xl */}
{/* PURCHASE TABLE CARD */}
<div className="bg-white dark:bg-gray-800 shadow-sm rounded-xl p-5 mb-7 mt-4 border border-gray-100 dark:border-gray-700">

  <div className="overflow-x-auto">
    <table className="table-auto w-full">

      <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-300 bg-gray-200 dark:bg-gray-700">
        <tr>
          <th className="p-4 text-center w-16">#</th>
          <th className="p-4 text-left whitespace-nowrap">Date</th>
          <th className="p-4 text-left whitespace-nowrap">Invoice No</th>
          <th className="p-4 text-left whitespace-nowrap">Total Amount</th>
          <th className="p-4 text-center whitespace-nowrap">Actions</th>
        </tr>
      </thead>

      <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700">

        {loading ? (
          <tr>
            <td colSpan={5} className="p-10 text-center text-gray-400">
              Loading...
            </td>
          </tr>
        ) : paginatedOrders.length === 0 ? (
          <tr>
            <td colSpan={5} className="p-12 text-center text-gray-400 italic">
              No orders found
            </td>
          </tr>
        ) : (
          paginatedOrders.map((order, idx) => (
            <tr
              key={order.PurchaseID}
              className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
            >
              <td className="p-4 text-center text-gray-600 dark:text-gray-300">
                {(currentPage - 1) * itemsPerPage + idx + 1}
              </td>

              <td className="p-4 text-gray-600 dark:text-gray-300">
                {order.InvoiceDate
                ? new Date(order.InvoiceDate).toLocaleDateString("en-GB"): "-"}
              </td>

              <td className="p-4 font-medium text-gray-800 dark:text-gray-100">
                {order.InvoiceNo}
              </td>

              <td className="p-4 font-semibold text-green-600">
                ₹{(order.TotalAmount || 0).toFixed(2)}
              </td>

              <td className="p-4 text-center">
<div className="flex justify-center items-center gap-4">
  {/* Edit Button */}
  <button
onClick={() => {
  console.log("Edit Purchase:", order);

  navigate("/PurchaseOrderForm/add", {
    state: { editPurchase: order },
  });
}}
    className="text-green-600 hover:text-green-700 transition"
    title="Edit Purchase"
  >
    ✏️
  </button>

  {/* View Button */}
  <button
    onClick={() => setViewOrder(order)}
    className="text-gray-500 hover:text-blue-600 transition"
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

{/* VIEW PURCHASE DETAILS MODAL */}
{viewOrder && (
  <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-[999] p-4">
    <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden">

      <div className="bg-[#219e58] px-6 py-5 flex justify-between items-center">
        <h3 className="text-xl font-bold text-white">
          Purchase Order Details
        </h3>

        <button
          onClick={() => setViewOrder(null)}
          className="text-white text-2xl hover:bg-white/20 rounded-full w-8 h-8"
        >
          ×
        </button>
      </div>

      <div className="p-6 space-y-5">

        <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border dark:border-gray-600">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
            Invoice Number
          </p>
          <p className="text-xl font-bold text-green-700 dark:text-green-400">
            {viewOrder.InvoiceNo}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

          <div>
            <p className="text-sm text-gray-500 font-semibold">Invoice Date</p>
            <p className="text-gray-800 dark:text-white">
              {viewOrder.InvoiceDate
                ? new Date(viewOrder.InvoiceDate).toLocaleDateString("en-GB")
                : "-"}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500 font-semibold">Purchase ID</p>
            <p className="text-gray-800 dark:text-white">
              {viewOrder.PurchaseID}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500 font-semibold">Supplier Name</p>
            <p className="text-gray-800 dark:text-white">
              {viewOrder.SupplierName || "-"}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500 font-semibold">Supplier ID</p>
            <p className="text-gray-800 dark:text-white">
              {viewOrder.SupplierID}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500 font-semibold">Total Quantity</p>
            <p className="text-gray-800 dark:text-white">
              {viewOrder.TotalQuantity ?? "-"}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500 font-semibold">Status</p>
            <span className="inline-block mt-1 px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
              {viewOrder.Status || "-"}
            </span>
          </div>

          <div>
            <p className="text-sm text-gray-500 font-semibold">Source</p>
            <p className="text-gray-800 dark:text-white">
              {viewOrder.Source || "-"}
            </p>
          </div>

        </div>

        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg flex justify-between items-center">
          <span className="font-bold text-green-800 dark:text-green-300">
            Total Amount
          </span>

          <span className="text-2xl font-bold text-green-700 dark:text-green-400">
            ₹{Number(viewOrder.TotalAmount || 0).toFixed(2)}
          </span>
        </div>

        <div className="border-t dark:border-gray-700 pt-4 text-xs text-gray-400 space-y-2">
          <p>
            <p>
              Created: {formatDateTime(viewOrder.CreatedDate)} (By: {viewOrder.CreatedBy ?? "-"})
            </p>
          </p>
          <p>
          <p>
            Updated: {formatDateTime(viewOrder.UpdatedDate)}
           </p>
          </p>
        </div>

      </div>

      <div className="px-6 py-4 bg-gray-50 dark:bg-gray-700 flex justify-end">
        <button
          onClick={() => setViewOrder(null)}
          className="bg-[#219e58] hover:bg-green-700 text-white px-6 py-2 rounded-lg font-semibold transition"
        >
          Close
        </button>
      </div>

    </div>
  </div>
)}

        {/* DELETE CONFIRMATION MODAL */}
{deleteId !== null && (
  <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-[999] p-4">

    <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md shadow-xl overflow-hidden">

      {/* HEADER */}
      <div className="bg-[#219e58] px-5 py-4 flex justify-between items-center">
        <h3 className="text-lg text-white font-bold">
          Confirm Delete
        </h3>

        <button
          onClick={() => setDeleteId(null)}
          className="text-white text-2xl hover:bg-white/20 rounded-full w-8 h-8 flex items-center justify-center"
        >
          ×
        </button>
      </div>

      {/* CONTENT */}
      <div className="p-6">
        <p className="text-gray-600 dark:text-gray-300 text-sm leading-6">
          Are you sure you want to delete this purchase order?
          This action cannot be undone.
        </p>

        <div className="flex justify-end gap-3 mt-6">

          <button
            onClick={() => setDeleteId(null)}
            className="px-5 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
          >
            Cancel
          </button>

          <button
            className="bg-red-500 text-white px-5 py-2 rounded-lg hover:bg-red-600 transition font-semibold"
            onClick={confirmProductDelete}
            disabled={loading}
          >
            {loading ? "Deleting..." : "Delete"}
          </button>

        </div>
      </div>

    </div>
  </div>
)}

        {/* FLOATING ACTION BUTTON */}
        <button
          onClick={() => navigate("/PurchaseOrderForm/add")}
          className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
                         w-10 h-10 text-2xl font-bold rounded-full
                         shadow-lg flex items-center justify-center z-50"
        >
          +
        </button>
      </div>
    </div>
  );
};

export default PurchaseOrderManagement;