// import { useEffect, useMemo, useState } from "react";
// import Sidebar from "../../partials/Sidebar";
// import Header from "../../partials/Header";
// import { httpDelete, httpGet, httpPost, httpPut, API_BASE_URL_Image } from "../../services/http.service";
// import { da } from "date-fns/locale";

// interface OfferRecord {
//   ProductOfferID: number;
//   ProductOfferName: string;
//   OfferStartDate: string;
//   OfferEndDate: string;
//   CategoryID: number;
//   CategoryName?: string;
//   ProductID: number;
//   Notes: string;
//   ShowNotes: number;
//   Images: string;
//   IsDeleted: number;
// }


// const getFullImageUrl = (path: string) => {
//   if (!path) return "https://via.placeholder.com/150?text=No+Image";
//   if (path.startsWith("http")) return path;
//   const cleanPath = path.startsWith("/") ? path.substring(1) : path;
//   return `http://56.152.66.148.host.secureserver.net:7000/api/getimage/${cleanPath}`;
// };

// const OfferDetails = () => {
//   const [sidebarOpen, setSidebarOpen] = useState(false);
//   const [offers, setOffers] = useState<OfferRecord[]>([]);
//   const [categories, setCategories] = useState<any[]>([]);
//   const [allProducts, setAllProducts] = useState<any[]>([]);
//   const [filteredProducts, setFilteredProducts] = useState<any[]>([]);

//   const [loading, setLoading] = useState(true);
//   const [search, setSearch] = useState("");
//   const [isModalOpen, setIsModalOpen] = useState(false);
//   const [popupMessage, setPopupMessage] = useState("");
//   const [deleteId, setDeleteId] = useState<number | null>(null);

//   const [imageFiles, setImageFiles] = useState<FileList | null>(null);
//   const [previewImage, setPreviewImage] = useState<string | null>(null);

//   const pincodeId = localStorage.getItem("pincodeId") || "0";

  
// const [searchTerm, setSearchTerm] = useState("");
//    const [currentPage, setCurrentPage] = useState(1);
//   const [itemsPerPage, setItemsPerPage] = useState(5);
//   const [formData, setFormData] = useState<any>({
//     ProductOfferID: null,
//     ProductOfferName: "",
//     OfferStartDate: "",
//     OfferEndDate: "",
//     CategoryID: "",
//     ProductID: "",
//     Notes: "",
//     ShowNotes: 1,
//     Images: "",
//     StoreID: 3,
//     StoreProductID: 42,
//     CreatedBy: 148,
//     UpdatedBy: 148,
//     IsDeleted: 0,
//   });

//   const showPopup = (msg: string) => {
//     setPopupMessage(msg);
//     setTimeout(() => setPopupMessage(""), 2000);
//   };

//   // ================= FETCH OFFERS =================
//  const fetchOffers = async () => {
//   try {
//     console.log("Fetching offers for pincode:", pincodeId);

//     setLoading(true);
//     const res = await httpGet(`/products/getProductOffers/${pincodeId}`);
//     const data = res.data?.data || [];
// console.log("Fetched offers:",res, data);
//     setOffers(data);
//   } catch (err) {
//     console.error("Fetch Error:", err);
//   } finally {
//     setLoading(false);
//   }
// };


// useEffect(() => {
//     fetchOffers();
//   console.log("Offers updated:", offers);
// }, []);

// useEffect(() => {
//   setCurrentPage(1);
// }, [searchTerm]);
// useEffect(() => {
//   setCurrentPage(1);
// }, [itemsPerPage, searchTerm]);

//   // ================= OPEN MODAL =================
//   const handleOpenModal = async (item: OfferRecord | null = null) => {
//     setIsModalOpen(true);
//     try {
//       const [catRes, prodRes]: any = await Promise.all([
//         httpGet("/categories"),
//         httpGet("/products"),
//       ]);

//       const cats = catRes.data?.data || [];
//       const prods = prodRes.data?.data || [];

//       setCategories(cats);
//       setAllProducts(prods);

//       if (item) {
//         setFormData({
//           ...item,
//           OfferStartDate: item.OfferStartDate?.split("T")[0] || "",
//           OfferEndDate: item.OfferEndDate?.split("T")[0] || "",
//           ShowNotes: item.ShowNotes ? 1 : 0,
//         });

