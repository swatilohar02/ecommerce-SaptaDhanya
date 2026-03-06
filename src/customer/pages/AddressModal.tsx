import { useEffect, useState } from "react";
import { toast } from 'react-toastify';
import { httpGet, httpPost, httpPut } from "../../services/http.service";
//import MapPickerModal from "../../admin/pages/MapPicker";
import "../styles/addressModal.css";

const AddressModal = ({ userId, address, onClose, onSaved }) => {
  const isEdit = Boolean(address);

  const [pincodes, setPincodes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [pincodeManuallySelected, setPincodeManuallySelected] = useState(false);
  
  // Validation states
  const [touched, setTouched] = useState({
    FullName: false,
    MobileNumber: false,
    PincodeID: false,
    FlatHouseNoBuilding: false,
    AreaStreetSectorVillage: false,
    TownCity: false,
    State: false,
    Location: false
  });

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
    Latitude: null,
    Longitude: null,
  });

  const [currentAddress, setCurrentAddress] = useState("");

  // Load pincodes first
  useEffect(() => {
    loadPincodes();
  }, []);

  // Load login data for new address
  const loadLoginData = () => {
    try {
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      setForm(prev => ({
        ...prev,
        FullName: userData.FullName || prev.FullName,
        MobileNumber: userData.MobileNumber || prev.MobileNumber,
      }));
      console.log('Login data loaded for new address');
    } catch (err) {
      console.error("Error loading login data:", err);
    }
  };

  // Handle edit mode or new address
  useEffect(() => {
    if (address) {
      console.log('Edit mode - loading address data:', address);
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
        Latitude: address.Latitude || null,
        Longitude: address.Longitude || null,
      });

      const addrParts = [
        address.FlatHouseNoBuilding,
        address.AreaStreetSectorVillage,
        address.TownCity,
        address.State
      ].filter(Boolean);
      setCurrentAddress(addrParts.join(', '));
    } else {
      console.log('Add mode - loading login data');
      loadLoginData();
    }
  }, [address]);

  // After pincodes are loaded
  useEffect(() => {
    if (pincodes.length > 0) {
      if (address && address.PincodeID) {
        trySetPincodeFromId(address.PincodeID);
      } else {
        checkAndAutoFillPincodeData();
      }
    }
  }, [pincodes]);

  const loadPincodes = async () => {
    try {
      const res = await httpGet("/pincode");
      setPincodes(res.data?.data || []);
    } catch (err) {
      toast.error("Error loading pincodes");
    }
  };

  const trySetPincodeFromId = (pincodeId) => {
    if (!pincodeId) return;
    
    const match = pincodes.find(
      p => String(p.PincodeID) === String(pincodeId)
    );
    
    if (match) {
      setForm(prev => ({
        ...prev,
        PincodeID: pincodeId,
        TownCity: match.TownCity || prev.TownCity,
        State: match.State || prev.State,
      }));
    }
  };

  const checkAndAutoFillPincodeData = () => {
    try {
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      const loginPincodeID = userData.PincodeID;
      
      if (loginPincodeID) {
        const match = pincodes.find(
          p => String(p.PincodeID) === String(loginPincodeID)
        );
        
        if (match) {
          setForm(prev => ({
            ...prev,
            PincodeID: match.PincodeID,
            TownCity: match.TownCity || prev.TownCity,
            State: match.State || prev.State,
          }));
        }
      }

      const storedPincodeID = localStorage.getItem('PincodeID');
      
      if (storedPincodeID && !form.PincodeID && !loginPincodeID) {
        const match = pincodes.find(
          p => String(p.PincodeID) === String(storedPincodeID)
        );
        
        if (match) {
          setForm(prev => ({
            ...prev,
            PincodeID: match.PincodeID,
            TownCity: match.TownCity || prev.TownCity,
            State: match.State || prev.State,
          }));
        }
      }
    } catch (err) {
      console.error('Error checking stored PincodeID:', err);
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
      TownCity: selected.TownCity || prev.TownCity || "",
      State: selected.State || prev.State || "",
    }));
    
    setPincodeManuallySelected(true);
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

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const tryAutoMatchPincodeByCode = (postalCode) => {
    if (!postalCode) return null;
    
    const match = pincodes.find(p => p.Pincode === postalCode);
    
    if (match) {
      console.log("Pincode Matched:", match.Pincode, "-> ID:", match.PincodeID);
      return match.PincodeID;
    } else {
      toast.error('Store is not available at the selected location');
      return null;
    }
  };

  const handleLocationSelect = (locationData) => {
    console.log('Received from MapPicker:', locationData);

    const { 
      Latitude, 
      Longitude, 
      complete_address,
      postal_code,
      city,
      state,
      area,
      building,
      route
    } = locationData;

    let finalBuilding = building || route || '';
    let finalArea = area || '';
    let finalCity = city || '';
    let finalState = state || '';
    let finalPostalCode = postal_code || '';

    if (complete_address) {
      console.log('Parsing complete_address:', complete_address);
      
      let parts = complete_address
        .split(',')
        .map(part => part.trim())
        .filter(part => part && part.toLowerCase() !== 'india');

      console.log('Address parts:', parts);

      if (parts.length > 0 && parts[parts.length - 1].toLowerCase() === 'india') {
        parts.pop();
      }

      if (parts.length > 0) {
        const lastPart = parts[parts.length - 1];
        console.log('Last part:', lastPart);
        
        const pinMatch = lastPart.match(/(\d{6})/);
        if (pinMatch) {
          finalPostalCode = pinMatch[1];
          finalState = lastPart.replace(/\d{6}/g, '').trim() || finalState;
          console.log('Extracted pincode:', finalPostalCode, 'state:', finalState);
        }
        
        parts.pop();
      }

      if (parts.length > 0 && !finalCity) {
        finalCity = parts.pop() || '';
        console.log('Extracted city:', finalCity);
      }

      if (parts.length > 0 && !finalBuilding) {
        finalBuilding = parts.shift() || '';
        console.log('Extracted building:', finalBuilding);
      }

      if (parts.length > 0) {
        finalArea = parts.join(', ');
        console.log('Extracted area:', finalArea);
      }
    }

    console.log('==== FINAL FILLED ADDRESS ====');
    console.log('Building:', finalBuilding);
    console.log('Area:', finalArea);
    console.log('City:', finalCity);
    console.log('State:', finalState);
    console.log('Pincode:', finalPostalCode);
    console.log('==============================');

    setForm(prev => ({
      ...prev,
      Latitude: Latitude,
      Longitude: Longitude,
      FlatHouseNoBuilding: finalBuilding || prev.FlatHouseNoBuilding,
      AreaStreetSectorVillage: finalArea || prev.AreaStreetSectorVillage,
      TownCity: finalCity || prev.TownCity,
      State: finalState || prev.State,
    }));

    setCurrentAddress(complete_address || currentAddress);
    setTouched(prev => ({ ...prev, Location: true }));
    
    if (finalPostalCode) {
      setTimeout(() => {
        const matchedPincodeId = tryAutoMatchPincodeByCode(finalPostalCode);
        if (matchedPincodeId) {
          setForm(prev => ({
            ...prev,
            PincodeID: matchedPincodeId,
          }));
        }
      }, 100);
    }
    
    setShowMapPicker(false);
  };

  const getFieldError = (fieldName, value) => {
    if (!touched[fieldName]) return null;
    
    switch(fieldName) {
      case 'FullName':
        return !value?.trim() ? "Full name is required" : null;
      case 'MobileNumber':
        if (!value?.trim()) return "Mobile number is required";
        if (value.length !== 10) return "Enter a valid 10-digit number";
        return null;
      case 'PincodeID':
        return !value ? "Please select a pincode" : null;
      case 'FlatHouseNoBuilding':
        return !value?.trim() ? "House/Flat number is required" : null;
      case 'AreaStreetSectorVillage':
        return !value?.trim() ? "Area/Street is required" : null;
      case 'TownCity':
        return !value?.trim() ? "City is required" : null;
      case 'State':
        return !value?.trim() ? "State is required" : null;
      case 'Location':
        return !form.Latitude || !form.Longitude ? "Please select location on map" : null;
      default:
        return null;
    }
  };

  const validateForm = () => {
    const allTouched = {
      FullName: true,
      MobileNumber: true,
      PincodeID: true,
      FlatHouseNoBuilding: true,
      AreaStreetSectorVillage: true,
      TownCity: true,
      State: true,
      Location: true
    };
    setTouched(allTouched);

    const errors = [];
    if (!form.FullName.trim()) errors.push("Full name");
    if (!form.MobileNumber.trim()) errors.push("Mobile number");
    else if (form.MobileNumber.length !== 10) errors.push("valid mobile number");
    if (!form.PincodeID) errors.push("pincode");
    if (!form.FlatHouseNoBuilding.trim()) errors.push("house/flat number");
    if (!form.AreaStreetSectorVillage.trim()) errors.push("area/street");
    if (!form.TownCity.trim()) errors.push("city");
    if (!form.State.trim()) errors.push("state");
    if (!form.Latitude || !form.Longitude) errors.push("location on map");

    if (errors.length > 0) {
      toast.error(`Please fill all required fields: ${errors.join(', ')}`);
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setLoading(true);

    const payload = {
      UserAddressID: isEdit ? form.UserAddressID : 0,
      UserID: userId,
      FullName: form.FullName.trim(),
      MobileNumber: form.MobileNumber.trim(),
      PincodeID: form.PincodeID,
      FlatHouseNoBuilding: form.FlatHouseNoBuilding.trim(),
      AreaStreetSectorVillage: form.AreaStreetSectorVillage.trim(),
      Landmark: form.Landmark?.trim() || "",
      TownCity: form.TownCity.trim(),
      State: form.State.trim(),
      DefaultAddress: form.DefaultAddress,
      Latitude: form.Latitude,
      Longitude: form.Longitude,
      CreatedBy: userId,
      UpdatedBy: userId,
      IsDeleted: 0,
    };

    try {
      if (isEdit) {
        await httpPut("/userAddress", payload);
        toast.success("Address updated successfully!");
      } else {
        await httpPost("/userAddress", payload);
        toast.success("Address added successfully!");
      }

      onSaved();
      onClose();
    } catch (err) {
      console.error("Error saving address:", err);
      toast.error(err.response?.data?.message || "Failed to save address");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="address-modal-overlay">
        <div className="address-modal">
          <div className="address-modal-header">
            <h2>{isEdit ? "Edit Address" : "Add New Address"}</h2>
            <span className="close-btn" onClick={onClose}>×</span>
          </div>

          <div className="address-form">
            {/* Location Selection - Compact with inline address */}
            <div className="location-wrapper">
              <button
                type="button"
                className="location-btn-small"
                onClick={() => setShowMapPicker(true)}
              >
                <span className="location-icon">📍</span>
                <span>Pick Location</span>
              </button>
              
              {form.Latitude && form.Longitude && (
                <div className="selected-address-display">
                  <span className="check-icon-small">✓</span>
                  <span className="address-text" title={currentAddress}>
                    {currentAddress.substring(0, 60)}
                    {currentAddress.length > 60 ? "..." : ""}
                  </span>
                </div>
              )}
              
              {!form.Latitude && !form.Longitude && touched.Location && (
                <div className="field-error">Location is required</div>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Full Name *</label>
                <input
                  name="FullName"
                  value={form.FullName}
                  onChange={handleChange}
                  onBlur={() => handleBlur('FullName')}
                  placeholder="Full name"
                  maxLength={100}
                  className={getFieldError('FullName', form.FullName) ? 'error' : ''}
                />
                {getFieldError('FullName', form.FullName) && (
                  <div className="field-error">{getFieldError('FullName', form.FullName)}</div>
                )}
              </div>

              <div className="form-group">
                <label>Mobile *</label>
                <input
                  name="MobileNumber"
                  value={form.MobileNumber}
                  onChange={handleChange}
                  onBlur={() => handleBlur('MobileNumber')}
                  placeholder="10-digit mobile"
                  maxLength={10}
                  pattern="[0-9]*"
                  inputMode="numeric"
                  className={getFieldError('MobileNumber', form.MobileNumber) ? 'error' : ''}
                />
                {getFieldError('MobileNumber', form.MobileNumber) && (
                  <div className="field-error">{getFieldError('MobileNumber', form.MobileNumber)}</div>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Pincode *</label>
                <select
                  name="PincodeID"
                  value={form.PincodeID}
                  onChange={handleChange}
                  onBlur={() => handleBlur('PincodeID')}
                  className={getFieldError('PincodeID', form.PincodeID) ? 'error' : ''}
                >
                  <option value="">Select Pincode</option>
                  {pincodes.map(p => (
                    <option key={p.PincodeID} value={p.PincodeID}>
                      {p.Pincode} - {p.TownCity}
                    </option>
                  ))}
                </select>
                {getFieldError('PincodeID', form.PincodeID) && (
                  <div className="field-error">{getFieldError('PincodeID', form.PincodeID)}</div>
                )}
              </div>

              <div className="form-group">
                <label>House/Flat No *</label>
                <input
                  name="FlatHouseNoBuilding"
                  value={form.FlatHouseNoBuilding}
                  onChange={handleChange}
                  onBlur={() => handleBlur('FlatHouseNoBuilding')}
                  placeholder="House/Flat no"
                  maxLength={100}
                  className={getFieldError('FlatHouseNoBuilding', form.FlatHouseNoBuilding) ? 'error' : ''}
                />
                {getFieldError('FlatHouseNoBuilding', form.FlatHouseNoBuilding) && (
                  <div className="field-error">{getFieldError('FlatHouseNoBuilding', form.FlatHouseNoBuilding)}</div>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Area/Street *</label>
                <input
                  name="AreaStreetSectorVillage"
                  value={form.AreaStreetSectorVillage}
                  onChange={handleChange}
                  onBlur={() => handleBlur('AreaStreetSectorVillage')}
                  placeholder="Area/Street"
                  maxLength={100}
                  className={getFieldError('AreaStreetSectorVillage', form.AreaStreetSectorVillage) ? 'error' : ''}
                />
                {getFieldError('AreaStreetSectorVillage', form.AreaStreetSectorVillage) && (
                  <div className="field-error">{getFieldError('AreaStreetSectorVillage', form.AreaStreetSectorVillage)}</div>
                )}
              </div>

              <div className="form-group">
                <label>Landmark</label>
                <input
                  name="Landmark"
                  value={form.Landmark}
                  onChange={handleChange}
                  placeholder="Landmark (opt)"
                  maxLength={100}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>City *</label>
                <input
                  name="TownCity"
                  value={form.TownCity}
                  onChange={handleChange}
                  onBlur={() => handleBlur('TownCity')}
                  placeholder="City"
                  readOnly={!!form.PincodeID}
                  className={`${form.PincodeID ? 'readonly' : ''} ${getFieldError('TownCity', form.TownCity) ? 'error' : ''}`}
                />
                {getFieldError('TownCity', form.TownCity) && (
                  <div className="field-error">{getFieldError('TownCity', form.TownCity)}</div>
                )}
              </div>

              <div className="form-group">
                <label>State *</label>
                <input
                  name="State"
                  value={form.State}
                  onChange={handleChange}
                  onBlur={() => handleBlur('State')}
                  placeholder="State"
                  readOnly={!!form.PincodeID}
                  className={`${form.PincodeID ? 'readonly' : ''} ${getFieldError('State', form.State) ? 'error' : ''}`}
                />
                {getFieldError('State', form.State) && (
                  <div className="field-error">{getFieldError('State', form.State)}</div>
                )}
              </div>
            </div>

            <div className="checkbox-row compact">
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
              <label htmlFor="defaultAddress">Set as default address</label>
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

      {/* <MapPickerModal
        isOpen={showMapPicker}
        onClose={() => setShowMapPicker(false)}
        onLocationSelect={handleLocationSelect}
        initialLatitude={form.Latitude}
        initialLongitude={form.Longitude}
        initialAddress={currentAddress}
      /> */}
    </>
  );
};

export default AddressModal;