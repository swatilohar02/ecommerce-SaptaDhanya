
import { useEffect, useState } from "react";
import Sidebar from '../../partials/Sidebar';
import Header from '../../partials/Header';
import type { Brand } from "../types/Brands";
import { httpDelete, httpGet, httpPost, httpPut } from "../../services/http.service";
import { getModulePermissions } from "./ModulePermissions/permissionUtils";

const BrandManagement = () => {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Get permissions for Brands module
  const modulePermissions = getModulePermissions("Brands");

  console.log("Permissions for Brands:", modulePermissions);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentBrand, setCurrentBrand] = useState<Brand | null>(null);
  const [brandName, setBrandName] = useState("");
  const [description, setDescription] = useState("");

  // Search + checkbox states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBrands, setSelectedBrands] = useState<number[]>([]);
  const [isBulkDelete, setIsBulkDelete] = useState(false);

  // Delete confirmation
  const [deleteBrandId, setDeleteBrandId] = useState<number | null>(null);

  //pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Success popup
  const [popupMessage, setPopupMessage] = useState("");

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };

  const fetchBrands = async () => {
    try {
      setLoading(true);
      const res = await httpGet("/brand");
      console.log("API =", res);
      setBrands(Array.isArray(res?.data?.data) ? res.data.data : []);
    } catch (error) {
      console.error("Failed to fetch brands", error);
      setBrands([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBrands();
  }, []);

  useEffect(() => {
    setSelectedBrands([]);
  }, [searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [itemsPerPage, searchTerm]);

  const openModal = (brand?: Brand) => {
    if (brand) {
      setCurrentBrand(brand);
      setBrandName(brand.BrandName);
      setDescription(brand.Description);
    } else {
      setCurrentBrand(null);
      setBrandName("");
      setDescription("");
    }
    setIsModalOpen(true);
  };

  const closeModal = () => setIsModalOpen(false);

  const handleSave = async () => {
    if (!brandName.trim()) return;

    const brandToSave: Brand = {
      BrandID: currentBrand ? currentBrand.BrandID : 0,
      BrandName: brandName,
      Description: description,
      IsDeleted: 0,
    };

    try {
      if (currentBrand) {
        await httpPut("/brand", brandToSave);
        showPopup("Brand updated successfully");
      } else {
        await httpPost("/brand", brandToSave);
        showPopup("Brand created successfully");
      }
      await fetchBrands();
      closeModal();
    } catch (error) {
      console.error("Save failed", error);
    }
  };

  const confirmDelete = async () => {
    try {
      if (isBulkDelete) {
        await Promise.all(
          selectedBrands.map((id) => httpDelete(`/brand/${id}`))
        );
        setSelectedBrands([]);
        showPopup("Selected brands deleted successfully");
      } else if (deleteBrandId) {
        await httpDelete(`/brand/${deleteBrandId}`);
        showPopup("Brand deleted successfully");
      }

      await fetchBrands();
    } catch (error) {
      console.error("Delete failed", error);
    } finally {
      setDeleteBrandId(null);
      setIsBulkDelete(false);
    }
  };

  const filteredBrands = brands.filter((brand) =>
    brand.BrandName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredBrands.length / itemsPerPage);

  const paginatedBrands = filteredBrands.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // If user doesn't have view permission, show access denied
  if (!modulePermissions.includes("View")) {
    return (
      <div className="flex h-screen overflow-hidden">
        <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
          <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
          <main className="grow bg-gray-50 dark:bg-gray-900">
            <div className="px-6 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
              <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-8 ml-8 mr-8 mb-6 text-center">
                <h2 className="text-xl text-gray-600 dark:text-gray-400">
                  You don't have permission to access this page
                </h2>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      {/* Content */}
      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        {/* Header */}
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-6 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
           <div className="sticky top-0 z-40 flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4 rounded-t-xl">

              <h1 className="text-xl md:text-2xl text-white font-bold">
                Brand Management
              </h1>

              <div className="flex items-center gap-3">
                {modulePermissions.includes("Delete") && selectedBrands.length > 0 && (
                  <button
                    onClick={() => {
                      setIsBulkDelete(true);
                      setDeleteBrandId(-1); // dummy value
                    }}
                    className="bg-red-500 hover:bg-red-600 text-white px-2 py-2 rounded shadow"
                  >
                    Delete ({selectedBrands.length})
                  </button>
                )}

                {/* CHANGE 2: Search box with search icon inside */}
                <div className="relative">
                  <input
                    type="text"
                    // placeholder="Search..."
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

              {/* Floating Add Button - Only show if user has Add permission */}
              {modulePermissions.includes("Add") && (
                <button
                  onClick={() => openModal()}
                  className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white
                             w-10 h-10 text-2xl font-bold rounded-full
                             shadow-lg flex items-center justify-center z-50"
                >
                  +
                </button>
              )}
            </div>
          </div>

          {/* CHANGE 1: Card - changed rounded-xl to rounded-b-xl */}
          <div className="bg-white dark:bg-gray-800 shadow-xs rounded-b-xl p-5 ml-8 mr-8 mb-6">
            {/* Table */}
            <div className="overflow-x-auto">
              <table className="table-auto w-full">
                <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr>
                    {/* <th className="p-3 text-center">
                      <input
                        type="checkbox"
                        checked={
                          filteredBrands.length > 0 &&
                          selectedBrands.length === filteredBrands.length
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedBrands(filteredBrands.map(b => b.BrandID));
                          } else {
                            setSelectedBrands([]);
                          }
                        }}
                      />
                    </th> */}
                    <th className="p-3 text-center">#</th>
                    <th className="p-2 whitespace-nowrap">
                      <div className="font-semibold text-left">Brand Name</div>
                    </th>
                    <th className="p-2 whitespace-nowrap">
                      <div className="font-semibold text-left">Description</div>
                    </th>
                    <th className="p-2 whitespace-nowrap">
                      <div className="font-semibold text-center">Actions</div>
                    </th>
                   </tr>
                </thead>

                <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="p-3 text-center">Loading...</td>
                    </tr>
                  ) : filteredBrands.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-3 text-center">
                        No brands found
                      </td>
                    </tr>
                  ) : (
                    paginatedBrands.map((brand, index) => (
                      <tr key={brand.BrandID}>
                        {/* <td className="p-2 text-center">
                          <input
                            type="checkbox"
                            checked={selectedBrands.includes(brand.BrandID)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedBrands([...selectedBrands, brand.BrandID]);
                              } else {
                                setSelectedBrands(
                                  selectedBrands.filter(id => id !== brand.BrandID)
                                );
                              }
                            }}
                          />
                        </td> */}
                        <td className="p-2 text-center">
                          {(currentPage - 1) * itemsPerPage + index + 1}
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          <div className="text-gray-800 dark:text-gray-100">
                            {brand.BrandName}
                          </div>
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          <div className="text-gray-800 dark:text-gray-100">
                            {brand.Description}
                          </div>
                        </td>
                        <td className="p-2 whitespace-nowrap text-center">
                          <div className="flex justify-center gap-2">
                            {modulePermissions.includes("Edit") && (
                              <button
                                onClick={() => openModal(brand)}
                                className="text-gray-500 hover:text-blue-600 transition transform hover:scale-120"
                              >
                                ✏️
                              </button>
                            )}
                            {modulePermissions.includes("Delete") && (
                              <button
                                onClick={() => setDeleteBrandId(brand.BrandID)}
                                className="text-gray-500 hover:text-blue-600 transition transform hover:scale-120"
                              >
                                🗑️
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* CHANGE 3 & 4: Add/Edit Modal - Removed Cancel button, added close icon, updated input styles */}
            {isModalOpen && (
              <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
                <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
                  <div className="bg-green-700 h-12 flex items-center justify-between px-4">
                    <h3 className="text-lg text-white font-semibold">
                      {currentBrand ? "Edit Brand" : "Add Brand"}
                    </h3>
                    <button
                      onClick={closeModal}
                      className="text-white hover:text-gray-200 text-2xl font-bold"
                    >
                      ×
                    </button>
                  </div>
                  <div className="p-4">
                    <label className="block mb-2 text-gray-700 dark:text-gray-400">
                      Brand Name
                    </label>
                    <input
                      className="w-full border rounded-lg px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                    />

                    <label className="block mb-2 text-gray-700 dark:text-gray-400">
                      Description
                    </label>
                    <textarea
                      className="w-full border rounded-lg px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={3}
                    />

                    <div className="flex justify-end">
                      <button
                        className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg transition"
                        onClick={handleSave}
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* CHANGE 3 & 4: Delete Confirmation Modal - Removed Cancel button, added close icon */}
            {deleteBrandId && (
              <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
                <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
                  <div className="bg-green-700 h-12 flex items-center justify-between px-4">
                    <h3 className="text-lg text-white font-semibold">
                      Confirm Delete
                    </h3>
                    <button
                      onClick={() => setDeleteBrandId(null)}
                      className="text-white hover:text-gray-200 text-2xl font-bold"
                    >
                      ×
                    </button>
                  </div>
                  <div className="p-4">
                    <p className="mb-4">Are you sure ?</p>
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

            {/* Success Popup */}
            {popupMessage && (
              <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded shadow z-50">
                {popupMessage}
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-between items-center px-6 pb-6">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Page {currentPage} of {totalPages}
              </span>

              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => p - 1)}
                  className={`px-3 py-1 rounded ${currentPage === 1
                    ? "bg-gray-300 cursor-not-allowed"
                    : "bg-green-600 text-white hover:bg-green-700"
                    }`}
                >
                  Prev
                </button>

                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(p => p + 1)}
                  className={`px-3 py-1 rounded ${currentPage === totalPages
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
      </div>
    </div>
  );
};

export default BrandManagement;