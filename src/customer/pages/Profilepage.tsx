
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { API_BASE_URL_Image, httpDelete, httpGet, httpPost, httpPut } from '../../services/http.service';
import "../styles/Profilepage.css";

// Types
interface UserData { fullName: string; email: string; mobile: string; }
interface Address { 
  UserAddressID?: number; 
  FullName?: string; 
  MobileNumber?: string; 
  Pincode?: string; 
  PincodeID?: number; 
  FlatHouseNoBuilding?: string; 
  AreaStreetSectorVillage?: string; 
  Landmark?: string; 
  TownCity?: string; 
  State?: string; 
  DefaultAddress?: number; 
}
interface Order { 
  TransactionID: number; 
  UserAddress: string; 
  TotalDiscounts: number; 
  Total: number; 
  Cgst: number; 
  Sgst: number; 
  DeliveryCharges: number | null; 
  GrossTotal: number; 
  CreatedDate: string; 
  DeliveryStatus: string; 
  TransactionDate: string; 
  PaymentMode: string; 
  DeliveryDate: string | null; 
  Descriptions: string; 
  TotalItems?: number;
}
interface Pincode { 
  PincodeID: number; 
  Pincode: string; 
  TownCity: string; 
  State: string; 
}
interface FormData { 
  fullName: string; 
  mobile: string; 
  pincode: string; 
  houseNo: string; 
  area: string; 
  landmark: string; 
  city: string; 
  state: string; 
  isDefault: boolean; 
  pincodeId: string; 
}
interface ConfirmDialogProps {
  isOpen: boolean;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({ isOpen, message, onConfirm, onCancel }) => {
  if (!isOpen) return null;
  
  return (
    <div className="confirm-dialog-overlay" onClick={onCancel}>
      <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
        <p className="confirm-dialog-message">{message}</p>
        <div className="confirm-dialog-actions">
          <button className="confirm-dialog-btn confirm-dialog-btn-ok" onClick={onConfirm}>OK</button>
          <button className="confirm-dialog-btn confirm-dialog-btn-cancel" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

const ProfilePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
  const USER_ID = storedUser.userId || storedUser.UserID;

  // States
  const [userData, setUserData] = useState<UserData>({ fullName: "", email: "", mobile: "" });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("All");
  const [pincodeList, setPincodeList] = useState<Pincode[]>([]);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [profilePic, setProfilePic] = useState("https://cdn-icons-png.flaticon.com/512/3135/3135715.png");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{ isOpen: boolean; addressId: number | null }>({
    isOpen: false,
    addressId: null
  });

  const [formData, setFormData] = useState<FormData>({
    fullName: '', mobile: '', pincode: '', houseNo: '', area: '', landmark: '', city: '', state: '', isDefault: false, pincodeId: ""
  });

  // Effects
  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (location.state?.activeTab) setActiveTab(location.state.activeTab);
  }, [location.state]);

  useEffect(() => {
    if (!USER_ID) navigate('/');
    else {
      fetchUserData();
      fetchUserAddresses();
      loadPincodes();
    }
  }, [USER_ID]);

  useEffect(() => {
    if (activeTab === 'orders' && USER_ID) fetchUserOrders();
  }, [activeTab]);

  // Data Fetching Functions
  const fetchUserOrders = async () => {
    setIsLoadingOrders(true);
    try {
      const response = await httpGet(`/transactions/getuserorders/${USER_ID}`);
      const data = response.data?.data || [];
      setOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error("Error fetching orders");
    } finally {
      setIsLoadingOrders(false);
    }
  };

  const fetchUserData = async () => {
    try {
      const response = await httpGet(`/user/${USER_ID}`);
      const data = response.data?.data || response.data;
      if (data) {
        setUserData({
          fullName: data.FullName || data.fullName || "User",
          email: data.EmailID || data.emailID || data.Email || data.email || "",
          mobile: data.MobileNumber || data.mobileNumber || ""
        });
        if (data.ProfilePic) setProfilePic(data.ProfilePic);
      }
    } catch (error) { 
      toast.error("Error fetching user data");
    }
  };

