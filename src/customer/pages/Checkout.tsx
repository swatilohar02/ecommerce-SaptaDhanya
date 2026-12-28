import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getLoggedInUser, httpDelete, httpGet } from "../../services/http.service";
import AddressModal from "./AddressModal";
import "../styles/checkout.css";

const Checkout = () => {
  const navigate = useNavigate();
  const user = getLoggedInUser();
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [paymentModes, setPaymentModes] = useState([]);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editAddress, setEditAddress] = useState(null);
  const [pincodes, setPincodes] = useState([]);
  const [showWarning, setShowWarning] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");
  const [selectedPincode, setSelectedPincode] = useState(null);
  const [dataLoaded, setDataLoaded] = useState(false);
  const { state } = useLocation();
  
  // Handle both scenarios - cart items or single product
  const isBuyNow = state?.isBuyNow || false;
  const fromCart = state?.fromCart || false;
  
  // Get items based on source
  const checkoutItems = fromCart 
    ? state?.cartItems || [] 
    : isBuyNow 
      ? (state?.product ? [state.product] : [])
      : [];

  const fetchPincodes = async () => {
    try {
      const res = await httpGet("/pincode");
      const pincodeData = res.data?.data || [];
      setPincodes(pincodeData);
      
      // Get selected pincode from localStorage
      const storedPincode = localStorage.getItem("pincode");
      
      if (storedPincode) {
        setSelectedPincode(storedPincode);
      }
      
      return pincodeData;
    } catch (error) {
      console.error("Error fetching pincodes:", error);
      return [];
    }
  };

  const fetchAddresses = async () => {
    try {
      const res = await httpGet(`/userAddress/getaddressbyuserid/${user.userId}`);
      const list = res.data?.data || [];
      return list;
    } catch (error) {
      console.error("Error fetching addresses:", error);
      return [];
    }
  };

  const fetchPaymentModes = async () => {
    const res = await httpGet("/paymentmode");
    setPaymentModes(res.data?.data || []);
  };

  // Process addresses with availability - Compare actual pincode values
  const processAddressesWithPincodes = (addressList, pincodeList, selectedPincodeValue) => {
    if (!addressList || addressList.length === 0) return [];
    if (!pincodeList || pincodeList.length === 0 || !selectedPincodeValue) {
      return addressList.map(addr => ({
        ...addr,
        isAvailable: true
      }));
    }

    const processed = addressList.map(addr => {
      // Find the pincode entry for this address using PincodeID
      const pincodeEntry = pincodeList.find(p => String(p.PincodeID) === String(addr.PincodeID));
      
      // Get the actual pincode value (e.g., "411028" or "431001")
      const addressPincode = pincodeEntry ? String(pincodeEntry.Pincode) : null;
      
      // Location condition is now OPTIONAL (not compulsory)
      const isAvailable = true;
      
      return {
        ...addr,
        addressPincode: addressPincode,
        isAvailable
      };
    });
    
    return processed;
  };

  // Helper to refresh addresses and update state (fixes Proceed button after Add/Edit/Delete)
  const refreshAddresses = async () => {
    const addressList = await fetchAddresses();
    const pincodeData = pincodes.length > 0 ? pincodes : await fetchPincodes();
    const storedPincode = selectedPincode || localStorage.getItem("pincode");

    if (pincodeData.length > 0 && addressList.length > 0) {
      const processedAddresses = processAddressesWithPincodes(addressList, pincodeData, storedPincode);

      // Sort: default addresses first
      const sorted = [...processedAddresses].sort((a, b) => {
        if (b.DefaultAddress !== a.DefaultAddress) {
          return (b.DefaultAddress || 0) - (a.DefaultAddress || 0);
        }
        return 0;
      });

      setAddresses(sorted);

      // Select appropriate address
      const defaultAddress = sorted.find(addr => addr.DefaultAddress === 1);
      if (defaultAddress && defaultAddress.isAvailable) {
        setSelectedAddressId(defaultAddress.UserAddressID);
      } else {
        const firstAvailable = sorted.find(addr => addr.isAvailable);
        if (firstAvailable) {
          setSelectedAddressId(firstAvailable.UserAddressID);
        } else {
          setSelectedAddressId(null);
        }
      }
    } else {
      const fallbackList = addressList.map(addr => ({ ...addr, isAvailable: true }));
      setAddresses(fallbackList);

      // Select default/first address
      const defaultAddress = fallbackList.find(addr => addr.DefaultAddress === 1);
      if (defaultAddress) {
        setSelectedAddressId(defaultAddress.UserAddressID);
      } else if (fallbackList.length > 0) {
        setSelectedAddressId(fallbackList[0].UserAddressID);
      } else {
        setSelectedAddressId(null);
      }
    }
  };

  // Load all data in sequence
  useEffect(() => {
    const loadAllData = async () => {
      setDataLoaded(false);
      
      // Step 1: Fetch pincodes first
      const pincodeData = await fetchPincodes();
      
      // Step 2: Fetch addresses
      const addressList = await fetchAddresses();
      
      // Step 3: Process addresses with pincodes
      if (pincodeData.length > 0 && addressList.length > 0) {
        const storedPincode = localStorage.getItem("pincode");
        const processedAddresses = processAddressesWithPincodes(addressList, pincodeData, storedPincode);
        
        // Sort: default addresses first
        const sorted = [...processedAddresses].sort((a, b) => {
          if (b.DefaultAddress !== a.DefaultAddress) {
            return (b.DefaultAddress || 0) - (a.DefaultAddress || 0);
          }
          return 0;
        });
        
        setAddresses(sorted);
        
        // Select appropriate address
        const defaultAddress = sorted.find(addr => addr.DefaultAddress === 1);
        if (defaultAddress && defaultAddress.isAvailable) {
          setSelectedAddressId(defaultAddress.UserAddressID);
        } else {
          const firstAvailable = sorted.find(addr => addr.isAvailable);
          if (firstAvailable) {
            setSelectedAddressId(firstAvailable.UserAddressID);
          } else {
            setSelectedAddressId(null);
          }
        }
      } else {
        setAddresses(addressList.map(addr => ({ ...addr, isAvailable: true })));

        // Select default/first address when no pincode list is present
        const defaultAddress = addressList.find(addr => addr.DefaultAddress === 1);
        if (defaultAddress) {
          setSelectedAddressId(defaultAddress.UserAddressID);
        } else if (addressList.length > 0) {
          setSelectedAddressId(addressList[0].UserAddressID);
        } else {
          setSelectedAddressId(null);
        }
      }
      
      // Step 4: Fetch payment modes
      await fetchPaymentModes();
      
      setDataLoaded(true);
    };
    
    loadAllData();
    setShowWarning(false);
  }, []);

  // Re-process when selectedPincode changes
  useEffect(() => {
    if (dataLoaded && pincodes.length > 0 && addresses.length > 0 && selectedPincode) {
      const reprocessedAddresses = addresses.map(addr => {
        const pincodeEntry = pincodes.find(p => String(p.PincodeID) === String(addr.PincodeID));
        const addressPincode = pincodeEntry ? String(pincodeEntry.Pincode) : null;
        // Location condition is now OPTIONAL (not compulsory)
        const isAvailable = true;
        
        return {
          ...addr,
          addressPincode,
          isAvailable
        };
      });
      
      setAddresses(reprocessedAddresses);
      
      // Update selected address
      const defaultAddress = reprocessedAddresses.find(addr => addr.DefaultAddress === 1);
      if (defaultAddress && defaultAddress.isAvailable) {
        setSelectedAddressId(defaultAddress.UserAddressID);
      } else {
        const firstAvailable = reprocessedAddresses.find(addr => addr.isAvailable);
        if (firstAvailable) {
          setSelectedAddressId(firstAvailable.UserAddressID);
        } else {
          setSelectedAddressId(null);
        }
      }
    }
  }, [selectedPincode, dataLoaded]);

  const getPincodeValue = (pincodeID) => {
    const p = pincodes.find(x => String(x.PincodeID) === String(pincodeID));
    return p?.Pincode || "";
  };

  const handleEdit = (addr, e) => {
    e.stopPropagation();
    setEditAddress(addr);
    setShowModal(true);
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this address?")) return;
    await httpDelete(`/userAddress/${id}`);
    
    // Refresh addresses and update state properly
    await refreshAddresses();
  };

  const handleAddressRadioClick = (addressId, e) => {
    e.stopPropagation();
    const selectedAddr = addresses.find(a => a.UserAddressID === addressId);
    
    // Location condition is optional - allow selecting any address
    if (selectedAddr) {
      setSelectedAddressId(addressId);
      setShowWarning(false);
    }
  };

  const handlePaymentRadioClick = (paymentId, e) => {
    e.stopPropagation();
    setSelectedPayment(paymentId);
    setShowWarning(false);
  };

  const handleProceedClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const selectedAddr = addresses.find(a => a.UserAddressID === selectedAddressId);
    
    // Location availability condition is optional now, so do not block here
    const missingAddress = !selectedAddressId;
    const missingPayment = !selectedPayment;
    
    if (missingAddress && missingPayment) {
      setWarningMessage("Please select an address and payment method to continue");
      setShowWarning(true);
    } else if (missingAddress) {
      setWarningMessage("Please select an address to continue");
      setShowWarning(true);
    } else if (missingPayment) {
      setWarningMessage("Please select a payment method to continue");
      setShowWarning(true);
    } else {
      setShowWarning(false);
      
      // Create base state object
      const orderState: any = {
        userAddressId: selectedAddressId,
        address: addresses.find(a => a.UserAddressID === selectedAddressId),
        paymentMode: selectedPayment,
        paymentModeName: paymentModes.find(p => p.paymentModeID === selectedPayment)?.paymentMode,
        isBuyNow: isBuyNow,
        fromCart: fromCart,
      };
      
      // If from cart, pass all cart items
      if (fromCart) {
        orderState.cartItems = checkoutItems;
      } 
      // If buy now, pass single product
      else if (isBuyNow && checkoutItems.length > 0) {
        orderState.product = checkoutItems[0];
      }
      
      navigate("/ordersum", { state: orderState });
    }
  };

  return (
    <div className="checkout-container">
      <div className="checkout-card">
        <h2>Your Addresses</h2>
        {selectedPincode && (
          <div className="selected-pincode-info">
            Delivering to pincode: <strong>{selectedPincode}</strong>
          </div>
        )}
        
        {!dataLoaded ? (
          <div className="loading-message">
            <p>Loading your addresses...</p>
          </div>
        ) : (
          <>
            {addresses.length === 0 && (
              <div className="no-address-message">
                <p>No addresses found. Please add an address to proceed with checkout.</p>
              </div>
            )}
            
            {addresses.map(addr => (
              <div
                key={addr.UserAddressID}
                className={`address-box ${selectedAddressId === addr.UserAddressID ? "active" : ""} ${!addr.isAvailable ? "unavailable-address" : ""}`}
                onClick={(e) => handleAddressRadioClick(addr.UserAddressID, e)}
                style={{ cursor: addr.isAvailable ? 'pointer' : 'not-allowed' }}
              >
                <div className="address-icons">
                  <span className="icon edit-icon" onClick={(e) => handleEdit(addr, e)}>✏️</span>
                  <span className="icon delete-icon" onClick={(e) => handleDelete(addr.UserAddressID, e)}>🗑️</span>
                </div>
                <input 
                  type="radio" 
                  name="address"
                  className="address-radio"
                  checked={selectedAddressId === addr.UserAddressID}
                  onChange={() => {}}
                  onClick={(e) => handleAddressRadioClick(addr.UserAddressID, e)}
                  disabled={!addr.isAvailable}
                />
                <div className="address-content">
                  <strong>{addr.FullName}</strong>
                  <div className="address-phone">{addr.MobileNumber}</div>
                  <div className="address-line">
                    {addr.FlatHouseNoBuilding}, {addr.AreaStreetSectorVillage}
                  </div>
                  <div className="address-line">
                    {addr.TownCity}, {addr.State} - {getPincodeValue(addr.PincodeID)}
                  </div>
                  
                  {/* Availability Message */}
                  {addr.isAvailable ? (
                    <div className="delivery-available">
                      ✓ Delivery available to this pincode area
                    </div>
                  ) : (
                    <div className="delivery-not-available">
                      <div>Delivery Not Available</div>
                      <div className="not-available-subtext">
                        This address is outside our current delivery service area.
                      </div>
                    </div>
                  )}
                </div>
                {addr.DefaultAddress === 1 && <span className="default-badge">Default</span>}
              </div>
            ))}
            
            <div className="add-address" onClick={() => { setEditAddress(null); setShowModal(true); }}>
              + Add New Address
            </div>
          </>
        )}
      </div>

      <div className="checkout-card">
        <h2>Payment Method</h2>
        <div className="payment-options-container">
          {paymentModes.map(pm => (
            <div key={pm.paymentModeID} className="payment-option-wrapper">
              <label className="payment-option">
                <input
                  type="radio"
                  name="payment"
                  className="payment-radio"
                  value={pm.paymentModeID}
                  checked={selectedPayment === pm.paymentModeID}
                  onChange={() => {}}
                  onClick={(e) => handlePaymentRadioClick(pm.paymentModeID, e)}
                />
                <span className="payment-option-text">{pm.paymentMode}</span>
              </label>
            </div>
          ))}
        </div>
        
        {showWarning && (
          <p className="warning-message">{warningMessage}</p>
        )}
        
        <button
          className="proceed-btn"
          onClick={handleProceedClick}
          disabled={!dataLoaded || addresses.filter(a => a.isAvailable).length === 0}
        >
          Proceed
        </button>
      </div>

      {showModal && (
        <AddressModal
          userId={user.userId}
          address={editAddress}
          onSaved={refreshAddresses}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
};

export default Checkout;