// import { useLocation, useNavigate } from "react-router-dom";
// import { useState, useEffect } from "react";
// import axios from "axios";
// import "../styles/addressPage.css"

// export default function AddressPage() {
//   const navigate = useNavigate();
//   const { state } = useLocation();
//   const product = state?.product || null;

//   /* 🔹 ADDRESS STATE */
//   const [address, setAddress] = useState({
//     fullName: "",
//     mobile: "",
//     pincode: "",
//     locality: "",
//     houseNo: "",
//     area: "",
//     city: "",
//     state: "",
//     landmark: "",
//     altMobile: "",
//   });

//   /*  FETCH SAVED ADDRESS */
//   useEffect(() => {
//     axios
//       .get(
//         "http://56.152.66.148.host.secureserver.net:7000/api/userAddress/getaddressbyuserid/323"
//       )
//       .then((res) => {
//         if (res.data) {
//           setAddress({
//             fullName: res.data.fullName || "",
//             mobile: res.data.mobile || "",
//             pincode: res.data.pincode || "",
//             locality: res.data.locality || "",
//             houseNo: res.data.houseNo || "",
//             area: res.data.area || "",
//             city: res.data.city || "",
//             state: res.data.state || "",
//             landmark: res.data.landmark || "",
//             altMobile: res.data.altMobile || "",
//           });
//         }
//       })
//       .catch(() => console.log("No saved address"));
//   }, []);

//   const handleChange = (e) => {
//     setAddress({ ...address, [e.target.name]: e.target.value });
//   };

//   /* 📍 USE CURRENT LOCATION */
//   const useCurrentLocation = () => {
//     if (!navigator.geolocation) {
//       alert("Geolocation not supported");
//       return;
//     }

//     navigator.geolocation.getCurrentPosition(async (position) => {
//       const { latitude, longitude } = position.coords;

//       try {
//         const res = await axios.get(
//           `https://nominatim.openstreetmap.org/reverse`,
//           {
//             params: {
//               lat: latitude,
//               lon: longitude,
//               format: "json",
//             },
//           }
//         );

//         const data = res.data.address;

//         setAddress((prev) => ({
//           ...prev,
//           pincode: data.postcode || "",
//           locality: data.suburb || data.village || "",
//           area: data.road || "",
//           city: data.city || data.town || data.county || "",
//           state: data.state || "",
//         }));
//       } catch (err) {
//         console.log("Location fetch failed", err);
//       }
//     });
//   };

//   /* 🚀 CONTINUE */
//   const saveAndContinue = () => {
//     navigate("/order-summary", {
//       state: {
//         product,
//         address,
//       },
//     });
//   };

//   return (
//     <div className="address-container">

//       {/* 📍 LOCATION BUTTON */}
//       <div className="location-btn-wrap">
//         <button className="location-btn" onClick={useCurrentLocation}>
//           📍 Use my current location
//         </button>
//       </div>

//       <div className="address-card">
//         <div className="address-grid">
//           <input name="fullName" value={address.fullName} placeholder="Name" onChange={handleChange} />
//           <input name="mobile" value={address.mobile} placeholder="10-digit mobile number" onChange={handleChange} />
//           <input name="pincode" value={address.pincode} placeholder="Pincode" onChange={handleChange} />
//           <input name="locality" value={address.locality} placeholder="Locality" onChange={handleChange} />
//           <input name="houseNo" value={address.houseNo} placeholder="House No / Building" onChange={handleChange} />
//           <input name="area" value={address.area} placeholder="Area / Street" onChange={handleChange} />
//           <input name="city" value={address.city} placeholder="City / District" onChange={handleChange} />
//           <input name="state" value={address.state} placeholder="State" onChange={handleChange} />
//           <input name="landmark" value={address.landmark} placeholder="Landmark (Optional)" onChange={handleChange} />
//           <input name="altMobile" value={address.altMobile} placeholder="Alternate Phone (Optional)" onChange={handleChange} />
//         </div>

//         <button className="save-btn" onClick={saveAndContinue}>
//           Deliver to this Address
//         </button>
//       </div>
//     </div>
//   );
// }
