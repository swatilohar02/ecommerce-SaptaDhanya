
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet, httpPost, httpDelete, httpPut } from "../../services/http.service";


interface StoreUser {

  UserID: number;
  FullName: string;
  MobileNumber: string;
  EmailID: string;
  RoleName: string;
  RoleID: number;
}
interface UserType {
  UserTypeID: number;
  UserType: string;
}



const toMySQLDateTime = () => {
  const d = new Date();
  return d.toISOString().slice(0, 19).replace("T", " ");
};
const StoreUsers = () => {
  const { storeId } = useParams();
  const navigate = useNavigate();

  const [users, setUsers] = useState<StoreUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await httpGet(
        `/stores/getstoreuser/${storeId}/null`
      );
      setUsers(res?.data?.data || []);
    } finally {
      setLoading(false);
    }
  };
  const [mode, setMode] = useState<"ADD" | "EDIT">("ADD");
  const [selectedUser, setSelectedUser] = useState<StoreUser | null>(null);
  const userId = JSON.parse(localStorage.getItem("user") || "{}")?.userId;

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteUser, setDeleteUser] = useState<StoreUser | null>(null);
  const [changePassword, setChangePassword] = useState(false);
  const [userTypes, setUserTypes] = useState<UserType[]>([]);
  const [storeUserTypeId, setStoreUserTypeId] = useState<number | null>(null);
  // Success popup
  const [popupMessage, setPopupMessage] = useState("");

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };
  const [showAddModal, setShowAddModal] = useState(false);
  const [roles, setRoles] = useState<any[]>([]);

  const [form, setForm] = useState({
    FullName: "",
    MobileNumber: "",
    EmailID: "",
    Password: "",
    RoleId: "",
  });

  const fetchUserTypes = async () => {
    try {
      const res = await httpGet("/userType");
      const data = res?.data?.data || [];
      setUserTypes(data);

      // find Store User dynamically
      const storeUser = data.find(
        (u: UserType) =>
          u.UserType.toLowerCase().includes("store")
      );

      if (storeUser) {
        setStoreUserTypeId(storeUser.UserTypeID);
      }
    } catch (err) {
      console.error("Failed to fetch user types", err);
    }
  };

  const fetchRoles = async () => {
    const res = await httpGet("/role");
    const allRoles = res?.data?.data || [];

    //  only Store User roles (RoleGroupID === 3)
    const storeUserRoles = allRoles.filter(
      (r: any) => r.RoleGroupID === 3
    );

    setRoles(storeUserRoles);
  };

  useEffect(() => {
    fetchUsers();
    fetchRoles();
    fetchUserTypes();
  }, [storeId]);


  useEffect(() => {
    fetchUsers();
    fetchRoles();
  }, [storeId]);
  const validateForm = () => {
    const e: Record<string, string> = {};

    if (isEmpty(form.FullName)) e.FullName = "Full name is required";
    if (!/^\d{10}$/.test(form.MobileNumber))
      e.MobileNumber = "Enter valid 10 digit mobile number";
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.EmailID)
    )
      e.EmailID = "Enter valid email address";
    if (mode === "ADD" && form.Password.length < 6)
      e.Password = "Minimum 6 characters required";

    if (mode === "EDIT" && form.Password && form.Password.length < 6)
      e.Password = "Minimum 6 characters required";

    if (!form.RoleId) e.RoleId = "Role is required";

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleDeleteUser = async () => {
    if (!deleteUser) return;

    try {
      await httpDelete(`/user/${deleteUser.UserID}`);


      setUsers(prev =>
        prev.filter(u => u.UserID !== deleteUser.UserID)
      );

      setShowDeleteModal(false);

      setDeleteUser(null);
      showPopup("User deleted successfully");
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  const handleUpdateUser = async () => {
    if (!selectedUser || !validateForm()) return;

    try {
      await httpPut("/user", {
        UserTypeID: storeUserTypeId,
        UserID: selectedUser.UserID,

        FullName: form.FullName,
        MobileNumber: Number(form.MobileNumber),
        EmailID: form.EmailID,
        Password: form.Password,
        IsDeleted: 0,
        CreatedBy: userId,
        UpdatedBy: userId,
        CreatedDate: toMySQLDateTime(),
        UpdatedDate: toMySQLDateTime(),
        VendorInfoID: null,
        FCMToken: "",
        DeliveryPartnerID: 0,
      });

      // if (form.RoleId) {
      //   await httpPost("user/createuserrole", {
      //     UserId: selectedUser.UserID,
      //     RoleId: selectedUser.RoleID,
      //     CreatedBy: 1,
      //     UpdatedBy: 1,
      //     IsDeleted: 0,
      //     IsPrimary: 1,

      //   });
      // }

      setShowAddModal(false);
      showPopup("User updated successfully");
      fetchUsers();
    } catch (err) {
      console.error(err);
    }
  };


  const handleCreateUser = async () => {
    if (!validateForm()) return;
    if (!storeUserTypeId) return; // safety

    try {
      const userRes = await httpPost("/user", {
        UserTypeID: storeUserTypeId,
        StoreID: Number(storeId),
        FullName: form.FullName,
        MobileNumber: Number(form.MobileNumber),
        EmailID: form.EmailID,
        Password: form.Password,
        IsDeleted: 0,
        CreatedBy: userId,
        UpdatedBy: userId,
        CreatedDate: toMySQLDateTime(),
        UpdatedDate: toMySQLDateTime(),
        VendorInfoID: null,
        FCMToken: "",
        DeliveryPartnerID: 0,
      });

      // const userId = userRes.data.id.UserID;

      await httpPost("/user/createuserrole", {
        UserId: userId,
        RoleId: form.RoleId,
        CreatedBy: userId,
        UpdatedBy: userId,
        IsDeleted: 0,
        IsPrimary: 1,
      });

      setShowAddModal(false);
      showPopup("User created successfully ");
      setForm({
        FullName: "",
        MobileNumber: "",
        EmailID: "",
        Password: "",
        RoleId: "",
      });
      setErrors({});
      fetchUsers();
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [storeId]);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const isEmpty = (v: any) => !v || String(v).trim() === "";

  const validateField = (name: string, value: any) => {
    let error = "";

    switch (name) {
      case "FullName":
        if (isEmpty(value)) error = "Full name is required";
        else if (value.length < 3) error = "Minimum 3 characters required";
        break;

      case "MobileNumber":
        if (!/^\d{10}$/.test(value))
          error = "Enter valid 10 digit mobile number";
        break;

      case "EmailID":
        if (
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        )
          error = "Enter valid email address";
        break;

      case "Password":
        if (value.length < 6)
          error = "Minimum 6 characters required";
        break;

      case "RoleId":
        if (!value) error = "Role is required";
        break;
    }

    setErrors(prev => ({ ...prev, [name]: error }));
  };


  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900 p-6">
          <div className="flex flex-col sm:flex-row justify-center bg-green-700 sm:items-center gap-4 px-6 py-4  ">
            <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold ">
              Store Users
            </h1>
          </div>

          {/* TABLE */}
          <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5 mt-4 ">
            <div className="overflow-x-auto">
              <table className="w-full table-auto">
                <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr>
                    <th className="p-2">#</th>
                    <th className="p-2 text-left">Name</th>
                    <th className="p-2 text-left">Mobile</th>
                    <th className="p-2 text-left">Email</th>
                    <th className="p-2 text-left">Role</th>
                    <th className="p-2 text-center">Actions</th>
                  </tr>
                </thead>

                <tbody className="text-sm divide-y">
                  {loading ? (
                    <tr><td colSpan={5} className="text-center p-4">Loading...</td></tr>
                  ) : users.length === 0 ? (
                    <tr><td colSpan={5} className="text-center p-4">No users found</td></tr>
                  ) : (
                    users.map((u, i) => (
                      <tr key={u.UserID} className="border-t">
                        <td className="p-2 text-center">{i + 1}</td>
                        <td className="p-2">{u.FullName}</td>
                        <td className="p-2 text-left">{u.MobileNumber}</td>
                        <td className="p-2 ">{u.EmailID}</td>
                        <td className="p-2">{u.RoleName}</td>
                        <td className="p-2 whitespace-nowrap text-center">
                          <div className="flex justify-center gap-2">
                            <button
                              className="text-yellow-600 hover:scale-120"
                              title="Edit"
                              onClick={() => {
                                setMode("EDIT");
                                setSelectedUser(u);
                                setForm({
                                  FullName: u.FullName,
                                  MobileNumber: String(u.MobileNumber),
                                  EmailID: u.EmailID,
                                  Password: "", // optional reset
                                  RoleId: String(u.RoleID),
                                });
                                setErrors({});
                                setShowAddModal(true);
                              }}
                            >
                              ✏️
                            </button>

                            <button
                              className="text-red-600 hover:scale-110"
                              title="Delete"
                              onClick={() => {
                                setDeleteUser(u);
                                setShowDeleteModal(true);
                              }}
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

          {/* Floating Add Button */}
          <button
            onClick={() => {
              setMode("ADD");
              setSelectedUser(null);
              setForm({
                FullName: "",
                MobileNumber: "",
                EmailID: "",
                Password: "",
                RoleId: "",
              });
              setErrors({});
              setShowAddModal(true);
            }}
            className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
             w-10 h-10 text-2xl font-bold rounded
             shadow-lg flex items-center justify-center z-50"
          >
            +
          </button>

        </main>
        {/* Success Popup */}
        {popupMessage && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2
                  bg-green-500 text-white px-4 py-2
                  rounded shadow z-50">
            {popupMessage}
          </div>
        )}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-[500px] max-h-[90vh] rounded-2xl overflow-y-auto relative">

              {/* Close button - fixed at top right */}
              <button
                className="absolute right-2 top-2 text-xl text-white bg-red-500 hover:bg-red-600 rounded-full w-7 h-7 flex items-center justify-center z-10"
                onClick={() => setShowAddModal(false)}
              >
                ✕
              </button>

              {/* Header */}
              <h3 className="text-lg text-white text-center bg-green-700 py-3 font-semibold">
                {mode === "ADD" ? "Create User" : "Edit User"}
              </h3>

              {/* Form Content */}
              <div className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-600">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      placeholder="Full Name"
                      className="border p-2 w-full rounded text-sm"
                      value={form.FullName}
                      onChange={e => {
                        const v = e.target.value;
                        setForm({ ...form, FullName: v });
                        validateField("FullName", v);
                      }}
                    />
                    {errors.FullName && <p className="text-xs text-red-500">{errors.FullName}</p>}
                  </div>

                  {/* Mobile Number */}
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-600">
                      Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      placeholder="Mobile Number"
                      maxLength={10}
                      className="border p-2 w-full rounded text-sm"
                      value={form.MobileNumber}
                      onChange={e => {
                        const v = e.target.value;
                        setForm({ ...form, MobileNumber: v });
                        validateField("MobileNumber", v);
                      }}
                    />
                    {errors.MobileNumber && <p className="text-xs text-red-500">{errors.MobileNumber}</p>}
                  </div>

                  {/* Email ID */}
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-600">
                      Email ID <span className="text-red-500">*</span>
                    </label>
                    <input
                      placeholder="Email ID"
                      className="border p-2 w-full rounded text-sm"
                      value={form.EmailID}
                      onChange={e => {
                        const v = e.target.value;
                        setForm({ ...form, EmailID: v });
                        validateField("EmailID", v);
                      }}
                    />
                    {errors.EmailID && <p className="text-xs text-red-500">{errors.EmailID}</p>}
                  </div>

                  {/* Password */}
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-600">
                      Password <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="password"
                      placeholder="Password"
                      className="border p-2 w-full rounded text-sm"
                      value={form.Password}
                      onChange={e => {
                        const v = e.target.value;
                        setForm({ ...form, Password: v });
                        validateField("Password", v);
                      }}
                    />
                    {errors.Password && <p className="text-xs text-red-500">{errors.Password}</p>}
                  </div>

                  {/* User Type */}
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-600">
                      User Type <span className="text-red-500">*</span>
                    </label>
                    <input
                      value="Store User"
                      disabled
                      className="border p-2 w-full rounded text-sm bg-gray-100"
                    />
                  </div>

                  {/* Role */}
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-600">
                      Role <span className="text-red-500">*</span>
                    </label>
                    <select
                      className={`border p-2 w-full rounded text-sm ${mode === "EDIT" ? "bg-gray-100 cursor-not-allowed" : ""
                        }`}
                      value={form.RoleId}
                      disabled={mode === "EDIT"}
                      onChange={e => {
                        const v = e.target.value;
                        setForm({ ...form, RoleId: v });
                        validateField("RoleId", v);
                      }}
                    >
                      <option value="">Select Role</option>
                      {roles.map(r => (
                        <option key={r.RoleID} value={r.RoleID}>
                          {r.RoleName}
                        </option>
                      ))}
                    </select>

                    {errors.RoleId && mode !== "EDIT" && (
                      <p className="text-xs text-red-500">{errors.RoleId}</p>
                    )}
                    {mode === "EDIT" && (
                      <p className="text-xs text-gray-500 mt-1">
                        Role can't be changed once assigned
                      </p>
                    )}
                  </div>
                </div>

                {/* Submit Button */}
                <div className="flex justify-center mt-6">
                  <button
                    onClick={mode === "ADD" ? handleCreateUser : handleUpdateUser}
                    disabled={Object.values(errors).some(Boolean)}
                    className={`px-6 py-2 rounded text-white ${Object.values(errors).some(Boolean)
                        ? "bg-gray-400 cursor-not-allowed"
                        : "bg-green-700 hover:bg-green-800"
                      }`}
                  >
                    {mode === "ADD" ? "Add User" : "Update User"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {showDeleteModal && deleteUser && (
          <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000] p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-96 overflow-hidden relative">

              {/* Close button for delete modal */}
              <button
                className="absolute right-2 top-2 text-xl text-white bg-red-500 hover:bg-red-600 rounded-full w-7 h-7 flex items-center justify-center z-10"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteUser(null);
                }}
              >
                ✕
              </button>

              <h3 className="text-lg text-white text-center bg-green-700 py-3 font-semibold">
                Delete User
              </h3>
              <div className="p-4">
                <p className="mb-5 ml-2 text-sm">
                  Are you sure you want to delete {deleteUser.FullName}?
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setShowDeleteModal(false);
                      setDeleteUser(null);
                    }}
                    className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteUser}
                    className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StoreUsers;