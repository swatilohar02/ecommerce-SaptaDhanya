// import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
// import { useState } from "react";
// import { useNavigate } from "react-router-dom";
// import L from "leaflet";

// /* Fix marker icon issue */
// delete (L.Icon.Default.prototype as any)._getIconUrl;
// L.Icon.Default.mergeOptions({
//   iconRetinaUrl:
//     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
//   iconUrl:
//     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
//   shadowUrl:
//     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
// });

// const LocationMarker = ({
//   setPosition,
// }: {
//   setPosition: (pos: [number, number]) => void;
// }) => {
//   useMapEvents({
//     click(e) {
//       setPosition([e.latlng.lat, e.latlng.lng]);
//     },
//   });

//   return null;
// };

// const MapPicker = () => {
//   const navigate = useNavigate();
//   const [position, setPosition] = useState<[number, number] | null>(null);

//   return (
//     <div className="h-screen w-full flex flex-col">
//       {/* Header */}
//       <div className="bg-green-700 text-white px-6 py-3 flex justify-between items-center">
//         <h1 className="text-lg font-semibold">Pick Location</h1>
//         <button
//           onClick={() => navigate(-1)}
//           className="bg-white text-green-700 px-4 py-1 rounded"
//         >
//           Cancel
//         </button>
//       </div>

//       {/* Map */}
//       <MapContainer
//         center={[20.5937, 78.9629]} // India center (NOT hardcoded for store)
//         zoom={5}
//         className="flex-1"
//       >
//         <TileLayer
//           attribution="© OpenStreetMap contributors"
//           url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
//         />

//         <LocationMarker setPosition={setPosition} />

//         {position && <Marker position={position} />}
//       </MapContainer>

//       {/* Footer */}
//       <div className="p-4 bg-white border-t">
//         {position ? (
//           <>
//             <p className="text-sm text-gray-600 mb-2">
//               Selected:
//               <br />
//               Latitude: <b>{position[0]}</b>
//               <br />
//               Longitude: <b>{position[1]}</b>
//             </p>

//             <button
//               onClick={() =>
//                 navigate(-1, {
//                   state: {
//                     Latitude: position[0],
//                     Longitude: position[1],
//                   },
//                 })
//               }
//               className="w-full bg-green-700 text-white py-2 rounded"
//             >
//               Confirm Location
//             </button>
//           </>
//         ) : (
//           <p className="text-center text-gray-500">
//             Tap on map to select location
//           </p>
//         )}
//       </div>
//     </div>
//   );
// };

// export default MapPicker;
