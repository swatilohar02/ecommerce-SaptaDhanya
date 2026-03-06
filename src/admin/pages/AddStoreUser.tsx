import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { httpGet, httpPost } from "../../services/http.service";

const AddStoreUser = () => {
  const { storeId } = useParams();
  const navigate = useNavigate();

  const [roles, setRoles] = useState<any[]>([]);
  const [form, setForm] = useState({
    FullName: "",
    MobileNumber: "",
    EmailID: "",
    Password: "",
    RoleId: "",
  });

  // STORE USER TYPE ID = 3 (example, adjust if needed)
  const STORE_USER_TYPE_ID = 3;

  useEffect(() => {
    const loadRoles = async () => {
      const res = await httpGet("/role");
      setRoles(res?.data?.data || []);
    };
    loadRoles();
  }, []);

  const handleSubmit = async () => {
    try {
      // CREATE USER
      const userRes = await httpPost("/user", {
        UserTypeID: STORE_USER_TYPE_ID,
        StoreID: Number(storeId),
        FullName: form.FullName,
        MobileNumber: Number(form.MobileNumber),
        EmailID: form.EmailID,
        Password: form.Password,
        VendorInfoID: null,
        IsDeleted: 0,
        CreatedBy: 1,
        UpdatedBy: 1,
      });

      const userId = userRes.data.id.UserID;

      //  ASSIGN ROLE
      await httpPost("/user/createuserrole", {
        UserId: userId,
        RoleId: form.RoleId,
        CreatedBy: 1,
        UpdatedBy: 1,
        IsDeleted: 0,
        IsPrimary: 1,
      });

      navigate(`/store/${storeId}/users`);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
      <div className="bg-[#F5F0F7] w-[360px] rounded-2xl p-6 space-y-4">
        <h2 className="text-center text-white bg-green-700 py-2 rounded">
          Create User
        </h2>

        <input
          placeholder="Full Name"
          className="border p-2 w-full"
          onChange={e => setForm({ ...form, FullName: e.target.value })}
        />

        <input
          placeholder="Mobile Number"
          maxLength={10}
          className="border p-2 w-full"
          onChange={e => setForm({ ...form, MobileNumber: e.target.value })}
        />

        <input
          placeholder="Email ID"
          className="border p-2 w-full"
          onChange={e => setForm({ ...form, EmailID: e.target.value })}
        />

        <input
          type="password"
          placeholder="Password"
          className="border p-2 w-full"
          onChange={e => setForm({ ...form, Password: e.target.value })}
        />

        {/* USER TYPE (PRESELECTED) */}
        <input
          value="Store User"
          disabled
          className="border p-2 w-full bg-gray-200"
        />

        {/* ROLE */}
        <select
          className="border p-2 w-full"
          onChange={e => setForm({ ...form, RoleId: e.target.value })}
        >
          <option value="">Select Role</option>
          {roles.map(r => (
            <option key={r.RoleID} value={r.RoleID}>
              {r.RoleName}
            </option>
          ))}
        </select>

        <button
          onClick={handleSubmit}
          className="w-full bg-green-700 text-white py-2 rounded"
        >
          Create
        </button>
      </div>
    </div>
  );
};

export default AddStoreUser;
