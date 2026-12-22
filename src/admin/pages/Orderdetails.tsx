
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet, httpPost, API_BASE_URL_Image } from "../../services/http.service";
// import { useAuth } from "../../context/AuthContext"; // adjust path if needed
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
export interface OrderProduct {
  TransactionDetailsID: number;
  ProductName: string;
  SubProduct: number;
  unit: string;
  Rate: number;
  OrderStatusID: number;
  AssignedUserID: number | null;
  // TransactionDetailsID: number;
  TransactionID: number;
  StoreID: number;

  ProductID: number;
  // ProductName: string;
  CategoryName: string;
  BrandName: string;

  Quantity: number;
  // SubProduct: number;
  // unit: string;

  // Rate: number;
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

export interface AssignUser {
  UserID: number;
  FullName: string;
}



const OrderDetails = () => {
  const storeId = localStorage.getItem("storeId");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [orders, setOrders] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrders, setSelectedOrders] = useState<number[]>([]);

  const [orderStatuses, setOrderStatuses] = useState<OrderStatus[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<number | "">("");
  const [otherCount, setOtherCount] = useState(0);
  const [deliveredCount, setDeliveredCount] = useState(0);
  const [activeTab, setActiveTab] = useState<"other" | "delivered">("other");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [popupMessage, setPopupMessage] = useState("");

  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailsOrder, setDetailsOrder] = useState<Transaction | null>(null);
  const [currentDetailIndex, setCurrentDetailIndex] = useState(0);

