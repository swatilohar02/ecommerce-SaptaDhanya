import { useEffect, useState } from "react";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import type { Store } from "../types/Store";
import { httpGet, httpDelete } from "../../services/http.service";
import { useNavigate } from "react-router-dom";


const StoreManagement = () => {
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [popupMessage, setPopupMessage] = useState("");
  const [deleteStoreId, setDeleteStoreId] = useState<number | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(6);
  const navigate = useNavigate();

  

  const showPopup = (msg: string) => {
    setPopupMessage(msg);
    setTimeout(() => setPopupMessage(""), 2000);
  };

  const fetchStores = async () => {
    try {
      setLoading(true);
      const res = await httpGet("/stores");
      setStores(Array.isArray(res?.data?.data) ? res.data.data : []);
    } catch (err) {
      console.error("Failed to fetch stores", err);
      setStores([]);
    } finally {
      setLoading(false);
    }
  };

  const confirmDeleteStore = async () => {
    if (!deleteStoreId) return;

    try {
      await httpDelete(`/stores/${deleteStoreId}`);
      showPopup("Store deleted successfully");
      fetchStores();
    } catch (error) {
      console.error("Delete failed", error);
    } finally {
      setDeleteStoreId(null);
    }
  };


  useEffect(() => {
    fetchStores();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [itemsPerPage, searchTerm]);

  

  const filteredStores = stores.filter(s =>
    s.StoreName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredStores.length / itemsPerPage);

  const paginatedStores = filteredStores.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const formatAddress = (s: Store) =>
    `${s.FlatHouseNoBuilding || ""}, ${s.AreaStreetSectorVillage || ""}, ${s.Landmark || ""
    }, ${s.TownCity || ""} - ${s.State || ""}`;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="relative flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />


        <main className="grow bg-gray-50 dark:bg-gray-900">
          {/* <div className="px-6 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto"> */}
          {/* <div className="sticky top-16 z-30
             before:absolute before:inset-0
             before:backdrop-blur-md
             before:bg-white/90 dark:before:bg-gray-900/90
             before:-z-10"> */}
          {/* CHANGE 1: Added rounded-t-xl for header border radius */}
          <div className="sticky top-0 z-20 flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 mb-4 mt-4 ml-4 mr-4 px-6 py-4 rounded-t-xl">
            <h1 className="text-xl md:text-2xl text-white font-bold">
              Store Management
            </h1>

            {/* CHANGE 2: Search box with search icon inside */}
            <div className="relative">
              <input
                type="text"
                placeholder=""
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="border rounded-lg px-3 py-2 pl-9 w-60 h-9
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

            {/* Floating Add Button */}
            <button
              onClick={() => navigate("/store/add")}
              className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
                         w-10 h-10 text-2xl font-bold rounded-full
                         shadow-lg flex items-center justify-center z-50"
            >
              +
            </button>
          </div>

          {/* CHANGE 1: Card - changed rounded-xl to rounded-b-xl */}
          <div className="bg-white dark:bg-gray-800 shadow-xs rounded-b-xl p-5 mt-4 ml-6 mr-6 mb-6">
            <div className="overflow-x-auto">
              <table className="table-auto w-full">
                <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr>
                    <th className="p-2 text-center">#</th>
                    <th className="p-2 text-left">Store Code</th>
                    <th className="p-2 text-left">Store Name</th>
                    {/* <th className="p-2 text-left">Store Type</th> */}
                    <th className="p-2 text-left">Owned By</th>

                    <th className="p-2 text-center">Address</th>
                    {/* <th className="p-2 text-left">Description</th> */}
                    <th className="p-2 text-center">Actions</th>
                  </tr>
                </thead>

                <tbody className="text-sm divide-y">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="p-4 text-center" />
                    </tr>
                  ) : filteredStores.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-4 text-center">
                        No stores found
                      </td>
                    </tr>
                  ) : (
                    paginatedStores.map((store, index) => (

                      <tr key={store.StoreID}>
                        <td className="p-2 text-center font-medium">
                          {(currentPage - 1) * itemsPerPage + index + 1}
                        </td>
                        <td className="p-2">{store.StoreCode}</td>

                        <td className="p-2 font-medium">
                          {store.StoreName}
                        </td>
                        {/* <td className="p-2">{store.StoreType}</td> */}
                        <td className="p-2">{store.OwnedBy}</td>

                        <td className="p-2 max-w-md">
                          {formatAddress(store)}
                        </td>
                        {/* <td className="p-2">
                          {store.Description || "-"}
                         </td> */}

                        <td className="p-2 text-center">
                          <div className="flex justify-center gap-2">
                            <button
                              className="text-green-600 hover:scale-120"
                              title="Add Product"
                              onClick={() => navigate(`/store/${store.StoreID}/products`)}
                            >
                              🛒
                            </button>
                            <button
                              className="text-yellow-600 hover:scale-120"
                              title="Edit"
                              onClick={() => navigate(`/store/edit/${store.StoreID}`)}
                            >
                              ✏️
                            </button>
                            <button
                              className="text-blue-600 hover:scale-120"
                              title="Users"
                              onClick={() => navigate(`/store/${store.StoreID}/users`)}
                            >
                              👤
                            </button>

                            <button
                              className="text-red-600 hover:scale-120"
                              title="Delete"
                              onClick={() => setDeleteStoreId(store.StoreID)}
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
          {/* CHANGE 3 & 4: DELETE CONFIRM MODAL - Removed Cancel button, added close icon */}
          {deleteStoreId && (
            <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
              <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
                <div className="bg-green-700 h-12 flex items-center justify-between px-4">
                  <h3 className="text-lg text-white font-semibold">
                    Confirm Delete
                  </h3>
                  <button
                    onClick={() => setDeleteStoreId(null)}
                    className="text-white hover:text-gray-200 text-2xl font-bold"
                  >
                    ×
                  </button>
                </div>
                <div className="p-4">
                  <p className="mb-4">
                    Are you sure you want to delete this store?
                  </p>

                  <div className="flex justify-end">
                    <button
                      className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition"
                      onClick={confirmDeleteStore}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {popupMessage && (
            <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded shadow">
              {popupMessage}
            </div>
          )}
          {/* </div> */}
        </main>
      </div>
    </div>
  );
};

export default StoreManagement;