import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet, httpPost,httpPut } from "../../services/http.service";
import { useParams } from "react-router-dom";
import { useLocation } from "react-router-dom";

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
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [storeTypes, setStoreTypes] = useState<StoreType[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingStore, setLoadingStore] = useState(isEdit);

const [pincodes, setPincodes] = useState<Pincode[]>([]);
const [pincodeOpen, setPincodeOpen] = useState(false);
const [roles, setRoles] = useState<{ RoleID: number; RoleName: string }[]>([]);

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

  /* ================= LOAD ================= */
  

const location = useLocation();

useEffect(() => {
  if (location.state?.Latitude && location.state?.Longitude) {
    setForm(prev => ({
      ...prev,
      Latitude: String(location.state.Latitude),
      Longitude: String(location.state.Longitude),
    }));
  }
}, [location.state]);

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
    setStoreTypes(typeRes?.data?.data || []);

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
      }
    }

    setLoadingStore(false);
  };

  loadEditData();
}, [isEdit, storeId]);


  /* ================= MAP PICK================= */

  const pickLocation = () => {
  navigate("/map-picker");
};


  /* ================= VALIDATION ================= */

 const canProceedStep = (currentStep: Step) => {
  /* ===== STEP 1 ===== */
  if (currentStep === 1) {
    return (
      !isEmpty(form.StoreName) &&
      !isEmpty(form.StoreType) &&
      !isEmpty(form.OwnedBy) &&
      !isEmpty(form.StoreCode)
    );
  }

  /* ===== STEP 2 ===== */
  if (currentStep === 2) {
    return (
      !isEmpty(form.FssaiCode) &&
      !isEmpty(form.GSTNumber)
    );
  }

  /* ===== STEP 3 (BANK – CONDITIONAL) ===== */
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

  /* ===== STEP 4 ===== */
  if (currentStep === 4) {
    return (
      !!form.PincodeID &&
      !isEmpty(form.FlatHouseNoBuilding) &&
      !isEmpty(form.AreaStreetSectorVillage) &&
      !isEmpty(form.Landmark) &&
      !isEmpty(form.TownCity) &&
      !isEmpty(form.State) &&
      !isEmpty(form.Description)
    );
  }

  return true;
};

  // const canProceed = form.StoreName && form.StoreType && form.OwnedBy && form.StoreCode ;
