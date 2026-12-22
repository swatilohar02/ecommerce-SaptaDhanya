import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet, httpPost, httpPut } from "../../services/http.service";

interface VendorFormProps {
  mode: "ADD" | "EDIT";
}

const VendorForm: React.FC<VendorFormProps> = ({ mode }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<any>({});
  const isEditMode = mode === "EDIT";
  const userId = JSON.parse(localStorage.getItem("user") || "{}")?.userId;
  const storeId = Number(localStorage.getItem("storeId"));
  const formatMySQLDate = () => {
    const date = new Date();
    const pad = (num: number) => num.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  };

  const [vendorData, setVendorData] = useState({
    VendorInfoID: 0,
    StoreID: storeId,
    VendorName: "",
    Address: "",
    VendorTypeID: 0,
    MobileNumber: "",
    EmailID: "",
    ContactName: "",
    GSTNumber: "",
    BankAccountNumber: "",
    AccountHolderName: "",
    BankName: "",
    IFSCcode: "",
    IsProductSeller: 0,
    CreatedBy: userId,
    UpdatedBy: userId,
    IsDeleted: 0,
    CreatedDate: "",
  });

  const [userData, setUserData] = useState({
    UserID: 0,
    MobileNumber: "",
    FullName: "",
    Email: "",
    Password: "sculptortech",
  });

  const ErrorMsg = ({ field }: { field: string }) =>
    errors[field] ? (
      <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
        <span>⚠️</span> {errors[field]}
      </p>
    ) : null;

  const validateStep = (currentStep: number) => {
    let newErrors: any = {};
    const mobileRegex = /^[0-9]{10}$/;

    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*?&]{8,}$/;

    if (currentStep === 1) {
      if (!vendorData.VendorName.trim()) newErrors.VendorName = "Required";
      if (vendorData.VendorTypeID === 0) newErrors.VendorTypeID = "Required";
      if (!vendorData.MobileNumber.trim()) {
        newErrors.MobileNumber = "Required";
      } else if (!mobileRegex.test(vendorData.MobileNumber)) {
        newErrors.MobileNumber = "Must be 10 digits";
      }
      if (!vendorData.EmailID.trim()) newErrors.EmailID = "Required";
      if (!vendorData.ContactName.trim()) newErrors.ContactName = "Required";
      if (!vendorData.Address.trim()) newErrors.Address = "Required";
    }
    if (currentStep === 2) {
      if (!vendorData.GSTNumber.trim()) newErrors.GSTNumber = "Required";
      if (vendorData.IsProductSeller === 0) newErrors.IsProductSeller = "Required";
    }
    if (currentStep === 3) {
      if (!vendorData.BankAccountNumber) newErrors.BankAccountNumber = "Required";
      if (!vendorData.IFSCcode.trim()) newErrors.IFSCcode = "Required";
      if (!vendorData.BankName.trim()) newErrors.BankName = "Required";
      if (!vendorData.AccountHolderName.trim()) newErrors.AccountHolderName = "Required";
    }
    if (currentStep === 4) {
      if (!userData.FullName.trim()) newErrors.FullName = "Required";
      if (!userData.MobileNumber.trim()) {
        newErrors.MobileNumber = "Required";
      } else if (!mobileRegex.test(userData.MobileNumber)) {
        newErrors.MobileNumber = "Must be 10 digits";
      }
      if (!userData.Email.trim()) newErrors.Email = "Required";
      if (!userData.Password.trim()) {
        newErrors.Password = "Required";
      } else if (!passwordRegex.test(userData.Password)) {
        newErrors.Password = "Password must be 8+ characters with letters & numbers";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  useEffect(() => {
    const initializeData = async () => {
      if (isEditMode && id) {
        try {
          const res = await httpGet(`/vendorInfo/${id}`);
          if (res?.data?.data) {
            const data = Array.isArray(res.data.data) ? res.data.data[0] : res.data.data;
            setVendorData(data);
          }
        } catch (err) {
          console.error("Fetch Vendor Error:", err);
        }
      }
    };
    initializeData();
  }, [id, isEditMode]);

  const handleFinalSequence = async () => {
    setLoading(true);
    try {
      const now = formatMySQLDate();
      const [rolesRes, typeRes] = await Promise.all([
        httpGet("/role"),
        httpGet("/userType")
      ]);
      // Extract Vendor RoleID
      const roles = rolesRes?.data?.data || [];
      const vendorRole = roles.find((r: any) => r.RoleName.trim() === "Vendor");
      const roleId = vendorRole?.RoleID;

      // Extract Vendor UserTypeID
      const types = typeRes?.data?.data || [];
      const vendorType = types.find((t: any) => t.UserType.trim() === "Vendor");
      const userTypeId = vendorType?.UserTypeID;

      if (!roleId || !userTypeId) {
        throw new Error("Vendor Role or UserType not found");
      }
      const vendorPayload = {
        StoreID: Number(vendorData.StoreID),
        VendorName: vendorData.VendorName,
        Address: vendorData.Address,
        VendorTypeID: Number(vendorData.VendorTypeID),
        MobileNumber: String(vendorData.MobileNumber),
        EmailID: vendorData.EmailID || "testvendor@gmail.com",
        ContactName: vendorData.ContactName,
        GSTNumber: vendorData.GSTNumber,
        BankAccountNumber: Number(vendorData.BankAccountNumber),
        AccountHolderName: vendorData.AccountHolderName,
        BankName: vendorData.BankName,
        IFSCcode: vendorData.IFSCcode,
        IsProductSeller: Number(vendorData.IsProductSeller),
        CreatedBy: userId,
        CreatedDate: now,
        UpdatedBy: userId,
        UpdatedDate: now,
        IsDeleted: 0,
      };
      const vendorRes = await httpPost("/vendorInfo", vendorPayload);
      const newVendorId = vendorRes?.data?.insertId || vendorRes?.data?.data?.insertId || vendorRes?.data?.data?.VendorInfoID || 25;
      if (!newVendorId) throw new Error("Vendor ID Missing");
      const userPayload = {
        UserTypeID: userTypeId,
        StoreID: Number(vendorData.StoreID),
        FullName: userData.FullName,
        MobileNumber: Number(userData.MobileNumber),
        EmailID: userData.Email || "vendoruser@gmail.com",
        Password: userData.Password,
        IsDeleted: 0,
        CreatedBy: userId,
        CreatedDate: now,
        UpdatedBy: userId,
        UpdatedDate: now,
        VendorInfoID: newVendorId,
        FCMToken: "",
        DeliveryPartnerID: 0,
      };
      const userRes = await httpPost("/user", userPayload);
      const newUserId = userRes?.data?.insertId || userRes?.data?.data?.insertId || userRes?.data?.data?.UserID || 419;
      if (!newUserId) throw new Error("User ID Missing");
      const rolePayload = {
        UserId: newUserId,
        RoleId: String(roleId),
        CreatedBy: userId,
        UpdatedBy: userId,
        IsDeleted: 0,
        IsPrimary: 1,
      };
      await httpPost("/user/createuserrole", rolePayload);
      navigate("/vendormanagement");
    } catch (err) {
      console.error(err);
      alert("Registration sequence failed. Check console for date/URL format.");
    } finally {
      setLoading(false);
    }
  };

  const handleEditSequence = async () => {
    setLoading(true);
    try {
      const now = formatMySQLDate();
      const vendorPayload = {
        ...vendorData,
        StoreID: Number(vendorData.StoreID),
        VendorTypeID: Number(vendorData.VendorTypeID),
        BankAccountNumber: Number(vendorData.BankAccountNumber),
        IsProductSeller: Number(vendorData.IsProductSeller),
        UpdatedBy: userId,
        UpdatedDate: now,
      };
      await httpPut("/vendorInfo", vendorPayload);
      navigate("/vendormanagement");
    } catch (err) {
      alert("Update failed.");
    } finally {
      setLoading(false);
    }
  };

  const stepperSteps = [
    { id: 1, label: "Basic", icon: "📋" },
    { id: 2, label: "Business", icon: "🏢" },
    { id: 3, label: "Bank", icon: "🏦" },
    ...(isEditMode ? [] : [{ id: 4, label: "User", icon: "👤" }]),
  ];

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <main className="grow bg-gray-50 pb-10">
          <div className="sticky top-0 z-30">
            <div className="flex justify-left bg-gradient-to-r from-green-600 to-green-800 px-4 md:px-6 py-4 shadow-lg">
              <button onClick={() => navigate(-1)} className="mr-4 text-white hover:bg-white/20 rounded-full w-8 h-8 flex items-center justify-center transition">←</button>
              <h1 className="text-lg md:text-2xl text-white font-bold tracking-wide">
                {isEditMode ? "Update Vendor Details" : "Add New Vendor"}
              </h1>
            </div>
          </div>

          <div className="flex items-center justify-center px-2 md:px-6 py-8 bg-white border-b shadow-sm overflow-x-auto">
            {stepperSteps.map((s, i) => (
              <div key={s.id} className="flex items-center">
                <div className="flex flex-col items-center min-w-[60px]">
                  <div
                    onClick={() => { if (s.id < step || isEditMode) { setStep(s.id); setErrors({}); } }}
                    className={`w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full cursor-pointer transition-all duration-300 shadow-md ${step >= s.id ? "bg-gradient-to-r from-green-500 to-green-700 text-white scale-110" : "bg-gray-200 text-gray-500"}`}
                  >
                    <span className="text-lg md:text-xl">{step > s.id ? "✓" : s.icon}</span>
                  </div>
                  <span className={`mt-2 text-[10px] md:text-xs font-bold uppercase tracking-tighter ${step >= s.id ? "text-green-700" : "text-gray-400"}`}>{s.label}</span>
                </div>
                {i < stepperSteps.length - 1 && (
                  <div className={`mx-1 md:mx-4 w-6 md:w-20 h-1 rounded-full ${step >= s.id + 1 ? "bg-green-600" : "bg-gray-200"}`} />
                )}
              </div>
            ))}
          </div>

          <div className="px-4 md:px-6 py-8 max-w-5xl mx-auto">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-xl p-4 md:p-8 space-y-8 animate-fadeIn">
              {step === 1 && (
                <div className="space-y-6">
                  <h2 className="text-xl md:text-2xl font-bold text-gray-800 border-l-4 border-green-600 pl-4">Basic Information</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Vendor Name *</label>
                      <input className={`w-full h-12 px-4 rounded-xl border-2 ${errors.VendorName ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none`}
                        placeholder="Enter business name" value={vendorData.VendorName} onChange={(e) => setVendorData({ ...vendorData, VendorName: e.target.value })} />
                      <ErrorMsg field="VendorName" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Vendor Type *</label>
                      <select className={`w-full h-12 px-4 rounded-xl border-2 ${errors.VendorTypeID ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none bg-white`}
                        value={vendorData.VendorTypeID} onChange={(e) => setVendorData({ ...vendorData, VendorTypeID: Number(e.target.value) })}>
                        <option value={0}>Select Type</option>
                        <option value={1}>Manufacturers</option>
                        <option value={2}>Wholesalers</option>
                        <option value={3}>Seller</option>
                        <option value={4}>Sales Service</option>
                        <option value={5}>Account Service</option>
                      </select>
                      <ErrorMsg field="VendorTypeID" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Mobile Number *</label>
                      <input
                        className={`w-full h-12 px-4 rounded-xl border-2 ${errors.MobileNumber ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none`}
                        placeholder="10-digit number"
                        type="tel"
                        value={vendorData.MobileNumber}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "");
                          if (val.length <= 10) setVendorData({ ...vendorData, MobileNumber: val });
                        }}
                      />
                      <ErrorMsg field="MobileNumber" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Email Address</label>
                      <input className={`w-full h-12 px-4 rounded-xl border-2 ${errors.EmailID ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none`}
                        placeholder="email@example.com" value={vendorData.EmailID} onChange={(e) => setVendorData({ ...vendorData, EmailID: e.target.value })} />
                      <ErrorMsg field="EmailID" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Contact Person Name</label>
                      <input className={`w-full h-12 px-4 rounded-xl border-2 ${errors.ContactName ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none`}
                        placeholder="Manager/Owner Name" value={vendorData.ContactName} onChange={(e) => setVendorData({ ...vendorData, ContactName: e.target.value })} />
                      <ErrorMsg field="ContactName" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Full Address</label>
                      <input className={`w-full h-12 px-4 rounded-xl border-2 ${errors.Address ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none`}
                        placeholder="Enter building, street, city..." value={vendorData.Address} onChange={(e) => setVendorData({ ...vendorData, Address: e.target.value })} />
                      <ErrorMsg field="Address" />
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <h2 className="text-xl md:text-2xl font-bold text-gray-800 border-l-4 border-green-600 pl-4">Business Details</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">GST Number *</label>
                      <input className={`w-full h-12 px-4 rounded-xl border-2 ${errors.GSTNumber ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none uppercase`} placeholder="Enter GSTIN" value={vendorData.GSTNumber} onChange={(e) => setVendorData({ ...vendorData, GSTNumber: e.target.value })} />
                      <ErrorMsg field="GSTNumber" />
                    </div>
                    <div className="flex items-center pt-4">
                      <label className="flex items-center gap-4 cursor-pointer p-4 bg-gray-50 rounded-2xl w-full border border-gray-100">
                        <span className="text-sm font-bold text-gray-700 flex-1">Is Product Seller?</span>
                        <div onClick={() => setVendorData({ ...vendorData, IsProductSeller: vendorData.IsProductSeller === 1 ? 0 : 1 })} className={`w-12 h-6 rounded-full transition-colors relative ${vendorData.IsProductSeller === 1 ? "bg-green-600" : "bg-gray-300"}`}>
                          <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${errors.IsProductSeller ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none ${vendorData.IsProductSeller === 1 ? "translate-x-7" : "translate-x-1"}`} />
                        </div>
                      </label>
                      <ErrorMsg field="IsProductSeller" />
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <h2 className="text-xl md:text-2xl font-bold text-gray-800 border-l-4 border-green-600 pl-4">Banking Information</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Bank Account Number *</label>
                      <input className={`w-full h-12 px-4 rounded-xl border-2 ${errors.BankAccountNumber ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none`}
                        placeholder="Account Number" value={vendorData.BankAccountNumber} onChange={(e) => setVendorData({ ...vendorData, BankAccountNumber: e.target.value })} />
                      <ErrorMsg field="BankAccountNumber" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">IFSC Code *</label>
                      <input className={`w-full h-12 px-4 rounded-xl border-2 ${errors.IFSCcode ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none uppercase`}
                        placeholder="SBIN0001234" value={vendorData.IFSCcode} onChange={(e) => setVendorData({ ...vendorData, IFSCcode: e.target.value })} />
                      <ErrorMsg field="IFSCcode" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Bank Name</label>
                      <input className={`w-full h-12 px-4 rounded-xl border-2 ${errors.BankName ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none`}
                        placeholder="e.g. SBI" value={vendorData.BankName} onChange={(e) => setVendorData({ ...vendorData, BankName: e.target.value })} />
                      <ErrorMsg field="BankName" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Account Holder Name</label>
                      <input className={`w-full h-12 px-4 rounded-xl border-2 ${errors.AccountHolderName ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none uppercase`}
                        placeholder="As per passbook" value={vendorData.AccountHolderName} onChange={(e) => setVendorData({ ...vendorData, AccountHolderName: e.target.value })} />
                      <ErrorMsg field="AccountHolderName" />
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-6">
                  <h2 className="text-xl md:text-2xl font-bold text-gray-800 border-l-4 border-green-600 pl-4">Assign Admin Credentials</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Full Name *</label>
                      <input className={`w-full h-12 px-4 rounded-xl border-2 ${errors.FullName ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none`}
                        placeholder="Enter User Full Name" value={userData.FullName} onChange={(e) => setUserData({ ...userData, FullName: e.target.value })} />
                      <ErrorMsg field="FullName" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">User Mobile *</label>
                      <input
                        className={`w-full h-12 px-4 rounded-xl border-2 ${errors.MobileNumber ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none`}
                        placeholder="User login mobile"
                        type="tel"
                        value={userData.MobileNumber}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "");
                          if (val.length <= 10) setUserData({ ...userData, MobileNumber: val });
                        }}
                      />
                      <ErrorMsg field="MobileNumber" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Login Email</label>
                      <input className={`w-full h-12 px-4 rounded-xl border-2 ${errors.Email ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none`}
                        placeholder="Email for login" value={userData.Email} onChange={(e) => setUserData({ ...userData, Email: e.target.value })} />
                      <ErrorMsg field="Email" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Password *</label>
                      <input type="password" className={`w-full h-12 px-4 rounded-xl border-2 ${errors.Password ? "border-red-500" : "border-gray-100"} focus:border-green-500 outline-none`}
                        placeholder="Min. 8 chars (Letter + Number)" value={userData.Password} onChange={(e) => setUserData({ ...userData, Password: e.target.value })} />
                      <ErrorMsg field="Password" />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col md:flex-row justify-between gap-4 pt-8 border-t">
                <button onClick={() => { setStep((prev) => prev - 1); setErrors({}); }} disabled={step === 1} className="w-full md:w-auto px-10 py-3 rounded-xl border-2 border-gray-200 font-bold text-gray-500 hover:bg-gray-50 disabled:opacity-0 transition-all">← Back</button>
                <button
                  onClick={() => {
                    if (validateStep(step)) {
                      if (step === 1) setStep(2);
                      else if (step === 2) setStep(3);
                      else if (step === 3) {
                        isEditMode ? handleEditSequence() : setStep(4);
                      }
                      else if (step === 4) handleFinalSequence();
                    }
                  }}
                  disabled={loading}
                  className={`w-full md:w-auto px-10 py-3 rounded-xl text-white font-bold transition-all shadow-lg ${loading ? "bg-gray-400" : "bg-gradient-to-r from-green-600 to-green-700 hover:scale-105 active:scale-95"}`}
                >
                  {loading ? "Processing..." : (step === 4 || (isEditMode && step === 3)) ? "Finish" : "Next Step →"}
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default VendorForm;