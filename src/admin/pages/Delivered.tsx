import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet, httpPost, API_BASE_URL_Image } from "../../services/http.service";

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
// interface OrderProduct {
//   TransactionDetailsID: number;
//   ProductName: string;
//   SubProduct: number;
//   unit: string;
//   Rate: number;
//   OrderStatusID: number;
//   OrderStatusName?: string; 
//   assigneeName?: string;
// }

interface OrderProduct {
  TransactionDetailsID: number;
  TransactionID: number;
  StoreID: number;

  ProductID: number;
  ProductName: string;
  CategoryName: string;
  BrandName: string;

  Quantity: number;
  SubProduct: number;
  unit: string;

  Rate: number;
  Discounts: number;
  Cgst: number;
  Sgst: number;
  Amount: number;
  ProfileUrl: string;
  DeliveryDate: string;
  DeliveryStatus: string;
  OrderStatusName?: string;
  assigneeName?: string;
}

export interface OrderStatus {
  OrderStatusID: number;
  OrderStaus: string;
}

const Delivered = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [orders, setOrders] = useState<Transaction[]>([]);
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
  const [orderDetails, setOrderDetails] = useState<Record<number, OrderProduct[]>>({});
  const [loading, setLoading] = useState(false);
  const [orderStatuses, setOrderStatuses] = useState<OrderStatus[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<number | "">("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedOrders, setSelectedOrders] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [otherCount, setOtherCount] = useState(0);
  const [deliveredCount, setDeliveredCount] = useState(0);
  const [activeTab, setActiveTab] = useState<"delivered" | "other">("delivered");
  const navigate = useNavigate();
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Transaction | null>(null);
  const [amountReceived, setAmountReceived] = useState<number>(0);
  const [paymentModes, setPaymentModes] = useState<
    { paymentModeID: number; paymentMode: string }[]
  >([]);

  const [selectedPaymentMode, setSelectedPaymentMode] = useState<string>("");
  const [currentDetailIndex, setCurrentDetailIndex] = useState(0);
  const [cashReceived, setCashReceived] = useState<number | "">("");
  const [confirmLoading, setConfirmLoading] = useState(false);
  const ITEMS_PER_PAGE = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailsOrder, setDetailsOrder] = useState<Transaction | null>(null);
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


  const fetchOrderDetails = async (transactionId: number) => {
    try {
      if (orderDetails[transactionId]) return;

      const res = await httpGet(
        `/admin/gettransactionsdetailwithassigneusers/${transactionId}/1`
      );

      setOrderDetails(prev => ({
        ...prev,
        [transactionId]: res.data.data,
      }));
    } catch (err) {
      console.error("Failed to fetch order details", err);
    }
  };

  // const openDetailsPopup = async (order: Transaction) => {
  //   try {
  //     setLoading(true);

  //     const res = await httpGet(
  //       `/admin/gettransactionsdetailwithassigneusers/${order.TransactionID}/${order.StoreID}`
  //     );

  //     setOrderDetails(prev => ({
  //       ...prev,
  //       [order.TransactionID]: res.data.data,
  //     }));

  //     setDetailsOrder(order);
  //     setShowDetailsModal(true);

  //   } catch (err) {
  //     console.error("Failed to fetch popup details", err);
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const openDetailsPopup = async (order: Transaction) => {
    try {
      setLoading(true);

      const res = await httpGet(
        `/admin/gettransactionsdetailwithassigneusers/${order.TransactionID}/${order.StoreID}`
      );

      setOrderDetails(prev => ({
        ...prev,
        [order.TransactionID]: res.data.data,
      }));

      setDetailsOrder(order);
      setCurrentDetailIndex(0);
      setShowDetailsModal(true);

    } catch (err) {
      console.error("Failed to fetch popup details", err);
    } finally {
      setLoading(false);
    }
  };

  const openPaymentPopup = async (order: Transaction) => {
    try {
      setSelectedOrder(order);
      setAmountReceived(order.GrossTotal);
      setShowPaymentModal(true);

      const res = await httpGet("/paymentmode");
      setPaymentModes(res.data.data);
    } catch (err) {
      console.error("Failed to fetch payment modes", err);
    }
  };


  const confirmPayment = async () => {
    if (!selectedOrder) return;

    try {
      setConfirmLoading(true);

      const payload = {
        userID: selectedOrder.UserID,
        transactionID: selectedOrder.TransactionID,
        userAddressID: 0,
        paymentType: selectedPaymentMode,
        paymentTransactionID: null,
        amount: cashReceived || selectedOrder.GrossTotal,
        paymentStatus: "Complete",
        paymentReceived: cashReceived || selectedOrder.GrossTotal,
        createdBy: 1, // logged-in admin ID
        isDeleted: 0
      };

      await httpPost("/paymentreceipt", payload);

      setShowPaymentModal(false);
      setCashReceived("");
      fetchDeliveredOrders(); // refresh table
    } catch (err) {
      console.error("Payment confirmation failed", err);
    } finally {
      setConfirmLoading(false);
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
    <div className="flex flex-wrap gap-1 sm:gap-2 justify-center">
      <button
        className={`w-7 h-7 sm:w-9 sm:h-9 text-sm sm:text-base rounded ${order.DeliveredCount > 0
            ? "bg-green-100 text-green-600"
            : "bg-gray-200 text-gray-400"
          }`}
      >
        ✔
      </button>

      <button
        className={`w-7 h-7 sm:w-9 sm:h-9 text-sm sm:text-base rounded relative ${order.InProcessCount > 0
            ? "bg-blue-100 text-blue-600"
            : "bg-gray-200 text-gray-400"
          }`}
      >
        ⏳
        {order.InProcessCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-[10px] sm:text-xs w-3 h-3 sm:w-4 sm:h-4 flex items-center justify-center rounded-full">
            {order.InProcessCount}
          </span>
        )}
      </button>

      <button
        className={`w-7 h-7 sm:w-9 sm:h-9 text-sm sm:text-base rounded ${order.CancelledCount > 0
            ? "bg-red-100 text-red-600"
            : "bg-gray-200 text-gray-400"
          }`}
      >
        ✖
      </button>

      <button
        className="w-7 h-7 sm:w-9 sm:h-9 text-sm sm:text-base rounded bg-yellow-400 text-black"
        onClick={() => {
          setExpandedOrderId(
            expandedOrderId === order.TransactionID
              ? null
              : order.TransactionID
          );
          fetchOrderDetails(order.TransactionID);
        }}
      >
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
          <div className="px-3 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-3 sm:gap-4 px-4 sm:px-6 py-4 mb-2">
              <h1 className="text-lg sm:text-xl md:text-2xl text-white dark:text-gray-100 font-bold">Order Details</h1>

              <input
                placeholder="🔍 Search Order"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="border rounded px-3 py-2 w-full sm:w-60 h-9 text-sm
                 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
              />
            </div>

            {/* DATE FILTER - Fixed to prevent To from going off screen */}
            <div className="flex flex-col justify-end sm:flex-row sm:items-center gap-2 sm:gap-4 mb-4">
              <div className="grid grid-cols-2 gap-2 w-full sm:w-auto">
                <div className="flex flex-row items-center gap-1">
                  <label className="text-xl sm:text-sm whitespace-nowrap font-bold">From:</label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={e => setFromDate(e.target.value)}
                    className="border px-2 py-1.5 rounded text-xs sm:text-sm w-full min-w-0"
                  />
                </div>
                <div className="flex flex-row items-center gap-1">
                  <label className="text-xl sm:text-sm whitespace-nowrap font-bold">To:</label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={e => setToDate(e.target.value)}
                    className="border px-2 py-1.5 rounded text-xs sm:text-sm w-full min-w-0"
                  />
                </div>
              </div>

              {/* <button className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 rounded text-xs sm:text-base whitespace-nowrap w-full sm:w-auto transition-colors">
                ⬇ Download Payment Receipts PDF
              </button> */}
            </div>

            {/* TABS */}
            <div className="flex justify-center gap-10 sm:gap-100 border-b mb-4">
              <button
                onClick={() => {
                  setActiveTab("other");
                  navigate("/orderdetails");
                }}

                className={`pb-2 text-xs sm:text-sm font-semibold tracking-wide ${activeTab === "other"
                    ? "border-b-2 border-black text-black"
                    : "text-gray-400 hover:text-black"
                  }`}
              >
                Other ({otherCount})
              </button>

              <button
                onClick={() => {
                  setActiveTab("delivered");
                  setOrders(prev => prev);
                }}
                className={`pb-2 text-xs sm:text-sm font-semibold tracking-wide ${activeTab === "delivered"
                    ? "border-b-2 border-black text-black"
                    : "text-gray-400 hover:text-black"
                  }`}
              >
                Delivered ({deliveredCount})
              </button>
            </div>

            {/* TABLE */}
            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-3 sm:p-5 ml-2 sm:ml-4 mr-2 sm:mr-4 mb-6 overflow-x-auto">
              <table className="w-full text-xs sm:text-sm min-w-[900px] sm:min-w-full">
                <thead className="text-[10px] sm:text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr>
                    {/* <th className="p-2 sm:p-3"> */}
                    {/* <input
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
                    <th className="p-1 sm:p-2 text-center">#</th>
                    <th className="p-1 sm:p-2 text-left">Order ID</th>
                    <th className="p-1 sm:p-2 text-left">Customer</th>
                    <th className="p-1 sm:p-2 text-center">Date</th>
                    <th className="p-1 sm:p-2 text-left">Total</th>
                    <th className="p-1 sm:p-2 text-center">Actions</th>
                    <th className="p-1 sm:p-2 text-left">Payment</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="p-4 text-center">
                        Loading...
                      </td>
                    </tr>
                  ) : (


                    paginatedOrders.map((o, index) => (
                      <React.Fragment key={o.TransactionID}>

                        {/* MAIN ROW */}
                        <tr
                          className="border-b cursor-pointer hover:bg-gray-50"
                          onClick={() => {
                            setExpandedOrderId(
                              expandedOrderId === o.TransactionID
                                ? null
                                : o.TransactionID
                            );
                            fetchOrderDetails(o.TransactionID);
                          }}
                        >
                          {/* <td className="p-1 sm:p-2 text-center">
        <input
          type="checkbox"
          checked={selectedOrders.includes(o.TransactionID)}
          onChange={e =>
            setSelectedOrders(
              e.target.checked
                ? [...selectedOrders, o.TransactionID]
                : selectedOrders.filter(id => id !== o.TransactionID)
            )
          }
        />
      </td> */}

                          <td className="p-1 sm:p-2 text-center text-xs sm:text-sm">
                            {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                          </td>

                          <td className="p-1 sm:p-2 text-xs sm:text-sm">{o.TransactionID}</td>
                          <td className="p-1 sm:p-2 text-xs sm:text-sm">{o.fullname}</td>
                          <td className="p-1 sm:p-2 text-xs sm:text-sm">
                            {new Date(o.TransactionDate).toLocaleString()}
                          </td>
                          <td className="p-1 sm:p-2 text-xs sm:text-sm">₹{o.GrossTotal}</td>
                          <td className="p-1 sm:p-2">
                            <DeliveryStatusIcons order={o} />
                          </td>
                          <td className="p-1 sm:p-2">
                            {o.IsPaymentCompleted > 0 ? (
                              <span className="bg-green-200 px-2 py-1 rounded text-[10px] sm:text-xs whitespace-nowrap">
                                Paid
                              </span>
                            ) : (
                              <button
                                className="bg-red-200 px-2 py-1 rounded text-[10px] sm:text-xs cursor-pointer whitespace-nowrap"
                                onClick={() => openPaymentPopup(o)}
                              >
                                Unpaid
                              </button>
                            )}
                          </td>
                        </tr>

                        {/* EXPANDED ROW */}
                        {expandedOrderId === o.TransactionID && (
                          <>

                            <tr className="bg-gray-50">
                              <td colSpan={8} className="p-2 sm:p-4">
                                {orderDetails[o.TransactionID] ? (
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-xs sm:text-sm border min-w-[600px]">
                                      {/* <thead className="bg-blue-200 text-black">
                <tr>
                  <th className="p-2 text-left">Product</th>
                  <th className="p-2 text-left">Weight</th>
                  <th className="p-2 text-left">Price</th>
                  <th className="p-2 text-left">Delivery Status</th>
                  <th className="p-2 text-left">Assigned To</th>

                  
                </tr>
              </thead> */}
                                      <thead className="bg-blue-200 text-black">
                                        <tr>
                                          <th className="p-2 text-left">Product</th>
                                          <th className="p-2 text-left">Weight</th>
                                          <th className="p-2 text-left">Price</th>
                                          <th className="p-2 text-left">Delivery Status</th>
                                          <th className="p-2 text-left">Assigned To</th>

                                          {/* View Full Details Link Column */}
                                          <th className="p-2 text-left">
                                            <span
                                              title="View Full Details"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                openDetailsPopup(o);
                                              }}
                                              className="flex items-center gap-1 text-black-600 hover:text-blue-800 hover:underline cursor-pointer text-sm font-medium transition"
                                            >
                                              {/* Info Icon */}
                                              <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                className="w-4 h-4"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                              >
                                                <path
                                                  strokeLinecap="round"
                                                  strokeLinejoin="round"
                                                  strokeWidth={2}
                                                  d="M13 16h-1v-4h-1m1-4h.01M12 22a10 10 0 100-20 10 10 0 000 20z"
                                                />
                                              </svg>


                                            </span>
                                          </th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {orderDetails[o.TransactionID].map((p) => (
                                          <tr key={p.TransactionDetailsID}>
                                            <td className="p-2">{p.ProductName}</td>
                                            <td className="p-2">
                                              {p.SubProduct} {p.unit}
                                            </td>
                                            <td className="p-2">₹{p.Rate}</td>
                                            <td className="p-2">
                                              {p.OrderStatusName || "Delivered"}
                                            </td>
                                            <td className="p-2">
                                              {p.assigneeName || "—"}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                ) : (
                                  <div className="text-center py-3 text-sm">
                                    Loading order info…
                                  </div>
                                )}
                              </td>
                            </tr>

                            {/* <tr>
   <td colSpan={8} className="py-1">
    <div className="flex justify-center">
      <button
        onClick={(e) => {
          e.stopPropagation();
          openDetailsPopup(o);
        }}
        className="flex items-center gap-2 bg-blue-400 text-black font-medium px-2 py-1 rounded-lg shadow-sm text-sm transition hover:bg-blue-500"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-4 h-4"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm.75 15h-1.5v-6h1.5v6zm0-8h-1.5V7h1.5v2z" />
        </svg>

        View Full Details
      </button>
    </div>
  </td> 


  
</tr> */}

                          </>
                        )}

                      </React.Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>


            {showPaymentModal && selectedOrder && (
              <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000] p-4">
                <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-[420px] overflow-hidden relative">

                  {/* HEADER */}
                  <div className="text-white text-center bg-green-700 h-12 flex items-center justify-center font-semibold text-base sm:text-lg">
                    Complete Payment
                    <button
                      className="absolute top-2 right-2 bg-white rounded-full w-6 h-6 sm:w-7 sm:h-7 
                     flex items-center justify-center text-gray-600 text-sm sm:text-base
                     hover:text-red-500 shadow"
                      onClick={() => setShowPaymentModal(false)}
                    >
                      ✖
                    </button>
                  </div>

                  {/* BODY */}
                  <div className="p-3 sm:p-4 space-y-3 sm:space-y-4">

                    {/* TRANSACTION CARD */}
                    <div className="border rounded-lg p-3 sm:p-4 bg-gray-50 dark:bg-gray-900 space-y-2 text-sm sm:text-base">

                      <p className="flex items-center gap-2">
                        📄 <span className="text-gray-600">Transaction ID:</span>
                        <b>{selectedOrder.TransactionID}</b>
                      </p>

                      <p className="flex items-center gap-2">
                        👤 <span className="text-gray-600">Customer:</span>
                        <b>{selectedOrder.fullname}</b>
                      </p>

                      <p className="flex items-center gap-2">
                        <span className="w-5 flex justify-center text-lg">₹</span>
                        <span className="text-gray-600">Amount:</span>
                        <b>₹{selectedOrder.GrossTotal}</b>
                      </p>

                      {/* PROFIT */}
                      <p className="flex items-center gap-2 text-green-600 font-semibold">
                        📈 Profit:
                        ₹{(amountReceived - selectedOrder.GrossTotal).toFixed(2)}
                      </p>

                      <p className="text-xs sm:text-sm text-gray-500">
                        {selectedOrder.GrossTotal > 0
                          ? (
                            ((amountReceived - selectedOrder.GrossTotal) /
                              selectedOrder.GrossTotal) *
                            100
                          ).toFixed(2)
                          : "0.00"}
                        % profit
                      </p>
                    </div>

                    {/* PAYMENT METHOD */}
                    <div>
                      <p className="font-semibold mb-1 text-sm sm:text-base">Payment Method:</p>


                      <div className="flex flex-col sm:flex-row gap-3 sm:gap-8 justify-center">
                        {/* CASH ON DELIVERY */}
                        <label className="flex items-center gap-2 cursor-pointer font-semibold text-sm">
                          <input
                            type="radio"
                            name="paymentMode"
                            value="Cash On Delivery"
                            checked={selectedPaymentMode === "Cash On Delivery"}
                            onChange={() => setSelectedPaymentMode("Cash On Delivery")}
                          />
                          <span>Cash On Delivery</span>
                        </label>

                        {/* ONLINE PAYMENT */}
                        <label className="flex items-center gap-2 cursor-pointer font-semibold text-sm">
                          <input
                            type="radio"
                            name="paymentMode"
                            value="Online Payment"
                            checked={selectedPaymentMode === "Online Payment"}
                            onChange={() => setSelectedPaymentMode("Online Payment")}
                          />
                          <span>Online Payment</span>
                        </label>

                      </div>
                    </div>

                    {/* AMOUNT RECEIVED */}
                    <div>
                      <p className="font-semibold mb-1 text-sm sm:text-base">Amount Received:</p>
                      <input
                        type="number"
                        min="0"
                        className="border px-3 py-2 rounded w-full dark:bg-gray-800 text-sm"
                        value={amountReceived}
                        onChange={(e) => setAmountReceived(Number(e.target.value))}
                      />
                    </div>

                  </div>

                  {/* FOOTER */}
                  <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 p-3 sm:p-4">
                    <button
                      onClick={() => setShowPaymentModal(false)}
                      className="border px-4 py-2 rounded font-semibold text-white bg-gray-500 hover:bg-gray-600 text-sm w-full sm:w-auto"
                    >
                      Cancel
                    </button>

                    <button
                      onClick={confirmPayment}
                      disabled={confirmLoading}
                      className="bg-green-700 hover:bg-green-800 text-white px-6 py-2 rounded font-semibold text-sm w-full sm:w-auto"
                    >
                      {confirmLoading ? "Processing..." : "Mark as Paid"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* view full detail modal */}
            {showDetailsModal && detailsOrder && (
              <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-[1100] p-4">
                <div className=" relative w-full h-150 max-w-md bg-white  rounded-xl shadow-2xl overflow-hidden">

                  {/* HEADER */}
                  <div className="bg-green-700  text-white py-3 px-4 flex items-center justify-center">
                    <span className="text-lg  font-semibold">Transactions</span>
                    <button
                      onClick={() => setShowDetailsModal(false)}
                      className="absolute right-2 top-2 text-xl text-white bg-red-500 hover:bg-red-600 rounded-full w-7 h-7 flex items-center justify-center"
                    >
                      ✖
                    </button>
                  </div>

                  {/* BODY */}
                  <div className="p-4 space-y-4">

                    {/* Customer + Transaction */}
                    <h2 className="text-lg text-center font-semibold">
                      {detailsOrder.fullname} - {detailsOrder.TransactionID}
                    </h2>

                    {/* PRODUCTS */}
                    {orderDetails[detailsOrder.TransactionID] &&
                      (() => {
                        const products = orderDetails[detailsOrder.TransactionID];
                        const p = products[currentDetailIndex];

                        return (
                          <>
                            <div
                              key={p.TransactionDetailsID}
                              className="bg-gray-100 rounded-xl shadow p-2 space-y-1 text-sm"
                            >
                              {/* Product Info */}
                              <div className="flex gap-3 items-center">
                                <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center">

                                  <img
                                    src={`http://56.152.66.148.host.secureserver.net:7000/api/getimage/${p.ProfileUrl}`}
                                    alt={p.ProductName}
                                    className="w-full h-full object-cover"
                                  // onError={(e) => {
                                  //   (e.target as HTMLImageElement).src =
                                  //     "https://via.placeholder.com/100";
                                  // }}
                                  />
                                </div>
                                <div>
                                  <h3 className="font-semibold">{p.ProductName}</h3>
                                  <p className="text-gray-500">
                                    {p.SubProduct} {p.unit}
                                  </p>
                                  <p className="text-gray-500">
                                    Quantity: {p.Quantity}
                                  </p>
                                  <p className="text-gray-500">
                                    {p.BrandName} • {p.CategoryName}
                                  </p>
                                </div>
                              </div>

                              <hr />

                              {/* Details */}
                              <div className="grid grid-cols-2 gap-y-1">
                                <span>Transaction ID:</span>
                                <span className="text-right">
                                  {detailsOrder.TransactionID}
                                </span>

                                <span>Transaction Details ID:</span>
                                <span className="text-right">
                                  {p.TransactionDetailsID}
                                </span>

                                <span>Assign To:</span>
                                <span className="text-right">
                                  {p.assigneeName || "—"}
                                </span>

                                <span>Delivery Status:</span>
                                <span className="text-right font-semibold">
                                  {p.DeliveryStatus}
                                </span>

                                <span>Delivered On:</span>
                                <span className="text-right">
                                  {p.DeliveryDate
                                    ? new Date(p.DeliveryDate).toLocaleString()
                                    : "—"}
                                </span>
                              </div>

                              <hr />

                              {/* Pricing from API */}
                              <div className="grid grid-cols-2 gap-y-1">
                                <span>Rate:</span>
                                <span className="text-right">
                                  ₹ {p.Rate.toFixed(2)}
                                </span>

                                <span>Quantity:</span>
                                <span className="text-right">
                                  {p.Quantity}
                                </span>

                                <span>Discount:</span>
                                <span className="text-right">
                                  ₹ {p.Discounts.toFixed(2)}
                                </span>

                                <span>CGST:</span>
                                <span className="text-right">
                                  ₹ {p.Cgst.toFixed(2)}
                                </span>

                                <span>SGST:</span>
                                <span className="text-right">
                                  ₹ {p.Sgst.toFixed(2)}
                                </span>
                              </div>

                              <hr />

                              <div className="flex justify-between font-semibold text-base">
                                <span>Net Amount:</span>
                                <span>₹ {p.Amount.toFixed(2)}</span>
                              </div>
                            </div>
                          </>
                        );
                      })()}

                    {orderDetails[detailsOrder.TransactionID]?.length > 1 && (
                      <div className="flex justify-between items-center mb-3">

                        <button
                          disabled={currentDetailIndex === 0}
                          onClick={() => setCurrentDetailIndex(prev => prev - 1)}
                          className={`px-3 py-1 rounded ${currentDetailIndex === 0
                              ? "bg-gray-300 cursor-not-allowed"
                              : "bg-green-600 text-white hover:bg-green-700"
                            }`}
                        >
                          ← Previous
                        </button>

                        <span className="text-sm font-semibold">
                          {currentDetailIndex + 1} / {orderDetails[detailsOrder.TransactionID].length}
                        </span>

                        <button
                          disabled={
                            currentDetailIndex ===
                            orderDetails[detailsOrder.TransactionID].length - 1
                          }
                          onClick={() => setCurrentDetailIndex(prev => prev + 1)}
                          className={`px-3 py-1 rounded ${currentDetailIndex ===
                              orderDetails[detailsOrder.TransactionID].length - 1
                              ? "bg-gray-300 cursor-not-allowed"
                              : "bg-green-600 text-white hover:bg-green-700"
                            }`}
                        >
                          Next →
                        </button>

                      </div>
                    )}

                  </div>
                </div>
              </div>
            )}
            {totalPages > 1 && (

              <div className="flex flex-col sm:flex-row justify-between items-center gap-3 px-4 sm:px-6 pb-6">
                <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                  Page {currentPage} of {totalPages}
                </span>

                <div className="flex gap-2">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => p - 1)}
                    className={`px-2 sm:px-3 py-1 text-xs sm:text-sm rounded ${currentPage === 1
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-green-600 text-white hover:bg-green-700"
                      }`}
                  >
                    Prev
                  </button>

                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(p => p + 1)}
                    className={`px-2 sm:px-3 py-1 text-xs sm:text-sm rounded ${currentPage === totalPages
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