/* ================= VALIDATION HELPERS ================= */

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

  /* ===== STEP 1 ===== */
  if (isEmpty(form.StoreName)) e.StoreName = "Store name is required";
  if (isEmpty(form.StoreType)) e.StoreType = "Store type is required";
  if (isEmpty(form.OwnedBy)) e.OwnedBy = "Owned by is required";
  if (isEmpty(form.StoreCode)) e.StoreCode = "Store code is required";

  /* ===== STEP 2 ===== */
  if (isEmpty(form.FssaiCode)) e.FssaiCode = "FSSAI code is required";
  if (isEmpty(form.GSTNumber)) e.GSTNumber = "GST number is required";

  /* ===== STEP 3 (BANK – CONDITIONAL) ===== */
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

  /* ===== STEP 4 ===== */
  if (!form.PincodeID) e.PincodeID = "Please select pincode";
  if (isEmpty(form.FlatHouseNoBuilding))
    e.FlatHouseNoBuilding = "Flat / House No is required";
  if (isEmpty(form.AreaStreetSectorVillage))
    e.AreaStreetSectorVillage = "Area / Street is required";
  if (isEmpty(form.Landmark)) e.Landmark = "Landmark is required";
  if (isEmpty(form.TownCity)) e.TownCity = "Town / City is required";
  if (isEmpty(form.State)) e.State = "State is required";
  if (isEmpty(form.Description)) e.Description = "Description is required";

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

  if (!mobileExists && inchargeForm.Password.length < 6)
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

   

    case "GSTNumber":
       if (!value) error = "GSTNumber is required";
      break;

    case "FssaiCode":
       if (!value) error = "FssaiCode is required";
      break;

    
    /* ===== STEP 4 (ADDRESS) ===== */
    case "PincodeID":
      if (!value) error = "Please select pincode";
      break;

    case "FlatHouseNoBuilding":
      if (!value) error = "Flat / House No is required";
      break;

    case "AreaStreetSectorVillage":
      if (!value) error = "Area / Street is required";
      break;

    case "Landmark":
      if (!value) error = "Landmark is required";
      break;

    case "TownCity":
      if (!value) error = "Town / City is required";
      break;

    case "State":
      if (!value) error = "State is required";
      break;

    case "Description":
      if (!value) error = "Description is required";
      break;

    // add more if needed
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
      if (!mobileExists && (!value || value.length < 6))
        error = "Minimum 6 characters required";
      break;

    default:
      break;
  }

  setErrors(prev => ({ ...prev, [name]: error }));
};


  /* ================= ADD STORE ================= */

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
    Landmark: form.Landmark,
    TownCity: form.TownCity,
    State: form.State,
    Latitude: 19.899290,
    Longitude: 75.319489,
    Description: form.Description,
    CreatedBy: 1,
    UpdatedBy: 1,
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
    Landmark: form.Landmark,
    TownCity: form.TownCity,
    State: form.State,
    Latitude: form.Latitude,
    Longitude: form.Longitude,
    Description: form.Description,
    CreatedBy: 1,
    UpdatedBy: 1,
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
  try {
    const res = await httpGet(`/user/searchUser/${mobile}`);

    if (res?.data?.success === 1 && res?.data?.data?.length > 0) {
      setMobileExists(true);
    } else {
      setMobileExists(false);
    }
  } catch (e) {
    setMobileExists(false);
  } finally {
    setCheckingMobile(false);
  }
};
const handleCreateIncharge = async () => {
  if (!validateIncharge()) return;
  try {
    const storeInchargeRole = roles.find(r => r.RoleName === "Store Incharge");
    if (!storeInchargeRole) {
      // alert("Store Incharge role not found");
      return;
    }

    const roleId = storeInchargeRole.RoleID;

    /* ===== 1. CREATE USER ===== */
    const userPayload = {
      UserTypeID: Number(form.StoreType),
      StoreID: Number(localStorage.getItem("StoreID")),
      FullName: inchargeForm.FullName,
      MobileNumber: Number(inchargeForm.MobileNumber),
      EmailID: inchargeForm.Email,
      Password: inchargeForm.Password,
      IsDeleted: 0,
      CreatedBy: 1,
      CreatedDate: toMySQLDateTime(),
      UpdatedBy: 1,
      UpdatedDate: toMySQLDateTime(),
      VendorInfoID: null,
      FCMToken: "",
      DeliveryPartnerID: 0,
    };

    const userRes = await httpPost("/user", userPayload);

    if (userRes?.data?.success !== 1) {
      // alert("User creation failed");
      return;
    }

    const userId = userRes.data.id.UserID;

    /* ===== 2. ASSIGN ROLE ===== */
    const rolePayload = {
      UserId: userId,
      RoleId: roleId, 
      CreatedBy: 1,
      UpdatedBy: 1,
      IsDeleted: 0,
      IsPrimary: 1,
    };

    const roleRes = await httpPost("/user/createuserrole", rolePayload);

    if (roleRes?.data?.success === 1) {
     showPopup("Store incharge created successfully");
setTimeout(() => navigate("/stores"), 1500);

    } else {
      // alert("User created but role assignment failed");
    }

  } catch (error) {
    console.error(error);
    // alert("Something went wrong");
  }
};



  /* ================= UI ================= */

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

       <main className="grow bg-gray-50 ml-6 mr-4">

{/* ===== STICKY HEADER ===== */}
<div className="sticky top-16 z-30
  before:absolute before:inset-0
  before:backdrop-blur-md
  before:bg-white/90
  before:-z-10">

  <div className="flex justify-center bg-green-700 px-6 py-4">
    <h1 className="text-xl md:text-2xl text-white font-bold ">
        
      {mode === "ADD" ? "Add Store" : "Edit Store"}
    </h1>
  </div>
</div>

{/* ===== STEPPER ===== */}
<div className="flex items-center px-6 py-4 bg-gray-50 border-b">
  {[
    { id: 1, label: "Basic Info" },
    { id: 2, label: "Business Details" },
    { id: 3, label: "Bank Details" },
    { id: 4, label: "Address" },
  ].map((s, i) => (
    <div key={s.id} className="flex items-center">

      <div
        onClick={() => setStep(s.id as Step)}
        className={`w-8 h-8 flex items-center justify-center rounded-full cursor-pointer
        ${step >= s.id ? "bg-green-700 text-white" : "bg-gray-300"}`}
      >
        {s.id}
      </div>

      <span
        onClick={() => setStep(s.id as Step)}
        className={`ml-2 mr-4 text-sm cursor-pointer
        ${step >= s.id ? "text-green-700 font-medium" : "text-gray-500"}`}
      >
        {s.label}
      </span>

      {i < 3 && (
        <div
          className={`w-12 h-[2px] ${
            step >= s.id + 1 ? "bg-green-700" : "bg-gray-300"
          }`}
        />
      )}
    </div>
  ))}
