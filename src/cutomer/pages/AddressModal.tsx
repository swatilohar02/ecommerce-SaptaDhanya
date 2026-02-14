import { useEffect, useState } from "react";
import { httpGet, httpPost, httpDelete ,httpPut } from "../../services/http.service"; 
import "../styles/addressModal.css";

const AddressModal = ({ userId, address, onClose, onSaved }) => {
  const isEdit = Boolean(address);

  const [pincodes, setPincodes] = useState([]);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    UserAddressID: 0,
    FullName: "",
    MobileNumber: "",
    PincodeID: "",
    FlatHouseNoBuilding: "",
    AreaStreetSectorVillage: "",
    Landmark: "",
    TownCity: "",
    State: "",
    DefaultAddress: 0,
  });

  /* ================= INIT ================= */
  useEffect(() => {
    loadPincodes();
  }, []);

  useEffect(() => {
    if (address) {
      setForm({
        ...address,
        UserAddressID: address.UserAddressID,
        DefaultAddress: address.DefaultAddress || 0,
      });
    }
  }, [address]);

  const loadPincodes = async () => {
    const res = await httpGet("/pincodes");
    setPincodes(res.data?.data || []);
  };

  /* ================= PINCODE AUTOFILL ================= */
  const applyPincodeDetails = (pincodeID) => {
    const selected = pincodes.find(
      p => String(p.PincodeID) === String(pincodeID)
    );

    if (!selected) return;

    setForm(prev => ({
      ...prev,
      PincodeID: pincodeID,
      AreaStreetSectorVillage: selected.AreaStreetSectorVillage || "",
      TownCity: selected.TownCity || "",
      State: selected.State || "",
    }));
  };

  /* ================= CHANGE ================= */
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    // Special handling for pincode
    if (name === "PincodeID") {
      applyPincodeDetails(value);
      return;
    }

    setForm(prev => ({
      ...prev,
      [name]: type === "checkbox" ? (checked ? 1 : 0) : value,
    }));
  };

  /* ================= SAVE ================= */
  const handleSave = async () => {
    setLoading(true);

    const payload = {
      ...form,
      UserID: userId,
      CreatedBy: userId,
      UpdatedBy: userId,
      IsDeleted: 0,
    };

    try {
      if (isEdit) {
        await httpPut(`/user-addresses/${form.UserAddressID}`, payload);
      } else {
        await httpPost("/user-addresses", payload);
      }

      onSaved();
      onClose();
    } catch (err) {
      alert("Failed to save address");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="address-modal-overlay">
      <div className="address-modal">
        {/* HEADER */}
        <div className="address-modal-header">
          <h2>{isEdit ? "Edit Address" : "Add New Address"}</h2>
          <span className="close-btn" onClick={onClose}>×</span>
        </div>

        {/* FORM */}
        <div className="address-form">
          <div className="form-row">
            <div className="form-group">
              <label>Full Name</label>
              <input
                name="FullName"
                value={form.FullName}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Mobile Number</label>
              <input
                name="MobileNumber"
                value={form.MobileNumber}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Pincode</label>
              <select
                name="PincodeID"
                value={form.PincodeID}
                onChange={handleChange}
              >
                <option value="">Select Pincode</option>
                {pincodes.map(p => (
                  <option key={p.PincodeID} value={p.PincodeID}>
                    {p.Pincode}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>House / Flat No</label>
              <input
                name="FlatHouseNoBuilding"
                value={form.FlatHouseNoBuilding}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Area / Street</label>
              <input
                name="AreaStreetSectorVillage"
                value={form.AreaStreetSectorVillage}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Landmark</label>
              <input
                name="Landmark"
                value={form.Landmark}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>City</label>
              <input
                name="TownCity"
                value={form.TownCity}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>State</label>
              <input
                name="State"
                value={form.State}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="checkbox-row">
            <input
              type="checkbox"
              checked={form.DefaultAddress === 1}
              onChange={(e) =>
                setForm(prev => ({
                  ...prev,
                  DefaultAddress: e.target.checked ? 1 : 0,
                }))
              }
            />
            <span>Make this my default address</span>
          </div>

          <button
            className="address-btn"
            onClick={handleSave}
            disabled={loading}
          >
            {loading ? "Saving..." : isEdit ? "Save Address" : "Add Address"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddressModal;
