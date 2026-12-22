import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet, httpDelete } from "../../services/http.service";

const VendorManagement = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [vendors, setVendors] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);
  const [popupMessage, setPopupMessage] = useState("");
  const navigate = useNavigate();

  const [deleteId, setDeleteId] = useState<number | null>(null);

  const fetchVendors = async () => {
    try {
      const res = await httpGet(`/vendorInfo/getvendor/null`);
      const list = Array.isArray(res?.data?.data) ? res.data.data : [];
      setVendors(list);
    } catch (e) {
      console.error("Failed to fetch vendors", e);
      setVendors([]);
    }
  };

  useEffect(() => {
    fetchVendors();
  }, []);

  const handleDelete = async () => {
    try {
      if (deleteId) {
        await httpDelete(`/vendorInfo/${deleteId}`);
        setPopupMessage("Vendor deleted successfully!");
        setTimeout(() => setPopupMessage(""), 2000);
        fetchVendors();
      }
    } catch (err) {
      console.error("Delete failed", err);
    } finally {
      setDeleteId(null);
    }
  };

  const filteredVendors = vendors.filter(v =>
    v.VendorName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredVendors.length / itemsPerPage);
  const paginatedVendors = filteredVendors.slice(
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

            {/* HEADER UI - Matches Category Management */}
            {/* CHANGE 1: Added rounded-t-xl for header border radius */}
            <div className="sticky top-0 z-20 flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 mb-4 px-6 py-4 rounded-t-xl">
              <h1 className="text-xl md:text-2xl text-white font-bold">
                Vendor Management
              </h1>
              <div className="flex items-center gap-3">
                {/* CHANGE 2: Search box with search icon inside */}
                <div className="relative">
                  <input
                    type="text"
                    placeholder=""
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                    className="border rounded-lg px-3 py-2 pl-9 w-55 h-9 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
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
            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-b-xl p-5 mb-6 mt-4">
              <div>
                <table className="table-auto w-full">
                  <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                    <tr>
                      <th className="p-3 text-center">#</th>
                      <th className="p-2 whitespace-nowrap"><div className="font-semibold text-left">Vendor Name</div></th>
                      <th className="p-2 whitespace-nowrap"><div className="font-semibold text-left">Address</div></th>
                      <th className="p-2 whitespace-nowrap text-center"><div className="font-semibold">Contact</div></th>
                      <th className="p-2 whitespace-nowrap"><div className="font-semibold text-left">Email</div></th>
                      <th className="p-2 whitespace-nowrap text-center"><div className="font-semibold">Actions</div></th>
                     </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
                    {paginatedVendors.length === 0 ? (
                       <tr><td colSpan={6} className="p-3 text-center text-gray-400">No vendors found</td></tr>
                    ) : (
                      paginatedVendors.map((v, idx) => (
                        <tr key={v.VendorInfoID}>
                          <td className="p-2 text-center">{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                          <td className="p-2 whitespace-nowrap">
                            <div className="text-gray-800 dark:text-gray-100 font-medium">{v.VendorName}</div>
                          </td>
                          <td className="p-2 text-gray-600 dark:text-gray-400 max-w-xs truncate">{v.Address}</td>
                          <td className="p-2 text-center text-gray-600 dark:text-gray-400">{v.MobileNumber}</td>
                          <td className="p-2 text-gray-600 dark:text-gray-400">{v.EmailID}</td>
                          <td className="p-2 whitespace-nowrap text-center">
                            <div className="flex justify-center gap-2">
                              <button
                                onClick={() => navigate(`/vendors/edit/${v.VendorInfoID}`)}
                                className="text-gray-500 hover:text-blue-600 transition transform hover:scale-120"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => navigate(`/vendors/${v.VendorInfoID}/users`)}
                                className="text-gray-500 hover:text-green-600 transition transform hover:scale-120"
                                title="Users"
                              >
                                👤
                              </button>
                              <button
                                onClick={() => setDeleteId(v.VendorInfoID)}
                                className="text-gray-500 hover:text-red-600 transition transform hover:scale-120"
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

            {/* PAGINATION UI */}
            {totalPages >= 1 && (
              <div className="flex justify-between items-center px-6 pb-6">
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
          </div>

          {/* Floating Add Button */}
          <button
            onClick={() => navigate("/vendors/add")}
            className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white w-10 h-10 text-2xl font-bold rounded-full shadow-lg flex items-center justify-center z-50"
          >
            +
          </button>
        </main>
      </div>

      {/* CHANGE 3 & 4: DELETE CONFIRMATION MODAL - Removed Cancel button, added close icon */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
            <div className="bg-green-700 h-12 flex items-center justify-between px-4">
              <h3 className="text-lg text-white font-semibold">
                Confirm Delete
              </h3>
              <button
                onClick={() => setDeleteId(null)}
                className="text-white hover:text-gray-200 text-2xl font-bold"
              >
                ×
              </button>
            </div>
            <div className="p-4">
              <p className="mb-6 text-center text-gray-700 dark:text-gray-300">
                Are you sure you want to delete this vendor?
              </p>
              <div className="flex justify-end">
                <button
                  className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition"
                  onClick={handleDelete}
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
  );
};

export default VendorManagement;