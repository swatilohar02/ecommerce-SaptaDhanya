// import React, { useEffect, useState } from "react";
// import { httpGet } from "../../services/http.service";
// import { MdLocationOn } from "react-icons/md";
// import "../../customer/styles/pincode.css";

// const Pincode = ({ onClose, onSelect }) => {
//   const [pincodes, setPincodes] = useState([]);
//   const [filtered, setFiltered] = useState([]);
//   const [search, setSearch] = useState("");
//   const [selected, setSelected] = useState(null);
//   const [loading, setLoading] = useState(false);

//   useEffect(() => {
//     setLoading(true);
//     httpGet("/pincode")
//       .then((res) => {
//         const data = res.data?.data || [];
//         setPincodes(data);
//         setFiltered(data);
//       })
//       .catch((err) => console.error("Error fetching pincodes:", err))
//       .finally(() => setLoading(false));
//   }, []);

//   const handleSearch = (e) => {
//     const value = e.target.value.toLowerCase();
//     setSearch(value);

//     setFiltered(
//       pincodes.filter(
//         (item) =>
//           item.Pincode.toString().includes(value) ||
//           item.AreaStreetSectorVillage.toLowerCase().includes(value) ||
//           item.TownCity.toLowerCase().includes(value)
//       )
//     );
//   };

//   const handleSubmit = () => {
//     if (!selected) return;

//     localStorage.setItem("pincodeId", selected.PincodeID);
// window.dispatchEvent(new Event("pincodeChanged"));

//     localStorage.setItem("pincode", selected.Pincode);
//     localStorage.setItem("address", selected.TownCity);

//     if (typeof onSelect === "function") {
//       onSelect({
//         Pincode: selected.Pincode,
//         Address: `${selected.AreaStreetSectorVillage}, ${selected.TownCity}`,
//       });
//     }

//     if (typeof onClose === "function") {
//       onClose();
//     }

//     // since other pages read localStorage once
//     window.location.reload();
//   };

//   return (
//     <div className="pincode-overlay">
//       <div className="pincode-modal">
//         <div className="pincode-header">
//           <h3>Where Should We Deliver?</h3>
//           <span className="close" onClick={onClose}>✕</span>
//         </div>

//         <div className="pincode-search">
//           <span className="search-icon">🔍</span>
//           <input
//             type="text"
//             placeholder="Search for pincode, area, or street name"
//             value={search}
//             onChange={handleSearch}
//           />
//         </div>

//         <div className="pincode-list">
//           {loading ? (
//             <p style={{ textAlign: "center", marginTop: 20 }}>Loading...</p>
//           ) : filtered.length === 0 ? (
//             <p style={{ textAlign: "center", marginTop: 20 }}>
//               No results found
//             </p>
//           ) : (
//             filtered.map((item) => (
//               <div
//                 key={item.PincodeID}
//                 className={`pincode-item ${
//                   selected?.PincodeID === item.PincodeID ? "active" : ""
//                 }`}
//                 onClick={() => setSelected(item)}
//               >
//                 <MdLocationOn size={22} color="#1a73e8" />
//                 <div className="pincode-text">
//                   <strong>{item.Pincode}</strong>
//                   <p>
//                     {item.AreaStreetSectorVillage}, {item.TownCity}, {item.State}
//                   </p>
//                 </div>
//               </div>
//             ))
//           )}
//         </div>

//         <button
//           className={`submit-btn ${selected ? "enabled" : ""}`}
//           disabled={!selected}
//           onClick={handleSubmit}
//         >
//           Submit Address
//         </button>
//       </div>
//     </div>
//   );
// };

// export default Pincode;

import React, { useEffect, useState } from "react";
import { httpGet } from "../../services/http.service";
import { MdLocationOn } from "react-icons/md";
import { FiSearch } from "react-icons/fi";
import "../../customer/styles/pincode.css";

const Pincode = ({ onClose, onSelect }) => {
  const [pincodes, setPincodes] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    httpGet("/pincode")
      .then((res) => {
        const data = res.data?.data || [];
        setPincodes(data);
        setFiltered(data);
      })
      .catch((err) => console.error("Error fetching pincodes:", err))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    const value = e.target.value.toLowerCase();
    setSearch(value);

    setFiltered(
      pincodes.filter(
        (item) =>
          item.Pincode.toString().includes(value) ||
          item.AreaStreetSectorVillage?.toLowerCase().includes(value) ||
          item.TownCity?.toLowerCase().includes(value)
      )
    );
  };

  const handleSubmit = () => {
    if (!selected) return;

    const pincodeStr = selected.Pincode.toString();
    const address = `${selected.AreaStreetSectorVillage}, ${selected.TownCity}, ${selected.State}`;
    
    localStorage.setItem("pincodeId", selected.PincodeID);
    localStorage.setItem("pincode", pincodeStr);
    localStorage.setItem("address", address);

    window.dispatchEvent(new Event("pincodeChanged"));

    if (typeof onSelect === "function") {
      onSelect({
        Pincode: pincodeStr,
        Address: address,
      });
    }

    if (typeof onClose === "function") {
      onClose();
    }
  };

  return (
    <div className="pincode-overlay" onClick={onClose}>
      <div className="pincode-modal" onClick={(e) => e.stopPropagation()}>
        <div className="pincode-header">
          <h3>Where Should We Deliver?</h3>
          <span className="close" onClick={onClose}>✕</span>
        </div>

        <div className="pincode-search">
          <FiSearch className="search-icon" size={18} color="#163d33" />
          <input
            type="text"
            placeholder="Search for pincode, area, or street name"
            value={search}
            onChange={handleSearch}
          />
        </div>

        <div className="pincode-list">
          {loading ? (
            <div className="loading-text">Loading pincodes...</div>
          ) : filtered.length === 0 ? (
            <div className="no-results">
              {search ? "No results found" : "No pincodes available"}
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.PincodeID}
                className={`pincode-item ${
                  selected?.PincodeID === item.PincodeID ? "active" : ""
                }`}
                onClick={() => setSelected(item)}
              >
                <MdLocationOn className="pin-icon" size={22} color="#163d33" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong className="pincode-number">{item.Pincode}</strong>
                  <div className="pincode-address">
                    {item.AreaStreetSectorVillage}, {item.TownCity}, {item.State}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <button
          className={`submit-btn ${selected ? "enabled" : ""}`}
          disabled={!selected}
          onClick={handleSubmit}
        >
          Submit Address
        </button>
      </div>
    </div>
  );
};

export default Pincode;