  const fetchUserAddresses = async () => {
    try {
      const response = await httpGet(`/userAddress/getaddressbyuserid/${USER_ID}`);
      const data = response.data?.data || [];
      setAddresses(Array.isArray(data) ? data : []);
    } catch (error) { 
      toast.error("Error fetching addresses");
    }
  };

  const loadPincodes = async () => {
    try {
      const response = await httpGet(`/pincode`);
      const data = response.data?.data || [];
      setPincodeList(data);
    } catch (error) { 
      toast.error("Error loading pincodes");
    }
  };

  // Helper Functions
  const getStatusColor = (status: string): string => {
    const statusLower = status.toLowerCase();
    if (statusLower.includes('cancelled') || statusLower.includes('canceled')) return '#F44336';
    if (statusLower.includes('delivered')) return '#4CAF50';
    if (statusLower.includes('confirmed')) return '#FF9800';
    if (statusLower.includes('process')) return '#2196F3';
    if (statusLower.includes('pick')) return '#9C27B0';
    if (statusLower.includes('out')) return '#673AB7';
    return '#163d33';
  };

  const formatDate = (dateString: string): string => {
    if (!dateString) return "N/A";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
    } catch (error) {
      return "Invalid Date";
    }
  };

  const formatCurrency = (amount: number): string => {
    return `₹${amount.toFixed(2)}`;
  };

  const getShortAddress = (address: string): string => {
    if (!address) return "No address";
    const parts = address.split(',');
    if (parts.length >= 2) {
      return `${parts[0].trim()}, ${parts[1].trim()}`;
    }
    return address;
  };

