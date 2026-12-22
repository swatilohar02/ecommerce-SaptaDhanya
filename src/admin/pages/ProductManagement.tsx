//11/02/2026(functionality complete)
import { useEffect, useState } from "react";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import type { Product } from "../types/Product";
import { httpGetImageUrl, httpDelete, httpGet, httpPost, httpPut, httpUploadImage } from "../../services/http.service";
import { getLoggedInUser } from "../../services/http.service";
import { useNavigate } from "react-router-dom";




interface Category {
  CategoryID: number;
  CategoryName: string;
}
interface Brand {
  BrandID: number;
  BrandName: string;
}

interface Vendor {
  VendorInfoID: number;
  VendorName: string;
  StoreID: number;
  IsProductSeller: number;
}

interface Store {
  StoreID: number;
  StoreName: string;
}


const loggedInUser = getLoggedInUser();

// const STORE_ID =
//   loggedInUser?.StoreID ??
//   loggedInUser?.storeId ??
//   loggedInUser?.storeID ??
//   0;
const storeId = localStorage.getItem("storeId");

const toMySQLDateTime = () => {
  const d = new Date();
  return d.toISOString().slice(0, 19).replace("T", " ");
};


const ProductManagement = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const ITEMS_PER_PAGE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const navigate = useNavigate();

  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);

  const [deleteProductId, setDeleteProductId] = useState<number | null>(null);
  const [isBulkDelete, setIsBulkDelete] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");

  const [showImageModal, setShowImageModal] = useState(false);
  const [imageProductId, setImageProductId] = useState<number | null>(null);

  const [newImages, setNewImages] = useState<File[]>([]);
  const [newImagePreviews, setNewImagePreviews] = useState<string[]>([]);

  const [productImages, setProductImages] = useState<any[]>([]);

  const [deleteImageId, setDeleteImageId] = useState<number | null>(null);
  const [deleteImageProductId, setDeleteImageProductId] = useState<number | null>(null);
  const userId = JSON.parse(localStorage.getItem("user") || "{}")?.userId;
  /* ================= POPUP ================= */
  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2500);
  };




  /* ================= API HELPERS ================= */

  const apiGetProducts = async () => {
    // const res = await httpGet(`/products/${STORE_ID}`);
    const res = await httpGet(`/products`);
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  };



  const apiDeleteProduct = async (id: number) => {
    return await httpDelete(`/products/${id}`);
  };



  const apiProductImages = async (id: number) => {
    const res = await httpGet(`/productimages/${id}`);
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  };

  const apiDeleteProductImage = async (id: number) => {
    return await httpDelete(`/productimages/${id}`);
  };



  const apiSaveProductImage = async (payload: any) => {
    const res = await httpPost("/productImages", payload);
    return res?.data;
  };


  /* ================= FETCH ================= */
  useEffect(() => {
    setSelectedProducts([]);
  }, [searchTerm]);

  useEffect(() => {
    apiGetProducts().then(setProducts);
  }, []);


  useEffect(() => {
    setFilteredProducts(
      products.filter(p =>
        p.ProductName.toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
    setCurrentPage(1);
  }, [searchTerm, products]);
  //pagination logic
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);

  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );



  const fetchProducts = async () => {
    try {
      const res = await httpGet(`/products/${storeId}`);
      const list = Array.isArray(res?.data?.data) ? res.data.data : [];
      setProducts(list);
    } catch (e) {
      console.error(e);
      setProducts([]);
    }
  };

  /* ================= DELETE ================= */

  const confirmDelete = async (id: number) => {
    await apiDeleteProduct(id);
    apiGetProducts().then(setProducts);
  };
  const confirmProductDelete = async () => {
    try {
      if (isBulkDelete) {

        const idsToDelete = [...selectedProducts];
        setSelectedProducts([]);


        setProducts(prev =>
          prev.filter(p => !idsToDelete.includes(p.ProductID!))
        );

        showPopup("Selected products deleted successfully");

        await Promise.all(
          idsToDelete.map(id => apiDeleteProduct(id))
        );
      }

      else if (deleteProductId) {

        setProducts(prev =>
          prev.filter(p => p.ProductID !== deleteProductId)
        );

        showPopup("Product deleted successfully");

        await apiDeleteProduct(deleteProductId);
      }

      //Silent background refresh (safety)
      apiGetProducts().then(setProducts);

    } catch (err) {
      console.error("Product delete failed", err);
    } finally {
      setDeleteProductId(null);
      setIsBulkDelete(false);
    }
  };



  //for multiple images
  const openImageManager = async (productId: number) => {
    setImageProductId(productId);
    setShowImageModal(true);
    setNewImages([]);
    setProductImages([]);

    try {
      const imgs = await apiProductImages(productId);
      setProductImages(imgs);
    } catch (err) {
      console.error("Failed to load product images", err);
      setProductImages([]);
    }
  };
  const handleAddImages = (files: FileList | null) => {
    if (!files) return;

    const fileArray = Array.from(files);
    setNewImages(prev => [...prev, ...fileArray]);

    const previews = fileArray.map(file =>
      URL.createObjectURL(file)
    );

    setNewImagePreviews(prev => [...prev, ...previews]);
  };

  const saveNewImages = async () => {
    if (!imageProductId) return;

    try {
      for (const file of newImages) {
        const imagePath = await httpUploadImage(
          imageProductId,
          file,
          "product"
        );

        await apiSaveProductImage({
          ProductID: imageProductId,
          ImageUrl: imagePath,
          OriginalFileName: file.name,
          IsVisible: 1,
          CreatedBy: userId,
          UpdatedBy: userId,
          IsDeleted: 0,
        });
      }

      const imgs = await apiProductImages(imageProductId);
      setProductImages(imgs);

      setNewImages([]);
      setNewImagePreviews([]);

      showPopup("Images uploaded successfully");
    } catch (err) {
      console.error("Image upload failed", err);
    }
  };

  /* ================= UI ================= */

  return (
    <>
      <div className="flex h-screen overflow-hidden">
        <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <div className="flex flex-col flex-1 overflow-y-auto">
          <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />


          <main className="grow bg-gray-50 dark:bg-gray-900">

            <div className="px-3 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">

              
              {/* CHANGE 1: Added rounded-t-xl for header border radius */}
              <div className="sticky top-0 z-20 flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 mb-4 px-6 py-4 rounded-t-xl">
                <h1 className="text-xl md:text-2xl text-white font-bold">
                  Product Management
                </h1>

                <div className="flex items-center gap-3">
                  {selectedProducts.length > 0 && (
                    <button
                      onClick={() => {
                        setIsBulkDelete(true);
                        setDeleteProductId(-1);
                      }}
                      className="bg-red-500 hover:bg-red-600 text-white px-2 py-2 rounded shadow"
                    >
                      Delete ({selectedProducts.length})
                    </button>
                  )}

                  {/* CHANGE 2: Search box with search icon inside */}
                  <div className="relative">
                    <input
                      type="text"
                      placeholder=""
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="border rounded-lg px-3 py-2 pl-9 w-full sm:w-60 h-9 text-sm
                         dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
                         focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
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

              {/* CHANGE 1: Card - changed rounded-xl to rounded-b-xl */}
              <div className="bg-white dark:bg-gray-800 shadow-xs rounded-b-xl p-3 sm:p-5 ml-2 sm:ml-4 mr-2 sm:mr-4 mb-6 overflow-x-auto">
                <div className="min-w-[1000px] sm:min-w-full">
                  <table className="table-auto w-full text-xs sm:text-sm">
                    <thead className="text-[10px] sm:text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                      <tr>
                        <th className="p-2 sm:p-3 text-center">#</th>

                        {/* <th className="p-3 text-center">
                    <input
                      type="checkbox"
                      checked={
                        paginatedProducts.length > 0 &&
                        paginatedProducts.every(p =>
                          selectedProducts.includes(p.ProductID!)
                        )
                      }

                      
                       onChange={(e) => {
                      if (e.target.checked) {
                        const pageIds = paginatedProducts.map(p => p.ProductID!);

                        setSelectedProducts(prev => [
                          ...new Set([...prev, ...pageIds])
                        ]);
                      } else {
                        const pageIds = paginatedProducts.map(p => p.ProductID!);

                        setSelectedProducts(prev =>
                          prev.filter(id => !pageIds.includes(id))
                        );
                      }
                    }}

                    />
                  </th> */}


                        <th className="p-1 sm:p-2 text-left">Product Name</th>
                        <th className="p-1 sm:p-2 text-left">Category</th>
                        <th className="p-1 sm:p-2 text-center">Brand</th>
                        <th className="p-1 sm:p-2 text-right">Rate</th>
                        <th className="p-1 sm:p-2 text-center">Discount</th>
                        <th className="p-1 sm:p-2 text-left">Description</th>
                        <th className="p-1 sm:p-2 text-center">Profile</th>
                        <th className="p-1 sm:p-2 text-center">Actions</th>
                       </tr>
                    </thead>

                    <tbody className="text-xs sm:text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
                      {filteredProducts.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="p-4 text-center text-gray-500">
                            {/* No products found */}
                          </td>
                        </tr>
                      ) : (
                        paginatedProducts.map((p, index) => (

                          <tr key={p.ProductID}>
                            <td className="p-1 sm:p-2 text-center font-medium text-gray-600 text-xs sm:text-sm">
                              {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                            </td>

                            {/* <td className="p-2 text-center">
                        <input
                          type="checkbox"
                          checked={selectedProducts.includes(p.ProductID!)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedProducts([...selectedProducts, p.ProductID!]);
                            } else {
                              setSelectedProducts(
                                selectedProducts.filter(id => id !== p.ProductID)
                              );
                            }
                          }}
                        />
                       </td> */}

                            <td className="p-1 sm:p-2 font-medium text-xs sm:text-sm">{p.ProductName}</td>
                            <td className="p-1 sm:p-2 text-xs sm:text-sm">{p.CategoryName}</td>
                            <td className="p-1 sm:p-2 text-xs sm:text-sm">{p.BrandName}</td>
                            <td className="p-1 sm:p-2 text-right font-semibold text-xs sm:text-sm">
                              ₹{p.Rate}
                            </td>

                            <td className="p-1 sm:p-2 text-center text-xs sm:text-sm">
                              {p.Discounts}%
                            </td>

                            <td className="p-1 sm:p-2 w-40 sm:w-60 align-top">
                              <div className="text-xs sm:text-sm break-words whitespace-normal line-clamp-2 sm:line-clamp-3">
                                {p.Descriptions || "-"}
                              </div>
                            </td>


                            <td className="p-1 sm:p-2 text-center">
                              {p.ProfileUrl ? (
                                <img
                                  src={httpGetImageUrl(p.ProfileUrl)}
                                  className="h-10 w-14 sm:h-12 sm:w-16 object-cover rounded border mx-auto"
                                />
                              ) : (
                                <div className="h-10 w-14 sm:h-12 sm:w-16 bg-gray-200 dark:bg-gray-700 rounded mx-auto" />
                              )}
                            </td>

                            <td className="p-1 sm:p-2 text-center">
                              <div className="flex flex-col sm:flex-row justify-center gap-1 sm:gap-2">
                                <button
                                  onClick={() => navigate(`/products/edit/${p.ProductID}`)}
                                  //                           onClick={() => navigate(`/product/edit/${p.ProductID}`, {
                                  //   state: { storeId: p.StoreID },
                                  // })}
                                  className="
                          text-gray-500
                          hover:text-blue-600
                          transition
                          transform
                          hover:scale-110
                          text-sm sm:text-base
                          p-1
                          focus:outline-none focus:ring-2 focus:ring-green-500 focus:text-green-600">


                                  ✏️
                                </button>

                                <button
                                  onClick={() => {
                                    setIsBulkDelete(false);
                                    setDeleteProductId(p.ProductID!);
                                  }}
                                  className="
                            text-gray-500
                            hover:text-red-600
                            transition
                            transform
                            hover:scale-110
                            text-sm sm:text-base
                            p-1
                            focus:outline-none focus:ring-2 focus:ring-green-500 focus:text-red-600">


                                  🗑️
                                </button>

                                <button
                                  onClick={() => openImageManager(p.ProductID!)}
                                  className="
                          text-gray-500
                          hover:text-green-600
                          transition
                          transform
                          hover:scale-110
                          text-sm sm:text-base
                            p-1
                            focus:outline-none focus:ring-2 focus:ring-green-500 focus:text-green-600">


                                  🖼️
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
              {totalPages > 1 && (

                <div className="flex flex-col sm:flex-row justify-between items-center gap-3 px-4 sm:px-6 pb-6 mt-4">
                  <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                    Page {currentPage} of {totalPages}
                  </span>

                  <div className="flex gap-2">
                    <button
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(p => p - 1)}
                      className={`px-2 sm:px-3 py-1 text-xs sm:text-sm rounded ${currentPage === 1
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-green-600 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                        }`}
                    >
                      Prev
                    </button>

                    <button
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(p => p + 1)}
                      className={`px-2 sm:px-3 py-1 text-xs sm:text-sm rounded ${currentPage === totalPages
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-green-600 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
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
            onClick={() => navigate("/products/add")}

            className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
                         w-10 h-10 text-2xl font-bold rounded-full
                         shadow-lg flex items-center justify-center z-50"
          >
            +
          </button>
        </div>
      </div>


      {/* CHANGE 3 & 4: DELETE CONFIRM MODAL - Removed Cancel button, added close icon */}
      {deleteProductId !== null && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[999] p-4">
          <div className="bg-white rounded-xl dark:bg-gray-800 w-full max-w-96 overflow-hidden">
            <div className="bg-green-700 h-12 flex items-center justify-between px-4">
              <h3 className="text-base sm:text-lg text-white font-semibold">
                {isBulkDelete ? "Delete Selected Products" : "Confirm Delete"}
              </h3>
              <button
                onClick={() => {
                  setDeleteProductId(null);
                  setIsBulkDelete(false);
                }}
                className="text-white hover:text-gray-200 text-2xl font-bold"
              >
                ×
              </button>
            </div>
            <div className="p-4">
              <p className="mb-4 text-sm sm:text-base">
                {isBulkDelete
                  ? `Are you sure you want to delete ${selectedProducts.length} products?`
                  : "Are you sure you want to delete this product?"}
              </p>

              <div className="flex justify-end">
                <button
                  className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition"
                  onClick={confirmProductDelete}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ================= PRODUCT IMAGE MODAL ================= */}
      {showImageModal && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000] p-4">
          <div className="bg-white w-full max-w-[600px] max-h-[80vh] rounded-lg overflow-hidden overflow-y-auto dark:bg-gray-800">

            {/* Modal Header with close icon */}
            <div className="flex justify-between items-center bg-green-700 px-4 py-3 sticky top-0">
              <h3 className="text-base sm:text-lg text-white font-semibold">
                Manage Product Images
              </h3>
              <button
                onClick={() => setShowImageModal(false)}
                className="text-white hover:text-gray-200 text-2xl font-bold focus:outline-none"
              >
                ×
              </button>
            </div>
            <div className="p-3 sm:p-4">
              {/* EXISTING IMAGES */}
              {productImages.length > 0 && (
                <div className="mb-4">
                  <h3 className="font-semibold mb-2 text-sm sm:text-base text-gray-700">
                    Already Added Images
                  </h3>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                    {productImages.map((img, i) => (
                      <div
                        key={i}
                        className="relative border rounded-lg overflow-hidden group bg-gray-50"
                      >
                        <button
                          className="absolute top-1 right-1 
                             bg-white rounded-full w-5 h-5 sm:w-6 sm:h-6 
                             flex items-center justify-center 
                             text-gray-600 hover:text-red-500
                             shadow text-xs sm:text-sm
                             focus:outline-none focus:ring-2 focus:ring-green-500"
                          onClick={() => {
                            setDeleteImageId(img.ProductImageID);
                            setDeleteImageProductId(imageProductId);
                          }}
                        >
                          ✕
                        </button>

                        <img
                          src={httpGetImageUrl(img.ImageUrl)}
                          className="h-16 sm:h-20 w-full object-cover"
                        />

                        <div className="p-1 sm:p-2 text-[10px] sm:text-xs text-gray-600 truncate text-center bg-white">
                          {img.ImageUrl}
                        </div>
                      </div>
                    ))}
                  </div>

                </div>
              )}

              {/* ADD NEW IMAGES */}
              <div>
                <label className="font-semibold block text-center text-sm sm:text-base mb-2">Select Image</label>

                <label className="flex flex-col items-center justify-center 
                          border-2 border-dashed border-gray-300 
                          rounded-xl p-3 sm:p-4 cursor-pointer
                          hover:border-blue-500 hover:bg-blue-50
                          transition group
                          focus-within:ring-2 focus-within:ring-green-500 focus-within:border-transparent">

                  <span className="text-3xl sm:text-4xl">🖼️</span>

                  <span className="text-xs sm:text-sm font-medium text-gray-700 group-hover:text-blue-600">
                    Select multiple images
                  </span>

                  <span className="text-[10px] sm:text-xs text-gray-500 mt-1">
                    You can upload more than one
                  </span>

                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={e => handleAddImages(e.target.files)}
                  />
                </label>

                {newImages.length > 0 && (
                  <p className="text-xs sm:text-sm text-gray-600 text-center mt-2">
                    {newImages.length} image(s) selected
                  </p>
                )}
              </div>

              {newImagePreviews.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-3 mt-3">
                  {newImagePreviews.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      className="h-16 sm:h-20 w-full object-cover rounded border"
                    />
                  ))}
                </div>
              )}

              <div className="mt-4 flex justify-center">
                <button
                  disabled={newImages.length === 0}
                  onClick={saveNewImages}
                  className={`w-full sm:w-50 py-2 rounded text-white font-medium text-sm focus:outline-none focus:ring-2 focus:ring-green-500 ${newImages.length === 0
                    ? "bg-gray-300 cursor-not-allowed"
                    : "bg-blue-500 hover:bg-blue-600"
                    }`}
                >
                  Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CHANGE 3 & 4: IMAGE DELETE CONFIRM MODAL - Removed Cancel button, added close icon */}
      {deleteImageId !== null && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1100] p-4">
          <div className="bg-white rounded-xl text-center w-full max-w-96 overflow-hidden">
            <div className="bg-green-700 h-12 flex items-center justify-between px-4">
              <h3 className="text-base sm:text-lg text-white font-semibold">
                Delete Image
              </h3>
              <button
                onClick={() => {
                  setDeleteImageId(null);
                  setDeleteImageProductId(null);
                }}
                className="text-white hover:text-gray-200 text-2xl font-bold"
              >
                ×
              </button>
            </div>
            <div className="p-4">
              <p className="mb-4 text-sm sm:text-base">
                Are you sure you want to delete this image?
              </p>

              <div className="flex justify-end">
                <button
                  className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition"
                  onClick={async () => {
                    try {
                      await apiDeleteProductImage(deleteImageId);

                      const updatedImages = await apiProductImages(
                        deleteImageProductId!
                      );
                      setProductImages(updatedImages);

                      showPopup("Image deleted successfully");
                    } catch (err) {
                      console.error("Failed to delete image", err);
                    } finally {
                      setDeleteImageId(null);
                      setDeleteImageProductId(null);
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* ================= SUCCESS POPUP ================= */}
      {popupMessage && (
        <div
          className="fixed bottom-5 left-1/2 -translate-x-1/2 
               bg-green-500 text-white px-4 py-2 text-sm sm:text-base
               rounded shadow z-[1000] whitespace-nowrap
               focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          {popupMessage}
        </div>
      )}

    </>
  );


};

export default ProductManagement;