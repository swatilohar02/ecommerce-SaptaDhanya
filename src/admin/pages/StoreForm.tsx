import { useRef,useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet, httpPost, httpPut } from "../../services/http.service";
import { useParams } from "react-router-dom";
import { useLocation } from "react-router-dom";
import MapPickerModal from "./MapPicker";

type Mode = "ADD" | "EDIT";
type Step = 1 | 2 | 3 | 4 | 5;

interface StoreType {
  UserTypeID: number;
  UserType: string;
  RoleId: number;
}

interface Pincode {
  PincodeID: number;
  Pincode: number;
  AreaStreetSectorVillage: string;
  TownCity?: string;
  State?: string;
}

const toMySQLDateTime = () => {
  const d = new Date();
  return d.toISOString().slice(0, 19).replace("T", " ");
};

const StoreForm = ({ mode }: { mode: Mode }) => {
  const { id } = useParams();
  const isEdit = mode === "EDIT" && Boolean(id);
  const storeId = id || localStorage.getItem("StoreID");

  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [storeTypes, setStoreTypes] = useState<StoreType[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingStore, setLoadingStore] = useState(isEdit);
  const [pincodes, setPincodes] = useState<Pincode[]>([]);
  const [pincodeOpen, setPincodeOpen] = useState(false);
  const [roles, setRoles] = useState<{ RoleID: number; RoleName: string }[]>([]);
  const userId = JSON.parse(localStorage.getItem("user") || "{}")?.userId;

  // Map modal state
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [locationSelected, setLocationSelected] = useState(false);

  // Pincode modal state
  const [isPincodeModalOpen, setIsPincodeModalOpen] = useState(false);
  const [newPincode, setNewPincode] = useState({
    Pincode: "",
    AreaStreetSectorVillage: "",
    TownCity: "",
    State: "",
    Description: ""
  });
  const [addingPincode, setAddingPincode] = useState(false);
  
  // Success popup
  const [popupMessage, setPopupMessage] = useState("");

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };
 
  const [form, setForm] = useState({
    StoreName: "",
    StoreType: "",
    OwnedBy: "",
    StoreCode: "",
    FssaiCode: "",
    GSTNumber: "",
    BankAccountNumber: "",
    AccountHolderName: "",
    BankName: "",
    IFSCcode: "",
    FlatHouseNoBuilding: "",
    AreaStreetSectorVillage: "",
    Landmark: "",
    TownCity: "",
    State: "",
    PincodeID: 0,
    Latitude: "",
    Longitude: "",
    Description: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const [inchargeForm, setInchargeForm] = useState({
    MobileNumber: "",
    FullName: "",
    Email: "",
    Password: "",
  });

  const [mobileExists, setMobileExists] = useState(false);
  const [checkingMobile, setCheckingMobile] = useState(false);
  const [existingUser, setExistingUser] = useState<any>(null);
  const [userRoleType, setUserRoleType] = useState<"CUSTOMER" | "OTHER" | null>(null);
  const [showConvertWarning, setShowConvertWarning] = useState(false);

  const storeTypeRef = useRef(null);
  const pincodeRef = useRef(null);
  /* ================= HANDLE MAP LOCATION SELECT ================= */
  const handleLocationSelect = (locationData: any) => {
    console.log("Map modal returned data:", locationData);

    // Update form with coordinates
    const updates: any = {
      Latitude: String(locationData.Latitude),
      Longitude: String(locationData.Longitude),
    };

    // Auto-fill address fields from map picker data
    if (locationData.complete_address) {
      // Extract house/building number from complete address (first part)
      const addressParts = locationData.complete_address.split(',');
      if (addressParts.length > 0) {
        updates.FlatHouseNoBuilding = addressParts[0].trim();
      }
    }

    // Set Area/Street from area field
    if (locationData.area) {
      updates.AreaStreetSectorVillage = locationData.area;
    }

    // Set Town/City from city field
    if (locationData.city) {
      updates.TownCity = locationData.city;
    }

    // Set State from state field
    if (locationData.state) {
      updates.State = locationData.state;
    }

    // Find and set PincodeID based on postal code
    if (locationData.postal_code && pincodes.length > 0) {
      const matchedPincode = pincodes.find(
        p => String(p.Pincode) === locationData.postal_code
      );
      if (matchedPincode) {
        updates.PincodeID = matchedPincode.PincodeID;
      } else {
        // If pincode not found, show a message
        setTimeout(() => {
          alert(`Pincode ${locationData.postal_code} not found in database. You may need to add it first.`);
        }, 500);
      }
    }

    // Update form with all address fields
    setForm(prev => ({
      ...prev,
      ...updates
    }));

    // Set location selected flag
    setLocationSelected(true);

    // Clear any existing errors for these fields
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors.FlatHouseNoBuilding;
      delete newErrors.AreaStreetSectorVillage;
      delete newErrors.TownCity;
      delete newErrors.State;
      delete newErrors.PincodeID;
      return newErrors;
    });

    // Close the modal
    setIsMapModalOpen(false);
  };

 useEffect(() => {
  const handleClickOutside = (event: MouseEvent) => {
    if (pincodeRef.current && !pincodeRef.current.contains(event.target as Node)) {
      setPincodeOpen(false);
    }

    // if (storeTypeRef.current && !storeTypeRef.current.contains(event.target)) {
    //   setStoreTypeOpen(false);
    // }
  };

  document.addEventListener("mousedown", handleClickOutside);

  return () => {
    document.removeEventListener("mousedown", handleClickOutside);
  };
}, []);
  useEffect(() => {
    const loadRoles = async () => {
      try {
        const res = await httpGet("/role");
        if (res?.data?.success === 1) {
          setRoles(res.data.data);
        }
      } catch (err) {
        console.error("Failed to load roles", err);
      }
    };
    loadRoles();
  }, []);

  useEffect(() => {
    const loadPincodes = async () => {
      try {
        const res = await httpGet("/pincode/admin");
        setPincodes(res?.data?.data || []);
      } catch (err) {
        console.error("Failed to load pincodes", err);
      }
    };
    loadPincodes();
  }, []);

  useEffect(() => {
    const loadEditData = async () => {
      const typeRes = await httpGet("/userType");
      // Filter out "Customers" from store types
      const filteredTypes = typeRes?.data?.data?.filter(
        (type: StoreType) => type.UserType !== "Customers"
      ) || [];
      setStoreTypes(filteredTypes);

      if (isEdit && storeId) {
        const res = await httpGet(`/stores/${storeId}`);
        const data = res?.data?.data?.[0];

        if (data) {
          setForm({
            StoreName: data.StoreName ?? "",
            StoreType: String(data.StoreType ?? ""),
            OwnedBy: data.OwnedBy ?? "",
            StoreCode: data.StoreCode ?? "",
            FssaiCode: data.FssaiCode ?? "",
            GSTNumber: data.GSTNumber ?? "",
            BankAccountNumber: data.BankAccountNumber ?? "",
            AccountHolderName: data.AccountHolderName ?? "",
            BankName: data.BankName ?? "",
            IFSCcode: data.IFSCcode ?? "",
            FlatHouseNoBuilding: data.FlatHouseNoBuilding ?? "",
            AreaStreetSectorVillage: data.AreaStreetSectorVillage ?? "",
            Landmark: data.Landmark ?? "",
            TownCity: data.TownCity ?? "",
            State: data.State ?? "",
            PincodeID: data.PincodeID ?? 0,
            Latitude: data.Latitude ? String(data.Latitude) : "",
            Longitude: data.Longitude ? String(data.Longitude) : "",
            Description: data.Description ?? "",
          });

          // Set location selected if coordinates exist
          if (data.Latitude && data.Longitude) {
            setLocationSelected(true);
          }
        }
      }
      setLoadingStore(false);
    };
    loadEditData();
  }, [isEdit, storeId]);

  /* ================= MAP PICKER ================= */
  const openMapPicker = () => {
    setIsMapModalOpen(true);
  };

  /* ================= VALIDATION ================= */
  const canProceedStep = (currentStep: Step) => {
    if (currentStep === 1) {
      return (
        !isEmpty(form.StoreName) &&
        !isEmpty(form.StoreType) &&
        !isEmpty(form.OwnedBy) &&
        !isEmpty(form.StoreCode)
      );
    }

    if (currentStep === 2) {
      return (
        !isEmpty(form.FssaiCode) &&
        !isEmpty(form.GSTNumber)
      );
    }

    if (currentStep === 3) {
      if (!isAnyBankFieldFilled()) return true;

      return (
        !isEmpty(form.BankAccountNumber) &&
        /^\d+$/.test(form.BankAccountNumber) &&
        form.BankAccountNumber.length >= 6 &&
        !isEmpty(form.AccountHolderName) &&
        form.AccountHolderName.length >= 3 &&
        !isEmpty(form.BankName) &&
        form.BankName.length >= 3 &&
        !isEmpty(form.IFSCcode) &&
        form.IFSCcode.length >= 5
      );
    }

    if (currentStep === 4) {
      return (
        locationSelected && // Map location is mandatory
        !!form.PincodeID &&
        !isEmpty(form.FlatHouseNoBuilding) &&
        !isEmpty(form.AreaStreetSectorVillage) &&
        !isEmpty(form.TownCity) &&
        !isEmpty(form.State)
        // Landmark and Description are no longer required
      );
    }

    return true;
  };

  const isEmpty = (v: any) => !v || String(v).trim() === "";

  const isAnyBankFieldFilled = () => {
    return (
      !isEmpty(form.BankAccountNumber) ||
      !isEmpty(form.AccountHolderName) ||
      !isEmpty(form.BankName) ||
      !isEmpty(form.IFSCcode)
    );
  };

  const validateStoreForm = () => {
    const e: Record<string, string> = {};

    if (isEmpty(form.StoreName)) e.StoreName = "Store name is required";
    if (isEmpty(form.StoreType)) e.StoreType = "Store type is required";
    if (isEmpty(form.OwnedBy)) e.OwnedBy = "Owned by is required";
    if (isEmpty(form.StoreCode)) e.StoreCode = "Store code is required";

    if (isEmpty(form.FssaiCode)) e.FssaiCode = "FSSAI code is required";
    if (isEmpty(form.GSTNumber)) e.GSTNumber = "GST number is required";

    if (isAnyBankFieldFilled()) {
      if (isEmpty(form.BankAccountNumber))
        e.BankAccountNumber = "Bank account number is required";
      else if (!/^\d+$/.test(form.BankAccountNumber))
        e.BankAccountNumber = "Only digits allowed";
      else if (form.BankAccountNumber.length < 6)
        e.BankAccountNumber = "Enter valid account number";

      if (isEmpty(form.AccountHolderName))
        e.AccountHolderName = "Account holder name is required";
      else if (form.AccountHolderName.length < 3)
        e.AccountHolderName = "Enter valid name";

      if (isEmpty(form.BankName))
        e.BankName = "Bank name is required";
      else if (form.BankName.length < 3)
        e.BankName = "Enter valid bank name";

      if (isEmpty(form.IFSCcode))
        e.IFSCcode = "IFSC code is required";
      else if (form.IFSCcode.length < 5)
        e.IFSCcode = "Enter valid IFSC";
    }

    if (!locationSelected) e.Location = "Please select location from map";
    if (!form.PincodeID) e.PincodeID = "Please select pincode";
    if (isEmpty(form.FlatHouseNoBuilding))
      e.FlatHouseNoBuilding = "Flat / House No is required";
    if (isEmpty(form.AreaStreetSectorVillage))
      e.AreaStreetSectorVillage = "Area / Street is required";
    if (isEmpty(form.TownCity)) e.TownCity = "Town / City is required";
    if (isEmpty(form.State)) e.State = "State is required";

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateIncharge = () => {
    const e: Record<string, string> = {};

    if (!/^\d{10}$/.test(inchargeForm.MobileNumber))
      e.MobileNumber = "Enter valid 10 digit mobile number";

    if (!inchargeForm.FullName)
      e.FullName = "Full name is required";

    if (
      inchargeForm.Email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inchargeForm.Email)
    )
      e.Email = "Enter valid email address";

    // Password only required for new users
    if (!existingUser && inchargeForm.Password.length < 6)
      e.Password = "Minimum 6 characters required";

    setErrors(prev => ({ ...prev, ...e }));
    return Object.keys(e).length === 0;
  };

  const validateField = (name: string, value: any) => {
    let error = "";

    switch (name) {
      case "BankAccountNumber":
        if (!value) error = "Bank account number is required";
        else if (!/^\d+$/.test(value)) error = "Only numbers allowed";
        else if (value.length < 6) error = "Enter valid account number";
        break;

      case "IFSCcode":
        if (!value) error = "IFSC code is required";
        else if (value.length < 5) error = "Enter valid IFSC";
        break;

      case "AccountHolderName":
        if (!value) error = "Account holder name is required";
        else if (value.length < 3) error = "Enter valid name";
        break;

      case "BankName":
        if (!value) error = "Bank name is required";
        else if (value.length < 3) error = "Enter valid bank name";
        break;

      case "GSTNumber":
        if (!value) error = "GST number is required";
        break;

      case "FssaiCode":
        if (!value) error = "FSSAI code is required";
        break;

      case "PincodeID":
        if (!value) error = "Please select pincode";
        break;

      case "FlatHouseNoBuilding":
        if (!value) error = "Flat / House No is required";
        break;

      case "AreaStreetSectorVillage":
        if (!value) error = "Area / Street is required";
        break;

      case "TownCity":
        if (!value) error = "Town / City is required";
        break;

      case "State":
        if (!value) error = "State is required";
        break;
    }

    setErrors(prev => ({ ...prev, [name]: error }));
  };

  const validateInchargeField = (name: string, value: any) => {
    let error = "";

    switch (name) {
      case "MobileNumber":
        if (!value) error = "Mobile number is required";
        else if (!/^\d{10}$/.test(value))
          error = "Enter valid 10 digit mobile number";
        break;

      case "FullName":
        if (!value) error = "Full name is required";
        break;

      case "Email":
        if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
          error = "Enter valid email address";
        break;

      case "Password":
        // Password is only required for new users (no existing user)
        if (!existingUser && (!value || value.length < 6))
          error = "Minimum 6 characters required";
        break;

      default:
        break;
    }

    setErrors(prev => ({ ...prev, [name]: error }));
  };

  /* ================= ADD/UPDATE STORE ================= */
  const handleAddStore = async () => {
    if (!validateStoreForm()) {
      return;
    }

    setLoading(true);
    const payload = {
      PincodeID: form.PincodeID,
      StoreName: form.StoreName,
      StoreType: form.StoreType,
      OwnedBy: form.OwnedBy,
      StoreCode: form.StoreCode,
      FssaiCode: form.FssaiCode,
      GSTNumber: form.GSTNumber,
      BankAccountNumber: form.BankAccountNumber,
      AccountHolderName: form.AccountHolderName,
      BankName: form.BankName,
      IFSCcode: form.IFSCcode,
      FlatHouseNoBuilding: form.FlatHouseNoBuilding,
      AreaStreetSectorVillage: form.AreaStreetSectorVillage,
      Landmark: form.Landmark || "", // Optional field
      TownCity: form.TownCity,
      State: form.State,
      Latitude: form.Latitude || "",
      Longitude: form.Longitude || "",
      Description: form.Description || "", // Optional field
      CreatedBy: userId,
      UpdatedBy: userId,
      IsDeleted: 0,
    };

    try {
      const res = await httpPost("/stores", payload);

      if (res?.data?.success === 1) {
        showPopup("Store created successfully");
        const storeId = res.data.data.StoreID;
        localStorage.setItem("StoreID", String(storeId));
        setStep(5);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStore = async () => {
    if (!validateStoreForm()) {
      return;
    }

    setLoading(true);

    const payload = {
      StoreID: Number(storeId),
      PincodeID: form.PincodeID,
      StoreName: form.StoreName,
      StoreType: Number(form.StoreType),
      OwnedBy: form.OwnedBy,
      StoreCode: form.StoreCode,
      FssaiCode: form.FssaiCode,
      GSTNumber: form.GSTNumber,
      BankAccountNumber: form.BankAccountNumber,
      AccountHolderName: form.AccountHolderName,
      BankName: form.BankName,
      IFSCcode: form.IFSCcode,
      FlatHouseNoBuilding: form.FlatHouseNoBuilding,
      AreaStreetSectorVillage: form.AreaStreetSectorVillage,
      Landmark: form.Landmark || "",
      TownCity: form.TownCity,
      State: form.State,
      Latitude: form.Latitude,
      Longitude: form.Longitude,
      Description: form.Description || "",
      CreatedBy: userId,
      UpdatedBy: userId,
      IsDeleted: 0,
    };

    try {
      const res = await httpPut("/stores", payload);

      if (res?.data?.success === 1) {
        showPopup("Store updated successfully");
        setTimeout(() => navigate("/stores"), 1500);
      }
    } finally {
      setLoading(false);
    }
  };

  const checkMobile = async (mobile: string) => {
    if (mobile.length !== 10) return;

    setCheckingMobile(true);
    setExistingUser(null);
    setUserRoleType(null);
    setShowConvertWarning(false);

    try {
      const res = await httpGet(`/user/searchUser/${mobile}`);

      if (res?.data?.success === 1 && res.data.data.length > 0) {
        const user = res.data.data[0];
        setExistingUser(user);

        // Check if user is customer (usertypeID === 2)
        if (user.usertypeID === 2 || user.RoleName === "Customer") {
          setUserRoleType("CUSTOMER");
          setShowConvertWarning(true);
          // Auto-fill name and email from existing user
          setInchargeForm(prev => ({
            ...prev,
            FullName: user.FullName || "",
            Email: user.EmailID || "",
          }));
        } else {
          setUserRoleType("OTHER");
        }
      } else {
        setExistingUser(null);
        setUserRoleType(null);
        setShowConvertWarning(false);
      }
    } catch (error) {
      console.error("Error checking mobile:", error);
      setExistingUser(null);
    } finally {
      setCheckingMobile(false);
    }
  };

  const handleCreateIncharge = async () => {
    if (!validateIncharge()) return;

    setLoading(true);
    try {
      // Get Store Incharge role
      const storeInchargeRole = roles.find(r => r.RoleName === "Store Incharge");
      if (!storeInchargeRole) {
        console.error("Store Incharge role not found");
        return;
      }

      // Get Store User type
      const storeUserType = storeTypes.find(t => t.UserType === "Store User");
      if (!storeUserType) {
        console.error("Store User type not found");
        return;
      }

      const storeID = Number(localStorage.getItem("StoreID"));
      let userId: number;

      if (existingUser) {
        // CASE 1: Existing user (Customer) - Update their info
        const updatePayload = {
          UserID: existingUser.UserID,
          UserTypeID: storeUserType.UserTypeID, // Change to Store User type
          StoreID: storeID,
          FullName: inchargeForm.FullName,
          MobileNumber: Number(inchargeForm.MobileNumber),
          EmailID: inchargeForm.Email,
          UpdatedBy: userId,
          UpdatedDate: toMySQLDateTime(),
        };

        const updateRes = await httpPut("/user", updatePayload);
        if (updateRes?.data?.success !== 1) {
          console.error("Failed to update user");
          return;
        }

        userId = existingUser.UserID;
      } else {
        // CASE 2: New user - Create them
        const userPayload = {
          UserTypeID: storeUserType.UserTypeID,
          StoreID: storeID,
          FullName: inchargeForm.FullName,
          MobileNumber: Number(inchargeForm.MobileNumber),
          EmailID: inchargeForm.Email,
          Password: inchargeForm.Password,
          IsDeleted: 0,
          CreatedBy: userId,
          CreatedDate: toMySQLDateTime(),
          UpdatedBy: userId,
          UpdatedDate: toMySQLDateTime(),
        };

        const userRes = await httpPost("/user", userPayload);
        if (userRes?.data?.success !== 1) {
          console.error("Failed to create user");
          return;
        }

        userId = userRes.data.id?.UserID || userRes.data.data?.UserID;
      }

      // Assign Store Incharge role
      const rolePayload = {
        UserId: userId,
        RoleId: storeInchargeRole.RoleID,
        CreatedBy: userId,
        UpdatedBy: userId,
        IsDeleted: 0,
        IsPrimary: 1,
      };

      const roleRes = await httpPost("/user/createuserrole", rolePayload);

      if (roleRes?.data?.success === 1) {
        showPopup("Store incharge created successfully");
        setTimeout(() => navigate("/stores"), 1500);
      } else {
        console.error("Failed to assign role");
      }

    } catch (err) {
      console.error("Error creating store incharge:", err);
    } finally {
      setLoading(false);
    }
  };

  /* ================= PINCODE CREATION ================= */
  const handleCreatePincode = async () => {
    // Validate pincode fields
    if (!newPincode.Pincode || !/^\d{6}$/.test(newPincode.Pincode)) {
      alert("Please enter a valid 6-digit pincode");
      return;
    }
    if (!newPincode.AreaStreetSectorVillage) {
      alert("Please enter Area/Street/Sector/Village");
      return;
    }
    if (!newPincode.TownCity) {
      alert("Please enter Town/City");
      return;
    }
    if (!newPincode.State) {
      alert("Please enter State");
      return;
    }

    setAddingPincode(true);
    try {
      const payload = {
        Pincode: Number(newPincode.Pincode),
        AreaStreetSectorVillage: newPincode.AreaStreetSectorVillage,
        TownCity: newPincode.TownCity,
        State: newPincode.State,
        Description: newPincode.Description || "",
        CreatedBy: userId,
        UpdatedBy: userId,
        IsDeleted: 0
      };

      const res = await httpPost("/pincode", payload);

      if (res?.data?.success === 1) {
        // Refresh pincodes list
        const pincodesRes = await httpGet("/pincode/admin");
        setPincodes(pincodesRes?.data?.data || []);

        // Set the newly created pincode as selected
        const newPincodeId = res.data.data.PincodeID;
        setForm(prev => ({
          ...prev,
          PincodeID: newPincodeId,
          AreaStreetSectorVillage: newPincode.AreaStreetSectorVillage,
          TownCity: newPincode.TownCity,
          State: newPincode.State,
          Description: newPincode.Description
        }));

        // Close modal and reset form
        setIsPincodeModalOpen(false);
        setNewPincode({
          Pincode: "",
          AreaStreetSectorVillage: "",
          TownCity: "",
          State: "",
          Description: ""
        });

        showPopup("Pincode added successfully");
      } else {
        alert("Failed to add pincode");
      }
    } catch (error) {
      console.error("Error creating pincode:", error);
      alert("Error creating pincode");
    } finally {
      setAddingPincode(false);
    }
  };

  /* ================= UI ================= */
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 px-3 sm:px-4">

          {/* ===== STICKY PAGE HEADER - FIXED WITH Z-INDEX ===== */}
          <div className="sticky top-0 z-40 flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 mb-4 px-6 py-4">
            <h1 className="text-xl md:text-2xl text-white font-bold">
              {mode === "ADD" ? "Add New Store" : "Edit Store"}
            </h1>
          </div>

          {/* ===== STEPPER ===== */}
          <div className="px-3 sm:px-6 py-4 sm:py-6 bg-gray-50 border-b overflow-x-auto">
            <div className="flex items-center justify-center min-w-max sm:min-w-0 gap-1 sm:gap-2">
              {[
                { id: 1, label: "Basic", icon: "📋" },
                { id: 2, label: "Business", icon: "🏢" },
                { id: 3, label: "Bank", icon: "🏦" },
                { id: 4, label: "Address", icon: "📍" },
              ].map((s, i) => (
                <div key={s.id} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      onClick={() => setStep(s.id as Step)}
                      className={`w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-full cursor-pointer transition-all duration-300 shadow-md text-sm sm:text-base
                      ${step >= s.id
                          ? "bg-gradient-to-r from-green-500 to-green-700 text-white scale-110"
                          : "bg-gray-200 text-gray-600 hover:bg-gray-300"}`}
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

          {/* STEP 1 */}
          {step === 1 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-4 sm:p-6 space-y-4 sm:space-y-6 m-3 sm:m-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 flex items-center gap-2">
                Basic Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Store Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter store name"
                    value={form.StoreName}
                    onChange={e => {
                      setForm({ ...form, StoreName: e.target.value });
                      setErrors(prev => ({ ...prev, StoreName: "" }));
                    }}
                  />
                  {errors.StoreName && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.StoreName}
                    </p>
                  )}
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Store Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none bg-white"
                    value={form.StoreType}
                    onChange={e => setForm({ ...form, StoreType: e.target.value })}
                  >
                    <option value="">Select Store Type</option>
                    {storeTypes.map(t => (
                      <option key={t.UserTypeID} value={t.UserTypeID}>
                        {t.UserType}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Owned By <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter owner name"
                    value={form.OwnedBy}
                    onChange={e => {
                      setForm({ ...form, OwnedBy: e.target.value });
                      setErrors(prev => ({ ...prev, OwnedBy: "" }));
                    }}
                  />
                  {errors.OwnedBy && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.OwnedBy}
                    </p>
                  )}
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Store Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter store code"
                    value={form.StoreCode}
                    onChange={e => {
                      setForm({ ...form, StoreCode: e.target.value });
                      setErrors(prev => ({ ...prev, StoreCode: "" }));
                    }}
                  />
                  {errors.StoreCode && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.StoreCode}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-3 sm:pt-4 border-t border-gray-100">
                <button
                  onClick={() => setStep(2)}
                  disabled={!canProceedStep(1)}
                  className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2
                    ${!canProceedStep(1)
                      ? "bg-gray-300 cursor-not-allowed"
                      : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                    }`}
                >
                  Next Step <span>→</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-4 sm:p-6 space-y-4 sm:space-y-6 m-3 sm:m-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 flex items-center gap-2">
                Business Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    FSSAI Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter FSSAI code"
                    value={form.FssaiCode}
                    onChange={e => {
                      const value = e.target.value;
                      setForm(prev => ({ ...prev, FssaiCode: value }));
                      validateField("FssaiCode", value);
                    }}
                  />
                  {errors.FssaiCode && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.FssaiCode}
                    </p>
                  )}
                </div>
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    GST Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter GST number"
                    value={form.GSTNumber}
                    onChange={e => {
                      const value = e.target.value;
                      setForm(prev => ({ ...prev, GSTNumber: value }));
                      validateField("GSTNumber", value);
                    }}
                  />
                  {errors.GSTNumber && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.GSTNumber}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row justify-between gap-3 pt-3 sm:pt-4 border-t border-gray-100">
                <button onClick={() => setStep(1)} className="
                  px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-sm sm:text-base
                  text-gray-700 bg-gray-100
                  border-2 border-gray-200
                  transition-all duration-200
                  hover:bg-gray-200 hover:border-gray-300
                  hover:shadow-md
                  active:scale-95
                  font-semibold flex items-center gap-2 justify-center
                ">
                  <span>←</span> Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  disabled={!canProceedStep(2)}
                  className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2 justify-center
                    ${!canProceedStep(2)
                      ? "bg-gray-300 cursor-not-allowed"
                      : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                    }`}
                >
                  Next Step <span>→</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-4 sm:p-6 space-y-4 sm:space-y-6 m-3 sm:m-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 flex items-center gap-2">
                Bank Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Bank Account Number
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter account number"
                    value={form.BankAccountNumber}
                    onChange={e => {
                      const value = e.target.value;
                      setForm(prev => ({ ...prev, BankAccountNumber: value }));
                      validateField("BankAccountNumber", value);
                    }}
                  />
                  {errors.BankAccountNumber && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.BankAccountNumber}
                    </p>
                  )}
                </div>
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Account Holder Name
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter account holder name"
                    value={form.AccountHolderName}
                    onChange={e => {
                      const value = e.target.value;
                      setForm(prev => ({ ...prev, AccountHolderName: value }));
                      validateField("AccountHolderName", value);
                    }}
                  />
                  {errors.AccountHolderName && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.AccountHolderName}
                    </p>
                  )}
                </div>
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Bank Name
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter bank name"
                    value={form.BankName}
                    onChange={e => {
                      const value = e.target.value;
                      setForm(prev => ({ ...prev, BankName: value }));
                      validateField("BankName", value);
                    }}
                  />
                  {errors.BankName && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.BankName}
                    </p>
                  )}
                </div>
                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    IFSC Code
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter IFSC code"
                    value={form.IFSCcode}
                    onChange={e => {
                      const value = e.target.value;
                      setForm(prev => ({ ...prev, IFSCcode: value }));
                      validateField("IFSCcode", value);
                    }}
                  />
                  {errors.IFSCcode && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.IFSCcode}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row justify-between gap-3 pt-3 sm:pt-4 border-t border-gray-100">
                <button onClick={() => setStep(2)} className="
                  px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-sm sm:text-base
                  text-gray-700 bg-gray-100
                  border-2 border-gray-200
                  transition-all duration-200
                  hover:bg-gray-200 hover:border-gray-300
                  hover:shadow-md
                  active:scale-95
                  font-semibold flex items-center gap-2 justify-center
                ">
                  <span>←</span> Back
                </button>
                <button
                  onClick={() => setStep(4)}
                  disabled={!canProceedStep(3)}
                  className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2 justify-center
                    ${!canProceedStep(3)
                      ? "bg-gray-300 cursor-not-allowed"
                      : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                    }`}
                >
                  Next Step <span>→</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-4 sm:p-6 space-y-4 sm:space-y-6 m-3 sm:m-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 flex items-center gap-2">
                Address Details
              </h2>

              {/* Compact Location Selection - Just a button */}
              <div className="mb-4">
                <div className="flex items-center gap-2 sm:gap-3 mb-2">
                  <span className="text-xs sm:text-sm font-semibold text-gray-700">Location</span>
                  {locationSelected ? (
                    <span className="text-[10px] sm:text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                      ✓ Selected
                    </span>
                  ) : (
                    <span className="text-[10px] sm:text-xs text-red-500">* Required</span>
                  )}
                </div>

                <button
                  onClick={openMapPicker}
                  className="bg-blue-600 text-white px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
                >
                  <span>📍</span>
                  {locationSelected ? "Change Location" : "Pick Location from Map"}
                </button>

                {errors.Location && (
                  <p className="text-xs text-red-500 mt-2">{errors.Location}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mt-4 sm:mt-6">
                {/* Pincode Dropdown with Add New Option */}
                <div ref={pincodeRef} className="space-y-1 sm:space-y-2 relative">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Pincode <span className="text-red-500">*</span>
                  </label>

                  <div
                    onClick={() => setPincodeOpen(prev => !prev)}
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full flex items-center justify-between cursor-pointer bg-white hover:border-green-500 transition-all duration-200 text-sm"
                  >
                    <span className={form.PincodeID ? "text-gray-700 truncate" : "text-gray-400 truncate"}>
                      {form.PincodeID
                        ? (() => {
                          const selected = pincodes.find(p => p.PincodeID === form.PincodeID);
                          return selected
                            ? `${selected.Pincode} - ${selected.AreaStreetSectorVillage}`
                            : "Select Pincode";
                        })()
                        : "Select Pincode"}
                    </span>
                    <span className="text-gray-500 text-lg sm:text-xl">▾</span>
                  </div>

                  {pincodeOpen && (
                    <div className="absolute z-50 mt-1 w-full bg-white border-2 border-gray-200 rounded-lg sm:rounded-xl shadow-xl max-h-48 sm:max-h-60 overflow-y-auto">
                      {/* Add New Pincode Option */}
                      {!isEdit && (
                        <>
                          <div
                            onClick={() => {
                              setPincodeOpen(false);
                              setIsPincodeModalOpen(true);
                            }}
                            className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm hover:bg-gradient-to-r hover:from-blue-50 hover:to-blue-100 cursor-pointer border-b border-gray-200 bg-blue-50 text-blue-600 font-medium flex items-center gap-2"
                          >
                            <span className="text-base">➕</span>
                            Add New Pincode
                          </div>
                          {pincodes.length > 0 && (
                            <div className="border-b border-gray-200 my-1"></div>
                          )}
                        </>
                      )}

                      {/* Existing Pincodes */}
                      {pincodes.map(p => (
                        <div
                          key={p.PincodeID}
                          onClick={() => {
                            setForm(prev => ({
                              ...prev,
                              PincodeID: p.PincodeID,
                              AreaStreetSectorVillage: p.AreaStreetSectorVillage,
                              TownCity: p.TownCity || prev.TownCity,
                              State: p.State || prev.State
                            }));
                            validateField("PincodeID", p.PincodeID);
                            setPincodeOpen(false);
                          }}
                          className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm hover:bg-gradient-to-r hover:from-green-50 hover:to-blue-50 cursor-pointer border-b border-gray-100 last:border-0 transition-all duration-150"
                        >
                          <span className="font-semibold">{p.Pincode}</span> - {p.AreaStreetSectorVillage}
                          {p.TownCity && <span className="text-gray-500 text-xs ml-1">({p.TownCity})</span>}
                        </div>
                      ))}

                      {pincodes.length === 0 && !isEdit && (
                        <div
                          onClick={() => {
                            setPincodeOpen(false);
                            setIsPincodeModalOpen(true);
                          }}
                          className="px-3 sm:px-4 py-3 text-xs sm:text-sm text-blue-600 font-medium text-center cursor-pointer hover:bg-blue-50"
                        >
                          No pincodes found. Click to add one.
                        </div>
                      )}
                    </div>
                  )}
                  {errors.PincodeID && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.PincodeID}
                    </p>
                  )}
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Flat/House No <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter flat/house number"
                    value={form.FlatHouseNoBuilding}
                    onChange={e => {
                      const value = e.target.value;
                      setForm(prev => ({ ...prev, FlatHouseNoBuilding: value }));
                      validateField("FlatHouseNoBuilding", value);
                    }}
                  />
                  {errors.FlatHouseNoBuilding && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.FlatHouseNoBuilding}
                    </p>
                  )}
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Area/Street <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter area/street"
                    value={form.AreaStreetSectorVillage}
                    onChange={e => {
                      const value = e.target.value;
                      setForm(prev => ({ ...prev, AreaStreetSectorVillage: value }));
                      validateField("AreaStreetSectorVillage", value);
                    }}
                  />
                  {errors.AreaStreetSectorVillage && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.AreaStreetSectorVillage}
                    </p>
                  )}
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Landmark <span className="text-gray-400 text-[10px] sm:text-xs">(Optional)</span>
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter landmark (optional)"
                    value={form.Landmark}
                    onChange={e => {
                      const value = e.target.value;
                      setForm(prev => ({ ...prev, Landmark: value }));
                    }}
                  />
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    Town/City <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter town/city"
                    value={form.TownCity}
                    onChange={e => {
                      const value = e.target.value;
                      setForm(prev => ({ ...prev, TownCity: value }));
                      validateField("TownCity", value);
                    }}
                  />
                  {errors.TownCity && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.TownCity}
                    </p>
                  )}
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                    State <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                    placeholder="Enter state"
                    value={form.State}
                    onChange={e => {
                      const value = e.target.value;
                      setForm(prev => ({ ...prev, State: value }));
                      validateField("State", value);
                    }}
                  />
                  {errors.State && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <span>⚠️</span> {errors.State}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1 sm:space-y-2">
                <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                  Description <span className="text-gray-400 text-[10px] sm:text-xs">(Optional)</span>
                </label>
                <textarea
                  className="border-2 border-gray-200 h-20 sm:h-24 rounded-lg sm:rounded-xl px-3 sm:px-4 py-2 sm:py-3 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none resize-none"
                  placeholder="Enter additional description (optional)"
                  value={form.Description}
                  onChange={e => {
                    const value = e.target.value;
                    setForm(prev => ({ ...prev, Description: value }));
                  }}
                />
              </div>

              <div className="flex flex-col sm:flex-row justify-between gap-3 pt-3 sm:pt-4 border-t border-gray-100">
                <button onClick={() => setStep(3)} className="
                  px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-sm sm:text-base
                  text-gray-700 bg-gray-100
                  border-2 border-gray-200
                  transition-all duration-200
                  hover:bg-gray-200 hover:border-gray-300
                  hover:shadow-md
                  active:scale-95
                  font-semibold flex items-center gap-2 justify-center
                ">
                  <span>←</span> Back
                </button>
                <button
                  onClick={isEdit ? handleUpdateStore : handleAddStore}
                  disabled={!canProceedStep(4)}
                  className={`px-5 sm:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200 flex items-center gap-2 justify-center
                    ${!canProceedStep(4)
                      ? "bg-gray-300 cursor-not-allowed"
                      : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                    }`}
                >
                  {isEdit ? "Update Store" : "Add Store"} <span>✓</span>
                </button>
              </div>
            </div>
          )}

          {/* Step 5 - Store Incharge Creation */}
          {step === 5 && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[999] p-4">
              <div className="relative bg-white rounded-xl sm:rounded-2xl w-full max-w-[400px] p-5 sm:p-8 shadow-2xl transform transition-all">
                <button
                  onClick={() => setStep(4)}
                  className="absolute top-3 sm:top-4 right-3 sm:right-4 text-gray-500 hover:text-gray-700 text-xl sm:text-2xl font-bold"
                  aria-label="Close"
                >
                  ×
                </button>

                <div className="text-center mb-4 sm:mb-6">
                  <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">👤</div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-800">Create Store Incharge</h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-1">Assign a manager for this store</p>
                </div>

                <div className="space-y-3 sm:space-y-4">
                  <div>
                    <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                      Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      maxLength={10}
                      className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                      placeholder="Enter 10 digit mobile number"
                      value={inchargeForm.MobileNumber}
                      onChange={e => {
                        const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setInchargeForm(prev => ({ ...prev, MobileNumber: value }));
                        validateInchargeField("MobileNumber", value);
                        if (value.length === 10) checkMobile(value);
                      }}
                    />
                    {errors.MobileNumber && (
                      <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                        <span>⚠️</span> {errors.MobileNumber}
                      </p>
                    )}
                    {checkingMobile && (
                      <p className="text-xs text-blue-500 mt-1">Checking mobile...</p>
                    )}
                  </div>

                  {showConvertWarning && (
                    <div className="bg-green-50 border border-green-200 rounded-lg sm:rounded-xl p-2 sm:p-3">
                      <p className="text-xs text-green-700 flex items-center gap-2">
                        <span className="text-base sm:text-lg">ℹ️</span>
                        Existing customer found. You can convert to store incharge.
                      </p>
                    </div>
                  )}

                  {userRoleType === "OTHER" && (
                    <div className="bg-red-50 border border-red-200 rounded-lg sm:rounded-xl p-2 sm:p-3">
                      <p className="text-xs text-red-700 flex items-center gap-2">
                        <span className="text-base sm:text-lg">❌</span>
                        User exists with another role and cannot be made Store Incharge.
                      </p>
                    </div>
                  )}

                  <div>
                    <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                      placeholder="Enter full name"
                      disabled={userRoleType === "OTHER"}
                      value={inchargeForm.FullName}
                      onChange={e => {
                        const value = e.target.value;
                        setInchargeForm(prev => ({ ...prev, FullName: value }));
                        validateInchargeField("FullName", value);
                      }}
                    />
                    {errors.FullName && (
                      <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                        <span>⚠️</span> {errors.FullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                      Email
                    </label>
                    <input
                      className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                      placeholder="Enter email address"
                      disabled={userRoleType === "OTHER"}
                      value={inchargeForm.Email}
                      onChange={e => {
                        const value = e.target.value;
                        setInchargeForm(prev => ({ ...prev, Email: value }));
                        validateInchargeField("Email", value);
                      }}
                    />
                    {errors.Email && (
                      <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                        <span>⚠️</span> {errors.Email}
                      </p>
                    )}
                  </div>

                  {!existingUser && (
                    <div>
                      <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                        Password <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="password"
                        className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                        placeholder="Enter password"
                        disabled={userRoleType === "OTHER"}
                        value={inchargeForm.Password}
                        onChange={e => {
                          const value = e.target.value;
                          setInchargeForm(prev => ({ ...prev, Password: value }));
                          validateInchargeField("Password", value);
                        }}
                      />
                      {errors.Password && (
                        <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                          <span>⚠️</span> {errors.Password}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <button
                  disabled={
                    userRoleType === "OTHER" ||
                    !!errors.MobileNumber ||
                    !!errors.FullName ||
                    (!existingUser && !!errors.Password)
                  }
                  onClick={handleCreateIncharge}
                  className={`w-full mt-5 sm:mt-6 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200
                    ${userRoleType === "OTHER" ||
                      errors.MobileNumber ||
                      errors.FullName ||
                      (!existingUser && errors.Password)
                      ? "bg-gray-300 cursor-not-allowed"
                      : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                    }`}
                >
                  {existingUser ? "Convert to Incharge" : "Create Incharge"}
                </button>
              </div>
            </div>
          )}

          {/* Pincode Creation Modal */}
          {isPincodeModalOpen && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000] p-4">
              <div className="relative bg-white rounded-xl sm:rounded-2xl w-full max-w-[500px] 
                p-5 sm:p-8 shadow-2xl transform transition-all 
                max-h-[95vh] overflow-y-auto">              
                  <button
                  onClick={() => {
                    setIsPincodeModalOpen(false);
                    setNewPincode({
                      Pincode: "",
                      AreaStreetSectorVillage: "",
                      TownCity: "",
                      State: "",
                      Description: ""
                    });
                  }}
                  className="absolute top-3 sm:top-4 right-3 sm:right-4 text-gray-500 hover:text-gray-700 text-xl sm:text-2xl font-bold"
                  aria-label="Close"
                >
                  ×
                </button>

                <div className="text-center mb-4 sm:mb-6">
                  <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">📍</div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-800">Add New Pincode</h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-1">Enter pincode details</p>
                </div>

                <div className="space-y-3 sm:space-y-4">
                  {/* Pincode */}
                  <div>
                    <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                      Pincode <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                      placeholder="Enter 6-digit pincode"
                      value={newPincode.Pincode}
                      onChange={e => {
                        const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setNewPincode(prev => ({ ...prev, Pincode: value }));
                      }}
                    />
                  </div>

                  {/* Area/Street/Sector/Village */}
                  <div>
                    <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                      Area/Street/Sector/Village <span className="text-red-500">*</span>
                    </label>
                    <input
                      className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                      placeholder="Enter area/street/sector/village"
                      value={newPincode.AreaStreetSectorVillage}
                      onChange={e => setNewPincode(prev => ({ ...prev, AreaStreetSectorVillage: e.target.value }))}
                    />
                  </div>

                  {/* Town/City */}
                  <div>
                    <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                      Town/City <span className="text-red-500">*</span>
                    </label>
                    <input
                      className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                      placeholder="Enter town/city"
                      value={newPincode.TownCity}
                      onChange={e => setNewPincode(prev => ({ ...prev, TownCity: e.target.value }))}
                    />
                  </div>

                  {/* State */}
                  <div>
                    <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                      State <span className="text-red-500">*</span>
                    </label>
                    <input
                      className="border-2 border-gray-200 h-10 sm:h-12 rounded-lg sm:rounded-xl px-3 sm:px-4 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none"
                      placeholder="Enter state"
                      value={newPincode.State}
                      onChange={e => setNewPincode(prev => ({ ...prev, State: e.target.value }))}
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-1">
                      Description
                    </label>
                    <textarea
                      className="border-2 border-gray-200 h-20 rounded-lg sm:rounded-xl px-3 sm:px-4 py-2 w-full text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 outline-none resize-none"
                      placeholder="Enter description (optional)"
                      value={newPincode.Description}
                      onChange={e => setNewPincode(prev => ({ ...prev, Description: e.target.value }))}
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 mt-5 sm:mt-6">
                  <button
                    onClick={() => {
                      setIsPincodeModalOpen(false);
                      setNewPincode({
                        Pincode: "",
                        AreaStreetSectorVillage: "",
                        TownCity: "",
                        State: "",
                        Description: ""
                      });
                    }}
                    className="flex-1 py-2 sm:py-3 rounded-lg sm:rounded-xl text-sm sm:text-base font-semibold border-2 border-gray-200 text-gray-700 hover:bg-gray-50 transition-all duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={addingPincode}
                    onClick={handleCreatePincode}
                    className={`flex-1 py-2 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold text-sm sm:text-base transition-all duration-200
                      ${addingPincode
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:shadow-lg transform hover:-translate-y-0.5"
                      }`}
                  >
                    {addingPincode ? "Adding..." : "Add Pincode"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Success Popup */}
          {popupMessage && (
            <div className="fixed bottom-5 left-1/2 -translate-x-1/2
              bg-gradient-to-r from-green-500 to-green-600 text-white px-4 sm:px-6 py-2 sm:py-3
              rounded-lg sm:rounded-xl shadow-2xl z-50 animate-bounce text-sm sm:text-base">
              <div className="flex items-center gap-2">
                <span>✅</span>
                {popupMessage}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Map Picker Modal */}
      {isMapModalOpen && (
        <MapPickerModal
          isOpen={isMapModalOpen}
          onClose={() => setIsMapModalOpen(false)}
          onLocationSelect={handleLocationSelect}
          initialLatitude={form.Latitude ? Number(form.Latitude) : null}
          initialLongitude={form.Longitude ? Number(form.Longitude) : null}
          initialAddress={`${form.FlatHouseNoBuilding}, ${form.AreaStreetSectorVillage}, ${form.TownCity}, ${form.State}`.trim().replace(/^,|,$/g, '')}
        />
      )}
    </div>
  );
};

export default StoreForm;