//         setFilteredProducts(
//           prods.filter((p: any) => String(p.CategoryID) === String(item.CategoryID))
//         );

//         setPreviewImage(getFullImageUrl(item.Images));
//       } else {
//         resetForm();
//       }
//     } catch (err) {
//       console.error("Modal Error:", err);
//     }
//   };

//   const resetForm = () => {
//     setFormData({
//       ProductOfferID: null,
//       ProductOfferName: "",
//       OfferStartDate: "",
//       OfferEndDate: "",
//       CategoryID: "",
//       ProductID: "",
//       Notes: "",
//       ShowNotes: 1,
//       Images: "",
//       StoreID: 3,
//       StoreProductID: 42,
//       CreatedBy: 148,
//       UpdatedBy: 148,
//       IsDeleted: 0,
//     });
//     setPreviewImage(null);
//     setImageFiles(null);
//     setFilteredProducts([]);
//   };

//   const handleCategoryChange = (catId: string) => {
//     setFormData({ ...formData, CategoryID: catId, ProductID: "" });
//     setFilteredProducts(
//       allProducts.filter((p) => String(p.CategoryID) === String(catId))
//     );
//   };

  
//   // ================= IMAGE UPLOAD =================
//   const uploadImage = async () => {
//     if (!imageFiles || imageFiles.length === 0) return formData.Images;

//     const fd = new FormData();
//     fd.append("file", imageFiles[0]);
//     fd.append("productID", String(formData.ProductID || 0));
//     fd.append("type", "product");

//     try {
//       const res: any = await httpPost("/uploadproductimage", fd, {
//         headers: { "Content-Type": "multipart/form-data" },
//       });
//       return res.data?.fullPath || formData.Images;
//     } catch {
//       return formData.Images;
//     }
//   };

//   // ================= SAVE =================
//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     try {
//       setLoading(true);

//       const imagePath = await uploadImage();

//       const payload = {
//         ...formData,
//         CategoryID: Number(formData.CategoryID),
//         ProductID: Number(formData.ProductID),
//         Images: imagePath,
//         ShowNotes: formData.ShowNotes ? 1 : 0,
//       };

//       if (formData.ProductOfferID) {
//         await httpPut("/products/productoffers", payload);
//         showPopup("Offer updated successfully");
//       } else {
//         await httpPost("/products/productoffers", payload);
//         showPopup("Offer created successfully");
//       }

//       setIsModalOpen(false);
//       fetchOffers();
//     } catch (err) {
//       console.error("Save Error:", err);
//       alert("Operation failed");
//     } finally {
//       setLoading(false);
//     }
//   };

//   // ================= DELETE =================
//   const handleDelete = async () => {
//     if (!deleteId) return;
//     try {
//       await httpDelete(`/products/productoffers/${deleteId}`);
//       showPopup("Deleted successfully");
//       setDeleteId(null);
//       fetchOffers();
//     } catch (err) {
//       console.error(err);
//     }
//   };

//   // ================= FILTER =================
//   const filteredOffers = useMemo(() => {
//     return offers.filter((o) =>
//       o.ProductOfferName?.toLowerCase().includes(search.toLowerCase())
//     );
//   }, [offers, search]);

//   const totalPages = Math.ceil(filteredOffers.length / itemsPerPage);

// const paginatedOffers = filteredOffers.slice(
//   (currentPage - 1) * itemsPerPage,
//   currentPage * itemsPerPage
// );

//   return (
//     <div className="flex h-screen overflow-hidden">
//       <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
//       <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
//         <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

//          <main className="grow bg-gray-50 dark:bg-gray-900">
//   <div className="px-6 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
//   <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
//     <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold">
//                 Offer Management
//               </h1>
//               <input
//                 placeholder="🔍 Search..."
//                 className="border rounded px-3 py-2 w-60 h-9
//                  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
    
//                 value={search}
//                 onChange={(e) => setSearch(e.target.value)}
//               />
//             </div>

//             <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5  mt-4 mb-6">
//               <div className="overflow-x-auto">
//                 <table className="table-auto w-full">
//                <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
//                   <tr >
                    
