import { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { Eye, EyeOff, User, Phone, Mail, Lock } from "lucide-react";
import {
  httpGet,
  httpPost,
  httpPut,
} from "../../services/http.service";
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
  Password?: string;
  DeliveryPartnerID?: number;
  StoreID?: number;
  CreatedBy?: number;
  UpdatedBy?: number;
  CreatedDate?: string;
  UpdatedDate?: string;
  IsDeleted?: number;
  UserTypeID?: number;
  FCMToken?: string;
  VendorInfoID?: null;
}

interface UserRole {
  UserId: number;
  RoleId: string;
  IsPrimary: number;
  CreatedBy: number;
  UpdatedBy: number;
  IsDeleted: number;
}

interface VendorType {
  VendorTypeID: number;
  VendorTypeName: string;
}

type Mode = "ADD" | "EDIT";
type Step = 1 | 2 | 3 | 4;

const loggedInUser = getLoggedInUser();

// const USER_ID = loggedInUser?.UserID ?? loggedInUser?.userId ?? loggedInUser?.userID ?? 148;
// const STORE_ID = loggedInUser?.StoreID ?? loggedInUser?.storeId ?? loggedInUser?.storeID ?? 0;
const storeId = Number(localStorage.getItem("storeId"));
const userId = JSON.parse(localStorage.getItem("user") || "{}")?.userId;
const toMySQLDateTime = () => {
  const d = new Date();
  return d.toISOString().slice(0, 19).replace("T", " ");
};