const filteredOrders = useMemo(() => {
  return orders.filter(order => {
    const orderId = String(order.TransactionID || "").toLowerCase();
    const matchesSearch = orderId.includes(searchInput.toLowerCase().trim());
    const matchesStatus = statusFilter === "All" || order.DeliveryStatus === statusFilter;

    let matchesDate = true;
    const orderDate = new Date(order.CreatedDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset to start of day
    
    if (dateFilter !== "All") {
      if (dateFilter === "Today") {
        const orderDateStart = new Date(orderDate);
        orderDateStart.setHours(0, 0, 0, 0);
        matchesDate = orderDateStart.getTime() === today.getTime();
      } 
      else if (dateFilter === "Yesterday") {
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const orderDateStart = new Date(orderDate);
        orderDateStart.setHours(0, 0, 0, 0);
        matchesDate = orderDateStart.getTime() === yesterday.getTime();
      }
      else if (dateFilter === "7") {
        const sevenDaysAgo = new Date(today);
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        matchesDate = orderDate >= sevenDaysAgo;
      }
      else if (dateFilter === "30") {
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        matchesDate = orderDate >= thirtyDaysAgo;
      }
      else if (dateFilter === "90") {
        const ninetyDaysAgo = new Date(today);
        ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
        matchesDate = orderDate >= ninetyDaysAgo;
      }
    }
    
    return matchesSearch && matchesStatus && matchesDate;
  });
}, [orders, searchInput, statusFilter, dateFilter]);

  // Action Handlers
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    try {
      const payload = {
        UserID: USER_ID, UserTypeID: 2, FullName: userData.fullName,
        MobileNumber: userData.mobile, EmailID: userData.email, IsDeleted: 0, UpdatedBy: USER_ID
      };
      const response = await httpPut(`/user/`, payload);
      if (response.status === 200 || response.data.success) {
        toast.success("Profile changes saved successfully!");
        setIsEditingProfile(false);
        await fetchUserData();
      }
    } catch (error) { 
      toast.error("Failed to save changes.");
    } finally { 
      setIsSavingProfile(false); 
    }
  };

  const handleImageClick = () => document.getElementById('profileFileInput')?.click();

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    // Handle file upload here
  };

  const handlePincodeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedPincodeId = parseInt(e.target.value);
    if (!selectedPincodeId) {
      setFormData({ ...formData, pincodeId: "", pincode: "", city: "", state: "" });
      return;
    }

    const matchedPin = pincodeList.find(p => p.PincodeID === selectedPincodeId);

    if (matchedPin) {
      setFormData({
        ...formData,
        pincode: matchedPin.Pincode.toString(),
        pincodeId: selectedPincodeId.toString(),
        city: matchedPin.TownCity || "",
        state: matchedPin.State || 'Maharashtra'
      });
    }
  };

  const openModal = (addr: Address | null = null) => {
    if (addr) {
      setEditingAddressId(addr.UserAddressID || null);
      
      const matchedPin = pincodeList.find(p => 
        p.Pincode?.toString() === (addr.Pincode || "").toString()
      );
      
      setFormData({
        fullName: addr.FullName || '',
        mobile: addr.MobileNumber || '',
        pincode: (addr.Pincode || "").toString(),
        houseNo: addr.FlatHouseNoBuilding || '',
        area: addr.AreaStreetSectorVillage || '',
        landmark: addr.Landmark || '',
        city: addr.TownCity || '',
        state: addr.State || 'Maharashtra',
        isDefault: (addr.DefaultAddress === 1) ? true : false,
        pincodeId: matchedPin ? matchedPin.PincodeID.toString() : (addr.PincodeID?.toString() || "")
      });
    } else {
      setEditingAddressId(null);
      setFormData({
        fullName: userData.fullName, 
        mobile: userData.mobile, 
        pincode: '', 
        houseNo: '', 
        area: '', 
        landmark: '', 
        city: '', 
        state: '', 
        isDefault: false, 
        pincodeId: ""
      });
    }
    setShowAddressModal(true);
  };

  const handleSaveAddress = async () => {
    if (!formData.city) {
      toast.error("Please select a Town/City.");
      return;
    }
    setIsSavingAddress(true);
    const payload = {
      UserAddressID: editingAddressId || 0, 
      FullName: formData.fullName, 
      MobileNumber: formData.mobile,
      Pincode: formData.pincode, 
      FlatHouseNoBuilding: formData.houseNo, 
      AreaStreetSectorVillage: formData.area,
      Landmark: formData.landmark, 
      TownCity: formData.city, 
      State: formData.state, 
      DefaultAddress: formData.isDefault ? 1 : 0,
      IsDeleted: 0, 
      PincodeID: formData.pincodeId, 
      CreatedBy: USER_ID, 
      UpdatedBy: USER_ID, 
      UserID: USER_ID
    };

    try {
      if (editingAddressId) await httpPut(`/userAddress`, payload);
      else await httpPost(`/userAddress`, payload);
      await fetchUserAddresses();
      setShowAddressModal(false);
      toast.success(editingAddressId ? "Address updated!" : "Address added!");
    } catch (error) { 
      toast.error("Failed to save address"); 
    } finally { 
      setIsSavingAddress(false); 
    }
  };

  const handleDeleteAddress = async (id: number) => {
    try { 
      await httpDelete(`/userAddress/${id}`); 
      fetchUserAddresses();
      toast.success("Address deleted successfully");
      setConfirmDialog({ isOpen: false, addressId: null });
    } catch (error) { 
      toast.error("Error deleting address");
    }
  };

  const confirmDeleteAddress = (id: number) => {
    setConfirmDialog({ isOpen: true, addressId: id });
  };

  const handleOrderDetailsNavigation = (order: Order) => {
    const orderId = order.TransactionID;
    if (orderId) {
      navigate(`/order-details/${orderId}`, {
        state: {
          CreatedDate: order.CreatedDate,
          DeliveryStatus: order.DeliveryStatus,
          TransactionData: order,
          TotalItems: order.TotalItems || 1
        }
      });
    } else {
      toast.error("Unable to view order details");
    }
  };

  // Render Profile Tab
  const renderProfileTab = () => (
    <main className="profile-content">
      <section className="profile-card account-details-card">
        <div className="card-head">
          Account Details
          <button className="edit-profile-btn" onClick={() => setIsEditingProfile(!isEditingProfile)}>
            {isEditingProfile ? '✖' : '✎'}
          </button>
        </div>
        <div className="card-body">
          <div className="profile-field">
            <label className="profile-field-label">Full Name</label><br />
            {isEditingProfile ? 
              <input className="profile-input-field" value={userData.fullName} onChange={e => setUserData({ ...userData, fullName: e.target.value })} /> : 
              <strong>{userData.fullName}</strong>
            }
          </div>
          <div className="profile-field">
            <label className="profile-field-label">Email ID</label><br />
            {isEditingProfile ? 
              <input className="profile-input-field" value={userData.email} onChange={e => setUserData({ ...userData, email: e.target.value })} /> : 
              <strong>{userData.email}</strong>
            }
          </div>
          <div className="profile-field">
            <label className="profile-field-label">Mobile</label><br />
            {isEditingProfile ? 
              <input className="profile-input-field" value={userData.mobile} onChange={e => setUserData({ ...userData, mobile: e.target.value })} /> : 
              <strong>{userData.mobile}</strong>
            }
          </div>
          {isEditingProfile && 
            <button className="primary-btn save-changes-btn" onClick={handleSaveProfile} disabled={isSavingProfile}>
              {isSavingProfile ? "Saving..." : "Save Changes"}
            </button>
          }
        </div>
      </section>
      <section className="profile-card addresses-card">
        <div className="card-head">Addresses</div>
        <div className="card-body">
          <div className="addresses-list-container">
            {addresses.length > 0 ? addresses.map((addr, i) => (
              <div key={i} className="addr-item">
                <div className="addr-actions">
                  <span className="addr-edit-btn" onClick={() => openModal(addr)}>✏️</span>
                  <span className="addr-delete-btn" onClick={() => confirmDeleteAddress(addr.UserAddressID || 0)}>🗑️</span>
                </div>
                <strong className="addr-name">{addr.FullName}</strong> 
                {(addr.DefaultAddress === 1) && <span className="default-badge">Default</span>}<br />
                <small className="addr-details">
                  {addr.FlatHouseNoBuilding}, {addr.AreaStreetSectorVillage}, {addr.TownCity} - {addr.Pincode}
                </small>
              </div>
            )) : <p className="no-addresses-text">No addresses found.</p>}
          </div>
          <button className="primary-btn add-address-btn" onClick={() => openModal()}>+ Add New Address</button>
        </div>
      </section>
    </main>
  );

  // Render Orders Tab
  const renderOrdersTab = () => (
    <div className="orders-container">
      <div className="unified-search-container">
        <div className="search-main-group">
          <svg className="search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6c757d" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            className="search-input-field"
            placeholder="Search by Order ID..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button className="green-search-btn">Search</button>
        </div>
        <div className="filter-group-inline">
          <select className="styled-filter-dropdown" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Status</option>
            <option value="Order Confirmed">Order Confirmed</option>
            <option value="In Process">In Process</option>
            <option value="Pick For Delivery">Pick For Delivery</option>
            <option value="Out For Delivery">Out For Delivery</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <select className="styled-filter-dropdown" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)}>
            <option value="All">All Time</option>
            <option value="Today">Today</option>
            <option value="Yesterday">Yesterday</option>
            <option value="7">Last 7 Days</option>
            <option value="30">Last 30 Days</option>
            <option value="90">Last 3 Months</option>
          </select>
        </div>
      </div>

      {isLoadingOrders ? (
        <div className="loading-container">Loading orders...</div>
      ) : filteredOrders.length > 0 ? (
        <>
          <div className="order-list-container">
            {filteredOrders.map((order, index) => {
              const isDelivered = order.DeliveryStatus.toLowerCase().includes('delivered');
              const deliveryDate = order.DeliveryDate ? formatDate(order.DeliveryDate) : null;
              const itemCount = order.TotalItems || 1;

              return (
                <div key={index} className="order-list-item">
                  <div className="order-list-header">
                    <div className="order-list-name">
                      Order #{order.TransactionID}
                    </div>
                    <div className="order-list-status-text" style={{
                      color: getStatusColor(order.DeliveryStatus)
                    }}>
                      {order.DeliveryStatus}
                    </div>
                  </div>
                  
                  <div className="order-list-content">
                    <div className="order-list-details">
                      <div className="order-list-price">
                        {formatCurrency(order.Total)}
                      </div>
                      
                      <div className="order-list-specs">
                        <div className="order-list-spec-item">
                          <span className="payment-label">Payment:</span>
                          <span className="payment-value">{order.PaymentMode}</span>
                          <span className="order-list-items-badge">{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
                        </div>
                      </div>

                      <div className="order-list-delivery">
                        {isDelivered && deliveryDate 
                          ? `Delivered on ${deliveryDate}`
                          : `Ordered on ${formatDate(order.CreatedDate)}`
                        }
                      </div>
                      
                      <div className="order-list-address-full">
                        <span className="address-label">📍 </span>
                        <span className="address-value">{order.UserAddress}</span>
                      </div>
                    </div>

                    <div className="order-list-actions">
                      <button
                        className="order-list-primary-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOrderDetailsNavigation(order);
                        }}
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="summary-section">
            <div className="summary-header">ORDERS SUMMARY</div>
            <div className="summary-table-wrapper">
              <table className="summary-table">
                <thead>
                  <tr>
                    <th className="col-name">ORDER ID</th>
                    <th className="col-qty">ITEMS</th>
                    <th className="col-price">TOTAL</th>
                    <th className="col-status">STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order, index) => {
                    const itemCount = order.TotalItems || 1;
                    
                    return (
                      <tr key={index}>
                        <td className="col-name">
                          <div className="order-id-container">
                            <span className="order-id">#{order.TransactionID}</span>
                            <span className="order-date">{formatDate(order.CreatedDate)}</span>
                          </div>
                        </td>
                        <td className="col-qty">{itemCount}</td>
                        <td className="col-price">{formatCurrency(order.Total)}</td>
                        <td className="col-status">
                          <span className="order-status-text" style={{ 
                            color: getStatusColor(order.DeliveryStatus)
                          }}>
                            {order.DeliveryStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="continue-shopping-container">
            <button className="primary-btn continue-shopping-btn" onClick={() => navigate('/')}>
              Continue Shopping
            </button>
          </div>
        </>
      ) : (
        <div className="empty-orders-state">
          <div className="empty-icon">📦</div>
          <h3>No Orders Found</h3>
          <p>Try adjusting your filters or start shopping!</p>
          <button 
            className="primary-btn"
            onClick={() => navigate('/')}
          >
            Start Shopping
          </button>
        </div>
      )}
    </div>
  );

  // Render Address Modal
  const renderAddressModal = () => (
    showAddressModal && (
      <div className="modal-backdrop">
        <div className="modal-content">
          <h4 className="modal-title">{editingAddressId !== null ? "Edit Address" : "Add New Address"}</h4>
          <div className="modal-field">
            <label className="modal-label">Full Name</label>
            <input 
              type="text" 
              className="modal-input" 
              value={formData.fullName} 
              onChange={e => setFormData({ ...formData, fullName: e.target.value })} 
            />
          </div>
          <div className="modal-field">
            <label className="modal-label">Mobile Number</label>
            <input 
              type="text" 
              className="modal-input" 
              value={formData.mobile} 
              onChange={e => setFormData({ ...formData, mobile: e.target.value })} 
            />
          </div>
          <div className="modal-field">
            <label className="modal-label">PinCode</label>
            <select 
              className="modal-select" 
              value={formData.pincodeId} 
              onChange={handlePincodeChange}
            >
              <option value="">Select PinCode</option>
              {pincodeList.map((p, idx) => (
                <option key={`pincode-${p.PincodeID || idx}`} value={p.PincodeID}>{p.Pincode}</option>
              ))}
            </select>
          </div>
          <div className="modal-field">
            <label className="modal-label">Town/City</label>
            <input 
              type="text" 
              className="modal-input-readonly" 
              value={formData.city} 
              placeholder="Select PinCode first" 
              readOnly 
            />
          </div>
          <div className="modal-field">
            <label className="modal-label">Flat/House/Building No.</label>
            <input 
              type="text" 
              className="modal-input" 
              value={formData.houseNo} 
              onChange={e => setFormData({ ...formData, houseNo: e.target.value })} 
            />
          </div>
          <div className="modal-field">
            <label className="modal-label">Area/Street/Sector/Village</label>
            <input 
              type="text" 
              className="modal-input" 
              value={formData.area} 
              onChange={e => setFormData({ ...formData, area: e.target.value })} 
            />
          </div>
          <div className="modal-field">
            <label className="modal-label">Landmark</label>
            <input 
              type="text" 
              className="modal-input" 
              value={formData.landmark} 
              onChange={e => setFormData({ ...formData, landmark: e.target.value })} 
            />
          </div>
          <div className="modal-checkbox-container">
            <input 
              type="checkbox" 
              className="modal-checkbox" 
              checked={formData.isDefault} 
              onChange={() => setFormData({ ...formData, isDefault: !formData.isDefault })} 
            />
            <label className="modal-checkbox-label">Make default address</label>
          </div>
          <div className="modal-actions">
            <button 
              className="primary-btn modal-save-btn" 
              onClick={handleSaveAddress} 
              disabled={isSavingAddress}
            >
              {isSavingAddress ? "Saving..." : (editingAddressId ? "Update" : "Add")}
            </button>
            <button 
              className="modal-cancel-btn" 
              onClick={() => setShowAddressModal(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    )
  );

  return (
    <div className="profile-page-wrapper">
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        message="Are you sure you want to delete this address?"
        onConfirm={() => confirmDialog.addressId && handleDeleteAddress(confirmDialog.addressId)}
        onCancel={() => setConfirmDialog({ isOpen: false, addressId: null })}
      />
      <div className="profile-wrapper">
        {showBackToTop && <div className="back-to-top" onClick={scrollToTop} title="Back to Top">↑</div>}
        
        <aside className="profile-sidebar">
          <div className="sidebar-profile-info">
            {/* Home Button at Top Left Corner */}
            <div className="home-button" onClick={() => navigate('/')} title="Go to Home">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                <polyline points="9 22 9 12 15 12 15 22"></polyline>
              </svg>
            </div>
            <div className="profile-pic-container" onClick={handleImageClick}>
              <img src={profilePic} alt="User Profile" className="profile-pic-img" />
            </div>
            <input type="file" id="profileFileInput" className="file-input-hidden" accept="image/*" onChange={handleFileChange} />
            <h5 className="sidebar-user-name">{userData.fullName}</h5>
          </div>
          <ul className="sidebar-nav-list">
            <li className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>👤 My Profile</li>
            <li className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>📦 My Orders</li>
          </ul>
        </aside>

        <div className="profile-content-container">
          {activeTab === 'profile' ? renderProfileTab() : renderOrdersTab()}
        </div>
        
        {renderAddressModal()}
      </div>
    </div>
  );
};

export default ProfilePage;