//                     <th className="p-3 text-center">#</th>
//                      <th className="p-2 text-left">Image</th>
//                      <th className="p-2 text-left">Offer</th>
//                     <th className="p-2 text-left">Validity</th>
//                     <th className="p-2 text-center">Action</th>
//                   </tr>
//                 </thead>

//                 <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
//                   {loading ? (
//                     <tr>
//                       <td colSpan={5} className="text-center p-4">
//                         Loading...
//                       </td>
//                     </tr>
//                   ) : filteredOffers.length === 0 ? (
//                     <tr>
//                       <td colSpan={5} className="text-center p-4">
//                         No data
//                       </td>
//                     </tr>
//                   ) : (
//                     paginatedOffers.map((o, i) => (
//                       <tr key={o.ProductOfferID} >
//                         <td className="p-2 text-center font-medium text-gray-600">{i + 1}</td>
//                         <td>
//                           <img
//                             src={getFullImageUrl(o.Images)}
//                             className="h-20 w-25 mt-2 mb-2 object-cover rounded"
//                           />
//                         </td>
//                         <td>{o.ProductOfferName}</td>
//                         <td>
//                           {o.OfferStartDate?.split("T")[0]} →{" "}
//                           {o.OfferEndDate?.split("T")[0]}
//                         </td>
//                         <td className="text-center">
//                           <button onClick={() => handleOpenModal(o)}
//                           className="text-gray-500
//                           hover:text-blue-600
//                           transition
//                           transform
//                           hover:scale-120 mr-2">
//                             ✏️</button>
//                           <button onClick={() => setDeleteId(o.ProductOfferID)}
//                           className="
//                           text-gray-500
//                           hover:text-blue-600
//                           transition
//                           transform
//                           hover:scale-120 ">
//                             🗑️
//                           </button>
//                         </td>
//                       </tr>
//                     ))
//                   )}
//                 </tbody>
                
//               </table>
//               </div>
//             </div>
//           </div>

//           <button
//             onClick={() => handleOpenModal()}
//             className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
//                          w-10 h-10 text-2xl font-bold rounded 
//                          shadow-lg flex items-center justify-center z-50"
//             >
//             +
//           </button>


//           {totalPages > 1 && (

//   <div className="flex justify-between items-center px-6 pb-6">
//     <span className="text-sm text-gray-600 dark:text-gray-400">
//       Page {currentPage} of {totalPages}
//     </span>

//     <div className="flex gap-2">
//       <button
//         disabled={currentPage === 1}
//         onClick={() => setCurrentPage(p => p - 1)}
//         className={`px-3 py-1 rounded ${
//           currentPage === 1
//             ? "bg-gray-300 cursor-not-allowed"
//             : "bg-green-600 text-white hover:bg-green-700"
//         }`}
//       >
//         Prev
//       </button>

//       <button
//         disabled={currentPage === totalPages}
//         onClick={() => setCurrentPage(p => p + 1)}
//         className={`px-3 py-1 rounded ${
//           currentPage === totalPages
//             ? "bg-gray-300 cursor-not-allowed"
//             : "bg-green-600 text-white hover:bg-green-700"
//         }`}
//       >
//         Next
//       </button>
//     </div>
//   </div>
// )}
          
//         </main>


//         {deleteId && (
//         <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
//                   <div className="bg-white dark:bg-gray-800 rounded-xl w-96 p-4">
//              <h3 className="text-lg text-white bg-green-700 h-8 text-center font-semibold mb-4">
//               Confirm delete</h3>
//               <p className="mb-4">Are you sure you want to delete this offer?</p>
//              <div className="flex justify-end gap-2">
//               <button onClick={() => setDeleteId(null)} className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded">Cancel</button>
//               <button onClick={handleDelete} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded">Delete</button>
//             </div>
//           </div>
//         </div>
//       )}


//         {popupMessage && (
//           <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-green-500 text-white px-6 py-2 rounded-full shadow-lg">
//             ✅ {popupMessage}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default OfferDetails;
import { useEffect, useMemo, useState } from "react";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import {
  httpDelete,
  httpGet,
  httpPost,
  httpPut,
  httpUploadImage,
} from "../../services/http.service";
 
