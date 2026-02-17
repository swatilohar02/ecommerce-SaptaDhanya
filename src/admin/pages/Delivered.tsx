import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet } from "../../services/http.service";

/* ================= TYPES ================= */

export interface Transaction {
  TransactionID: number;
  UserID: number;
  fullname: string;
  TransactionDate: string;
  GrossTotal: number;
  StoreID: number;
  TransactionBy: string;
  DeliveredCount: number;
  InProcessCount: number;
  CancelledCount: number;
  TotalCount: number;
  IsPaymentCompleted: number;
}

export interface OrderStatus {
  OrderStatusID: number;
  OrderStaus: string;
}

const Delivered = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [orders, setOrders] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [orderStatuses, setOrderStatuses] = useState<OrderStatus[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<number | "">("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedOrders, setSelectedOrders] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [otherCount, setOtherCount] = useState(0);
const [deliveredCount, setDeliveredCount] = useState(0);

  const navigate = useNavigate();

  const ITEMS_PER_PAGE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  /* ================= HELPERS ================= */

  const uniqueByTransactionId = (data: Transaction[]) => {
    const map = new Map<number, Transaction>();
    data.forEach(item => {
      if (!map.has(item.TransactionID)) {
        map.set(item.TransactionID, item);
      }
    });
    return Array.from(map.values());
  };

  /* ================= FETCH DELIVERED ORDERS ================= */

  const fetchDeliveredOrders = async () => {
  try {
    setLoading(true);

    const res = await httpGet("/admin/getalltransactions/0");
    const data: Transaction[] = res.data.data;

    const uniqueOrders = uniqueByTransactionId(data);

    const delivered = uniqueOrders.filter(
      o => o.DeliveredCount === o.TotalCount
    );

    const other = uniqueOrders.filter(
      o => o.DeliveredCount !== o.TotalCount
    );

    
    setDeliveredCount(delivered.length);
    setOtherCount(other.length);

    
    setOrders(delivered);
  } catch (err) {
    console.error("Failed to fetch delivered orders", err);
  } finally {
    setLoading(false);
  }
};

  /* ================= FETCH ORDER STATUSES ================= */

  const fetchStatuses = async () => {
    try {
      const res = await httpGet("/orderstatus");
      setOrderStatuses(res.data.data);
    } catch (err) {
      console.error("Failed to fetch order statuses", err);
    }
  };

  /* ================= EFFECTS ================= */

  useEffect(() => {
    fetchDeliveredOrders();
    fetchStatuses();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
    setSelectedOrders([]);
  }, [searchTerm, fromDate, toDate, orders]);

  /* ================= FILTERING ================= */

  const filteredOrders = orders.filter(o => {
    const orderDate = new Date(o.TransactionDate).setHours(0, 0, 0, 0);

    const from = fromDate
      ? new Date(fromDate).setHours(0, 0, 0, 0)
      : null;

    const to = toDate
      ? new Date(toDate).setHours(0, 0, 0, 0)
      : null;

    const matchSearch =
      o.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(o.TransactionID).includes(searchTerm);

    const matchFrom = from ? orderDate >= from : true;
    const matchTo = to ? orderDate <= to : true;

    return matchSearch && matchFrom && matchTo;
  });

  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);

  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  /* ================= DELIVERY ICONS ================= */

  const DeliveryStatusIcons = ({ order }: { order: Transaction }) => (
    <div className="flex gap-2 justify-center">
      <button
        className={`w-9 h-9 rounded ${
          order.DeliveredCount > 0
            ? "bg-green-100 text-green-600"
            : "bg-gray-200 text-gray-400"
        }`}
      >
        ✔
      </button>

      <button
        className={`w-9 h-9 rounded relative ${
          order.InProcessCount > 0
            ? "bg-blue-100 text-blue-600"
            : "bg-gray-200 text-gray-400"
        }`}
      >
        ⏳
        {order.InProcessCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs w-4 h-4 flex items-center justify-center rounded-full">
            {order.InProcessCount}
          </span>
        )}
      </button>

      <button
        className={`w-9 h-9 rounded ${
          order.CancelledCount > 0
            ? "bg-red-100 text-red-600"
            : "bg-gray-200 text-gray-400"
        }`}
      >
        ✖
      </button>

      <button className="w-9 h-9 rounded bg-yellow-400 text-black">
        ✏️
      </button>
    </div>
  );

  /* ================= UI ================= */

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
           <div className="px-6 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
             <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4 mb-2">
    <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold">Order Details</h1>

              <input
                placeholder="🔍 Search Order"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
               className="border rounded px-3 py-2 w-60 h-9
                 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
    />
            </div>

            {/* DATE FILTER */}
            <div className="flex gap-3 mb-4">
              <label>From:</label>
              <input
                type="date"
                value={fromDate}
                onChange={e => setFromDate(e.target.value)}
                className="border px-2 py-1 rounded"
              />

              <label>To:</label>
              <input
                type="date"
                value={toDate}
                onChange={e => setToDate(e.target.value)}
                className="border px-2 py-1 rounded"
              />

              <button className="bg-green-600 text-white px-4 py-2 rounded">
                ⬇ Download Payment Receipts PDF
              </button>
            </div>

            {/* TABS */}
            <div className="flex gap-4 mb-4">
              <button
  onClick={() => navigate("/orderdetails")}
  className="bg-gray-300 px-5 py-2 rounded"