const DeliveryPartnerForm = ({ mode }: { mode: Mode }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);

  const [vendorTypes, setVendorTypes] = useState<VendorType[]>([]);
  const [popupMessage, setPopupMessage] = useState("");

  const [stepErrors, setStepErrors] = useState<any>({});

  const [formData, setFormData] = useState<Partial<DeliveryPartner>>({
    PartnerName: "",
    Address: "",
    MobileNumber: "",
    EmailID: "",
    ContactName: "",
    VendorTypeID: 1,
    GSTNumber: "",
    BankName: "",
    BankAccountNumber: 0,
    AccountHolderName: "",
    IFSCCode: "",
    CreatedBy: userId,
    UpdatedBy: userId,
    IsDeleted: 0,
    StoreID: storeId,
  });

  // Assign User Modal State
  const [showAssignUserModal, setShowAssignUserModal] = useState(false);
  const [checkingMobile, setCheckingMobile] = useState(false);
  const [mobileExists, setMobileExists] = useState(false);
  const [existingUserData, setExistingUserData] = useState<any>(null);
  const [mobileError, setMobileError] = useState('');
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [savingUser, setSavingUser] = useState(false);

  // Use refs to track search state
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const abortControllerRef = useRef<AbortController | null>(null);
  const searchedNumberRef = useRef<string>('');
  const isSearchingRef = useRef<boolean>(false);

  const [userFormData, setUserFormData] = useState<Partial<DeliveryUser>>({
    FullName: "",
    MobileNumber: "",
    EmailID: "",
    Password: "",
    UserTypeID: 5, // Delivery User type
    StoreID: storeId,
    CreatedBy: userId,
    UpdatedBy: userId,
    IsDeleted: 0,
    FCMToken: "",
    VendorInfoID: null
  });
  const [userFormErrors, setUserFormErrors] = useState<any>({});

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 5000);
  };

  // Password validation functions
  const isPasswordStrong = (pw: string) => /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{6,}$/.test(pw);
  const isWeakPattern = (pw: string) => pw && (/^\d+$/.test(pw) || /^[a-zA-Z]+$/.test(pw));

  /* ================= API HELPERS ================= */
  const apiGetDeliveryPartner = async () => {
    const res = await httpGet(`/deliveryPartner/${id}`);
    return res?.data?.data;
  };

  const apiCreateDeliveryPartner = async (data: any) => {
    const res = await httpPost(`/deliveryPartner`, data);
    return res?.data;
  };

  const apiUpdateDeliveryPartner = async (data: any) => {
    return await httpPut(`/deliveryPartner`, data);
  };

  const apiGetVendorTypes = async () => {
    const res = await httpGet(`/vendorType`);
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  };

  // API to search user by mobile number
  const apiSearchUser = async (mobile: string, signal?: AbortSignal) => {
    try {
      const res = await httpGet(`/user/searchUser/${mobile}`, { signal });
      return res?.data;
    } catch (error: any) {
      if (error?.name === 'AbortError' || error?.code === 'ERR_CANCELED') {
        return null;
      }
      return null;
    }
  };

  // API to create user
  const apiCreateUser = async (data: any) => {
    const res = await httpPost(`/user`, data);
    return res?.data;
  };

  // COMMENTED OUT - PUT API for updating existing users (not needed now)
  // const apiUpdateUser = async (data: any) => {
  //   const res = await httpPut(`/user`, data);
  //   return res?.data;
  // };

  // API to create user role
  const apiCreateUserRole = async (data: any) => {
    const res = await httpPost(`/user/createuserrole`, data);
    return res?.data;
  };

  /* ================= LOAD DATA ================= */
  useEffect(() => {
    const loadData = async () => {
      const types = await apiGetVendorTypes();
      setVendorTypes(types);

      if (mode === "EDIT" && id) {
        const partner = await apiGetDeliveryPartner();
        if (partner) {
          setFormData({
            ...partner,
            PartnerName: String(partner.PartnerName ?? ""),
            ContactName: String(partner.ContactName ?? ""),
            MobileNumber: String(partner.MobileNumber ?? ""),
            EmailID: String(partner.EmailID ?? ""),
            Address: String(partner.Address ?? ""),
            GSTNumber: String(partner.GSTNumber ?? ""),
            BankName: String(partner.BankName ?? ""),
            AccountHolderName: String(partner.AccountHolderName ?? ""),
            IFSCCode: String(partner.IFSCCode ?? ""),
            BankAccountNumber: partner.BankAccountNumber || 0,
            VendorTypeID: partner.VendorTypeID || 1,
            StoreID: partner.StoreID || storeId
          });
        }
      }
    };
    loadData();
  }, [mode, id]);

  /* ================= MOBILE NUMBER CHECK ================= */
  const performSearch = useCallback(async (mobile: string) => {
    if (isSearchingRef.current) {
      return;
    }

    if (searchedNumberRef.current === mobile) {
      return;
    }

    isSearchingRef.current = true;
    setCheckingMobile(true);

    abortControllerRef.current = new AbortController();

    try {
      const response = await apiSearchUser(mobile, abortControllerRef.current?.signal);

      const exists = response?.success === 1 &&
        response?.data &&
        Array.isArray(response.data) &&
        response.data.length > 0;

      setMobileExists(exists);
      searchedNumberRef.current = mobile;

      if (exists) {
        // Show alert message but DO NOT pre-fill name/email
        setMobileError("This number belongs to another user type. Cannot create new user with this number.");
        setExistingUserData(response.data);
        // Do NOT set FullName and Email - keep them blank
        setUserFormData(prev => ({
          ...prev,
          FullName: "",  // Keep blank
          EmailID: "",   // Keep blank
          Password: ""
        }));
      } else {
        setMobileExists(false);
        setMobileError('');
        setExistingUserData(null);
        // For new numbers, keep fields blank (user will fill them)
        setUserFormData(prev => ({
          ...prev,
          FullName: "",
          EmailID: "",
          Password: ""
        }));
      }
    } catch (error) {
      setMobileExists(false);
      setMobileError('');
      setExistingUserData(null);
      setUserFormData(prev => ({
        ...prev,
        FullName: "",
        EmailID: "",
        Password: ""
      }));
    } finally {
      setCheckingMobile(false);
      isSearchingRef.current = false;
      abortControllerRef.current = null;
    }
  }, []);

  const checkMobileNumber = useCallback(() => {
    const mobile = userFormData.MobileNumber;

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = undefined;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    if (!mobile || mobile.length !== 10) {
      setMobileError('');
      setMobileExists(false);
      setExistingUserData(null);
      return;
    }

    searchTimeoutRef.current = setTimeout(() => {
      performSearch(mobile);
    }, 800);

  }, [userFormData.MobileNumber, performSearch]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  /* ================= VALIDATION ================= */
  const validateStep1 = () => {
    const e: any = {};

    if (!formData.PartnerName?.trim()) e.PartnerName = "Partner name is required";
    if (!formData.MobileNumber?.trim()) e.MobileNumber = "Mobile number is required";
    else if (formData.MobileNumber.length !== 10) e.MobileNumber = "Mobile number must be 10 digits";
    if (!formData.Address?.trim()) e.Address = "Address is required";

    setStepErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = () => {
    const e: any = {};
    setStepErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep3 = () => {
    const e: any = {};
    setStepErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep4 = () => {
    const e: any = {};
    setStepErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateUserForm = () => {
    const e: any = {};

    if (!userFormData.FullName?.trim()) e.FullName = "Full name is required";
    if (!userFormData.MobileNumber?.trim()) {
      e.MobileNumber = "Mobile number is required";
    } else if (userFormData.MobileNumber.length !== 10) {
      e.MobileNumber = "Mobile number must be 10 digits";
    }

    // Only validate password if number doesn't exist
    // If number exists, button is disabled anyway
    if (!mobileExists) {
      if (!userFormData.Password?.trim()) {
        e.Password = "Password is required";
      } else if (userFormData.Password.length < 6) {
        e.Password = "Password must be at least 6 characters";
      }
    }

    setUserFormErrors(e);
    return Object.keys(e).length === 0;
  };

  /* ================= FORM HANDLERS ================= */
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    if (name === "BankAccountNumber") {
      const numericValue = value.replace(/\D/g, '');
      setFormData(prev => ({
        ...prev,
        [name]: numericValue ? parseInt(numericValue, 10) : 0
      }));
    } else if (name === "MobileNumber") {
      const onlyNums = value.replace(/[^0-9]/g, '');
      if (onlyNums.length <= 10) {
        setFormData(prev => ({ ...prev, [name]: onlyNums }));
      }
    } else if (name === "PartnerName" || name === "ContactName") {
      setFormData(prev => ({ ...prev, [name]: value.replace(/[0-9]/g, '') }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleUserInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name === "MobileNumber") {
      const onlyNums = value.replace(/[^0-9]/g, '');
      if (onlyNums.length <= 10) {
        setUserFormData(prev => ({
          ...prev,
          [name]: onlyNums
        }));

        // Reset search state when number changes
        setMobileError('');
        setMobileExists(false);
        setExistingUserData(null);
        searchedNumberRef.current = '';

        // Keep fields blank - DO NOT pre-fill anything
        setUserFormData(prev => ({
          ...prev,
          FullName: "",
          EmailID: "",
          Password: ""
        }));

        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
          abortControllerRef.current = null;
        }

        if (searchTimeoutRef.current) {
          clearTimeout(searchTimeoutRef.current);
          searchTimeoutRef.current = undefined;
        }

        if (onlyNums.length === 10) {
          setTimeout(() => {
            performSearch(onlyNums);
          }, 100);
        }
      }
    } else if (name === "FullName") {
      setUserFormData(prev => ({
        ...prev,
        [name]: value.replace(/[0-9]/g, '')
      }));
    } else {
      setUserFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSaveClick = () => {
    setUserFormData({
      FullName: "",
      MobileNumber: "",
      EmailID: "",
      Password: "",
      UserTypeID: 5,
      StoreID: storeId,
      CreatedBy: userId,
      UpdatedBy: userId,
      IsDeleted: 0,
      FCMToken: "",
      VendorInfoID: null
    });
    setMobileExists(false);
    setMobileError('');
    setUserFormErrors({});
    setExistingUserData(null);
    searchedNumberRef.current = '';

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = undefined;
    }

    setShowAssignUserModal(true);
  };

  const handleAssignAndSave = async () => {
    if (!validateUserForm()) return;

    setSavingUser(true);
    try {
      // First save the delivery partner
      const partnerPayload = {
        ...formData,
        CreatedDate: toMySQLDateTime(),
        UpdatedDate: toMySQLDateTime(),
      };

      let partnerId: number;

      if (mode === "EDIT" && id) {
        await apiUpdateDeliveryPartner({
          ...partnerPayload,
          DeliveryPartnerID: Number(id)
        });
        partnerId = Number(id);
      } else {
        const res = await apiCreateDeliveryPartner(partnerPayload);
        partnerId = res?.DeliveryPartnerID || res?.data?.DeliveryPartnerID;
      }

      if (!partnerId) {
        throw new Error("Failed to create delivery partner");
      }

      // COMMENTED OUT - No update for existing users
      // Only create new users
      // if (mobileExists && existingUserData) {
      //   // This block is disabled - existing users cannot be created/assigned
      //   showPopup("Cannot assign existing user. Please use a new mobile number.");
      //   return;
      // } else {
      // CREATE new user (POST API)
      const userPayload = {
        FullName: userFormData.FullName,
        MobileNumber: userFormData.MobileNumber,
        EmailID: userFormData.EmailID || "",
        Password: userFormData.Password,
        DeliveryPartnerID: partnerId,
        StoreID: storeId,
        CreatedBy:userId,
        UpdatedBy: userId,
        CreatedDate: toMySQLDateTime(),
        UpdatedDate: toMySQLDateTime(),
        IsDeleted: 0,
        UserTypeID: 5,
        FCMToken: "",
        VendorInfoID: null
      };

      const createRes = await apiCreateUser(userPayload);
      // const userId = createRes?.UserID || createRes?.data?.UserID;

      if (userId) {
        // Create user role
        const rolePayload = {
          UserId: userId,
          RoleId: "30",
          IsPrimary: 1,
          CreatedBy: userId,
          UpdatedBy: userId,
          IsDeleted: 0
        };

        await apiCreateUserRole(rolePayload);
        showPopup("New user created and assigned successfully");
      }
      // }

      setTimeout(() => navigate("/delivery-partner"), 500);
    } catch (error) {
      showPopup("Failed to save delivery partner");
    } finally {
      setSavingUser(false);
    }
  };

  /* ================= COMPLETION CHECKS ================= */
  const isStep1Complete =
    formData.PartnerName?.trim() !== "" &&
    formData.MobileNumber?.trim() !== "" &&
    formData.MobileNumber.length === 10 &&
    formData.Address?.trim() !== "";

  const isStep2Complete = true;
  const isStep3Complete = true;
  const isStep4Complete = true;
  const isFormComplete = isStep1Complete && isStep2Complete && isStep3Complete && isStep4Complete;

  /* ================= UI STYLES ================= */
  const inputWrapperStyle = {
    position: 'relative' as const,
    display: 'flex' as const,
    alignItems: 'center' as const,
    width: '100%',
  };

  const leftIconStyle = {
    position: 'absolute' as const,
    left: '12px',
    pointerEvents: 'none' as const,
    color: '#999',
    zIndex: 1,
  };

  const iconContainerStyle = {
    position: 'absolute' as const,
    right: '12px',
    cursor: 'pointer' as const,
    display: 'flex' as const,
    alignItems: 'center' as const,
    zIndex: 2,
  };

  const inputStyle = (hasError: boolean = false, hasSuccess: boolean = false) => ({
    width: '100%',
    padding: '12px',
    paddingLeft: '40px',
    paddingRight: '40px',
    border: hasError ? '1.5px solid #ff4d4d' : (hasSuccess ? '1.5px solid #2d5a27' : '1px solid #ddd'),
    borderRadius: '6px',
    fontSize: '14px',
    outline: 'none',
    backgroundColor: '#f9f9f9',
    boxSizing: 'border-box' as const,
  });

  const alertBoxStyle = {
    position: 'absolute' as const,
    bottom: '100%',
    left: '0',
    marginBottom: '5px',
    padding: '4px 8px',
    backgroundColor: '#ff4d4d',
    color: '#fff',
    fontSize: '10px',
    borderRadius: '4px',
    zIndex: 10,
  };

  /* ================= UI ================= */
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 px-3 sm:px-4">
          {/* ===== STICKY PAGE HEADER ===== */}
          <div className="sticky top-0 z-20 bg-green-700 px-4 sm:px-6 py-3 sm:py-4">
            <h1 className="text-lg sm:text-xl md:text-2xl text-white font-bold tracking-wide">
              {mode === "ADD" ? "Add New Delivery Partner" : "Edit Delivery Partner"}
            </h1>
          </div>

          {/* ===== STEPPER ===== */}
          <div className="px-3 sm:px-6 py-4 sm:py-6 bg-gray-50 border-b overflow-x-auto">
            <div className="flex items-center justify-center min-w-max sm:min-w-0 gap-1 sm:gap-2">
              {[
                { id: 1, label: "Basic Info", icon: "📋" },
                { id: 2, label: "Business", icon: "🏢" },
                { id: 3, label: "Bank", icon: "🏦" },
                { id: 4, label: "Confirm", icon: "✓" },
              ].map((s, i) => (
                <div key={s.id} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      onClick={() => setStep(s.id as Step)}
                      className={`w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-full cursor-pointer transition-all duration-300 shadow-md text-sm sm:text-base
                      ${step >= s.id
                          ? "bg-gradient-to-r from-green-500 to-green-700 text-white scale-110"
                          : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                        }`}
                    >
                      <span className="text-sm sm:text-lg">{s.icon}</span>
                    </div>
                    <span
                      onClick={() => setStep(s.id as Step)}
                      className={`mt-1 text-[10px] sm:text-xs font-medium cursor-pointer transition-colors duration-200 whitespace-nowrap
                      ${step >= s.id ? "text-green-700" : "text-gray-500"}`}
                    >
                      {s.label}
                    </span>
                  </div>

                  {i < 3 && (
                    <div className="mx-1 sm:mx-4 flex flex-col items-center">
                      <div
                        className={`w-8 sm:w-16 h-1 rounded-full ${step >= s.id + 1 ? "bg-gradient-to-r from-green-500 to-green-700" : "bg-gray-300"
                          }`}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* STEP 1 - Basic Info */}
          {step === 1 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-4 sm:p-6 space-y-4 sm:space-y-6 m-3 sm:m-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 flex items-center gap-2">
                Basic Info
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {/* Partner Name */}
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Partner Name <span className="text-red-500">*</span>
                  </label>
                  <div style={inputWrapperStyle}>
                    <User size={18} style={leftIconStyle} />
                    <input
                      style={inputStyle(!!stepErrors.PartnerName)}
                      placeholder="Enter partner name"
                      name="PartnerName"
                      value={formData.PartnerName}
                      onChange={handleInputChange}
                    />
                  </div>
                  {stepErrors.PartnerName && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {stepErrors.PartnerName}
                    </p>
                  )}
                </div>

                {/* Contact Person */}
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Contact Person
                  </label>
                  <div style={inputWrapperStyle}>
                    <User size={18} style={leftIconStyle} />
                    <input
                      style={inputStyle()}
                      placeholder="Enter contact person name"
                      name="ContactName"
                      value={formData.ContactName}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                {/* Mobile Number */}
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Mobile Number <span className="text-red-500">*</span>
                    <span className="text-xs text-gray-500 ml-2">{formData.MobileNumber?.length || 0}/10</span>
                  </label>
                  <div style={inputWrapperStyle}>
                    <Phone size={18} style={leftIconStyle} />
                    <input
                      style={inputStyle(!!stepErrors.MobileNumber)}
                      placeholder="Enter 10-digit mobile number"
                      name="MobileNumber"
                      value={formData.MobileNumber}
                      onChange={handleInputChange}
                      maxLength={10}
                    />
                  </div>
                  {stepErrors.MobileNumber && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {stepErrors.MobileNumber}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Email
                  </label>
                  <div style={inputWrapperStyle}>
                    <Mail size={18} style={leftIconStyle} />
                    <input
                      style={inputStyle()}
                      placeholder="Enter email address"
                      name="EmailID"
                      value={formData.EmailID}
                      onChange={handleInputChange}
                      type="email"
                    />
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-1 sm:space-y-2 col-span-1 sm:col-span-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Address <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    className={`border-2 border-gray-200 h-20 sm:h-24 rounded-lg sm:rounded-xl px-3 sm:px-4 py-2 sm:py-3 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none resize-none ${stepErrors.Address ? "border-red-500" : ""}`}
                    placeholder="Enter complete address"
                    name="Address"
                    value={formData.Address}
                    onChange={handleInputChange}
                    rows={3}
                  />
                  {stepErrors.Address && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {stepErrors.Address}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-3 sm:pt-4 border-t border-gray-100">
                <button
                  onClick={() => {
                    if (!validateStep1()) return;
                    setStep(2);
                  }}
                  disabled={!isStep1Complete}
                  className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2
                    ${!isStep1Complete
                      ? "bg-gray-300 cursor-not-allowed"
                      : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                    }`}
                >
                  Next Step <span>→</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 - Business */}
          {step === 2 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-4 sm:p-6 space-y-4 sm:space-y-6 m-3 sm:m-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 flex items-center gap-2">
                Business Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {/* GST Number */}
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    GST Number
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter GST number"
                    name="GSTNumber"
                    value={formData.GSTNumber}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-between gap-3 pt-3 sm:pt-4 border-t border-gray-100">
                <button
                  onClick={() => setStep(1)}
                  className="px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-sm sm:text-base text-gray-700 bg-gray-100 border-2 border-gray-200 transition-all duration-200 hover:bg-gray-200 hover:border-gray-300 hover:shadow-md active:scale-95 font-semibold flex items-center gap-2 justify-center"
                >
                  <span>←</span> Back
                </button>
                <button
                  onClick={() => {
                    if (!validateStep2()) return;
                    setStep(3);
                  }}
                  disabled={!isStep2Complete}
                  className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2 justify-center
                    ${!isStep2Complete
                      ? "bg-gray-300 cursor-not-allowed"
                      : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                    }`}
                >
                  Next Step <span>→</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 - Bank */}
          {step === 3 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-4 sm:p-6 space-y-4 sm:space-y-6 m-3 sm:m-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 flex items-center gap-2">
                Bank Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {/* Account Number */}
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Account Number
                  </label>
                  <input
                    type="text"
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter account number"
                    name="BankAccountNumber"
                    value={formData.BankAccountNumber === 0 ? "" : formData.BankAccountNumber}
                    onChange={handleInputChange}
                  />
                </div>

                {/* Account Holder Name */}
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Account Holder Name
                  </label>
                  <input
                    type="text"
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter account holder name"
                    name="AccountHolderName"
                    value={formData.AccountHolderName}
                    onChange={handleInputChange}
                  />
                </div>

                {/* Bank Name */}
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter bank name"
                    name="BankName"
                    value={formData.BankName}
                    onChange={handleInputChange}
                  />
                </div>

                {/* IFSC Code */}
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    IFSC Code
                  </label>
                  <input
                    type="text"
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter IFSC code"
                    name="IFSCCode"
                    value={formData.IFSCCode}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-between gap-3 pt-3 sm:pt-4 border-t border-gray-100">
                <button
                  onClick={() => setStep(2)}
                  className="px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-sm sm:text-base text-gray-700 bg-gray-100 border-2 border-gray-200 transition-all duration-200 hover:bg-gray-200 hover:border-gray-300 hover:shadow-md active:scale-95 font-semibold flex items-center gap-2 justify-center"
                >
                  <span>←</span> Back
                </button>
                <button
                  onClick={() => {
                    if (!validateStep3()) return;
                    setStep(4);
                  }}
                  disabled={!isStep3Complete}
                  className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2 justify-center
                    ${!isStep3Complete
                      ? "bg-gray-300 cursor-not-allowed"
                      : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                    }`}
                >
                  Next Step <span>→</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 4 - Confirm */}
          {step === 4 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-4 sm:p-6 space-y-4 sm:space-y-6 m-3 sm:m-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 flex items-center gap-2">
                Confirm Details
              </h2>

              <div className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-700 mb-3">Basic Info</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-gray-500">Partner Name:</span> {formData.PartnerName}</div>
                    <div><span className="text-gray-500">Contact Person:</span> {formData.ContactName || "-"}</div>
                    <div><span className="text-gray-500">Mobile:</span> {formData.MobileNumber}</div>
                    <div><span className="text-gray-500">Email:</span> {formData.EmailID || "-"}</div>
                    <div className="col-span-2"><span className="text-gray-500">Address:</span> {formData.Address}</div>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-700 mb-3">Business Details</h3>
                  <div className="grid grid-cols-1 gap-3 text-sm">
                    <div><span className="text-gray-500">GST Number:</span> {formData.GSTNumber || "-"}</div>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-700 mb-3">Bank Details</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-gray-500">Account Number:</span> {formData.BankAccountNumber || "-"}</div>
                    <div><span className="text-gray-500">Account Holder:</span> {formData.AccountHolderName || "-"}</div>
                    <div><span className="text-gray-500">Bank Name:</span> {formData.BankName || "-"}</div>
                    <div><span className="text-gray-500">IFSC Code:</span> {formData.IFSCCode || "-"}</div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-between gap-3 pt-3 sm:pt-4 border-t border-gray-100">
                <button
                  onClick={() => setStep(3)}
                  className="px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-sm sm:text-base text-gray-700 bg-gray-100 border-2 border-gray-200 transition-all duration-200 hover:bg-gray-200 hover:border-gray-300 hover:shadow-md active:scale-95 font-semibold flex items-center gap-2 justify-center"
                >
                  <span>←</span> Back
                </button>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={handleSaveClick}
                    disabled={!isFormComplete}
                    className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2 justify-center
                    ${!isFormComplete
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                      }`}
                  >
                    {mode === "ADD" ? "Save" : "Update"} <span>✓</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Success Popup */}
          {popupMessage && (
            <div
              className="fixed bottom-5 left-1/2 -translate-x-1/2
              bg-gradient-to-r from-green-500 to-green-600 text-white px-4 sm:px-6 py-2 sm:py-3
              rounded-lg sm:rounded-xl shadow-2xl z-50 animate-bounce text-sm sm:text-base"
            >
              <div className="flex items-center gap-2">
                <span>✅</span>
                {popupMessage}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ================= ASSIGN DELIVERY USER MODAL ================= */}
      {showAssignUserModal && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000] p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-md rounded-lg overflow-hidden shadow-xl">

            {/* Modal Header */}
            <div className="bg-green-700 px-6 py-4">
              <h2 className="text-xl font-semibold text-white">Assign Delivery User</h2>
            </div>

            <div className="p-6">
              <div className="space-y-4">
                {/* Mobile Number */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Mobile <span className="text-red-500">*</span>
                    <span className="text-xs text-gray-500 ml-2">{userFormData.MobileNumber?.length || 0}/10</span>
                  </label>
                  <div style={inputWrapperStyle}>
                    <Phone size={18} style={leftIconStyle} />
                    <input
                      type="tel"
                      name="MobileNumber"
                      value={userFormData.MobileNumber}
                      onChange={handleUserInputChange}
                      style={inputStyle(!!mobileError, false)}
                      placeholder="Enter mobile number"
                      maxLength={10}
                      disabled={checkingMobile}
                    />
                    {checkingMobile && userFormData.MobileNumber?.length === 10 && (
                      <div style={{ ...alertBoxStyle, backgroundColor: "#666", right: "12px", left: "auto", bottom: "auto", top: "100%", marginTop: "5px" }}>
                        Checking...
                      </div>
                    )}
                  </div>
                  {/* ONLY ONE ERROR MESSAGE - right below the input */}
                  {mobileError && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {mobileError}
                    </p>
                  )}
                </div>

                {/* Full Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <div style={inputWrapperStyle}>
                    <User size={18} style={leftIconStyle} />
                    <input
                      type="text"
                      name="FullName"
                      value={userFormData.FullName}
                      onChange={handleUserInputChange}
                      style={inputStyle(!!userFormErrors.FullName)}
                      placeholder="Enter full name"
                      disabled={checkingMobile}
                    />
                  </div>
                  {userFormErrors.FullName && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {userFormErrors.FullName}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Email
                  </label>
                  <div style={inputWrapperStyle}>
                    <Mail size={18} style={leftIconStyle} />
                    <input
                      type="email"
                      name="EmailID"
                      value={userFormData.EmailID}
                      onChange={handleUserInputChange}
                      style={inputStyle()}
                      placeholder="Enter email"
                      disabled={checkingMobile}
                    />
                  </div>
                </div>

                {/* Password - Only show for new users (when number doesn't exist) */}
                {!mobileExists && !checkingMobile && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Password <span className="text-red-500">*</span>
                      <span className="text-xs text-gray-500 ml-2">Min 6 chars</span>
                    </label>
                    <div style={inputWrapperStyle}>
                      <Lock size={18} style={leftIconStyle} />
                      <input
                        type={showPassword ? "text" : "password"}
                        name="Password"
                        value={userFormData.Password}
                        onChange={handleUserInputChange}
                        onFocus={() => setIsPasswordFocused(true)}
                        onBlur={() => setIsPasswordFocused(false)}
                        style={inputStyle(!!userFormErrors.Password, isPasswordStrong(userFormData.Password || ''))}
                        placeholder="Enter password"
                        disabled={checkingMobile}
                      />
                      <div
                        style={iconContainerStyle}
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff size={18} color="#999" /> : <Eye size={18} color="#999" />}
                      </div>
                      {isPasswordFocused && isWeakPattern(userFormData.Password || '') && (
                        <div style={alertBoxStyle}>Add symbols & numbers!</div>
                      )}
                      {isPasswordFocused && isPasswordStrong(userFormData.Password || '') && (
                        <div style={{ ...alertBoxStyle, backgroundColor: "#2d5a27" }}>Strong Password! ✅</div>
                      )}
                    </div>
                    {userFormErrors.Password && (
                      <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                        <span>⚠️</span> {userFormErrors.Password}
                      </p>
                    )}
                  </div>
                )}

                {/* REMOVED the duplicate error message div that was here */}

              </div>

              {/* Modal Footer */}
              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => setShowAssignUserModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                  disabled={savingUser}
                >
                  Cancel
                </button>
                <button
                  onClick={handleAssignAndSave}
                  // Disable button if:
                  // 1. Checking in progress, or
                  // 2. Saving in progress, or
                  // 3. Mobile number exists (existing users cannot be created), or
                  // 4. Required fields not filled
                  disabled={checkingMobile || savingUser || mobileExists || !userFormData.FullName || !userFormData.MobileNumber || userFormData.MobileNumber.length !== 10}
                  className={`px-4 py-2 text-sm font-medium text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${checkingMobile || savingUser || mobileExists || !userFormData.FullName || !userFormData.MobileNumber || userFormData.MobileNumber.length !== 10
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-green-600 hover:bg-green-700'
                    }`}
                >
                  {savingUser ? "Saving..." : "Create & Assign"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeliveryPartnerForm;