import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet } from "../../services/http.service";
import { getLoggedInUser } from "../../services/http.service";

// DeliveryPartner interface
interface DeliveryPartner {
  DeliveryPartnerID?: number;
  PartnerName: string;
  ContactName: string;
  MobileNumber: string;
  EmailID?: string;
  Address: string;
  VendorTypeID: number;
  GSTNumber?: string;
  BankName?: string;
  BankAccountNumber?: number;
  AccountHolderName?: string;
  IFSCCode?: string;
  CreatedBy?: number;
  CreatedDate?: string;
  UpdatedBy?: number;
  UpdatedDate?: string;
  IsDeleted?: number;
  StoreID?: number;
}

// Delivery User interface
interface DeliveryUser {
  UserID?: number;
  FullName: string;
  MobileNumber: string;
  EmailID: string;
  UserType: string;
  Role: string;
  Password?: string;
  DeliveryPartnerID: number;
}

interface VendorType {
  VendorTypeID: number;
  VendorTypeName: string;
}

const loggedInUser = getLoggedInUser();

const DeliveryPartnerManagement = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const [selectedPartner, setSelectedPartner] = useState<DeliveryPartner | null>(location.state?.partner || null);
  const [vendorTypes, setVendorTypes] = useState<VendorType[]>([]);
  const [deliveryUsers, setDeliveryUsers] = useState<DeliveryUser[]>([]);
  const [popupMessage, setPopupMessage] = useState("");

  // Modal states
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<DeliveryUser | null>(null);
  const [userFormData, setUserFormData] = useState<Partial<DeliveryUser>>({
    FullName: "",
    MobileNumber: "",
    EmailID: "",
    UserType: "Delivery User",
    Role: "Delivery User",
    Password: "",
    DeliveryPartnerID: 0
  });

  /* ================= POPUP ================= */
  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2500);
  };

  /* ================= API HELPERS ================= */
  const apiGetVendorTypes = async () => {
    const res = await httpGet(`/vendorType`);
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  };

  // Mock data for delivery users until API is ready
  const mockDeliveryUsers: DeliveryUser[] = [
    {
      UserID: 1,
      FullName: "Testing",
      MobileNumber: "8888888881",
      EmailID: "test@gmail.com",
      UserType: "Delivery User",
      Role: "Delivery User",
      DeliveryPartnerID: 1
    },
    {
      UserID: 2,
      FullName: "abc",
      MobileNumber: "8988888888",
      EmailID: "abc@gmail.com",
      UserType: "Delivery User",
      Role: "Delivery User",
      DeliveryPartnerID: 1
    },
    {
      UserID: 3,
      FullName: "ttt",
      MobileNumber: "4444444444",
      EmailID: "ttt@gmail.com",
      UserType: "Delivery User",
      Role: "Delivery User",
      DeliveryPartnerID: 1
    }
  ];

  /* ================= FETCH DATA ================= */
  useEffect(() => {
    const fetchData = async () => {
      try {
        const types = await apiGetVendorTypes();
        setVendorTypes(types);
        setDeliveryUsers(mockDeliveryUsers);
      } catch (error) {
        console.error("Failed to fetch data", error);
      }
    };
    fetchData();
  }, []);

  const getVendorTypeName = (typeId: number) => {
    const vendorType = vendorTypes.find(vt => vt.VendorTypeID === typeId);
    return vendorType?.VendorTypeName || "N/A";
  };

  // Filter users for selected partner
  const filteredUsers = deliveryUsers.filter(
    user => user.DeliveryPartnerID === selectedPartner?.DeliveryPartnerID
  );

  /* ================= USER MODAL HANDLERS ================= */
  const handleUserInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setUserFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const openAddUserModal = () => {
    setEditingUser(null);
    setUserFormData({
      FullName: "",
      MobileNumber: "",
      EmailID: "",
      UserType: "Delivery User",
      Role: "Delivery User",
      Password: "",
      DeliveryPartnerID: selectedPartner?.DeliveryPartnerID || 0
    });
    setShowUserModal(true);
  };

  const openEditUserModal = (user: DeliveryUser) => {
    setEditingUser(user);
    setUserFormData({
      FullName: user.FullName,
      MobileNumber: user.MobileNumber,
      EmailID: user.EmailID,
      UserType: user.UserType,
      Role: user.Role,
      Password: "",
      DeliveryPartnerID: user.DeliveryPartnerID
    });
    setShowUserModal(true);
  };

  const handleUserSubmit = () => {
    if (editingUser) {
      const updatedUsers = deliveryUsers.map(u =>
        u.UserID === editingUser.UserID
          ? { ...u, ...userFormData, UserID: u.UserID }
          : u
      );
      setDeliveryUsers(updatedUsers);
      showPopup("Delivery user updated successfully");
    } else {
      const newUser: DeliveryUser = {
        ...userFormData as DeliveryUser,
        UserID: deliveryUsers.length + 1
      };
      setDeliveryUsers([...deliveryUsers, newUser]);
      showPopup("Delivery user created successfully");
    }
    setShowUserModal(false);
  };

  if (!selectedPartner) {
    return (
      <div className="flex h-screen overflow-hidden">
        <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <div className="flex flex-col flex-1 overflow-y-auto">
          <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
          <main className="grow bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
            <div className="text-center">
              <p className="text-gray-500 mb-4">No delivery partner selected</p>
              <button
                onClick={() => navigate("/delivery-partner")}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
              >
                Go back to Delivery Partners
              </button>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex h-screen overflow-hidden">
        <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <div className="flex flex-col flex-1 overflow-y-auto">
          <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

          <main className="grow bg-gray-50 dark:bg-gray-900">
            <div className="px-3 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">

              {/* HEADER */}
              <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-4 sm:px-6 py-4 mb-2">
                <h1 className="text-lg sm:text-xl md:text-2xl text-white dark:text-gray-100 font-bold">
                  Delivery Partner Management
                </h1>

                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    placeholder="Search users by name, email, phone..."
                    className="border rounded px-3 py-2 w-full sm:w-80 h-9 text-sm
                               dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
                               focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />

                  <button
                    onClick={() => navigate("/delivery-partner/add")}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 whitespace-nowrap"
                  >
                    <span className="text-lg">+</span> Add Delivery Partner
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="space-y-4 px-2">
                {/* Users Section */}
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-lg font-semibold text-gray-800 dark:text-white">Users</h2>
                    <button
                      onClick={openAddUserModal}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1"
                    >
                      <span className="text-lg">+</span> Create Delivery User
                    </button>
                  </div>

                  <div className="space-y-3">
                    {filteredUsers.length === 0 ? (
                      <p className="text-gray-500 text-sm">No users found</p>
                    ) : (
                      filteredUsers.map((user) => (
                        <div
                          key={user.UserID}
                          className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600"
                        >
                          <div>
                            <h3 className="font-medium text-gray-900 dark:text-white">
                              {user.FullName}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {user.EmailID}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-500">
                              {user.MobileNumber || "No Phone"}
                            </p>
                          </div>
                          <button
                            onClick={() => openEditUserModal(user)}
                            className="text-gray-500 hover:text-blue-600 p-2 rounded-full hover:bg-blue-50 transition"
                            title="Edit User"
                          >
                            ✏️
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                    {filteredUsers.length} Users
                  </div>
                </div>

                {/* Partner Details Section */}
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
                  <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Partner Details</h2>

                  {/* Contact Information */}
                  <div className="mb-4">
                    <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Contact Information</h3>
                    <div className="grid grid-cols-2 gap-3 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Partner Name</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedPartner.PartnerName}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Mobile Number</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedPartner.MobileNumber}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Email</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedPartner.EmailID || "N/A"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Contact Name</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedPartner.ContactName || "N/A"}</p>
                      </div>
                    </div>
                  </div>

                  {/* Address */}
                  <div className="mb-4">
                    <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Address</h3>
                    <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Business Address</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedPartner.Address}</p>
                    </div>
                  </div>

                  {/* Banking Information */}
                  <div>
                    <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Banking Information</h3>
                    <div className="grid grid-cols-2 gap-3 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">GST Number</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedPartner.GSTNumber || "N/A"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Bank Account</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {selectedPartner.BankAccountNumber ? selectedPartner.BankAccountNumber.toString() : "N/A"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Bank Name</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedPartner.BankName || "N/A"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">IFSC Code</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedPartner.IFSCCode || "N/A"}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* ================= CREATE/EDIT USER MODAL ================= */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000] p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-md rounded-lg overflow-hidden shadow-xl">

            {/* Modal Header */}
            <div className="bg-green-700 px-6 py-4">
              <h2 className="text-xl font-semibold text-white">
                {editingUser ? "Edit Delivery User" : "Create Delivery User"}
              </h2>
            </div>

            <div className="p-6">
              <div className="space-y-4">
                {/* Full Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="FullName"
                    value={userFormData.FullName}
                    onChange={handleUserInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="Enter full name"
                  />
                </div>

                {/* Mobile Number */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    name="MobileNumber"
                    value={userFormData.MobileNumber}
                    onChange={handleUserInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="Enter mobile number"
                  />
                </div>

                {/* Email ID */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Email ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    name="EmailID"
                    value={userFormData.EmailID}
                    onChange={handleUserInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="Enter email address"
                  />
                </div>

                {/* Password - Only show for new users */}
                {!editingUser && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Password <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="password"
                      name="Password"
                      value={userFormData.Password}
                      onChange={handleUserInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      placeholder="Enter password"
                    />
                  </div>
                )}

                {/* User Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    User Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="UserType"
                    value={userFormData.UserType}
                    onChange={handleUserInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="Delivery User">Delivery User</option>
                    <option value="Delivery Manager">Delivery Manager</option>
                  </select>
                </div>

                {/* Role */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Role <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="Role"
                    value={userFormData.Role}
                    onChange={handleUserInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="Delivery User">Delivery User</option>
                    <option value="Delivery Manager">Delivery Manager</option>
                  </select>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUserSubmit}
                  className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  {editingUser ? "Update User" : "Create User"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= SUCCESS POPUP ================= */}
      {popupMessage && (
        <div
          className="fixed bottom-5 left-1/2 -translate-x-1/2 
                     bg-green-500 text-white px-4 py-2 text-sm sm:text-base
                     rounded shadow z-[1000] whitespace-nowrap
                     focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          {popupMessage}
        </div>
      )}
    </>
  );
};

export default DeliveryPartnerManagement;