>
  Other ({otherCount})
</button>

              <button className="bg-blue-500 text-white px-5 py-2 rounded">
  Delivered ({deliveredCount})
</button>

            </div>

            {/* TABLE */}
            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5 ml-4 mr-4 mb-6">
              <table className="w-full text-sm">
                <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr>
                    {/* <th className="p-3">
                      <input
                        type="checkbox"
                        checked={
                          paginatedOrders.length > 0 &&
                          paginatedOrders.every(o =>
                            selectedOrders.includes(o.TransactionID)
                          )
                        }
                        onChange={e => {
                          const ids = paginatedOrders.map(
                            o => o.TransactionID
                          );
                          setSelectedOrders(
                            e.target.checked
                              ? [...new Set([...selectedOrders, ...ids])]
                              : selectedOrders.filter(
                                  id => !ids.includes(id)
                                )
                          );
                        }}
                      />
                    </th> */}
                    <th className="p-2 text-center">#</th>
                    <th className="p-2 text-left">Order ID</th>
                    <th className="p-2 text-left">Customer</th>
                    <th className="p-2 text-center">Date</th>
                    <th className="p-2 text-left">Total</th>
                    <th className="p-2 text-center">Actions</th>
                    <th className="p-2 text-left">Payment</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="p-4 text-center">
                        Loading...
                      </td>
                    </tr>
                  ) : (
                    paginatedOrders.map((o, index) => (
                      <tr
                        key={`${o.TransactionID}-${index}`}
                        className="border-b"
                      >
                        {/* <td className="p-2 text-center">
                          <input
                            type="checkbox"
                            checked={selectedOrders.includes(o.TransactionID)}
                            onChange={e =>
                              setSelectedOrders(
                                e.target.checked
                                  ? [...selectedOrders, o.TransactionID]
                                  : selectedOrders.filter(
                                      id => id !== o.TransactionID
                                    )
                              )
                            }
                          />
                        </td> */}
                        <td className="p-2 text-center">
  {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
</td>

                        <td className="p-2">{o.TransactionID}</td>
                        <td className="p-2">{o.fullname}</td>
                        <td className="p-2">
                          {new Date(o.TransactionDate).toLocaleString()}
                        </td>
                        <td className="p-2">₹{o.GrossTotal}</td>
                        <td className="p-2">
                          <DeliveryStatusIcons order={o} />
                        </td>
                        <td className="p-2">
                          {o.IsPaymentCompleted > 0 ? (
                            <span className="bg-green-200 px-2 py-1 rounded text-xs">
                              Paid
                            </span>
                          ) : (
                            <span className="bg-red-200 px-2 py-1 rounded text-xs">
                              Unpaid
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              
            </div>
            {totalPages > 1 && (

  <div className="flex justify-between items-center px-6 pb-6">
    <span className="text-sm text-gray-600 dark:text-gray-400">
      Page {currentPage} of {totalPages}
    </span>

    <div className="flex gap-2">
      <button
        disabled={currentPage === 1}
        onClick={() => setCurrentPage(p => p - 1)}
        className={`px-3 py-1 rounded ${
          currentPage === 1
            ? "bg-gray-300 cursor-not-allowed"
            : "bg-green-600 text-white hover:bg-green-700"
        }`}
      >
        Prev
      </button>

      <button
        disabled={currentPage === totalPages}
        onClick={() => setCurrentPage(p => p + 1)}
        className={`px-3 py-1 rounded ${
          currentPage === totalPages
            ? "bg-gray-300 cursor-not-allowed"
            : "bg-green-600 text-white hover:bg-green-700"
        }`}
      >
        Next
      </button>
    </div>
  </div>
)}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Delivered;
