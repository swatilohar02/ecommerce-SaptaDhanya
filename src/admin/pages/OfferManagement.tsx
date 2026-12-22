import { useEffect, useMemo, useState } from "react";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import {
  httpDelete,
  httpGet,
  httpPost,
  httpPut,
  httpUploadImage, httpGetImageUrl
} from "../../services/http.service";

interface OfferRecord {
  ProductOfferID: number;
  ProductOfferName: string;
  OfferStartDate: string;
  OfferEndDate: string;
  CategoryID: number;
  ProductID: number;
  StoreID: any;
  StoreProductID?: number;
  Notes: string;
  ShowNotes: number | boolean | null;
  Images: string;
  CategoryName?: string;
  ProductName?: string;
}

const OfferDetails = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [offers, setOffers] = useState<OfferRecord[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalLoading, setModalLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentOffer, setCurrentOffer] = useState<OfferRecord | null>(null);
  const [popupMessage, setPopupMessage] = useState("");
  // const pincode= localStorage.getItem("pincodeId");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [uploadedImagePath, setUploadedImagePath] = useState<string | null>(null);
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const pincodeId = Number(localStorage.getItem("pincodeId") || user?.pincodeId || 0);
  const storeId = Number(localStorage.getItem("storeId") || 0);
  const userId = Number(user?.userId || 0);
  const [deleteOfferId, setDeleteOfferId] = useState<number | null>(null);
  const [formData, setFormData] = useState<any>({
    ProductOfferName: "",
    OfferStartDate: "",
    OfferEndDate: "",
    CategoryID: "",
    ProductID: "",
    StoreProductID: 0,
    StoreID: storeId,
    Notes: "",
    ShowNotes: 0,
  });



  const fetchOffers = async () => {
    try {
      setLoading(true);
      const res = await httpGet(`/products/getProductOffers/${pincodeId}`);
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
    setIsModalOpen(true);
    setModalLoading(true);

    try {
      const catRes = await httpGet("/categories");
      setCategories(catRes.data?.data || []);

      if (offer) {
        setCurrentOffer(offer);
        setFormData({
          ...offer,
          OfferStartDate: offer.OfferStartDate?.split("T")[0] || "",
          OfferEndDate: offer.OfferEndDate?.split("T")[0] || "",
          ShowNotes: offer.ShowNotes ? 1 : 0,
        });

        setUploadedImagePath(offer.Images || "");
        setPreviewImage(httpGetImageUrl(offer.Images));
        await fetchProducts(offer.CategoryID);
      } else {
        resetForm();
      }
    } catch (err) {
      console.error("Modal Init Error:", err);
    } finally {
      setModalLoading(false);
    }
  };

  const resetForm = () => {
    setCurrentOffer(null);
    setFormData({
      ProductOfferName: "",
      OfferStartDate: "",
      OfferEndDate: "",
      CategoryID: "",
      ProductID: "",
      StoreProductID: 0,
      StoreID: storeId,
      Notes: "",
      ShowNotes: 0,
    });
    setFilteredProducts([]);
    setUploadedImagePath("");
    setPreviewImage(null);
  };

  // const fetchProducts = async (catId: number) => {
  //   try {
  //     const res = await httpGet(`/products/getProductsByCategory/${catId}/1`);
  //     setFilteredProducts(res.data?.data || []);
  //   } catch (err) {
  //     console.error("Product fetch error:", err);
  //   }
  // };
  const fetchProducts = async (catId: number) => {
    try {
      const res = await httpGet(
        `/products/getProductsByCategory/${catId}/${pincodeId}/${storeId}`
      );
      setFilteredProducts(res.data?.data || []);
    } catch (err) {
      console.error("Product fetch error:", err);
    }
  };

  const handleProductChange = (prodId: string) => {
    const id = Number(prodId);
    const selectedProd = filteredProducts.find((p) => p.ProductID === id);

    if (selectedProd) {
      setFormData({
        ...formData,
        ProductID: id,
        StoreProductID: selectedProd.StoreProductID || 0,
        StoreID: selectedProd.StoreID || "",
      });
    } else {
      setFormData({ ...formData, ProductID: id });
    }
  };

  const handleSave = async () => {
    if (!formData.ProductOfferName || !formData.ProductID) {
      alert("Please fill required fields (Offer Name & Product).");
      return;
    }

    const payload = {
      ...formData,
      Images: uploadedImagePath || "",
      CreatedBy: userId,
      UpdatedBy: userId,
      IsDeleted: 0,
    };

    try {
      setModalLoading(true);
      if (currentOffer) {
        await httpPut("/products/productoffers", {
          ...payload,
          ProductOfferID: currentOffer.ProductOfferID,
        });
        showPopup("Offer Updated Successfully");
      } else {
        await httpPost("/products/productoffers", payload);
        showPopup("Offer Created Successfully");
      }
      setIsModalOpen(false);
      await fetchOffers();
    } catch (err) {
      console.error("Save Error:", err);
    } finally {
      setModalLoading(false);
    }
  };

  const showPopup = (msg: string) => {
    setPopupMessage(msg);
    setTimeout(() => setPopupMessage(""), 2500);
  };

  const filteredOffers = useMemo(() => {
    return offers.filter((o) =>
      o.ProductOfferName?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [offers, searchTerm]);

  const totalPages = Math.ceil(filteredOffers.length / itemsPerPage) || 1;
  const paginatedOffers = filteredOffers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const confirmDelete = async () => {
  if (!deleteOfferId) return;

  try {
    await httpDelete(`/products/productoffers/${deleteOfferId}`);
    showPopup("Offer Deleted Successfully");
    await fetchOffers();
  } catch (error) {
    console.error("Delete failed", error);
  } finally {
    setDeleteOfferId(null);
  }
};
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-4 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
            {/* HEADER */}
            {/* CHANGE 1: Added rounded-t-xl for header border radius */}
            <div className="sticky top-16 z-30 before:absolute before:inset-0 before:backdrop-blur-md before:bg-white/90 dark:before:bg-gray-900/90 before:-z-10">
              <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4 rounded-t-xl">
                <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold">
                  Offer Management
                </h1>
                <div className="flex items-center gap-3">
                  {/* CHANGE 2: Search box with search icon inside */}
                  <div className="relative">
                    <input
                      type="text"
                      placeholder=""
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="border rounded-lg px-3 py-2 pl-9 w-full sm:w-60 h-9 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 text-sm outline-none focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                    <svg
                      className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* CHANGE 1: Card - changed rounded-xl to rounded-b-xl */}
            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-b-xl p-5 mt-4">
              <div className="overflow-x-auto">
                <table className="table-auto w-full">
                  <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                    <tr>
                      <th className="p-3 text-center w-12">#</th>
                      <th className="p-2 text-center">Image</th>
                      <th className="p-2 text-left">Offer Name</th>
                      <th className="p-2 text-left hidden md:table-cell">Notes</th>
                      <th className="p-2 text-center">Actions</th>
                     </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700">
                    {loading ? (
                       <tr>
                        <td colSpan={5} className="p-8 text-center text-gray-400 italic">
                          Loading records...
                         </td>
                       </tr>
                    ) : paginatedOffers.length === 0 ? (
                       <tr>
                        <td colSpan={5} className="p-8 text-center text-gray-400 italic">
                          No offers found
                         </td>
                       </tr>
                    ) : (
                      paginatedOffers.map((o, idx) => (
                        <tr key={o.ProductOfferID || idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition">
                          <td className="p-2 text-center text-gray-500 font-medium">
                            {(currentPage - 1) * itemsPerPage + idx + 1}
                           </td>
                          <td className="p-2 text-center">
                            <img
                              src={httpGetImageUrl(o.Images)}
                              className="h-10 w-16 object-cover rounded border mx-auto"
                              alt="Offer"
                            />
                           </td>
                          <td className="p-2 font-medium text-gray-800 dark:text-gray-100">
                            {o.ProductOfferName}
                           </td>
                          <td className="p-2 text-gray-600 dark:text-gray-400 hidden md:table-cell">
                            <div className="line-clamp-1 italic">
                              {o.ShowNotes == 1 ? (o.Notes || "-") : <span className="opacity-30">Hidden</span>}
                            </div>
                           </td>
                          <td className="p-2 text-center">
                            <div className="flex justify-center gap-3">
                              <button
                                onClick={() => openModal(o)}
                                className="text-gray-500 hover:text-blue-600 transition transform hover:scale-125"
                              >
                                ✏️
                              </button>
                              <button
                               onClick={() => setDeleteOfferId(o.ProductOfferID)}
                                className="text-gray-500 hover:text-red-600 transition transform hover:scale-125"
                              >
                                🗑️
                              </button>
                            </div>
                           </td>
                         </tr>
                      ))
                    )}
                  </tbody>
                 </table>
              </div>
            </div>

            {/* PAGINATION */}
            {totalPages > 1 && (
              <div className="flex justify-between items-center mt-4 px-2">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => p - 1)}
                    className={`px-3 py-1 rounded text-sm font-medium ${currentPage === 1 ? "bg-gray-300 cursor-not-allowed" : "bg-green-600 text-white hover:bg-green-700"
                      }`}
                  >
                    Prev
                  </button>
                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => p + 1)}
                    className={`px-3 py-1 rounded text-sm font-medium ${currentPage === totalPages ? "bg-gray-300 cursor-not-allowed" : "bg-green-600 text-white hover:bg-green-700"
                      }`}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* FLOATING ADD BUTTON */}
        <button
          onClick={() => openModal()}
          className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
                         w-10 h-10 text-2xl font-bold rounded-full
                         shadow-lg flex items-center justify-center z-50"
        >
          +
        </button>
      </div>

      {/* CHANGE 3 & 4: MODAL - Removed Cancel button, added close icon, updated input styles */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[1000] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border dark:border-gray-700">
            <div className="bg-green-700 p-3 flex justify-between items-center">
              <h3 className="text-white font-bold uppercase tracking-wider text-sm">
                {currentOffer ? "Update Offer" : "Add New Offer"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-white hover:text-gray-200 text-2xl font-bold"
              >
                ×
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Offer Name</label>
                <input
                  className="w-full border rounded-lg p-2 text-sm outline-none dark:bg-gray-700 dark:text-white dark:border-gray-600 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="e.g. Summer Bonanza"
                  value={formData.ProductOfferName}
                  onChange={(e) => setFormData({ ...formData, ProductOfferName: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Start Date</label>
                  <input
                    type="date"
                    className="w-full border rounded-lg p-2 text-sm outline-none dark:bg-gray-700 dark:text-white dark:border-gray-600 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    value={formData.OfferStartDate}
                    onChange={(e) => setFormData({ ...formData, OfferStartDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">End Date</label>
                  <input
                    type="date"
                    className="w-full border rounded-lg p-2 text-sm outline-none dark:bg-gray-700 dark:text-white dark:border-gray-600 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    value={formData.OfferEndDate}
                    onChange={(e) => setFormData({ ...formData, OfferEndDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Category</label>
                  <select
                    className="w-full border rounded-lg p-2 text-sm outline-none dark:bg-gray-700 dark:text-white dark:border-gray-600 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    value={formData.CategoryID}
                    onChange={(e) => {
                      const catId = Number(e.target.value);

                      setFilteredProducts([]);

                      fetchProducts(catId);

                      setFormData({
                        ...formData,
                        CategoryID: catId,
                        ProductID: "",
                      });
                    }}
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.CategoryID} value={c.CategoryID}>{c.CategoryName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Product</label>
                  <select
                    className="w-full border rounded-lg p-2 text-sm outline-none dark:bg-gray-700 dark:text-white dark:border-gray-600 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    value={formData.ProductID}
                    onChange={(e) => handleProductChange(e.target.value)}
                  >
                    <option value="">Select Product</option>
                    {filteredProducts.map((p) => (
                      <option key={p.ProductID} value={p.ProductID}>{p.ProductName}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Notes</label>
                <textarea
                  className="w-full border rounded-lg p-2 text-sm outline-none h-20 dark:bg-gray-700 dark:text-white dark:border-gray-600 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Terms and conditions..."
                  value={formData.Notes}
                  onChange={(e) => setFormData({ ...formData, Notes: e.target.value })}
                />
              </div>

              <div className="flex items-center gap-3 p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <input
                  type="checkbox"
                  id="showNotes"
                  className="w-4 h-4 accent-green-600"
                  checked={formData.ShowNotes === 1}
                  onChange={(e) => setFormData({ ...formData, ShowNotes: e.target.checked ? 1 : 0 })}
                />
                <label htmlFor="showNotes" className="text-xs font-bold text-gray-600 dark:text-gray-300 cursor-pointer">
                  Show Note in Public List
                </label>
              </div>

              <div className="border-t border-dashed pt-4">
                <label className="block text-xs font-bold text-gray-500 mb-2 uppercase text-center">Offer Banner</label>
                <div className="flex flex-col items-center gap-3">
                  <input
                    type="file"
                    className="text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file && formData.ProductID) {
                        const path = await httpUploadImage(formData.ProductID, file, "product");
                        setUploadedImagePath(path);
                        setPreviewImage(URL.createObjectURL(file));
                      } else if (!formData.ProductID) {
                        alert("Please select a product first.");
                      }
                    }}
                  />
                  {previewImage && (
                    <div className="relative group">
                      <img src={previewImage} className="h-24 w-40 object-cover rounded-lg shadow-md border-2 border-green-500" alt="Preview" />
                      <button
                        onClick={() => { setPreviewImage(null); setUploadedImagePath(""); }}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                      >✕</button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border-t bg-gray-50 dark:bg-gray-800">
              <button
                disabled={modalLoading}
                onClick={handleSave}
                className="w-full py-2 bg-green-700 text-white font-bold rounded-lg text-sm hover:bg-green-800 transition shadow-lg shadow-green-900/20"
              >
                {modalLoading ? "Saving..." : "Save Offer"}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* CHANGE 3 & 4: DELETE CONFIRMATION MODAL - Removed Cancel button, added close icon */}
      {deleteOfferId && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
            <div className="bg-green-700 h-12 flex items-center justify-between px-4">
              <h3 className="text-lg text-white font-semibold">
                Confirm Delete
              </h3>
              <button
                onClick={() => setDeleteOfferId(null)}
                className="text-white hover:text-gray-200 text-2xl font-bold"
              >
                ×
              </button>
            </div>
            <div className="p-4">
              <p className="mb-4 text-gray-700 dark:text-gray-300">
                Are you sure you want to delete this offer?
              </p>

              <div className="flex justify-end">
                <button
                  className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition"
                  onClick={confirmDelete}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* POPUP */}
      {popupMessage && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-green-600 text-white px-6 py-3 rounded-full shadow-2xl z-[10000] font-bold animate-bounce flex items-center gap-2">
          <span>✅</span> {popupMessage}
        </div>
      )}
    </div>
  );
};

export default OfferDetails;