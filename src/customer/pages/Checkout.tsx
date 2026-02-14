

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
  const { state } = useLocation();

  // ✅ Get Buy Now info from state
  const isBuyNow = state?.isBuyNow; // ✅ UPDATED
  const buyNowProduct = state?.product; // ✅ UPDATED

  /* ================= FETCH PINCODES ================= */
  const fetchPincodes = async () => {
    const res = await httpGet("/pincode");
    setPincodes(res.data?.data || []);
  };

  /* ================= FETCH ADDRESSES ================= */
  const fetchAddresses = async () => {
    const res = await httpGet(`/userAddress/getaddressbyuserid/${user.userId}`);
    const list = res.data?.data || [];

    const sorted = [...list].sort(
      (a, b) => (b.DefaultAddress || 0) - (a.DefaultAddress || 0)
    );

    setAddresses(sorted);

    const def = sorted.find(a => a.DefaultAddress === 1);
    setSelectedAddressId(def?.UserAddressID || sorted[0]?.UserAddressID || null);
  };

  /* ================= FETCH PAYMENT ================= */
  const fetchPaymentModes = async () => {
    const res = await httpGet("/paymentmode");
    setPaymentModes(res.data?.data || []);
  };

  useEffect(() => {
    fetchAddresses();
    fetchPaymentModes();
    fetchPincodes();
  }, []);

  /* ================= HELPERS ================= */
  const getPincodeValue = (pincodeID) => {
    const p = pincodes.find(
      x => String(x.PincodeID) === String(pincodeID)
    );
    return p?.Pincode || "";
  };

  /* ================= HANDLERS ================= */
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

  /* ================= SELECTED OBJECTS ================= */
  const selectedAddress = addresses.find(
    a => a.UserAddressID === selectedAddressId
  );

  const selectedPaymentObj = paymentModes.find(
    p => p.paymentModeID === selectedPayment
  );

  return (
    <div className="checkout-container">
      {/* ================= ADDRESSES ================= */}
      <div className="checkout-card">
        <h2>Your Addresses</h2>

        {addresses.map(addr => (
          <div
            key={addr.UserAddressID}
            className={`address-box ${
              selectedAddressId === addr.UserAddressID ? "active" : ""
            }`}
            onClick={() => setSelectedAddressId(addr.UserAddressID)}
          >
            <div className="address-icons">
              <span
                className="icon edit-icon"
                onClick={(e) => handleEdit(addr, e)}
              >
                ✏️
              </span>
              <span
                className="icon delete-icon"
                onClick={(e) => handleDelete(addr.UserAddressID, e)}
              >
                🗑
              </span>
            </div>

            <input
              type="radio"
              checked={selectedAddressId === addr.UserAddressID}
              readOnly
            />

            <div className="address-content">
              <strong>{addr.FullName}</strong><br />
              {addr.FlatHouseNoBuilding}, {addr.AreaStreetSectorVillage}<br />
              {addr.TownCity}, {addr.State} - {getPincodeValue(addr.PincodeID)}
            </div>

            {addr.DefaultAddress === 1 && (
              <span className="default-badge">Default</span>
            )}
          </div>
        ))}

        <div
          className="add-address"
          onClick={() => {
            setEditAddress(null);
            setShowModal(true);
          }}
        >
          + Add New Address
        </div>
      </div>

      {/* ================= PAYMENT ================= */}
      <div className="checkout-card">
        <h2>Payment Method</h2>

        {paymentModes.map(pm => (
          <label key={pm.paymentModeID} className="payment-option">
            <input
              type="radio"
              name="payment"
              onChange={() => setSelectedPayment(pm.paymentModeID)}
            />
            {pm.paymentMode}
          </label>
        ))}

        <button
          className="proceed-btn"
          disabled={!selectedAddressId || !selectedPayment}
          onClick={() =>
            navigate("/ordersum", {
              state: {
                userAddressId: selectedAddressId,
                address: selectedAddress,
                paymentMode: selectedPayment,
                paymentModeName: selectedPaymentObj?.paymentMode,

                // ✅ Pass Buy Now info to OrderSum
                isBuyNow: isBuyNow || false, // ✅ UPDATED
                product: buyNowProduct || null, // ✅ UPDATED
              },
            })
          }
        >
          Proceed
        </button>
      </div>

      {/* ================= MODAL ================= */}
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
