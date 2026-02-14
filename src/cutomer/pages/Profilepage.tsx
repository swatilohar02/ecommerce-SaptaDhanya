import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { API_BASE_URL_Image, httpDelete, httpGet, httpPost, httpPut } from '../../services/http.service';

const ProfilePage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
  const USER_ID = storedUser.userId || storedUser.UserID;

  const [userData, setUserData] = useState({ fullName: "", email: "", mobile: "" });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');

  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("All");

  const [pincodeList, setPincodeList] = useState([]);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [profilePic, setProfilePic] = useState("https://cdn-icons-png.flaticon.com/512/3135/3135715.png");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '', mobile: '', pincode: '',
    houseNo: '', area: '', landmark: '', city: '', state: '', isDefault: false, pincodeId: ""
  });

  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  useEffect(() => {
    if (location.state?.activeTab) setActiveTab(location.state.activeTab);
  }, [location.state]);

  useEffect(() => {
    if (!USER_ID) { navigate('/'); return; }
    fetchUserData();
    fetchUserAddresses();
    loadPincodes();
  }, [USER_ID]);

  useEffect(() => {
    if (activeTab === 'orders' && USER_ID) fetchUserOrders();
  }, [activeTab]);

  const fetchUserOrders = async () => {
    setIsLoadingOrders(true);
    try {
      const response = await httpGet(`/transactions/getuserorders/${USER_ID}`);
      const data = response.data?.data || [];
      setOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter(ord => {
      const productName = ord.ProductName || "";
      const matchesSearch = productName.toLowerCase().includes(searchInput.toLowerCase().trim());
      const matchesStatus = statusFilter === "All" || ord.DeliveryStatus === statusFilter;

      let matchesDate = true;
      if (dateFilter !== "All") {
        const orderDate = new Date(ord.CreatedDate);
        const now = new Date();
        if (dateFilter === "30") {
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(now.getDate() - 30);
          matchesDate = orderDate >= thirtyDaysAgo;
        } else if (dateFilter === "180") {
          const sixMonthsAgo = new Date();
          sixMonthsAgo.setMonth(now.getMonth() - 6);
          matchesDate = orderDate >= sixMonthsAgo;
        }
      }
      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [orders, searchInput, statusFilter, dateFilter]);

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
    } catch (error) { console.error("Error fetching user data:", error); }
  };

  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    try {
      const payload = {
        UserID: USER_ID, UserTypeID: 2, FullName: userData.fullName,
        MobileNumber: userData.mobile, EmailID: userData.email, IsDeleted: 0, UpdatedBy: USER_ID
      };
      const response = await httpPut(`/user/`, payload);
      if (response.status === 200 || response.data.success) {
        alert("Profile changes saved successfully!");
        setIsEditingProfile(false);
        await fetchUserData();
      }
    } catch (error) { alert("Failed to save changes."); } finally { setIsSavingProfile(false); }
  };

  const handleImageClick = () => document.getElementById('profileFileInput').click();

  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const uploadData = new FormData();
    uploadData.append('profileImage', file);
    uploadData.append('userId', USER_ID);
    // try {
    //   await api.post(`/user/upload-profile-pic`, uploadData, { headers: { 'Content-Type': 'multipart/form-data' } });
    //   alert("Profile picture updated!");
    //   fetchUserData();
    // } catch (error) { alert("Failed to upload image."); }
  };

  const fetchUserAddresses = async () => {
    try {
      const response = await httpGet(`/userAddress/getaddressbyuserid/${USER_ID}`);
      const data = response.data?.data || [];
      setAddresses(Array.isArray(data) ? data : []);
    } catch (error) { console.error("Error fetching addresses:", error); }
  };

  const loadPincodes = async () => {
    try {
      const response = await httpGet(`/pincode`);
      const data = response.data?.data || [];
      setPincodeList(data);
    } catch (error) { console.error("Error loading pincodes:", error); }
  };

  const handlePincodeChange = (e) => {
    const selectedPincodeId = parseInt(e.target.value);
    if (!selectedPincodeId) {
      setFormData({ ...formData, pincodeId: "", pincode: "", city: "", state: "" });
      return;
    }

    const matchedPin = pincodeList.find(p => p.PincodeID === selectedPincodeId);

    if (matchedPin) {
      setFormData({
        ...formData,
        pincode: (matchedPin.Pincode || matchedPin.pincode).toString(),
        pincodeId: selectedPincodeId.toString(),
        city: matchedPin.TownCity || matchedPin.city || "",
        state: matchedPin.State || matchedPin.state || 'Maharashtra'
      });
    }
  };

  const openModal = (addr = null) => {
    if (addr) {
      setEditingAddressId(addr.UserAddressID || addr.userAddressID);
      setFormData({
        fullName: addr.FullName || addr.fullName || '',
        mobile: addr.MobileNumber || addr.mobileNumber || '',
        pincode: (addr.Pincode || addr.pincode || "").toString(),
        houseNo: addr.FlatHouseNoBuilding || addr.flatHouseNoBuilding || '',
        area: addr.AreaStreetSectorVillage || addr.areaStreetSectorVillage || '',
        landmark: addr.Landmark || addr.landmark || '',
        city: addr.TownCity || addr.townCity || '',
        state: addr.State || addr.state || 'Maharashtra',
        isDefault: (addr.DefaultAddress === 1 || addr.defaultAddress === 1),
        pincodeId: addr.PincodeID || addr.pincodeID || ""
      });
    } else {
      setEditingAddressId(null);
      setFormData({
        fullName: userData.fullName, mobile: userData.mobile, pincode: '', houseNo: '', area: '', landmark: '', city: '', state: '', isDefault: false, pincodeId: ""
      });
    }
    setShowAddressModal(true);
  };

  const handleSaveAddress = async () => {
    if (!formData.city) return alert("Please select a Town/City.");
    setIsSavingAddress(true);
    const payload = {
      UserAddressID: editingAddressId || 0, FullName: formData.fullName, MobileNumber: formData.mobile,
      Pincode: formData.pincode, FlatHouseNoBuilding: formData.houseNo, AreaStreetSectorVillage: formData.area,
      Landmark: formData.landmark, TownCity: formData.city, State: formData.state, DefaultAddress: formData.isDefault ? 1 : 0,
      IsDeleted: 0, PincodeID: formData.pincodeId, CreatedBy: USER_ID, UpdatedBy: USER_ID, UserID: USER_ID
    };

    try {
      if (editingAddressId) { await httpPut(`/userAddress`, payload); }
      else { await httpPost(`/userAddress`, payload); }
      await fetchUserAddresses();
      setShowAddressModal(false);
      alert(editingAddressId ? "Address updated!" : "Address added!");
    } catch (error) { alert("Failed to save address"); }
    finally { setIsSavingAddress(false); }
  };

  const handleDeleteAddress = async (id) => {
    if (window.confirm("Are you sure you want to delete this address?")) {
      try { await httpDelete(`/userAddress/${id}`); fetchUserAddresses(); } catch (error) { alert("Error deleting address"); }
    }
  };

  const styles = `
    .profile-wrapper { display: flex; min-height: 92vh; background-color: #ebe9e2; color: #163d33; font-family: 'Segoe UI', sans-serif; font-size: 13px; }
    .profile-sidebar { width: 220px; background-color: #163d33; color: white; padding: 20px 0; flex-shrink: 0; }
    .nav-item { padding: 12px 25px; cursor: pointer; color: #b3c1be; transition: 0.3s; font-size: 13px; }
    .nav-item.active { background: #102a24; color: #f8f8f5; border-left: 4px solid #f8f8f5; font-weight: bold; }
    .profile-content-container { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 25px; overflow-y: auto; width: 100%; box-sizing: border-box;}
    .unified-search-container { width: 100%; max-width: 1000px; display: flex; align-items: center; gap: 10px; margin-bottom: 25px; background: white; padding: 8px 15px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.08); box-sizing: border-box; }
    .search-main-group { flex: 1; display: flex; align-items: center; border-right: 1px solid #eee; padding-right: 15px; gap: 10px; position: relative; }
    .search-input-field { flex: 1; border: none; padding: 10px; font-size: 14px; outline: none; background: transparent; width: 100%; }
    .green-search-btn { background: #163d33; color: #f8f8f5; border: none; padding: 8px 20px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 13px; }
    .filter-group-inline { display: flex; gap: 10px; }
    .styled-filter-dropdown { padding: 8px 10px; border: 1px solid #eee; border-radius: 8px; font-size: 13px; background: #f9f9f9; color: #163d33; cursor: pointer; outline: none; min-width: 110px; transition: all 0.3s ease; }
    .styled-filter-dropdown:hover, .styled-filter-dropdown:focus { border-color: #163d33; box-shadow: 0 0 10px rgba(22, 61, 51, 0.4); background: white; }
    .order-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px; width: 100%; max-width: 1000px; margin-bottom: 30px; }
    .order-card { background: white; border-radius: 15px; display: flex; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08); transition: all 0.3s ease; cursor: pointer; }
    .order-card:hover { transform: translateY(-5px); box-shadow: 0 12px 24px rgba(0,0,0,0.15); }
    .order-img { width: 140px; height: 140px; object-fit: cover; background: #fff; padding: 10px; flex-shrink: 0; }
    .order-info { padding: 18px; flex: 1; display: flex; flex-direction: column; justify-content: space-between; min-width: 0; }
    .view-details-btn { background: #163d33; color: #f8f8f5; border: none; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-size: 12px; font-weight: 600; width: fit-content; }
    .summary-section { width: 100%; max-width: 1000px; background: white; border-radius: 12px; overflow: hidden; margin-top: 30px; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
    .summary-header { background: #163d33; color: #f8f8f5; padding: 15px 20px; font-weight: bold; font-size: 14px; }
    .summary-table-wrapper { width: 100%; overflow-x: auto; }
    .summary-table { width: 100%; border-collapse: collapse; min-width: 500px; }
    .summary-table th { text-align: left; padding: 8px 10px; background: #102a24; color: #163d33; font-size: 12px; text-transform: uppercase; }
    .summary-table td { padding: 8px 10px; border-bottom: 1px solid #eee; font-size: 13px; color: #333; vertical-align: middle; }
    
    /* MODIFIED: Increased padding-left for Status to shift it further right */
    .col-name { width: 40%; }
    .col-qty { width: 10%; }
    .col-price { width: 15%; padding-right: 15px !important; }
    .col-status { width: 35%; padding-left: 50px !important; }
    
    .card-head { background: #163d33; color: #f8f8f5; padding: 10px 18px; font-weight: 600; font-size: 14px; display: flex; justify-content: space-between; align-items: center; }
    .card-body { padding: 18px; }
    .primary-btn { background: #163d33; color: #f8f8f5; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer; font-weight: bold; font-size: 13px; transition: 0.3s; }
    .primary-btn:hover { opacity: 0.9; }
    .profile-pic-container { position: relative; width: 80px; height: 80px; margin: 0 auto; border: 3px solid #f8f8f5; border-radius: 50% !important; overflow: hidden; cursor: pointer; background: #fff; }
    .modal-backdrop { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); display: flex; justify-content: center; align-items: center; z-index: 3000; padding: 20px; box-sizing: border-box; }
    .modal-content { background: white; padding: 25px; border-radius: 15px; width: 100%; max-width: 500px; max-height: 90vh; overflow-y: auto; }
    .back-to-top { position: fixed; bottom: 30px; right: 30px; background: #163d33; color: #f8f8f5; width: 45px; height: 45px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; border: 2px solid #f8f8f5; box-shadow: 0 4px 12px rgba(0,0,0,0.2); transition: 0.3s; z-index: 2000; font-size: 20px; }
    @media (max-width: 768px) {
      .profile-wrapper { flex-direction: column; }
      .profile-sidebar { width: 100%; padding: 0; position: sticky; top: 0; z-index: 1000; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
      .sidebar-profile-info { display: none; }
      .sidebar-nav-list { display: flex; width: 100%; }
      .nav-item { flex: 1; text-align: center; padding: 15px 5px; font-size: 12px; border-left: none !important; border-bottom: 3px solid transparent; }
      .nav-item.active { border-bottom: 3px solid #f8f8f5; background: #102a24; }
      .profile-content-container { padding: 15px; width: 100%; }
      .order-grid { grid-template-columns: 1fr; }
      .unified-search-container { flex-direction: column; padding: 15px; gap: 15px; height: auto; }
      .search-main-group { border-right: none; border-bottom: 1px solid #eee; padding-right: 0; padding-bottom: 12px; width: 100%; }
      .filter-group-inline { width: 100%; justify-content: space-between; }
      .styled-filter-dropdown { flex: 1; min-width: 0; }
      .order-card { flex-direction: column; }
      .order-img { width: 100%; height: 180px; }
      .order-info { padding: 15px; }
      .view-details-btn { width: 100%; text-align: center; }
      .profile-content { flex-direction: column; }
      .summary-header { font-size: 12px; }
      .back-to-top { bottom: 20px; right: 20px; width: 40px; height: 40px; }
    }
  `;

  return (
    <div className="profile-wrapper">
      <style>{styles}</style>
      
      {showBackToTop && (
        <div className="back-to-top" onClick={scrollToTop} title="Back to Top">↑</div>
      )}

      <aside className="profile-sidebar">
        <div className="sidebar-profile-info" style={{ textAlign: 'center', marginBottom: '15px' }}>
          <div className="profile-pic-container" onClick={handleImageClick}>
            <img src={profilePic} alt="User Profile" style={{width:'100%', height:'100%', objectFit:'cover'}} />
          </div>
          <input type="file" id="profileFileInput" style={{ display: 'none' }} accept="image/*" onChange={handleFileChange} />
          <h5 style={{ color: '#f8f8f5', marginTop: '10px', fontSize: '14px' }}>{userData.fullName}</h5>
        </div>
        <ul className="sidebar-nav-list" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          <li className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>👤 My Profile</li>
          <li className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>📦 My Orders</li>
        </ul>
      </aside>

      <div className="profile-content-container">
        {activeTab === 'profile' ? (
          <main className="profile-content" style={{ display: 'flex', gap: '20px', width: '100%', maxWidth: '1000px', flexWrap: 'wrap' }}>
             <section style={{flex: 1, minWidth: '300px', background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 12px rgba(0,0,0,0.08)'}}>
              <div className="card-head">Account Details
                <button style={{ background: 'none', border: 'none', color: '#f8f8f5', cursor: 'pointer' }} onClick={() => setIsEditingProfile(!isEditingProfile)}>
                  {isEditingProfile ? '✖' : '✎'}
                </button>
              </div>
              <div className="card-body">
                <div style={{ marginBottom: '12px' }}><label style={{ fontSize: '11px', color: '#666', fontWeight: 'bold' }}>Full Name</label><br />{isEditingProfile ? <input style={{ width: '100%', padding: '8px', borderRadius:'4px', border:'1px solid #ddd', boxSizing:'border-box' }} value={userData.fullName} onChange={e => setUserData({ ...userData, fullName: e.target.value })} /> : <strong>{userData.fullName}</strong>}</div>
                <div style={{ marginBottom: '12px' }}><label style={{ fontSize: '11px', color: '#666', fontWeight: 'bold' }}>Email ID</label><br />{isEditingProfile ? <input style={{ width: '100%', padding: '8px', borderRadius:'4px', border:'1px solid #ddd', boxSizing:'border-box' }} value={userData.email} onChange={e => setUserData({ ...userData, email: e.target.value })} /> : <strong>{userData.email}</strong>}</div>
                <div style={{ marginBottom: '15px' }}><label style={{ fontSize: '11px', color: '#666', fontWeight: 'bold' }}>Mobile</label><br />{isEditingProfile ? <input style={{ width: '100%', padding: '8px', borderRadius:'4px', border:'1px solid #ddd', boxSizing:'border-box' }} value={userData.mobile} onChange={e => setUserData({ ...userData, mobile: e.target.value })} /> : <strong>{userData.mobile}</strong>}</div>
                {isEditingProfile && <button className="primary-btn" style={{ width: '100%' }} onClick={handleSaveProfile} disabled={isSavingProfile}>{isSavingProfile ? "Saving..." : "Save Changes"}</button>}
              </div>
            </section>
            <section style={{flex: 1, minWidth: '300px', background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 12px rgba(0,0,0,0.08)'}}>
              <div className="card-head">Addresses</div>
              <div className="card-body">
                <div style={{ maxHeight: '400px', overflowY: 'auto', marginBottom: '15px' }}>
                  {addresses.length > 0 ? addresses.map((addr, i) => (
                    <div key={i} className="addr-item" style={{border: '1px solid #eee', padding: '12px', borderRadius: '8px', marginBottom: '10px', position: 'relative'}}>
                      <div style={{ position: 'absolute', top: '10px', right: '10px', display: 'flex', gap: '10px' }}>
                        <span style={{ cursor: 'pointer' }} onClick={() => openModal(addr)}>✏️</span>
                      <span style={{ cursor: 'pointer', color: '#d9534f' }} onClick={() => handleDeleteAddress(addr.UserAddressID || addr.userAddressID)}>🗑️</span></div>
                      <strong style={{ fontSize: '12px' }}>{addr.FullName}</strong> {(addr.DefaultAddress === 1) && <span style={{fontSize: '9px', background: '#163d33', color: '#f8f8f5', padding: '2px 6px', borderRadius: '10px', marginLeft: '8px'}}>Default</span>}<br />
                      <small>{addr.FlatHouseNoBuilding}, {addr.AreaStreetSectorVillage}, {addr.TownCity} - {addr.Pincode}</small>
                    </div>
                  )) : <p>No addresses found.</p>}
                </div>
                <button className="primary-btn" style={{ width: '100%' }} onClick={() => openModal()}>+ Add New Address</button>
              </div>
            </section>
          </main>
        ) : (
          <div style={{ width: '100%', maxWidth: '1000px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div className="unified-search-container">
              <div className="search-main-group">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6c757d" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: '5px' }}>
                  <circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input
                  className="search-input-field"
                  placeholder="Type to find orders..."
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
                  <option value="30">Last 30 Days</option>
                  <option value="180">Last 6 Months</option>
                </select>
              </div>
            </div>

            {isLoadingOrders ? (
              <div style={{ textAlign: 'center', padding: '50px' }}>Loading...</div>
            ) : filteredOrders.length > 0 ? (
              <>
                <div className="order-grid">
                  {filteredOrders.map((ord, i) => {
                    const orderId = ord.TransactionID || ord.transactionID || ord.OrderID || ord.orderId;
                    const handleDetailsNavigation = () => {
                      if (orderId) {
                        navigate(`/order-details`, {
                          state: {
                            OrderID: orderId,
                            CreatedDate: ord.CreatedDate,
                            DeliveryStatus: ord.DeliveryStatus
                          }
                        });
                      }
                    };

                    return (
                      <div key={i} className="order-card" onClick={handleDetailsNavigation}>
                        <img
                          src={ord.ProfileUrl ? `${API_BASE_URL_Image}${ord.ProfileUrl}` : "https://via.placeholder.com/140"}
                          alt={ord.ProductName}
                          className="order-img"
                          onError={(e) => { (e.target as HTMLImageElement).src = "https://via.placeholder.com/140"; }}
                        />
                        <div className="order-info">
                          <div>
                            <strong style={{ fontSize: '15px', color: '#163d33', display: 'block', marginBottom:'5px' }}>{ord.ProductName} ({ord.SubProduct || ord.subproduct}{ord.unit})</strong>
                            <div style={{ fontSize: '13px', color: '#444' }}>Price: <strong>₹{ord.CalculatedAmount || ord.Amount}</strong></div>
                            <div style={{ fontSize: '12px', color: '#666', marginTop:'4px' }}>Delivery Status: <span style={{ fontWeight: '600', color: ord.DeliveryStatus === 'Delivered' ? '#28a745' : '#163d33' }}>{ord.DeliveryStatus || "Confirmed"}</span></div>
                            <div style={{ fontSize: '11px', color: '#999', marginTop: '2px' }}>Date: {new Date(ord.CreatedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                          </div>
                          <button
                            className="view-details-btn"
                            style={{ marginTop: '12px' }}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDetailsNavigation();
                            }}
                          >
                            View Details
                          </button>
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
                          <th className="col-name">NAME</th>
                          <th className="col-qty">QTY</th>
                          <th className="col-price" style={{ textAlign: 'right' }}>PRICE</th>
                          <th className="col-status">STATUS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredOrders.map((ord, i) => (
                          <tr key={i}>
                            <td className="col-name">{ord.ProductName} ({ord.SubProduct || ord.subproduct}{ord.unit})</td>
                            <td className="col-qty">1</td>
                            <td className="col-price" style={{ textAlign: 'right' }}>₹{ord.CalculatedAmount || ord.Amount}</td>
                            <td className="col-status" style={{ color: ord.DeliveryStatus === 'Cancelled' ? '#d9534f' : '#28a745', fontWeight: 'bold' }}>
                              {ord.DeliveryStatus || "Confirmed"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <button className="primary-btn" style={{marginTop:'25px', padding:'12px 30px'}} onClick={() => navigate('/')}>Continue Shopping</button>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '50px' }}>No orders found matching your criteria.</div>
            )}
          </div>
        )}
      </div>

      {showAddressModal && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <h4 style={{ color: '#163d33', borderBottom: '2px solid #163d33', paddingBottom: '8px', marginBottom: '15px', marginTop: 0 }}>{editingAddressId !== null ? "Edit Address" : "Add New Address"}</h4>
            <div style={{ marginBottom: '10px' }}><label style={{fontSize:'12px', fontWeight:'bold'}}>Full Name</label><input type="text" value={formData.fullName} onChange={e => setFormData({ ...formData, fullName: e.target.value })} style={{width:'100%', padding:'8px', borderRadius:'4px', border:'1px solid #ddd', boxSizing:'border-box'}} /></div>
            <div style={{ marginBottom: '10px' }}><label style={{fontSize:'12px', fontWeight:'bold'}}>Mobile Number</label><input type="text" value={formData.mobile} onChange={e => setFormData({ ...formData, mobile: e.target.value })} style={{width:'100%', padding:'8px', borderRadius:'4px', border:'1px solid #ddd', boxSizing:'border-box'}} /></div>
            <div style={{ marginBottom: '10px' }}><label style={{fontSize:'12px', fontWeight:'bold'}}>PinCode</label>
              <select value={formData.pincodeId.toString()} onChange={handlePincodeChange} style={{width:'100%', padding:'8px', borderRadius:'4px', border:'1px solid #ddd'}}>
                <option value="">Select PinCode</option>
                {pincodeList.map((p, idx) => (
                  <option key={idx} value={p.PincodeID}>{p.Pincode}</option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: '10px' }}><label style={{fontSize:'12px', fontWeight:'bold'}}>Town/City</label>
            <input 
                type="text" 
                value={formData.city} 
                placeholder="Select PinCode first"
                readOnly 
                style={{width:'100%', padding:'8px', boxSizing:'border-box', background:'#f4f4f4', border:'1px solid #ccc', cursor:'not-allowed'}} 
              />
            </div>
            <div style={{ marginBottom: '10px' }}><label style={{fontSize:'12px', fontWeight:'bold'}}>Flat/House/Building No.</label><input type="text" value={formData.houseNo} onChange={e => setFormData({ ...formData, houseNo: e.target.value })} style={{width:'100%', padding:'8px', borderRadius:'4px', border:'1px solid #ddd', boxSizing:'border-box'}} /></div>
            <div style={{ marginBottom: '10px' }}><label style={{fontSize:'12px', fontWeight:'bold'}}>Area/Street/Sector/Village</label><input type="text" value={formData.area} onChange={e => setFormData({ ...formData, area: e.target.value })} style={{width:'100%', padding:'8px', borderRadius:'4px', border:'1px solid #ddd', boxSizing:'border-box'}} /></div>
            <div style={{ marginBottom: '10px' }}><label style={{fontSize:'12px', fontWeight:'bold'}}>Landmark</label><input type="text" value={formData.landmark} onChange={e => setFormData({ ...formData, landmark: e.target.value })} style={{width:'100%', padding:'8px', borderRadius:'4px', border:'1px solid #ddd', boxSizing:'border-box'}} /></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px' }}><input type="checkbox" checked={formData.isDefault} onChange={() => setFormData({ ...formData, isDefault: !formData.isDefault })} /><label style={{ fontSize: '12px' }}>Make default address</label></div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button className="primary-btn" style={{ flex: 1 }} onClick={handleSaveAddress} disabled={isSavingAddress}>
               {isSavingAddress ? "Saving..." : (editingAddressId ? "Update" : "Add")}</button>
              <button style={{ flex: 1, padding: '10px', background: 'none', border: '1px solid #163d33', borderRadius:'8px', cursor: 'pointer', fontSize:'13px' }} onClick={() => setShowAddressModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;