interface OfferRecord {
  ProductOfferID: number;
  ProductOfferName: string;
  OfferStartDate: string;
  OfferEndDate: string;
  CategoryID: number;
  CategoryName?: string;
  ProductID: number;
  Notes: string;
  ShowNotes: number;
  Images: string;
  IsDeleted: number;
}
 
const OfferDetails = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [offers, setOffers] = useState<OfferRecord[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentOffer, setCurrentOffer] = useState<OfferRecord | null>(null);
  const [deleteOfferId, setDeleteOfferId] = useState<number | null>(null);
  const [popupMessage, setPopupMessage] = useState("");
  const [profileIcon, setProfileIcon] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [uploadedImagePath, setUploadedImagePath] = useState<string | null>(null);
 
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);
 
  const [formData, setFormData] = useState<any>({
    ProductOfferName: "",
    OfferStartDate: "",
    OfferEndDate: "",
    CategoryID: "",
    ProductID: "",
    Notes: "",
    ShowNotes: 1,
    StoreID: 3,
    StoreProductID: 42,
  });
 
  const getImageUrl = (path: string) => {
    if (!path) return null;
    if (path.startsWith("http")) return path;
    const cleanPath = path.startsWith("/") ? path.slice(1) : path;
    return `http://56.152.66.148.host.secureserver.net:7000/api/getimage/${cleanPath}`;
  };
 
  const showPopup = (msg: string) => {
    setPopupMessage(msg);
    setTimeout(() => setPopupMessage(""), 2000);
  };
 
  const fetchOffers = async () => {
    try {
      setLoading(true);
      const res = await httpGet("/products/getProductOffers/5");
      setOffers(res.data?.data || []);
    } catch (err) {
      console.error("Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };
 
  useEffect(() => {
    fetchOffers();
  }, []);
 
  const openModal = async (offer?: OfferRecord) => {
    try {
      const [catRes, prodRes]: any = await Promise.all([
        httpGet("/categories"),
        httpGet("/products"),
      ]);
      const cats = catRes.data?.data || [];
      const prods = prodRes.data?.data || [];
      setCategories(cats);
      setAllProducts(prods);
 
      if (offer) {
        setCurrentOffer(offer);
        setFormData({
          ...offer,
          OfferStartDate: offer.OfferStartDate?.split("T")[0] || "",
          OfferEndDate: offer.OfferEndDate?.split("T")[0] || "",
        });
        setUploadedImagePath(offer.Images || null);
        setFilteredProducts(prods.filter((p: any) => Number(p.CategoryID) === Number(offer.CategoryID)));
      } else {
        setCurrentOffer(null);
        setFormData({
          ProductOfferName: "", OfferStartDate: "", OfferEndDate: "",
          CategoryID: "", ProductID: "", Notes: "", ShowNotes: 1,
          StoreID: 3, StoreProductID: 42,
        });
        setUploadedImagePath(null);
        setFilteredProducts([]);
      }
      setPreviewImage(null);
      setProfileIcon(null);
      setIsModalOpen(true);
    } catch (err) { console.error(err); }
  };
 
  const closeModal = () => {
    setIsModalOpen(false);
    setProfileIcon(null);
    setPreviewImage(null);
    setUploadedImagePath(null);
  };
 
  const handleCategoryChange = (catId: string) => {
    const numericId = Number(catId);
    setFormData({ ...formData, CategoryID: numericId, ProductID: "" });
    setFilteredProducts(allProducts.filter((p) => Number(p.CategoryID) === numericId));
  };
 
  const handleSave = async () => {
    if (!formData.ProductOfferName.trim()) return;
    const payload = {
      ...formData,
      CategoryID: Number(formData.CategoryID),
      ProductID: Number(formData.ProductID),
      Images: uploadedImagePath,
      ShowNotes: formData.ShowNotes ? 1 : 0,
      CreatedBy: 148, UpdatedBy: 148, IsDeleted: 0,
    };
    try {
      if (currentOffer) {
        payload.ProductOfferID = currentOffer.ProductOfferID;
        await httpPut("/products/productoffers", payload);
      } else {
        await httpPost("/products/productoffers", payload);
      }
      await fetchOffers();
      showPopup(currentOffer ? "Offer updated successfully" : "Offer created successfully");
      closeModal();
    } catch (err) { console.error("Save failed", err); }
  };
 
  const confirmDelete = async () => {
    try {
      if (deleteOfferId) {
        await httpDelete(`/products/productoffers/${deleteOfferId}`);
        showPopup("Offer deleted successfully");
        await fetchOffers();
      }
    } catch (err) { console.error(err); }
    finally { setDeleteOfferId(null); }
  };
 
  const filteredOffers = useMemo(() => {
    return offers.filter((o) => o.ProductOfferName?.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [offers, searchTerm]);
 
  const totalPages = Math.ceil(filteredOffers.length / itemsPerPage);
  const paginatedOffers = filteredOffers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
 
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
 
        <main className="grow bg-gray-50 dark:bg-gray-900">
          {/* Header Section Spacing matching Category code */}
          <div className="px-6 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
              <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold">
                Offer Details
              </h1>
 
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="🔍 Search offer"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="border rounded px-3 py-2 w-60 h-9 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
 
              {/* Floating Add Button matching Category style */}
              <button
                onClick={() => openModal()}
                className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white
                           w-10 h-10 text-2xl font-bold rounded
                           shadow-lg flex items-center justify-center z-50"
              >
                +
              </button>
            </div>
          </div>
 
          {/* Table Section with matched spacing (ml-8 mr-8 mb-6) */}
          <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5 ml-8 mr-8 mb-6">
            <div className="overflow-x-auto">
              <table className="table-auto w-full">
                <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr>
                    <th className="p-3 text-center">#</th>
                    <th className="p-2 whitespace-nowrap">
                      <div className="font-semibold text-left">Offer Name</div>
                    </th>
                    <th className="p-2 whitespace-nowrap text-center">
                      <div className="font-semibold">Offer Image</div>
                    </th>
                    <th className="p-2 whitespace-nowrap">
                      <div className="font-semibold text-left">Validity</div>
                    </th>
                    <th className="p-2 whitespace-nowrap">
                      <div className="font-semibold text-center">Actions</div>
                    </th>
                  </tr>
                </thead>
                <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
                  {loading ? (
                    <tr><td colSpan={5} className="p-8 text-center text-gray-400 italic">Loading...</td></tr>
                  ) : paginatedOffers.length === 0 ? (
                    <tr><td colSpan={5} className="p-8 text-center text-gray-400">No records found</td></tr>
                  ) : (
                    paginatedOffers.map((o, index) => (
                      <tr key={o.ProductOfferID}>
                        <td className="p-2 text-center text-gray-500">
                          {(currentPage - 1) * itemsPerPage + index + 1}
                        </td>
                        <td className="p-2 whitespace-nowrap font-medium text-gray-800 dark:text-gray-100">
                          {o.ProductOfferName}
                        </td>
                        <td className="p-2 text-center align-middle">
                          <div className="flex justify-center">
                            {o.Images ? (
                              <img src={getImageUrl(o.Images)} alt="" className="h-15 w-20 rounded object-cover border dark:border-gray-700" />
                            ) : (
                              <div className="h-12 w-20 rounded bg-gray-200 dark:bg-gray-700" />
                            )}
                          </div>
                        </td>
                        <td className="p-2 whitespace-nowrap text-gray-600 dark:text-gray-400">
                          {o.OfferStartDate?.split("T")[0]} to {o.OfferEndDate?.split("T")[0]}
                        </td>
                        <td className="p-2 whitespace-nowrap text-center">
                          <div className="flex justify-center gap-2">
                            <button onClick={() => openModal(o)} className="text-gray-500 hover:text-blue-600 transition transform hover:scale-125">✏️</button>
                            <button onClick={() => setDeleteOfferId(o.ProductOfferID)} className="text-gray-500 hover:text-red-600 transition transform hover:scale-125">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
 
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center px-6 pb-6 ml-8 mr-8">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => p - 1)}
                  className={`px-3 py-1 rounded ${currentPage === 1 ? "bg-gray-300 cursor-not-allowed" : "bg-green-600 text-white hover:bg-green-700"}`}
                >
                  Prev
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(p => p + 1)}
                  className={`px-3 py-1 rounded ${currentPage === totalPages ? "bg-gray-300 cursor-not-allowed" : "bg-green-600 text-white hover:bg-green-700"}`}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
 
      {/* Add / Edit Modal - UI and Color same as Category Code */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md p-4 overflow-auto max-h-[90vh]">
            <h3 className="text-lg text-white font-semibold w-full bg-green-700 h-10 flex items-center justify-center mb-4 rounded">
              {currentOffer ? "Edit Offer" : "Add Offer"}
            </h3>
 
            <div className="space-y-4 px-2">
              <div>
                <label className="block mb-1 text-gray-700 dark:text-gray-400 text-sm">Offer Name</label>
                <input
                  className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                  value={formData.ProductOfferName}
                  onChange={(e) => setFormData({ ...formData, ProductOfferName: e.target.value })}
                />
              </div>
 
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 text-gray-700 dark:text-gray-400 text-sm">Start Date</label>
                  <input type="date" className="w-full border rounded px-2 py-2 dark:bg-gray-700 text-sm" value={formData.OfferStartDate} onChange={(e) => setFormData({ ...formData, OfferStartDate: e.target.value })} />
                </div>
                <div>
                  <label className="block mb-1 text-gray-700 dark:text-gray-400 text-sm">End Date</label>
                  <input type="date" className="w-full border rounded px-2 py-2 dark:bg-gray-700 text-sm" value={formData.OfferEndDate} onChange={(e) => setFormData({ ...formData, OfferEndDate: e.target.value })} />
                </div>
              </div>
 
              <div className="grid grid-cols-2 gap-4">
                <select className="border rounded px-2 py-2 dark:bg-gray-700 text-sm" value={formData.CategoryID} onChange={(e) => handleCategoryChange(e.target.value)}>
                  <option value="">Category</option>
                  {categories.map(c => <option key={c.CategoryID} value={c.CategoryID}>{c.CategoryName}</option>)}
                </select>
                <select className="border rounded px-2 py-2 dark:bg-gray-700 text-sm" value={formData.ProductID} onChange={(e) => setFormData({ ...formData, ProductID: e.target.value })}>
                  <option value="">Product</option>
                  {filteredProducts.map(p => <option key={p.ProductID} value={p.ProductID}>{p.ProductName}</option>)}
                </select>
              </div>
 
              <div>
                <label className="block mb-2 text-gray-700 dark:text-gray-400 text-sm">Offer Image</label>
                <div className="flex items-center gap-3">
                  <label htmlFor="offerIcon" className="cursor-pointer bg-gray-200 dark:bg-gray-700 px-4 py-2 rounded border hover:bg-gray-300 text-sm font-medium">Choose File</label>
                  <input type="file" id="offerIcon" className="hidden" onChange={async (e) => {
                    const file = e.target.files?.[0]; if (!file) return;
                    setProfileIcon(file); setPreviewImage(URL.createObjectURL(file));
                    const id = currentOffer ? currentOffer.ProductOfferID : 0;
                    const imagePath = await httpUploadImage(id, file, "product");
                    setUploadedImagePath(imagePath);
                  }} />
                  <span className="text-xs text-gray-500 truncate max-w-[150px]">{profileIcon ? profileIcon.name : "No file chosen"}</span>
                </div>
              </div>
 
              {(previewImage || uploadedImagePath) && (
                <img src={previewImage || getImageUrl(uploadedImagePath!)} className="h-20 w-32 rounded object-cover border" />
              )}
 
              <div className="flex justify-end gap-2 pt-4 border-t">
                <button className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded" onClick={closeModal}>Cancel</button>
                <button className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded" onClick={handleSave}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}
 
      {/* Delete Confirmation matched to Category logic */}
      {deleteOfferId && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-96 p-4">
            <h3 className="text-lg text-white bg-green-700 h-8 text-center font-semibold mb-4 flex items-center justify-center rounded">
              Confirm Delete
            </h3>
            <p className="mb-4 text-center">Are you sure you want to delete this offer?</p>
            <div className="flex justify-end gap-2">
              <button className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded" onClick={() => setDeleteOfferId(null)}>Cancel</button>
              <button className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded" onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
 
      {/* Success Popup */}
      {popupMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded shadow z-50">
          {popupMessage}
        </div>
      )}
    </div>
  );
};
 
export default OfferDetails;
 