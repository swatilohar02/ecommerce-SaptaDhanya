
// ui change
import React, { useEffect, useState, ChangeEvent } from "react";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet, httpPost, httpDelete, httpPut } from "../../services/http.service";

/* ================= TYPES ================= */
interface User {
  id: number;
  fullName: string;
  email: string;
  role: string;
  mobile?: string;
}



/* ================= ROLE MAP ================= */
// const USER_TYPE_MAP: Record<string, number> = {
//   Admin: 1,
//   User: 2,
//   "Company User": 3,
//   Customers: 4,
//   "Store User": 5,
//   Vendor: 6,
//   "Delivery User": 7,
// };

// const USER_TYPE_ID_MAP: Record<number, string> = {
//   1: "Admin",
//   2: "User",
//   3: "Company User",
//   4: "Customers",
//   5: "Store User",
//   6: "Vendor",
//   7: "Delivery User",
// };

/* ================= COMPONENT ================= */
const UserManagement: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [search, setSearch] = useState<string>("");
  const loggedInUserId = JSON.parse(localStorage.getItem("user") || "{}")?.userId;
  const [showModal, setShowModal] = useState<boolean>(false);
  const [isEdit, setIsEdit] = useState<boolean>(false);
  const [editUserId, setEditUserId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [popupMessage, setPopupMessage] = useState("");

  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  // const [role, setRole] = useState<string>("User");
  const [mobile, setMobile] = useState<string>("");
  const [password, setPassword] = useState<string>("");

  const [userTypes, setUserTypes] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [role, setRole] = useState<number | "">("");
  const [stores, setStores] = useState<any[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [selectedStore, setSelectedStore] = useState<string>("");

  const [currentPage, setCurrentPage] = useState<number>(1);
  const ITEMS_PER_PAGE = 10;

  const showPopup = (msg: string) => {
    setPopupMessage(msg);
    setTimeout(() => setPopupMessage(""), 2500);
  };

  /* ================= FETCH USERS ================= */
  const fetchUsers = async (): Promise<void> => {
    try {
      setLoading(true);
      const res = await httpGet("/user/getusers", { timeout: 5000 });
      const list = res.data?.data || res.data?.users || (Array.isArray(res.data) ? res.data : []);

      const mapped: User[] = list.map((u: any) => {
  const matchedType = userTypes.find(
    (ut) => ut.UserTypeID === u.UserTypeID
  );

  return {
    id: u.UserID,
    fullName: u.FullName,
    email: u.EmailID,
    role: matchedType?.UserType || "",  
    mobile: u.MobileNumber || "",
  };
});

      setUsers(mapped);
      setFilteredUsers(mapped);
    } catch (err) {
      console.error("Fetch users failed", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUserTypes = async () => {
    try {
      const res = await httpGet("/userType");
      setUserTypes(res.data?.data || []);
    } catch (err) {
      console.error("UserType fetch error", err);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchUserTypes();
  }, []);

  useEffect(() => {
  if (userTypes.length > 0) {
    fetchUsers();  
  }
}, [userTypes]);
  /* ================= SEARCH ================= */
  useEffect(() => {
    const v = search.toLowerCase();
    const filtered = users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(v) ||
        u.email.toLowerCase().includes(v) ||
        (u.role || "").toLowerCase().includes(v)
    );
    setFilteredUsers(filtered);
    setCurrentPage(1);
  }, [search, users]);

  useEffect(() => {
    const selectedUserType = userTypes.find(
      (ut) => ut.UserTypeID === role
    )?.UserType;
    if (!role) return;

    const fetchDynamicData = async () => {
      try {
        // COMPANY USER
        if (selectedUserType === "Company User") {
          const rolesRes = await httpGet(
            "/role/getrolebyrolegroupname/Company%20User"
          );

          setRoles(rolesRes.data?.data || []);
          setStores([]);
        }

        // STORE USER
        else if (selectedUserType === "Store User") {
          const storesRes = await httpGet("/stores");
          setStores(storesRes.data?.data || []);

          const rolesRes = await httpGet(
            "/role/getrolebyrolegroupname/Store%20User"
          );
          setRoles(rolesRes.data?.data || []);
        }

        // VENDOR
        else if (selectedUserType === "Vendor") {
          const storesRes = await httpGet("/stores");
          setStores(storesRes.data?.data || []);

          // Only one role
          setRoles([{ RoleID: 6, RoleName: "Vendor" }]);
        }

        // DELIVERY USER
        else if (selectedUserType === "Delivery User") {
          setStores([]);
          setRoles([{ RoleID: 7, RoleName: "Delivery User" }]);
        }

        // DEFAULT
        else {
          setRoles([]);
          setStores([]);
        }

        setSelectedRole("");
        setSelectedStore("");

      } catch (err) {
        console.error("Dynamic fetch error", err);
      }
    };

    fetchDynamicData();
  }, [role]);

  /* ================= PAGINATION ================= */
  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  /* ================= SAVE USER ================= */
  const selectedUserType = userTypes.find(
    (ut) => ut.UserTypeID === role
  )?.UserType;
  const handleSaveUser = async (): Promise<void> => {
    try {
      if (!fullName || !email || !role || !mobile) {
        alert("Please fill all required fields");
        return;
      }
      setSaving(true);

      // const roleKey = Object.keys(USER_TYPE_MAP).find(
      //   (k) => k.toLowerCase() === role.toLowerCase()
      // );

      const payload: any = {
        FullName: fullName.trim(),
        UserName: mobile.trim(),
        EmailID: email.trim(),
        MobileNumber: mobile.trim(),
        UserTypeID: role,
      };

      if (editUserId) {
        await httpPut(`/user`, {
          UserID: editUserId,
          FullName: fullName.trim(),
          UserName: mobile.trim(),
          EmailID: email.trim(),
          MobileNumber: mobile.trim(),
          UserTypeID: role,
          UpdatedBy: loggedInUserId,
        });

        showPopup("User updated successfully");
      } else {
        // ✅ CREATE USER
        payload.Password = password.trim();

        const res = await httpPost("/user", payload);
        const userId = res.data?.UserID || res.data?.data?.UserID;

        // CREATE ROLE
        if (selectedRole && userId) {
          await httpPost("/user/createuserrole", {
            UserId: userId,
            RoleId: Number(selectedRole), // ⚠️ convert to number
            CreatedBy: loggedInUserId,
            UpdatedBy: loggedInUserId,
            IsDeleted: 0,
            IsPrimary: 1,
          });
        }

        showPopup("User created successfully");
      }
      if (selectedStore) {
        payload.StoreID = Number(selectedStore);
      }
      await fetchUsers();
      closeModal();
    } catch (err: any) {
      alert(err.response?.data?.message || "Server error");
    } finally {
      setSaving(false);
    }
  };

  /* ================= DELETE USER ================= */
  const confirmDelete = async (): Promise<void> => {
    if (deleteId) {
      try {
        await httpDelete(`/user/${deleteId}`, { timeout: 5000 });
        showPopup("User deleted successfully");
        await fetchUsers();
      } catch (err) {
        console.error("DELETE ERROR", err);
      } finally {
        setDeleteId(null);
      }
    }
  };

  /* ================= MODAL HELPERS ================= */
  const handleEdit = (user: User): void => {
    setIsEdit(true);
    setEditUserId(user.id);
    setFullName(user.fullName);
    setEmail(user.email);
    setMobile(user.mobile ?? "");
    const matched = userTypes.find((ut) => ut.UserType === user.role);
    setRole(matched ? matched.UserTypeID : "");
    setShowModal(true);
  };

  const openAddModal = (): void => {
    setIsEdit(false);
    setEditUserId(null);
    setFullName("");
    setEmail("");
    setMobile("");
    setPassword("");
    setShowModal(true);
  };

  const closeModal = (): void => {
    setShowModal(false);
    setIsEdit(false);
    setEditUserId(null);
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-4 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">

            {/* HEADER SECTION */}
            <div className="sticky top-16 z-30 before:absolute before:inset-0 before:backdrop-blur-md before:bg-white/90 dark:before:bg-gray-900/90 before:-z-10">
              <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
                <h1 className="text-xl md:text-2xl text-white font-bold">User Management</h1>
                <input
                  type="text"
                  placeholder="🔍 Search user"
                  value={search}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
                  className="border rounded px-3 py-2 w-full sm:w-60 h-9 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 outline-none"
                />
              </div>
            </div>

            {/* TABLE CARD */}
            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5 mt-4">
              <div className="overflow-x-auto">
                <table className="table-auto w-full">
                  <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                    <tr>
                      <th className="p-3 text-center w-12">#</th>
                      <th className="p-2 text-left">Role</th>
                      <th className="p-2 text-left">Full Name</th>
                      <th className="p-2 text-left">Mobile</th>
                      <th className="p-2 text-left">Email</th>
                      <th className="p-2 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
                    {loading ? (
                      <tr><td colSpan={6} className="p-10 text-center text-gray-500">Loading...</td></tr>
                    ) : paginatedUsers.length === 0 ? (
                      <tr><td colSpan={6} className="p-10 text-center text-gray-500">No users found</td></tr>
                    ) : (
                      paginatedUsers.map((u, index) => (
                        <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                          <td className="p-2 text-center font-medium text-gray-600">
                            {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                          </td>
                          <td className="p-2 font-medium">{u.role}</td>
                          <td className="p-2 font-medium">{u.fullName}</td>
                          <td className="p-2">{u.mobile || "-"}</td>
                          <td className="p-2">{u.email}</td>
                          <td className="p-2 text-center">
                            <div className="flex justify-center gap-4">
                              <button
                                onClick={() => handleEdit(u)}
                                className="text-gray-500 hover:text-blue-600 transition transform hover:scale-125"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => setDeleteId(u.id)}
                                className="text-gray-500 hover:text-red-600 transition transform hover:scale-125"
                              >
                                🗑️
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

            {/* PAGINATION */}
            {totalPages > 1 && (
              <div className="flex justify-between items-center mt-4 px-2">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => p - 1)}
                    className={`px-3 py-1 rounded ${currentPage === 1 ? "bg-gray-300" : "bg-green-600 text-white"}`}
                  >
                    Prev
                  </button>
                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => p + 1)}
                    className={`px-3 py-1 rounded ${currentPage === totalPages ? "bg-gray-300" : "bg-green-600 text-white"}`}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* FLOATING ADD BUTTON */}
        <button
          onClick={openAddModal}
          className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
                     w-10 h-10 text-2xl font-bold rounded
                     shadow-lg flex items-center justify-center z-50 transition-transform active:scale-95"
        >
          +
        </button>
      </div>

      {/* ADD/EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md overflow-hidden shadow-2xl">
            <h3 className="text-lg text-white text-center bg-green-700 h-12 flex items-center justify-center font-semibold">
              {isEdit ? "Edit User" : "Add New User"}
            </h3>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
                <input
                  className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:ring-2 focus:ring-green-500 outline-none"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">User Type</label>
                  <select
                    className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:ring-2 focus:ring-green-500 outline-none"
                    value={role}
                    onChange={(e) => setRole(Number(e.target.value))}                  >
                    {userTypes.map((ut) => (
                      <option key={ut.UserTypeID} value={ut.UserTypeID}>
                        {ut.UserType}
                      </option>
                    ))}
                  </select>
                </div>
                {/* STORE DROPDOWN */}
                {(selectedUserType === "Store User" || selectedUserType === "Vendor") && (
                  <div>
                    <label className="block text-sm mb-1">Select Store</label>
                    <select
                      className="w-full border rounded px-3 py-2"
                      value={selectedStore}
                      onChange={(e) => setSelectedStore(e.target.value)}
                    >
                      <option value="">Select Store</option>
                      {stores.map((s: any) => (
                        <option key={s.StoreID} value={s.StoreID}>
                          {s.StoreName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {/* ROLE DROPDOWN */}
                {roles.length > 0 && (
                  <div>
                    <label className="block text-sm mb-1">Select Role</label>
                    <select
                      className="w-full border rounded px-3 py-2"
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value)}
                    >
                      <option value="">Select Role</option>
                      {roles.map((r: any) => (
                        <option key={r.RoleID} value={r.RoleID}>
                          {r.RoleName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mobile</label>
                  <input
                    className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:ring-2 focus:ring-green-500 outline-none"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="Mobile"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                <input
                  className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:ring-2 focus:ring-green-500 outline-none"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                />
              </div>
              {!isEdit && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password</label>
                  <input
                    type="password"
                    className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:ring-2 focus:ring-green-500 outline-none"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                  />
                </div>
              )}
              <div className="flex justify-end gap-3 mt-6">
                <button onClick={closeModal} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 transition">Cancel</button>
                <button onClick={handleSaveUser} disabled={saving} className="px-4 py-2 bg-green-700 text-white rounded hover:bg-green-800 transition">
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteId !== null && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1100]">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-96 p-4 overflow-hidden shadow-2xl">
            <h3 className="text-lg text-white bg-green-700 h-10 flex items-center justify-center font-semibold mb-4 -mx-4 -mt-4">
              Confirm Delete
            </h3>
            <p className="mb-6 text-center text-gray-700 dark:text-gray-300">
              Are you sure you want to delete this user?
            </p>
            <div className="flex justify-end gap-2">
              <button
                className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded transition"
                onClick={() => setDeleteId(null)}
              >
                Cancel
              </button>
              <button
                className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded transition"
                onClick={confirmDelete}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POPUP NOTIFICATION */}
      {popupMessage && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-green-600 text-white px-6 py-3 rounded-full shadow-2xl z-[2000] animate-bounce">
          {popupMessage}
        </div>
      )}
    </div>
  );
};

export default UserManagement;
