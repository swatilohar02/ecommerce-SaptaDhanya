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
            <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
              <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold">Vendor Management</h1>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="🔍 Search vendor"
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                  className="border rounded px-3 py-2 w-60 h-9 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
            </div>

            {/* TABLE UI - Matches Category Management styling */}
            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5 mb-6 mt-4">
              <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-350px)]">
                <table className="table-auto w-full">
                  <thead className="sticky top-0 z-10 text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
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
            className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white w-10 h-10 text-2xl font-bold rounded shadow-lg flex items-center justify-center z-50"
          >
            +
          </button>
        </main>
      </div>

      {/* DELETE CONFIRMATION MODAL - Styled like Category Management */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-96 p-4 overflow-hidden">
            <h3 className="text-lg text-white bg-green-700 h-10 flex items-center justify-center font-semibold mb-4 -mx-4 -mt-4">
              Confirm Delete
            </h3>
            <p className="mb-6 text-center text-gray-700 dark:text-gray-300">
              Are you sure you want to delete this vendor?
            </p>
            <div className="flex justify-end gap-2">
              <button
                className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded transition"
                onClick={() => setDeleteId(null)}
              >
                Cancel
              </button>
              <button
                className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded transition"
                onClick={handleDelete}
              >
                Delete
              </button>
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