  const navigate = useNavigate();
  const loggedInUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "");
    } catch {
      return null;
    }
  })();
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
  const [orderDetails, setOrderDetails] = useState<
    Record<number, OrderProduct[]>
  >({});

  const [assignUsers, setAssignUsers] = useState<
    Record<number, AssignUser[]>
  >({});

  const [productStatus, setProductStatus] = useState<
    Record<number, number>
  >({});

  const [assignedUser, setAssignedUser] = useState<
    Record<number, number>
  >({});
  const [bulkAssignUser, setBulkAssignUser] = useState<number | "">("");

  const [bulkUsers, setBulkUsers] = useState<AssignUser[]>([]);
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

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };
  /* ================= FETCH ORDERS/  orderdetails   ================= */
  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await httpGet(`/admin/getalltransactions/${storeId}`);//storeid
      const data: Transaction[] = res.data.data;
      const uniqueOrders = uniqueByTransactionId(data);
      const otherOrders = uniqueOrders.filter(o => o.DeliveredCount !== o.TotalCount);
      const deliveredOrders = uniqueOrders.filter(o => o.DeliveredCount === o.TotalCount);
      setOtherCount(otherOrders.length); setDeliveredCount(deliveredOrders.length);
      setOrders(otherOrders);
    } catch (err) {
      console.error("Failed to fetch orders", err);

    } finally {
      setLoading(false);

    }
  };

  const fetchOrderDetails = async (transactionId: number) => {
    try {
      if (orderDetails[transactionId]) return;

      const order = orders.find(o => o.TransactionID === transactionId);

      if (!order) {
        console.error("Order not found");
        return;
      }

      const res = await httpGet(
        `/admin/gettransactionsdetailwithassigneusers/${transactionId}/${order.StoreID}`
      );

      setOrderDetails(prev => ({
        ...prev,
        [transactionId]: res.data.data || []
      }));

    } catch (err) {
      console.error("Failed to fetch order details", err);
    }
  };



  const fetchAssignUsers = async (
    transactionDetailId: number,
    orderStatusId: number
  ) => {
    try {
      const res = await httpGet(
        `/orderstatus/getuserbyorderstatus?orderstatusID=${orderStatusId}&storeID=${storeId}`
      );

      const users = res.data.data || [];

      // FALLBACK to logged-in user
      if (users.length === 0 && loggedInUser) {
        const fallbackUser = {
          UserID: loggedInUser.userId,
          FullName: loggedInUser.name,
        };

        setAssignUsers(prev => ({
          ...prev,
          [transactionDetailId]: [fallbackUser],
        }));

        // auto-select logged-in user
        setAssignedUser(prev => ({
          ...prev,
          [transactionDetailId]: loggedInUser.userId,
        }));
      } else {
        setAssignUsers(prev => ({
          ...prev,
          [transactionDetailId]: users,
        }));
      }
    } catch (err) {
      console.error("Failed to fetch assign users", err);
    }
  };

  const handleUpdateDeliveryStatus = async (
    transaction: Transaction,
    product: OrderProduct
  ) => {
    try {
      const newStatusId =
        productStatus[product.TransactionDetailsID] ??
        product.OrderStatusID;

      const assignTo =
        assignedUser[product.TransactionDetailsID] ??
        product.AssignedUserID;

      if (!assignTo) {
        alert("Please assign a user before updating");
        return;
      }

      const statusObj = orderStatuses.find(
        s => s.OrderStatusID === newStatusId
      );
      const isCompleted =
        statusObj?.OrderStaus?.toLowerCase() === "delivered";
      if (!product.TransactionDetailsID) {
        alert("TransactionDetailsID missing ❌");
        return;
      }


      const payload = {
        UserID: Number(assignTo),
        OldDeliveryStatusID: Number(product.OrderStatusID),
        TransactionID: Number(transaction.TransactionID),
        TransactionDetailsID: Number(product.TransactionDetailsID),
        DeliveryStatus: statusObj?.OrderStaus?.trim(),
        AssignTo: Number(assignTo),
        IsCompleted: isCompleted ? 1 : 0,
        IsDeleted: 0,
      };
      await httpPost("/deliverystatus", payload);

      showPopup("Delivery status updated successfully");
      if (!payload.DeliveryStatus) {
        alert("Delivery status missing ❌");
        return;
      }
      // OPTIONAL: refresh details
      fetchOrderDetails(transaction.TransactionID);
    } catch (err) {
      console.error("Update failed", err);
      alert("Failed to update delivery status ❌");
    }

  };

  const fetchBulkAssignUsers = async (orderStatusId: number) => {
    try {
      const res = await httpGet(
        `/orderstatus/getuserbyorderstatus?orderstatusID=${orderStatusId}&storeID=${storeId}`
      );

      const users = res.data.data || [];

      if (users.length === 0 && loggedInUser) {
        const fallbackUser = {
          UserID: loggedInUser.userId,
          FullName: loggedInUser.name,
        };

        setBulkUsers([fallbackUser]);
        setBulkAssignUser(loggedInUser.userId);
      } else {
        setBulkUsers(users);
      }
    } catch (err) {
      console.error("Failed to fetch bulk users", err);
    }
  };
  /* ================= FETCH ORDER STATUSES ================= */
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
  const fetchStatuses = async () => {
    try {
      const res = await httpGet("/orderstatus");
      setOrderStatuses(res.data.data);
    } catch (err) {
      console.error("Failed to fetch order statuses", err);
    }
  };


  const handleBulkUpdate = async () => {
    try {
      if (!selectedStatus || !bulkAssignUser) {
        alert("Select status and assign user");
        return;
      }

      if (selectedOrders.length === 0) {
        alert("Select at least one order");
        return;
      }

      setLoading(true);

      for (const transactionId of selectedOrders) {


        const res = await httpGet(
          `/admin/gettransactionsdetailwithassigneusers/${transactionId}/${storeId}`//storeid
        );

        const products = res.data.data || [];

        for (const product of products) {

          const statusObj = orderStatuses.find(
            s => s.OrderStatusID === selectedStatus
          );


          const isCompleted =
            statusObj?.OrderStaus?.toLowerCase() === "delivered";


          const payload = {
            UserID: Number(bulkAssignUser),
            OldDeliveryStatusID: Number(product.OrderStatusID),
            TransactionID: Number(transactionId),
            TransactionDetailsID: Number(product.TransactionDetailsID),
            DeliveryStatus: statusObj?.OrderStaus?.trim(),
            AssignTo: Number(bulkAssignUser),
            IsCompleted: isCompleted ? 1 : 0,
            IsDeleted: 0,
          };

          await httpPost("/deliverystatus", payload);
        }
      }

      showPopup("status updated successfully");

      setSelectedOrders([]);


      await fetchOrders();


      setActiveTab("other");

    } catch (err) {
      console.error("Bulk update failed", err);
      alert("Bulk update failed ❌");
    } finally {
      setLoading(false);
    }
  };
  /* ================= EFFECTS ================= */

  useEffect(() => {
    fetchOrders();
    fetchStatuses();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);
  useEffect(() => {
    setCurrentPage(1);
  }, [itemsPerPage, searchTerm]);
  /* ================= FILTERING ================= */

  const filteredOrders = orders.filter(
    o =>
      o.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(o.TransactionID).includes(searchTerm)
  );

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);

  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );


  const toggleExpand = (transactionId: number) => {
    if (expandedOrderId === transactionId) {
      setExpandedOrderId(null);
    } else {
      setExpandedOrderId(transactionId);
      fetchOrderDetails(transactionId);
    }
  };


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
        onClick={() => toggleExpand(order.TransactionID)}
      >
        ✏️
      </button>
    </div>
  );

  /* ================= UI ================= */

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="relative flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-3 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
            <div className="sticky top-0 z-20 flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 mb-4 px-6 py-4">
            <h1 className="text-xl md:text-2xl text-white font-bold">
                Order Details
                </h1>

              <input
                placeholder="🔍 Search Order"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="border rounded px-3 py-2 w-full sm:w-55 h-9 text-sm
                 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
              />
            </div>

            {/* TABS */}
            {/* <div className="flex gap-4 mb-4">
              <button className="bg-blue-500 text-white px-5 py-2 rounded">
  Other ({otherCount})
</button>

              <button
  onClick={() => navigate("/delivered")}
  className="bg-gray-300 px-5 py-2 rounded"
>
  Delivered ({deliveredCount})
</button>

            </div> */}

            {/* BULK ACTIONS - Proper spacing on mobile */}
            {/* <div className="flex flex-row items-center justify-start sm:justify-end gap-3 sm:gap-6 mb-4 px-1"> */}
            <div className="flex flex-row items-center justify-start sm:justify-end gap-3 sm:gap-6 mb-4 px-1">
              {/* Change All Status */}
              <select
                value={selectedStatus}
                onChange={e => {
                  const statusId = Number(e.target.value);
                  setSelectedStatus(statusId);

                  if (statusId) {
                    fetchBulkAssignUsers(statusId);
                  }
                }}

                className="border-b-2 border-green-400 px-2 py-1.5 text-xs sm:text-sm appearance-none bg-transparent w-auto min-w-[110px] sm:min-w-[140px] truncate sm:px-2 sm:py-1 sm:pr-6"
                style={{
                  backgroundImage: window.innerWidth < 640 ? "url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2210%22 height=%2210%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23666%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22><polyline points=%226 9 12 15 18 9%22></polyline></svg>')" : "url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23666%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22><polyline points=%226 9 12 15 18 9%22></polyline></svg>')",
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "right 0.25rem center",
                  backgroundSize: window.innerWidth < 640 ? "8px" : "16px"
                }}
              >
                <option value="">Change All Status</option>
                {orderStatuses.map(status => (
                  <option
                    key={status.OrderStatusID}
                    value={status.OrderStatusID}
                  >
                    {status.OrderStaus}
                  </option>
                ))}
              </select>

              {/* Assign To All */}
              <select
                value={bulkAssignUser}
                onChange={e => setBulkAssignUser(Number(e.target.value))}
                className="border-b-2 border-green-400 px-2 py-1.5 text-xs sm:text-sm appearance-none bg-transparent w-auto min-w-[90px] sm:min-w-[120px] truncate sm:px-2 sm:py-1 sm:pr-6"
                style={{
                  backgroundImage: window.innerWidth < 640 ? "url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2210%22 height=%2210%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23666%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22><polyline points=%226 9 12 15 18 9%22></polyline></svg>')" : "url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23666%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22><polyline points=%226 9 12 15 18 9%22></polyline></svg>')",
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "right 0.25rem center",
                  backgroundSize: window.innerWidth < 640 ? "8px" : "16px"
                }}>
                <option value="">Assign To</option>

                {bulkUsers.map(user => (
                  <option key={user.UserID} value={user.UserID}>
                    {user.FullName}
                    {loggedInUser?.userId === user.UserID ? " (You)" : ""}
                  </option>
                ))}
              </select>
              {/* Apply Button */}
              <button
                onClick={handleBulkUpdate}
                className="bg-blue-500 hover:bg-blue-600 text-white px-3 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-base"
              >
                Apply
              </button>
            </div>

            {/* TABS */}
            <div className="flex justify-center gap-10 sm:gap-100 border-b mb-4">
              <button
                onClick={() => {
                  setActiveTab("other");
                  setOrders(prev => prev);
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
                  navigate("/delivered");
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
            {/* <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5 ml-6 mr-6 mb-6"> */}
            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-3 sm:p-5 ml-2 sm:ml-4 mr-2 sm:mr-4 mb-6 overflow-x-auto">
              <table className="w-full text-xs sm:text-sm min-w-[800px] sm:min-w-full">
                <thead className="text-[10px] sm:text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr>
                    <th className="p-2 sm:p-3">
                      <input
                        type="checkbox"
                        checked={
                          paginatedOrders.length > 0 &&
                          paginatedOrders.every(o =>
                            selectedOrders.includes(o.TransactionID)
                          )
                        }
                        onChange={e => {
                          const ids = paginatedOrders.map(o => o.TransactionID);
                          setSelectedOrders(
                            e.target.checked
                              ? [...new Set([...selectedOrders, ...ids])]
                              : selectedOrders.filter(id => !ids.includes(id))
                          );
                        }}
                      />
                    </th>
                    <th className="p-1 sm:p-2 text-center">#</th>
                    <th className="p-1 sm:p-2 text-left">Order ID</th>
                    <th className="p-1 sm:p-2 text-left">Customer</th>
                    <th className="p-1 sm:p-2 text-center">Date</th>
                    <th className="p-1 sm:p-2 text-left">Total</th>
                    <th className="p-1 sm:p-2">Delivery Status</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="p-4 text-center">
                        Loading...
                      </td>
                    </tr>
                  ) : paginatedOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-4 text-center">
                        No orders
                      </td>
                    </tr>
                  ) : (
                    paginatedOrders.map((o, index) => (
                      <React.Fragment key={o.TransactionID}>
                        {/* MAIN ORDER ROW */}
                        <tr
                          className="border-b cursor-pointer hover:bg-gray-50"
                          onClick={() => toggleExpand(o.TransactionID)}
                        >
                          <td className="p-1 sm:p-2 text-center">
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
                          </td>

                          <td className="p-1 sm:p-2 text-center text-xs sm:text-sm">
                            {(currentPage - 1) * itemsPerPage + index + 1}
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
                        </tr>

                        {/*  EXPANDED ROW  */}
                        {expandedOrderId === o.TransactionID && (
                          <tr className="bg-gray-50">
                            <td colSpan={7} className="p-2 sm:p-4">
                              {orderDetails[o.TransactionID] ? (
                                <div className="overflow-x-auto">
                                  <table className="w-full text-xs sm:text-sm border min-w-[600px]">
                                    <thead className="bg-blue-200 text-black">
                                      <tr>
                                        <th className="p-1 sm:p-2">Product</th>
                                        <th className="p-1 sm:p-2">Weight</th>
                                        <th className="p-1 sm:p-2">Price</th>
                                        <th className="p-1 sm:p-2">Status</th>
                                        <th className="p-1 sm:p-2">Assign To</th>
                                        <th className="p-1 sm:p-2">Action</th>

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
                                      {orderDetails[o.TransactionID].map(p => (
                                        <tr key={p.TransactionDetailsID} className="border-b">
                                          <td className="p-1 sm:p-2 text-xs sm:text-sm">{p.ProductName}</td>
                                          <td className="p-1 sm:p-2 font-medium text-gray-700 text-xs sm:text-sm">
                                            {p.SubProduct} <span className="text-gray-500">{p.unit}</span>
                                          </td>
                                          <td className="p-1 sm:p-2 text-xs sm:text-sm">₹{p.Rate}</td>

                                          <td className="p-1 sm:p-2">
                                            <select
                                              value={
                                                productStatus[p.TransactionDetailsID] ?? p.OrderStatusID
                                              }
                                              onChange={e => {
                                                const statusId = Number(e.target.value);

                                                setProductStatus(prev => ({
                                                  ...prev,
                                                  [p.TransactionDetailsID]: statusId
                                                }));

                                                fetchAssignUsers(p.TransactionDetailsID, statusId);
                                              }}
                                              className="border-b border-green-400 text-xs sm:text-sm w-full sm:w-auto"
                                            >
                                              {orderStatuses.map(s => {
                                                const currentStatus =
                                                  productStatus[p.TransactionDetailsID] ?? p.OrderStatusID;

                                                return (
                                                  <option
                                                    key={s.OrderStatusID}
                                                    value={s.OrderStatusID}
                                                    disabled={s.OrderStatusID < currentStatus}
                                                  >
                                                    {s.OrderStaus}
                                                  </option>
                                                );
                                              })}
                                            </select>
                                          </td>

                                          <td className="p-1 sm:p-2">
                                            {/* <select
  className="border-b border-green-400"
  value={assignedUser[p.TransactionDetailID] ?? ""}
  onChange={e =>
    setAssignedUser(prev => ({
      ...prev,
      [p.TransactionDetailID]: Number(e.target.value)
    }))
  }
>
  <option value="">Assign To</option>

  {(assignUsers[p.TransactionDetailID] || []).map(user => (
    <option key={user.UserID} value={user.UserID}>
      {user.FullName}
    </option>
  ))}
</select> */}
                                            <select
                                              className="border-b border-green-400 text-xs sm:text-sm w-full sm:w-auto"
                                              value={assignedUser[p.TransactionDetailsID] ?? ""}
                                              onChange={e =>
                                                setAssignedUser(prev => ({
                                                  ...prev,
                                                  [p.TransactionDetailsID]: Number(e.target.value),
                                                }))
                                              }
                                            >
                                              <option value="">Assign To</option>

                                              {(assignUsers[p.TransactionDetailsID] || []).map(user => (
                                                <option key={user.UserID} value={user.UserID}>
                                                  {user.FullName}
                                                  {loggedInUser?.userId === user.UserID ? " (You)" : ""}
                                                </option>
                                              ))}
                                            </select>
                                          </td>

                                          <td className="p-1 sm:p-2">
                                            <button
                                              className="bg-green-700 hover:bg-green-800 px-2 sm:px-4 py-0.5 sm:py-1 rounded text-white text-xs sm:text-sm whitespace-nowrap"
                                              onClick={() => handleUpdateDeliveryStatus(o, p)}
                                            >
                                              Update
                                            </button>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              ) : (
                                <div className="text-center py-4 text-sm">Loading products...</div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {/* </div> */}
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
                                    src={p?.ProfileUrl ? `${API_BASE_URL_Image}${p.ProfileUrl}` : "/placeholder.png"}
                                    alt="product"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).src = "/placeholder.png";
                                    }}
                                    className="w-full h-full object-cover"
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

            {/* Success Popup */}
            {popupMessage && (
              <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded shadow z-50">
                {popupMessage}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default OrderDetails;