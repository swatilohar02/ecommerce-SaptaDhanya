import { useEffect, useState } from "react";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet, httpPost } from "../../services/http.service";

/* ---------------- TYPES ---------------- */

type OrderStatus = {
  OrderStatusID: number;
  OrderStatusName: string;
};

type Role = {
  RoleID: number;
  RoleName: string;
};

type Mapping = {
  OrderStatusID: number;
  RoleID: number;
  IsDeleted: number;
};

const OrderStatusAndRoleMap = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [orderStatuses, setOrderStatuses] = useState<OrderStatus[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedOrderStatus, setSelectedOrderStatus] =
    useState<OrderStatus | null>(null);

  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [popupMessage, setPopupMessage] = useState("");
  const showPopup = (msg: string) => {
    setPopupMessage(msg);
    setTimeout(() => setPopupMessage(""), 2000);
  };

  /* ---------------- FETCH ORDER STATUS ---------------- */

  const fetchOrderStatuses = async () => {
    try {
      setLoading(true);
      const res = await httpGet("/orderstatus");

      const formatted = res.data.data.map((item: any) => ({
        OrderStatusID: item.OrderStatusID,
        OrderStatusName: item.OrderStaus,
      }));

      setOrderStatuses(formatted);
    } catch (err) {
      console.error("Failed to fetch order statuses", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderStatuses();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [itemsPerPage, searchTerm]);

  /* ---------------- OPEN ROLE MODAL ---------------- */

  const openRoleModal = async (status: OrderStatus) => {
    try {
      setSelectedRoles([]);
      setSelectedOrderStatus(status);
      setIsModalOpen(true);

      const [rolesRes, mappingRes] = await Promise.all([
        httpGet("/role/RolesForOrderStatusMapping"),
        httpGet(`/orderStatusRoleMapping?OrderStatusID=${status.OrderStatusID}`),
      ]);

      const rolesList: Role[] = rolesRes.data.data;
      const mappingList: Mapping[] = mappingRes.data.data;

      setRoles(rolesList);

      const roleIdsSet = new Set(rolesList.map(r => r.RoleID));

      const mappedRoles = mappingList
        .filter(
          m =>
            m.OrderStatusID === status.OrderStatusID &&
            m.IsDeleted === 0 &&
            roleIdsSet.has(m.RoleID)
        )
        .map(m => m.RoleID);

      setSelectedRoles(mappedRoles);
    } catch (err) {
      console.error("Failed to load role mapping", err);
    }
  };

  /* ---------------- SAVE MAPPING ---------------- */

  const handleSaveMapping = async () => {
    if (!selectedOrderStatus || saving) return;

    setSaving(true);

    try {
      const res = await httpGet(
        `/orderStatusRoleMapping?OrderStatusID=${selectedOrderStatus.OrderStatusID}`
      );

      const existingMappings: Mapping[] = res.data.data;
      const existingMap = new Map<number, number>();

      existingMappings.forEach(m =>
        existingMap.set(m.RoleID, m.IsDeleted)
      );

      const requests: Promise<any>[] = [];

      // add / restore
      selectedRoles.forEach(roleId => {
        if (!existingMap.has(roleId) || existingMap.get(roleId) === 1) {
          requests.push(
            httpPost("/orderStatusRoleMapping", {
              OrderStatusID: selectedOrderStatus.OrderStatusID,
              RoleID: roleId,
              IsDeleted: 0,
            })
          );
        }
      });

      // soft delete
      existingMappings.forEach(m => {
        if (m.IsDeleted === 0 && !selectedRoles.includes(m.RoleID)) {
          requests.push(
            httpPost("/orderStatusRoleMapping", {
              OrderStatusID: selectedOrderStatus.OrderStatusID,
              RoleID: m.RoleID,
              IsDeleted: 1,
            })
          );
        }
      });

      setIsModalOpen(false);
      showPopup("Order status role mapping updated successfully");

      await Promise.all(requests);
    } catch (err) {
      console.error("Save mapping failed", err);
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- FILTER ---------------- */

  const filteredStatuses = orderStatuses.filter(s =>
    s.OrderStatusName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredStatuses.length / itemsPerPage);

  const paginatedStatuses = filteredStatuses.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  /* ---------------- UI ---------------- */

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="relative flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-6 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
            {/* CHANGE 1: Added rounded-t-xl for header border radius */}
            <div className="sticky top-16 z-30 
                bg- dark:before:bg-gray-900/90 
                before:backdrop-blur-md before:-z-10
                flex flex-col sm:flex-row sm:justify-between 
                sm:items-center gap-4 px-6 py-4 bg-green-700 rounded-t-xl">
                            <h1 className="text-xl md:text-2xl text-white font-bold">
                Order Status Role Mapping
              </h1>

              {/* CHANGE 2: Search box with search icon inside */}
              <div className="relative">
                <input
                  placeholder=""
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="border rounded-lg px-3 py-2 pl-9 w-55 h-9
                   dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
                   focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
                <svg
                  className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>

            {/* CHANGE 1: Card - changed rounded-xl to rounded-b-xl */}
            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-b-xl p-5 mt-4">
              <table className="table-auto w-full">
                <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr>
                    <th className="p-3 text-center">#</th>
                    <th className="p-3 text-left">Order Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>

                <tbody className="text-sm divide-y">
                  {paginatedStatuses.map((status, index) => (
                    <tr key={status.OrderStatusID}>
                      <td className="p-2 text-center">
                        {(currentPage - 1) * itemsPerPage + index + 1}
                      </td>
                      <td className="p-3">{status.OrderStatusName}</td>
                      <td className="text-center">
                        <button
                          onClick={() => openRoleModal(status)}
                          className="text-yellow-500 hover:scale-110"
                        >
                          👤
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
                  className={`px-3 py-1 rounded ${currentPage === 1
                    ? "bg-gray-300 cursor-not-allowed"
                    : "bg-green-600 text-white hover:bg-green-700"
                    }`}
                >
                  Prev
                </button>

                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(p => p + 1)}
                  className={`px-3 py-1 rounded ${currentPage === totalPages
                    ? "bg-gray-300 cursor-not-allowed"
                    : "bg-green-600 text-white hover:bg-green-700"
                    }`}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* CHANGE 3 & 4: MODAL - Removed Cancel button, added close icon, updated input styles */}
      {isModalOpen && selectedOrderStatus && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
          <div className="w-[440px] rounded-2xl bg-white shadow-xl overflow-hidden">
            <div className="bg-green-700 h-12 flex items-center justify-between px-4">
              <h3 className="text-lg text-white font-semibold">
                Role Access Mapping
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-white hover:text-gray-200 text-2xl font-bold"
              >
                ×
              </button>
            </div>
            <div className="p-4">
              {roles.map(role => (
                <div
                  key={role.RoleID}
                  className="flex justify-between bg-gray-100 hover:bg-gray-200 items-center p-3 mb-2 border rounded-lg"
                >
                  <span>{role.RoleName}</span>
                  <input
                    type="checkbox"
                    checked={selectedRoles.includes(role.RoleID)}
                    onChange={e => {
                      if (e.target.checked) {
                        setSelectedRoles([...selectedRoles, role.RoleID]);
                      } else {
                        setSelectedRoles(
                          selectedRoles.filter(id => id !== role.RoleID)
                        );
                      }
                    }}
                    className="rounded focus:ring-green-500"
                  />
                </div>
              ))}

              <div className="flex justify-end mt-4">
                <button
                  onClick={handleSaveMapping}
                  disabled={saving}
                  className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg font-semibold transition"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* ---------------- POPUP ---------------- */}
      {popupMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded shadow z-50">
          {popupMessage}
        </div>
      )}
    </div>


  );
};

export default OrderStatusAndRoleMap;