</div>


          {/* STEP 1 */}
         {step === 1 && (
  <div className="bg-blue-50 rounded-xl border shadow-sm p-6 space-y-6">

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

      <div className="space-y-1">
        <label className="text-xs font-medium text-gray-600">
          Store Name <span className="text-red-500">*</span>
        </label>
        <input
  className="border h-10 rounded px-3 w-full"
  value={form.StoreName}
  onChange={e => {
    setForm({ ...form, StoreName: e.target.value });
    setErrors(prev => ({ ...prev, StoreName: "" }));
  }}
/>
{errors.StoreName && (
  <p className="text-xs text-red-500">{errors.StoreName}</p>
)}

      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-gray-600">
          Store Type <span className="text-red-500">*</span>
        </label>
        <select
          className="border h-10 rounded px-3 w-full"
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

      <div className="space-y-1">
        <label className="text-xs font-medium text-gray-600">
          Owned By <span className="text-red-500">*</span>
        </label>
        <input
          className="border h-10 rounded px-3 w-full"
          value={form.OwnedBy}
          onChange={e => { setForm({ ...form, OwnedBy: e.target.value });
    setErrors(prev => ({ ...prev, OwnedBy: "" }));
  }}
/>
{errors.OwnedBy && (
  <p className="text-xs text-red-500">{errors.OwnedBy}</p>
)}
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-gray-600">
          Store Code <span className="text-red-500">*</span>
        </label>
        <input
          className="border h-10 rounded px-3 w-full"
          value={form.StoreCode}
          onChange={e => { setForm({ ...form, StoreCode: e.target.value });
    setErrors(prev => ({ ...prev, StoreCode: "" }));
  }}
/>
{errors.StoreCode && (
  <p className="text-xs text-red-500">{errors.StoreCode}</p>
)}
      </div>

    </div>

    <div className="flex justify-end">
      <button
  onClick={() => setStep(2)}
  disabled={!canProceedStep(1)}
  className={`px-6 py-2 rounded text-white ${
    !canProceedStep(1)
      ? "bg-gray-400 cursor-not-allowed"
      : "bg-green-700 hover:bg-green-800"
  }`}
>
  Next
</button>

    </div>

  </div>
)}


          {/* STEP 2 */}
          {step === 2 && (
            <div className="bg-blue-50 rounded-xl border shadow-sm p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
<div className="space-y-1"> 
                <label className="text-xs font-medium text-gray-600">
    FSSAI Code <span className="text-red-500">*</span>
  </label>

              <input
                // placeholder="FSSAI Code"
                className="border p-2 w-full"
                value={form.FssaiCode}
               onChange={e => {
  const value = e.target.value;
  setForm(prev => ({ ...prev, FssaiCode: value }));
  validateField("FssaiCode", value);
}}
/>
{errors.FssaiCode && (
  <p className="text-xs text-red-500">{errors.FssaiCode}</p>
)}
              </div>
<div className="space-y-1"> 
        <label className="text-xs font-medium text-gray-600">
    GST Number <span className="text-red-500">*</span>
  </label>
              <input
                // placeholder="GST Number"
                className="border p-2 w-full"
                value={form.GSTNumber}
                onChange={e => {
  const value = e.target.value;
  setForm(prev => ({ ...prev, GSTNumber: value }));
  validateField("GSTNumber", value);
}}

/>
{errors.GSTNumber && (
  <p className="text-xs text-red-500">{errors.GSTNumber}</p>
)}
</div>
</div>
              <div className="flex justify-between">
                <button onClick={() => setStep(1)} className="
    px-6 py-2 rounded
    text-gray-700 bg-gray-300
    border border-gray-300
    transition-all duration-200
    hover:bg-gray-200 hover:border-gray-400
    hover:shadow-sm
    active:scale-95
  "
>
  Back
</button><button
  onClick={() => setStep(3)}
  disabled={!canProceedStep(2)}
  className={`px-6 py-2 rounded text-white ${
    !canProceedStep(2)
      ? "bg-gray-400 cursor-not-allowed"
      : "bg-green-700 hover:bg-green-800"
  }`}
>
  Next
</button>

       

              </div>
            </div>
            
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="bg-blue-50 rounded-xl border shadow-sm p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1"> 
            <label className="text-xs font-medium text-gray-600">
    Bank Account Number <span className="text-red-500">*</span>
  </label>
              <input
                // placeholder="Bank Account Number"
                className="border p-2 w-full"
                value={form.BankAccountNumber}
              onChange={e => {
  const value = e.target.value;
  setForm(prev => ({ ...prev, BankAccountNumber: value }));
  validateField("BankAccountNumber", value);
}}

/>
{errors.BankAccountNumber && (
  <p className="text-xs text-red-500">{errors.BankAccountNumber}</p>
)}
              </div>
              <div className="space-y-1"> 
<label className="text-xs font-medium text-gray-600">
    Account Holder  Name <span className="text-red-500">*</span>
  </label>
              <input
                // placeholder="Account Holder Name"
                className="border p-2 w-full"
                value={form.AccountHolderName}
                onChange={e => {
  const value = e.target.value;
  setForm(prev => ({ ...prev, AccountHolderName: value }));
  validateField("AccountHolderName", value);
}}

/>
{errors.AccountHolderName && (
  <p className="text-xs text-red-500">{errors.AccountHolderName}</p>
)}
              </div>
              <div className="space-y-1"> 
<label className="text-xs font-medium text-gray-600">
    Bank Name <span className="text-red-500">*</span>
  </label>
              <input
                // placeholder="Bank Name"
                className="border p-2 w-full"
                value={form.BankName}
                onChange={e => {
  const value = e.target.value;
  setForm(prev => ({ ...prev, BankName: value }));
  validateField("BankName", value);
}}

/>
{errors.BankName && (
  <p className="text-xs text-red-500">{errors.BankName}</p>
)}
              </div>
              <div className="space-y-1"> 
<label className="text-xs font-medium text-gray-600">
    IFSC Code <span className="text-red-500">*</span>
  </label>
              <input
                // placeholder="IFSC Code"
                className="border p-2 w-full"
                value={form.IFSCcode}
                onChange={e => {
  const value = e.target.value;
  setForm(prev => ({ ...prev, IFSCcode: value }));
  validateField("IFSCcode", value);
}}

/>
{errors.IFSCcode && (
  <p className="text-xs text-red-500">{errors.IFSCcode}</p>
)}
</div>
</div>
              <div className="flex justify-between">
                <button onClick={() => setStep(2)} className="
    px-6 py-2 rounded
    text-gray-700 bg-gray-300
    border border-gray-300
    transition-all duration-200
    hover:bg-gray-200 hover:border-gray-400
    hover:shadow-sm
    active:scale-95
  "
>
  Back
</button>
               <button
  onClick={() => setStep(4)}
  disabled={!canProceedStep(3)}
  className={`px-6 py-2 rounded text-white ${
    !canProceedStep(3)
      ? "bg-gray-400 cursor-not-allowed"
      : "bg-green-700 hover:bg-green-800"
  }`}
>
  Next
</button>


              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            
            <div className="bg-blue-50 rounded-xl border shadow-sm p-6 space-y-6">
                
              <button
  onClick={pickLocation}
  className="
    flex items-center gap-2
    px-5 py-2.5
    bg-gray-300 text-gray-600
    rounded-lg
    shadow-md
    hover:bg-gray-400
    hover:shadow-lg
    transition-all
    active:scale-95
  "
>
  🌏 Pick Location from Map
</button>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
<div className="space-y-1 relative">
  <label className="text-xs font-medium text-gray-600">
    Pincode <span className="text-red-500">*</span>
  </label>

  {/* SELECT BOX */}
  <div
    onClick={() => setPincodeOpen(prev => !prev)}
    className="border h-10 rounded px-3 w-full flex items-center justify-between cursor-pointer bg-white border p-2 w-full"
  >
    <span className={form.PincodeID ? "" : "text-gray-500  "}>
     {form.PincodeID
  ? (() => {
      const selected = pincodes.find(p => p.PincodeID === form.PincodeID);
      return selected
        ? `${selected.Pincode} - ${selected.AreaStreetSectorVillage}`
        : "Select Pincode";
    })()
  : "Select Pincode"}

    </span>
    <span className="text-gray-500">▾</span>
  </div>

  {/* DROPDOWN */}
  {pincodeOpen && (
    <div className="absolute z-50 mt-1 w-full bg-white border rounded shadow max-h-48 overflow-y-auto">
      {pincodes.map(p => (
  <div
    key={p.PincodeID}
    onClick={() => {
      setForm(prev => ({ ...prev, PincodeID: p.PincodeID }));
      validateField("PincodeID", p.PincodeID);
      setPincodeOpen(false);
    }}
    className="px-3 py-2 text-xs hover:bg-gray-100 cursor-pointer"
  >
    {p.Pincode} - {p.AreaStreetSectorVillage}
  </div>
))}

      {errors.PincodeID && (
  <p className="text-xs text-red-500">{errors.PincodeID}</p>
)}

    </div>
  )}
</div>


<div className="space-y-1"> 

  <label className="text-xs font-medium text-gray-600">
    Flat/House.No <span className="text-red-500">*</span>
  </label>
<input
  className="border p-2 w-full"
  value={form.FlatHouseNoBuilding}
  onChange={e => {
    const value = e.target.value;
    setForm(prev => ({ ...prev, FlatHouseNoBuilding: value }));
    validateField("FlatHouseNoBuilding", value);
  }}
/>

{errors.FlatHouseNoBuilding && (
  <p className="text-xs text-red-500">{errors.FlatHouseNoBuilding}</p>
)}

              </div>
              <div className="space-y-1"> 
<label className="text-xs font-medium text-gray-600">
    Area/ Street <span className="text-red-500">*</span>
  </label>
              <input
                
                className="border p-2 w-full"
                value={form.AreaStreetSectorVillage}
                
               onChange={e => {
  const value = e.target.value;
  setForm(prev => ({ ...prev, AreaStreetSectorVillage: value }));
  validateField("AreaStreetSectorVillage", value);
}}

/>
{errors.AreaStreetSectorVillage && (
  <p className="text-xs text-red-500">{errors.AreaStreetSectorVillage}</p>
)}
              </div>
              <div className="space-y-1"> 
<label className="text-xs font-medium text-gray-600">
    Landmark<span className="text-red-500">*</span>
  </label>
              <input
                // placeholder="Town / City"
                className="border p-2 w-full"
                value={form.Landmark}
                 onChange={e => {
  const value = e.target.value;
  setForm(prev => ({ ...prev, Landmark: value }));
  validateField("Landmark", value);
}}
/>
{errors.Landmark && (
  <p className="text-xs text-red-500">{errors.Landmark}</p>
)}
              </div>
              <div className="space-y-1"> 
<label className="text-xs font-medium text-gray-600">
    Town/ City <span className="text-red-500">*</span>
  </label>
              <input
                // placeholder="Town / City"
                className="border p-2 w-full"
                value={form.TownCity}
               onChange={e => {
  const value = e.target.value;
  setForm(prev => ({ ...prev, TownCity: value }));
  validateField("TownCity", value);
}}

/>
{errors.TownCity && (
  <p className="text-xs text-red-500">{errors.TownCity}</p>
)}
              </div>
              <div className="space-y-1"> 
<label className="text-xs font-medium text-gray-600">
    State<span className="text-red-500">*</span>
  </label>
              <input
                // placeholder="State"
                className="border p-2 w-full"
                value={form.State}
                onChange={e => {
  const value = e.target.value;
  setForm(prev => ({ ...prev, State: value }));
  validateField("State", value);
}}

/>
{errors.State && (
  <p className="text-xs text-red-500">{errors.State}</p>
)}
              </div>
              </div>
              <div className="space-y-1"> 
<label className="text-xs font-medium text-gray-600">
    Description <span className="text-red-500">*</span>
  </label>
              <textarea
                // placeholder="Description"
                className="border p-2 w-full"
                value={form.Description}
                onChange={e => {
  const value = e.target.value;
  setForm(prev => ({ ...prev, Description: value }));
  validateField("Description", value);
}}

/>
{errors.Description && (
  <p className="text-xs text-red-500">{errors.Description}</p>
)}
              
</div>
              <div className="flex justify-between">
                <button onClick={() => setStep(3)} className="
    px-6 py-2 rounded
    text-gray-700 bg-gray-300
    border border-gray-300
    transition-all duration-200
    hover:bg-gray-200 hover:border-gray-400
    hover:shadow-sm
    active:scale-95
  "
>
  Back
</button>
                <button
  onClick={isEdit ? handleUpdateStore : handleAddStore}
  disabled={!canProceedStep(4)}
  className={`px-6 py-2 rounded text-white ${
    !canProceedStep(4)
      ? "bg-gray-400 cursor-not-allowed"
      : "bg-green-700 hover:bg-green-800"
  }`}
>
  {isEdit ? "Update Store" : "Add Store"}
</button>

    
              </div>
            </div>
            
          )}
          {/* step 5 */}
          {step === 5 && (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[999]">
    <div className="relative bg-[#F5F0F7] rounded-2xl w-[360px] p-6 space-y-4">
            <button
  onClick={() => setStep(4)}
  className="absolute top-1 right-2 text-black hover:text-black-300 text-xl font-bold"
  aria-label="Close"
>
  ×
</button>


      <h2 className="text-xl text-white font-semibold text-center bg-green-700">
        Create Store Incharge
      </h2>

      {/* Mobile */}
      <label className="text-xs font-medium text-gray-600">
    Mobile Number <span className="text-red-500">*</span>
  </label>
      <input
        // placeholder="Mobile Number *"
        maxLength={10}
        className="border p-2 w-full rounded"
        value={inchargeForm.MobileNumber}
        onChange={e => {
  const value = e.target.value;
  setInchargeForm(prev => ({ ...prev, MobileNumber: value }));
  validateInchargeField("MobileNumber", value);
  checkMobile(value);
}}

      />
      {errors.MobileNumber && (
  <p className="text-xs text-red-500">{errors.MobileNumber}</p>
)}


      {checkingMobile && (
        <p className="text-xs text-gray-500">Checking mobile...</p>
      )}

      {mobileExists && (
        <p className="text-xs text-red-500">
          User with this mobile number & user type already exists
        </p>
      )}


<label className="text-xs font-medium text-gray-600">
    Full Name <span className="text-red-500">*</span>
  </label>
      <input
        // placeholder="Full Name *"
        className="border p-2 w-full rounded"
        disabled={mobileExists}
        value={inchargeForm.FullName}
        onChange={e => {
  const value = e.target.value;
  setInchargeForm(prev => ({ ...prev, FullName: value }));
  validateInchargeField("FullName", value);
}}

      />
      {errors.FullName && (
  <p className="text-xs text-red-500">{errors.FullName}</p>
)}

<label className="text-xs font-medium text-gray-600">
    Email <span className="text-red-500">*</span>
  </label>
      <input
        // placeholder="Email"
        className="border p-2 w-full rounded"
        disabled={mobileExists}
        value={inchargeForm.Email}
        onChange={e => {
  const value = e.target.value;
  setInchargeForm(prev => ({ ...prev, Email: value }));
  validateInchargeField("Email", value);
}}

      />
      {errors.Email && (
  <p className="text-xs text-red-500">{errors.Email}</p>
)}

<label className="text-xs font-medium text-gray-600">
    Password <span className="text-red-500">*</span>
  </label>
      <input
        type="password"
        // placeholder="Password *"
        className="border p-2 w-full rounded"
        disabled={mobileExists}
        value={inchargeForm.Password}
        onChange={e => {
  const value = e.target.value;
  setInchargeForm(prev => ({ ...prev, Password: value }));
  validateInchargeField("Password", value);
}}

      />
{errors.Password && (
  <p className="text-xs text-red-500">{errors.Password}</p>
)}

      <button
  disabled={
    mobileExists ||
    !!errors.MobileNumber ||
    !!errors.FullName ||
    !!errors.Email ||
    !!errors.Password
  }
  onClick={handleCreateIncharge}
  className={`w-full py-2 rounded text-white font-medium ${
    mobileExists ||
    errors.MobileNumber ||
    errors.FullName ||
    errors.Email ||
    errors.Password
      ? "bg-gray-400 cursor-not-allowed"
      : "bg-green-700 hover:bg-green-800"
  }`}
>
  Create Incharge
</button>


    </div>
  </div>
)}
{/* Success Popup */}
{popupMessage && (
  <div className="fixed bottom-5 left-1/2 -translate-x-1/2
                  bg-green-500 text-white px-4 py-2
                  rounded shadow z-50">
    {popupMessage}
  </div>
)}


          
        </main>
        
      </div>
    </div>
  );
};

export default StoreForm;
