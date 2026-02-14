import { useEffect, useMemo, useState } from "react";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpDelete, httpGet, httpPost, httpPut, API_BASE_URL_Image } from "../../services/http.service";
import { da } from "date-fns/locale";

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


const getFullImageUrl = (path: string) => {
  if (!path) return "https://via.placeholder.com/150?text=No+Image";
  if (path.startsWith("http")) return path;
  const cleanPath = path.startsWith("/") ? path.substring(1) : path;
  return `http://56.152.66.148.host.secureserver.net:7000/api/getimage/${cleanPath}`;
};

const OfferDetails = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [offers, setOffers] = useState<OfferRecord[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [imageFiles, setImageFiles] = useState<FileList | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const pincodeId = localStorage.getItem("pincodeId") || "0";

  
const [searchTerm, setSearchTerm] = useState("");
   const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [formData, setFormData] = useState<any>({
    ProductOfferID: null,
    ProductOfferName: "",
    OfferStartDate: "",
    OfferEndDate: "",
    CategoryID: "",
    ProductID: "",
    Notes: "",
    ShowNotes: 1,
    Images: "",
    StoreID: 3,
    StoreProductID: 42,
    CreatedBy: 148,
    UpdatedBy: 148,
    IsDeleted: 0,
  });

  const showPopup = (msg: string) => {
    setPopupMessage(msg);
    setTimeout(() => setPopupMessage(""), 2000);
  };

  // ================= FETCH OFFERS =================
 const fetchOffers = async () => {
  try {
    console.log("Fetching offers for pincode:", pincodeId);

    setLoading(true);
    const res = await httpGet(`/products/getProductOffers/${pincodeId}`);
    const data = res.data?.data || [];
console.log("Fetched offers:",res, data);
    setOffers(data);
  } catch (err) {
    console.error("Fetch Error:", err);
  } finally {
    setLoading(false);
  }
};


useEffect(() => {
    fetchOffers();
  console.log("Offers updated:", offers);
}, []);

useEffect(() => {
  setCurrentPage(1);
}, [searchTerm]);
useEffect(() => {
  setCurrentPage(1);
}, [itemsPerPage, searchTerm]);

  // ================= OPEN MODAL =================
  const handleOpenModal = async (item: OfferRecord | null = null) => {
    setIsModalOpen(true);
    try {
      const [catRes, prodRes]: any = await Promise.all([
        httpGet("/categories"),
        httpGet("/products"),
      ]);

      const cats = catRes.data?.data || [];
      const prods = prodRes.data?.data || [];

      setCategories(cats);
      setAllProducts(prods);

      if (item) {
        setFormData({
          ...item,
          OfferStartDate: item.OfferStartDate?.split("T")[0] || "",
          OfferEndDate: item.OfferEndDate?.split("T")[0] || "",
          ShowNotes: item.ShowNotes ? 1 : 0,
        });

        setFilteredProducts(
          prods.filter((p: any) => String(p.CategoryID) === String(item.CategoryID))
        );

        setPreviewImage(getFullImageUrl(item.Images));
      } else {
        resetForm();
      }
    } catch (err) {
      console.error("Modal Error:", err);
    }
  };

  const resetForm = () => {
    setFormData({
      ProductOfferID: null,
      ProductOfferName: "",
      OfferStartDate: "",
      OfferEndDate: "",
      CategoryID: "",
      ProductID: "",
      Notes: "",
      ShowNotes: 1,
      Images: "",
      StoreID: 3,
      StoreProductID: 42,
      CreatedBy: 148,
      UpdatedBy: 148,
      IsDeleted: 0,
    });
    setPreviewImage(null);
    setImageFiles(null);
    setFilteredProducts([]);
  };

  const handleCategoryChange = (catId: string) => {
    setFormData({ ...formData, CategoryID: catId, ProductID: "" });
    setFilteredProducts(
      allProducts.filter((p) => String(p.CategoryID) === String(catId))
    );
  };

  
  // ================= IMAGE UPLOAD =================
  const uploadImage = async () => {
    if (!imageFiles || imageFiles.length === 0) return formData.Images;

    const fd = new FormData();
    fd.append("file", imageFiles[0]);
    fd.append("productID", String(formData.ProductID || 0));
    fd.append("type", "product");

    try {
      const res: any = await httpPost("/uploadproductimage", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return res.data?.fullPath || formData.Images;
    } catch {
      return formData.Images;
    }
  };

  // ================= SAVE =================
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);

      const imagePath = await uploadImage();

      const payload = {
        ...formData,
        CategoryID: Number(formData.CategoryID),
        ProductID: Number(formData.ProductID),
        Images: imagePath,
        ShowNotes: formData.ShowNotes ? 1 : 0,
      };

      if (formData.ProductOfferID) {
        await httpPut("/products/productoffers", payload);
        showPopup("Offer updated successfully");
      } else {
        await httpPost("/products/productoffers", payload);
        showPopup("Offer created successfully");
      }

      setIsModalOpen(false);
      fetchOffers();
    } catch (err) {
      console.error("Save Error:", err);
      alert("Operation failed");
    } finally {
      setLoading(false);
    }
  };

  // ================= DELETE =================
  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await httpDelete(`/products/productoffers/${deleteId}`);
      showPopup("Deleted successfully");
      setDeleteId(null);
      fetchOffers();
    } catch (err) {
      console.error(err);
    }
  };

  // ================= FILTER =================
  const filteredOffers = useMemo(() => {
    return offers.filter((o) =>
      o.ProductOfferName?.toLowerCase().includes(search.toLowerCase())
    );
  }, [offers, search]);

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
  <div className="px-6 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
  <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
    <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold">
                Offer Management
              </h1>
              <input
                placeholder="🔍 Search..."
                className="border rounded px-3 py-2 w-60 h-9
                 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
    
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5  mt-4 mb-6">
              <div className="overflow-x-auto">
                <table className="table-auto w-full">
               <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr >
                    
                    <th className="p-3 text-center">#</th>
                     <th className="p-2 text-left">Image</th>
                     <th className="p-2 text-left">Offer</th>
                    <th className="p-2 text-left">Validity</th>
                    <th className="p-2 text-center">Action</th>
                  </tr>
                </thead>

                <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="text-center p-4">
                        Loading...
                      </td>
                    </tr>
                  ) : filteredOffers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center p-4">
                        No data
                      </td>
                    </tr>
                  ) : (
                    paginatedOffers.map((o, i) => (
                      <tr key={o.ProductOfferID} >
                        <td className="p-2 text-center font-medium text-gray-600">{i + 1}</td>
                        <td>
                          <img
                            src={getFullImageUrl(o.Images)}
                            className="h-20 w-25 mt-2 mb-2 object-cover rounded"
                          />
                        </td>
                        <td>{o.ProductOfferName}</td>
                        <td>
                          {o.OfferStartDate?.split("T")[0]} →{" "}
                          {o.OfferEndDate?.split("T")[0]}
                        </td>
                        <td className="text-center">
                          <button onClick={() => handleOpenModal(o)}
                          className="text-gray-500
                          hover:text-blue-600
                          transition
                          transform
                          hover:scale-120 mr-2">
                            ✏️</button>
                          <button onClick={() => setDeleteId(o.ProductOfferID)}
                          className="
                          text-gray-500
                          hover:text-blue-600
                          transition
                          transform
                          hover:scale-120 ">
                            🗑️
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                
              </table>
              </div>
            </div>
          </div>

          <button
            onClick={() => handleOpenModal()}
            className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
                         w-10 h-10 text-2xl font-bold rounded 
                         shadow-lg flex items-center justify-center z-50"
            >
            +
          </button>


          {totalPages > 1 && (

  <div className="flex justify-between items-center px-6 pb-6">
    <span className="text-sm text-gray-600 dark:text-gray-400">
      Page {currentPage} of {totalPages}
    </span>

    <div className="flex gap-2">
      <button
        disabled={currentPage === 1}
        onClick={() => setCurrentPage(p => p - 1)}
        className={`px-3 py-1 rounded ${
          currentPage === 1
            ? "bg-gray-300 cursor-not-allowed"
            : "bg-green-600 text-white hover:bg-green-700"
        }`}
      >
        Prev
      </button>

      <button
        disabled={currentPage === totalPages}
        onClick={() => setCurrentPage(p => p + 1)}
        className={`px-3 py-1 rounded ${
          currentPage === totalPages
            ? "bg-gray-300 cursor-not-allowed"
            : "bg-green-600 text-white hover:bg-green-700"
        }`}
      >
        Next
      </button>
    </div>
  </div>
)}
          
        </main>


        {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
                  <div className="bg-white dark:bg-gray-800 rounded-xl w-96 p-4">
             <h3 className="text-lg text-white bg-green-700 h-8 text-center font-semibold mb-4">
              Confirm delete</h3>
              <p className="mb-4">Are you sure you want to delete this offer?</p>
             <div className="flex justify-end gap-2">
              <button onClick={() => setDeleteId(null)} className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded">Cancel</button>
              <button onClick={handleDelete} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded">Delete</button>
            </div>
          </div>
        </div>
      )}


        {popupMessage && (
          <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-green-500 text-white px-6 py-2 rounded-full shadow-lg">
            ✅ {popupMessage}
          </div>
        )}
      </div>
    </div>
  );
};

export default OfferDetails;
