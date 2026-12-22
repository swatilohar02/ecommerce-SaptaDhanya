import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpDelete, httpGet, httpPost, httpPut } from "../../services/http.service";

const VendorUsers = () => {
  const { vendorId } = useParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const [userTypes, setUserTypes] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [currentStoreId, setCurrentStoreId] = useState<string>("3");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedUserTypeId, setSelectedUserTypeId] = useState<number | null>(null);
  const [selectedUserFullData, setSelectedUserFullData] = useState<any>(null);
  const userId = JSON.parse(localStorage.getItem("user") || "{}")?.userId;

  const [formData, setFormData] = useState({
    FullName: "",
    MobileNumber: "",
    EmailID: "",
    Password: "",
    UserTypeID: "",
    RoleID: ""
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);
  const [deleteUserTypeId, setDeleteUserTypeId] = useState<number | null>(null);
  const [popupMessage, setPopupMessage] = useState("");

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };

  const formatMySQLDate = (date: Date) => {
    return date.toISOString().slice(0, 19).replace('T', ' ');
  };

  const fetchStoresAndData = async () => {
    try {
      setLoading(true);
      const storeRes = await httpGet("/stores");
      const stores = storeRes?.data?.data || [];
      const storeId = stores?.[0]?.StoreID?.toString();

if (!storeId) {
  throw new Error("Store not found");
}
      setCurrentStoreId(storeId);

      if (vendorId) {
        const userRes = await httpGet(`/stores/getstoreuser/${storeId}/${vendorId}`);
        setUsers(Array.isArray(userRes?.data?.data) ? userRes.data.data : []);
      }
    } catch (error) {
      console.error("Failed to fetch stores or users", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdownData = async () => {
    try {
      const [typeRes, roleRes] = await Promise.all([
        httpGet("/userType"),
        httpGet("/role")
      ]);
      // Only ID 4 and 5
const types = typeRes?.data?.data || [];

const vendorType = types.find(
  (t: any) => t.UserType?.toLowerCase().trim() === "vendor"
);

const deliveryType = types.find(
  (t: any) => t.UserType?.toLowerCase().trim() === "delivery user"
);

const filteredTypes = [vendorType, deliveryType].filter(Boolean);
     const rolesData = roleRes?.data?.data || [];

const vendorRole = rolesData.find(
  (r: any) => r.RoleName?.toLowerCase().trim() === "vendor"
);

const deliveryRole = rolesData.find(
  (r: any) => r.RoleName?.toLowerCase().trim() === "delivery person"
);

const filteredRoles = [vendorRole, deliveryRole].filter(Boolean);
      setUserTypes(filteredTypes);
      setRoles(filteredRoles);
    } catch (e) {
      console.error("Dropdown fetch failed", e);
    }
  };

  useEffect(() => {
    fetchStoresAndData();
    fetchDropdownData();
  }, [vendorId]);

  const openModal = (user?: any) => {
    if (user) {
      setEditMode(true);
      setSelectedUserTypeId(user.UserID);
      setSelectedUserFullData(user);
      setFormData({
        FullName: user.FullName || "",
        MobileNumber: user.MobileNumber?.toString() || "",
        EmailID: user.EmailID || "",
        Password: "",
        UserTypeID: user.UserTypeID?.toString() || "",
        RoleID: user.RoleID?.toString() || ""
      });
    } else {
      setEditMode(false);
      setSelectedUserTypeId(null);
      setFormData({ FullName: "", MobileNumber: "", EmailID: "", Password: "", UserTypeID: "", RoleID: "" });
    }
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.FullName || !formData.MobileNumber || !formData.UserTypeID || !formData.RoleID) return;

    try {
      const mysqlFormattedDate = formatMySQLDate(new Date());
      let userIdToAssignRole: number | null = null;

      if (editMode && selectedUserTypeId) {
        const putPayload = {
          UserID: selectedUserTypeId,
          UserTypeID: formData.UserTypeID.toString(),
          FullName: formData.FullName,
          MobileNumber: Number(formData.MobileNumber),
          EmailID: formData.EmailID,
          Password: "",
          StoreID: Number(currentStoreId),
          IsDeleted: 0,
          CreatedBy: selectedUserFullData?.CreatedBy || userId,
          CreatedDate: selectedUserFullData?.CreatedDate || mysqlFormattedDate,
          UpdatedBy: userId,
          
          UpdatedDate: mysqlFormattedDate
        };
        await httpPut(`/user`, putPayload);
        userIdToAssignRole = selectedUserTypeId;
      } else {
        const postPayload = {
          UserTypeID: Number(formData.UserTypeID),
          StoreID: Number(currentStoreId),
          FullName: formData.FullName,
          MobileNumber: Number(formData.MobileNumber),
          EmailID: formData.EmailID,
          Password: formData.Password,
          IsDeleted: 0,
          CreatedBy: userId,
          CreatedDate: mysqlFormattedDate,
          UpdatedBy: userId,
          UpdatedDate: mysqlFormattedDate,
          VendorInfoID: Number(vendorId),
          FCMToken: "",
          DeliveryPartnerID: 0
        };

        const res = await httpPost("/user", postPayload);
        userIdToAssignRole = res.data?.data?.UserID || res.data?.insertId || res.data?.UserID;
      }

      if (userIdToAssignRole) {
        await httpPost("/user/createuserrole", {
          UserId: Number(userIdToAssignRole),
          RoleId: formData.RoleID.toString(),
          CreatedBy: userId,
          UpdatedBy: userId,
          IsDeleted: 0,
          IsPrimary: 1
        });
      }

      showPopup(editMode ? "User updated successfully" : "User created successfully");
      setIsModalOpen(false);
      fetchStoresAndData();
    } catch (error) {
      console.error("Save process failed", error);
    }
  };

  const confirmDelete = async () => {
    try {
      if (deleteUserTypeId) {
        await httpDelete(`/user/${deleteUserTypeId}`);
        showPopup("User deleted successfully");
        setDeleteUserTypeId(null);
        fetchStoresAndData();
      }
    } catch (error) {
      console.error("Delete failed", error);
    }
  };

  const filteredUsers = users.filter((u) =>
    u.FullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.MobileNumber?.toString().includes(searchTerm)
  );

  const paginatedUsers = filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);

  const getAvailableRoles = () => {
  const selectedType = userTypes.find(
    (t) => t.UserTypeID.toString() === formData.UserTypeID
  );

  if (!selectedType) return [];

  if (selectedType.UserType.toLowerCase().includes("vendor")) {
    return roles.filter(r =>
      r.RoleName?.toLowerCase().includes("vendor")
    );
  }

  if (selectedType.UserType.toLowerCase().includes("delivery")) {
    return roles.filter(r =>
      r.RoleName?.toLowerCase().includes("delivery")
    );
  }

  return [];
};

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-6 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
              <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold">Vendor Users</h1>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="🔍 Search user"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="border rounded px-3 py-2 w-60 h-9 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
              <button
                onClick={() => openModal()}
                className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white w-10 h-10 text-2xl font-bold rounded shadow-lg flex items-center justify-center z-50"
              > + </button>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5 ml-8 mr-8 mb-6">
            <div className="overflow-x-auto">
              <table className="table-auto w-full">
                <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr>
                    <th className="p-3 text-center">#</th>
                    <th className="p-2 whitespace-nowrap"><div className="font-semibold text-left">Full Name</div></th>
                    <th className="p-2 whitespace-nowrap"><div className="font-semibold text-left">Mobile</div></th>
                    <th className="p-2 whitespace-nowrap"><div className="font-semibold text-left">Role</div></th>
                    <th className="p-2 whitespace-nowrap text-center"><div className="font-semibold">Actions</div></th>
                  </tr>
                </thead>
                <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
                  {loading ? (
                    <tr><td colSpan={5} className="p-3 text-center">Loading...</td></tr>
                  ) : paginatedUsers.length === 0 ? (
                    <tr><td colSpan={5} className="p-3 text-center text-gray-400">No users found</td></tr>
                  ) : (
                    paginatedUsers.map((user, index) => (
                      <tr key={user.UserID}>
                        <td className="p-2 text-center">{(currentPage - 1) * itemsPerPage + index + 1}</td>
                        <td className="p-2 whitespace-nowrap font-medium text-gray-800 dark:text-gray-100">{user.FullName}</td>
                        <td className="p-2 whitespace-nowrap text-gray-800 dark:text-gray-100">{user.MobileNumber}</td>
                        <td className="p-2 whitespace-nowrap">
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold">
                            {user.RoleName || "User"}
                          </span>
                        </td>
                        <td className="p-2 whitespace-nowrap text-center">
                          <div className="flex justify-center gap-2">
                            <button onClick={() => openModal(user)} className="text-gray-500 hover:text-blue-600 transition transform hover:scale-125">✏️</button>
                            <button onClick={() => setDeleteUserTypeId(user.UserID)} className="text-gray-500 hover:text-red-600 transition transform hover:scale-125">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages >= 1 && (
            <div className="flex justify-between items-center px-6 pb-6 mx-8">
              <span className="text-sm text-gray-600 dark:text-gray-400">Page {currentPage} of {totalPages}</span>
              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => p - 1)}
                  className={`px-3 py-1 rounded ${currentPage === 1 ? "bg-gray-300 cursor-not-allowed" : "bg-green-600 text-white hover:bg-green-700"}`}
                >
                  Prev
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(p => p + 1)}
                  className={`px-3 py-1 rounded ${currentPage === totalPages ? "bg-gray-300 cursor-not-allowed" : "bg-green-600 text-white hover:bg-green-700"}`}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-96 p-4 shadow-lg">
            <h3 className="text-lg text-white font-semibold w-full bg-green-700 h-8 mb-4 text-center flex items-center justify-center rounded">
              {editMode ? "Edit Vendor User" : "Add Vendor User"}
            </h3>
            <div className="p-2 space-y-3">
              <div>
                <label className="block mb-1 text-xs text-gray-500">Full Name</label>
                <input className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100" placeholder="FullName" value={formData.FullName} onChange={(e) => setFormData({ ...formData, FullName: e.target.value })} />
              </div>
              <div>
                <label className="block mb-1 text-xs text-gray-500">Mobile Number</label>
                <input className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100" placeholder="MobileNumber" value={formData.MobileNumber} onChange={(e) => setFormData({ ...formData, MobileNumber: e.target.value })} />
              </div>
              <div>
                <label className="block mb-1 text-xs text-gray-500">Email ID</label>
                <input className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100" placeholder="EmailID" value={formData.EmailID} onChange={(e) => setFormData({ ...formData, EmailID: e.target.value })} />
              </div>
              {!editMode && (
                <div>
                  <label className="block mb-1 text-xs text-gray-500">Password</label>
                  <input type="password" className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100" placeholder="Password" value={formData.Password} onChange={(e) => setFormData({ ...formData, Password: e.target.value })} />
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block mb-1 text-xs text-gray-500">User Type</label>
                  <select className="w-full border rounded px-2 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100" value={formData.UserTypeID} onChange={(e) => setFormData({ ...formData, UserTypeID: e.target.value, RoleID: "" })}>
                    <option value="">User Type</option>
                    {userTypes.map(t => <option key={t.UserTypeID} value={t.UserTypeID}>{t.UserType}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 text-xs text-gray-500">Role Type</label>
                  <select className="w-full border rounded px-2 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100" value={formData.RoleID} onChange={(e) => setFormData({ ...formData, RoleID: e.target.value })}>
                    <option value="">Role Type</option>
                    {getAvailableRoles().map(r => <option key={r.RoleID} value={r.RoleID}>{r.RoleName}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded transition" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded transition" onClick={handleSave}>Save</button>
            </div>
          </div>
        </div>
      )}

      {deleteUserTypeId && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-96 p-4 text-center shadow-lg">
            <h3 className="text-lg text-white bg-green-700 h-8 text-center font-semibold mb-4 flex items-center justify-center rounded">Confirm Delete</h3>
            <p className="mb-4 text-gray-800 dark:text-gray-100">Are you sure you want to delete this user?</p>
            <div className="flex justify-end gap-2">
              <button className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded" onClick={() => setDeleteUserTypeId(null)}>Cancel</button>
              <button className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded" onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {popupMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded shadow z-50">
          {popupMessage}
        </div>
      )}
    </div>
  );
};

export default VendorUsers;