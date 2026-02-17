import { useEffect, useState } from "react";
import { toast } from 'react-toastify';
import { httpGet, httpPost, httpPut } from "../../services/http.service"; 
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

  useEffect(() => {
    loadPincodes();
  }, []);

  useEffect(() => {
    if (address) {
      setForm({
        UserAddressID: address.UserAddressID || 0,
        FullName: address.FullName || "",
        MobileNumber: address.MobileNumber || "",
        PincodeID: address.PincodeID || "",
        FlatHouseNoBuilding: address.FlatHouseNoBuilding || "",
        AreaStreetSectorVillage: address.AreaStreetSectorVillage || "",
        Landmark: address.Landmark || "",
        TownCity: address.TownCity || "",
        State: address.State || "",
        DefaultAddress: address.DefaultAddress || 0,
      });
    }
  }, [address]);

  const loadPincodes = async () => {
    try {
      const res = await httpGet("/pincode");
      setPincodes(res.data?.data || []);
    } catch (err) {
      toast.error("Error loading pincodes");
    }
  };

  const applyPincodeDetails = (pincodeID) => {
    const selected = pincodes.find(
      p => String(p.PincodeID) === String(pincodeID)
    );

    if (!selected) return;

    setForm(prev => ({
      ...prev,
      PincodeID: pincodeID,
      AreaStreetSectorVillage: selected.AreaStreetSectorVillage || prev.AreaStreetSectorVillage || "",
      TownCity: selected.TownCity || prev.TownCity || "",
      State: selected.State || prev.State || "",
    }));
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name === "PincodeID") {
      applyPincodeDetails(value);
      return;
    }

    setForm(prev => ({
      ...prev,
      [name]: type === "checkbox" ? (checked ? 1 : 0) : value,
    }));
  };

  const handleSave = async () => {
    setLoading(true);

    if (!form.FullName.trim()) {
      toast.error("Please enter full name");
      setLoading(false);
      return;
    }
    if (!form.MobileNumber.trim()) {
      toast.error("Please enter mobile number");
      setLoading(false);
      return;
    }
    if (!form.PincodeID) {
      toast.error("Please select a pincode");
      setLoading(false);
      return;
    }

    const payload = {
      UserAddressID: isEdit ? form.UserAddressID : 0,
      FullName: form.FullName,
      MobileNumber: form.MobileNumber,
      PincodeID: form.PincodeID,
      FlatHouseNoBuilding: form.FlatHouseNoBuilding,
      AreaStreetSectorVillage: form.AreaStreetSectorVillage,
      Landmark: form.Landmark || "",
      TownCity: form.TownCity,
      State: form.State,
      DefaultAddress: form.DefaultAddress,
      IsDeleted: 0,
      CreatedBy: userId,
      UpdatedBy: userId,
      UserID: userId,
    };

    try {
      if (isEdit) {
        await httpPut("/userAddress", payload);
        toast.success("Address updated!");
      } else {
        await httpPost("/userAddress", payload);
        toast.success("Address added!");
      }

      onSaved();
      onClose();
    } catch (err) {
      toast.error("Failed to save address");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="address-modal-overlay">
      <div className="address-modal">
        <div className="address-modal-header">
          <h2>{isEdit ? "Edit Address" : "Add New Address"}</h2>
          <span className="close-btn" onClick={onClose}>×</span>
        </div>

        <div className="address-form">
          <div className="form-row">
            <div className="form-group">
              <label>Full Name</label>
              <input
                name="FullName"
                value={form.FullName}
                onChange={handleChange}
                placeholder="Enter full name"
              />
            </div>

            <div className="form-group">
              <label>Mobile Number</label>
              <input
                name="MobileNumber"
                value={form.MobileNumber}
                onChange={handleChange}
                placeholder="Enter mobile number"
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
                placeholder="Enter house/flat no"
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
                placeholder="Enter area/street"
              />
            </div>

            <div className="form-group">
              <label>Landmark</label>
              <input
                name="Landmark"
                value={form.Landmark}
                onChange={handleChange}
                placeholder="Enter landmark (optional)"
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
                placeholder="Enter city"
                readOnly={!!form.PincodeID}
              />
            </div>

            <div className="form-group">
              <label>State</label>
              <input
                name="State"
                value={form.State}
                onChange={handleChange}
                placeholder="Enter state"
                readOnly={!!form.PincodeID}
              />
            </div>
          </div>

          <div className="checkbox-row">
            <input
              type="checkbox"
              id="defaultAddress"
              checked={form.DefaultAddress === 1}
              onChange={(e) =>
                setForm(prev => ({
                  ...prev,
                  DefaultAddress: e.target.checked ? 1 : 0,
                }))
              }
            />
            <label htmlFor="defaultAddress">Make this my default address</label>
          </div>

          <button
            className="address-btn"
            onClick={handleSave}
            disabled={loading}
          >
            {loading ? "Saving..." : (isEdit ? "Update Address" : "Add Address")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddressModal;