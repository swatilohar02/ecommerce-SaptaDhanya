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

  console.log("📍 Checkout - isBuyNow:", isBuyNow);
  console.log(" Products for Checkout:", checkoutItems);

  const fetchPincodes = async () => {
    const res = await httpGet("/pincode");
    setPincodes(res.data?.data || []);
  };

  const fetchAddresses = async () => {
    const res = await httpGet(`/userAddress/getaddressbyuserid/${user.userId}`);
    const list = res.data?.data || [];
    const sorted = [...list].sort((a, b) => (b.DefaultAddress || 0) - (a.DefaultAddress || 0));
    setAddresses(sorted);
    
    // Get stored pincode from localStorage
    const storedPincode = localStorage.getItem("pincode");
    console.log("📍 Stored pincode from localStorage:", storedPincode);
    
    // Find default address first
    const defaultAddress = sorted.find(addr => addr.DefaultAddress === 1);
    
    if (defaultAddress) {
      // If default address exists, select it
      console.log("📍 Default address found, selecting it:", defaultAddress);
      setSelectedAddressId(defaultAddress.UserAddressID);
    } else {
      // If no default address, try to find address with matching pincode
      if (storedPincode && pincodes.length > 0) {
        // Find pincode ID from the stored pincode value
        const pincodeEntry = pincodes.find(p => String(p.Pincode) === String(storedPincode));
        
        if (pincodeEntry) {
          console.log("📍 Found pincode entry:", pincodeEntry);
          // Find address with matching PincodeID
          const matchingAddress = sorted.find(addr => 
            String(addr.PincodeID) === String(pincodeEntry.PincodeID)
          );
          
          if (matchingAddress) {
            console.log("📍 Found address with matching pincode, selecting it:", matchingAddress);
            setSelectedAddressId(matchingAddress.UserAddressID);
          } else {
            // No matching pincode address, select first address if available
            console.log("📍 No address with matching pincode, selecting first address if available");
            setSelectedAddressId(sorted.length > 0 ? sorted[0].UserAddressID : null);
          }
        } else {
          // Stored pincode not found in pincodes list, select first address
          console.log("📍 Stored pincode not found in pincodes list, selecting first address");
          setSelectedAddressId(sorted.length > 0 ? sorted[0].UserAddressID : null);
        }
      } else {
        // No stored pincode, select first address
        console.log("📍 No stored pincode, selecting first address");
        setSelectedAddressId(sorted.length > 0 ? sorted[0].UserAddressID : null);
      }
    }
  };

  const fetchPaymentModes = async () => {
    const res = await httpGet("/paymentmode");
    setPaymentModes(res.data?.data || []);
  };

  useEffect(() => {
    // First fetch pincodes, then fetch addresses
    const initializeData = async () => {
      await fetchPincodes();
      await fetchAddresses();
      await fetchPaymentModes();
    };
    
    initializeData();
    setShowWarning(false);
    
    const handleClickOutside = (e) => {
      // Don't deselect anything - this was causing the issue
      // Just hide warning when user starts interacting
      setShowWarning(false);
    };
    
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  // Re-run address selection when pincodes are loaded
  useEffect(() => {
    if (pincodes.length > 0 && addresses.length > 0) {
      // Get stored pincode from localStorage
      const storedPincode = localStorage.getItem("pincode");
      console.log("📍 Re-evaluating address selection with pincodes loaded");
      
      // Find default address first
      const defaultAddress = addresses.find(addr => addr.DefaultAddress === 1);
      
      if (defaultAddress) {
        setSelectedAddressId(defaultAddress.UserAddressID);
      } else {
        // If no default address, try to find address with matching pincode
        if (storedPincode) {
          const pincodeEntry = pincodes.find(p => String(p.Pincode) === String(storedPincode));
          
          if (pincodeEntry) {
            const matchingAddress = addresses.find(addr => 
              String(addr.PincodeID) === String(pincodeEntry.PincodeID)
            );
            
            if (matchingAddress) {
              setSelectedAddressId(matchingAddress.UserAddressID);
            } else {
              setSelectedAddressId(addresses.length > 0 ? addresses[0].UserAddressID : null);
            }
          } else {
            setSelectedAddressId(addresses.length > 0 ? addresses[0].UserAddressID : null);
          }
        } else {
          setSelectedAddressId(addresses.length > 0 ? addresses[0].UserAddressID : null);
        }
      }
    }
  }, [pincodes, addresses]);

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
    fetchAddresses();
  };

  const handleAddressRadioClick = (addressId, e) => {
    e.stopPropagation();
    setSelectedAddressId(addressId);
    setShowWarning(false);
  };

  const handlePaymentRadioClick = (paymentId, e) => {
    e.stopPropagation();
    setSelectedPayment(paymentId);
    setShowWarning(false);
  };

  const handleProceedClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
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
        {addresses.length === 0 && (
          <div className="no-address-message">
            <p>No addresses found. Please add an address to proceed with checkout.</p>
          </div>
        )}
        {addresses.map(addr => (
          <div
            key={addr.UserAddressID}
            className={`address-box ${selectedAddressId === addr.UserAddressID ? "active" : ""}`}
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
            />
            <div className="address-content">
              <strong>{addr.FullName}</strong><br />
              {addr.FlatHouseNoBuilding}, {addr.AreaStreetSectorVillage}<br />
              {addr.TownCity}, {addr.State} - {getPincodeValue(addr.PincodeID)}
            </div>
            {addr.DefaultAddress === 1 && <span className="default-badge">Default</span>}
          </div>
        ))}
        <div className="add-address" onClick={() => { setEditAddress(null); setShowModal(true); }}>
          + Add New Address
        </div>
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
        >
          Proceed
        </button>
      </div>

      {showModal && (
        <AddressModal
          userId={user.userId}
          address={editAddress}
          onSaved={fetchAddresses}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
};

export default Checkout;