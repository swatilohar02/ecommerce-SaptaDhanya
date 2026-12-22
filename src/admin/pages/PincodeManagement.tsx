import { useEffect, useMemo, useState } from "react";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpDelete, httpGet, httpPost, httpPut } from "../../services/http.service";

interface PincodeRecord {
  PincodeID: number;
  Pincode: string | number;
  AreaStreetSectorVillage: string;
  TownCity: string;
  State: string;
  Description: string;
  IsDeleted: number;
}

const PincodeManagement = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pincodes, setPincodes] = useState<PincodeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PincodeRecord | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [popupMessage, setPopupMessage] = useState("");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const pincodeId = Number(localStorage.getItem("pincodeId") || user?.pincodeId || 0);
  const storeId = Number(localStorage.getItem("storeId") || 0);
  const userId = Number(user?.userId || 0);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [formData, setFormData] = useState({
    Pincode: "",
    AreaStreetSectorVillage: "",
    TownCity: "",
    State: "",
    Description: "",
  });

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };

  const fetchPincodes = async () => {
    try {
      setLoading(true);
      const res = await httpGet("/pincode/admin");
      if (res.data?.data) {
        setPincodes(res.data.data.filter((p: PincodeRecord) => p.IsDeleted === 0));
      }
    } catch (err) {
      console.error("Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPincodes(); }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const handleSave = async () => {
    if (!formData.Pincode.trim()) {
      alert("Pincode is required");
      return;
    }
    const payload: any = {
      Pincode: Number(formData.Pincode),
      AreaStreetSectorVillage: formData.AreaStreetSectorVillage,
      TownCity: formData.TownCity,
      State: formData.State,
      Description: formData.Description || "NA",
      CreatedBy: userId,
      UpdatedBy: userId,
      IsDeleted: 0
    };

    try {
      if (editingItem) {
        payload.PincodeID = editingItem.PincodeID;
        await httpPut("/pincode", payload);
        showPopup("Pincode updated successfully");
      } else {
        await httpPost("/pincode", payload);
        showPopup("Pincode created successfully");
      }
      await fetchPincodes();
      setIsModalOpen(false);
      setEditingItem(null);
      fetchPincodes();
    } catch (err: any) {
      console.error("Save Error:", err.response?.data);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await httpDelete(`/pincode/${deleteId}`);
      showPopup("Deleted successfully");
      await fetchPincodes();
      setDeleteId(null);
      fetchPincodes();
    } catch (err: any) {
      console.error("Delete Error:", err);
    }
  };

  const openModal = (item: PincodeRecord | null = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        Pincode: item.Pincode.toString(),
        AreaStreetSectorVillage: item.AreaStreetSectorVillage,
        TownCity: item.TownCity,
        State: item.State,
        Description: item.Description || "",
      });
    } else {
      setEditingItem(null);
      setFormData({ Pincode: "", AreaStreetSectorVillage: "", TownCity: "", State: "", Description: "" });
    }
    setIsModalOpen(true);
  };

  const filteredPincodes = useMemo(() => {
    return pincodes.filter(p =>
      p.Pincode.toString().includes(search) ||
      p.TownCity.toLowerCase().includes(search.toLowerCase()) ||
      p.AreaStreetSectorVillage.toLowerCase().includes(search.toLowerCase())
    );
  }, [pincodes, search]);

  const totalPages = Math.ceil(filteredPincodes.length / itemsPerPage) || 1;
  const paginatedPincodes = filteredPincodes.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-4 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">

            {/* STICKY HEADER */}
            {/* CHANGE 1: Added rounded-t-xl for header border radius */}
            <div className="sticky top-16 z-30 before:absolute before:inset-0 before:backdrop-blur-md before:bg-white/90 dark:before:bg-gray-900/90 before:-z-10">
              <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4 shadow-lg rounded-t-xl">
                <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold">
                  Pincode Management
                </h1>
                <div className="flex items-center gap-3">
                  {/* CHANGE 2: Search box with search icon inside */}
                  <div className="relative">
                    <input
                      type="text"
                      placeholder=""
                      className="border rounded-lg px-3 py-2 pl-9 w-full sm:w-60 h-9 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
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
            <div className="bg-white dark:bg-gray-800 shadow-sm rounded-b-xl p-5 mt-6">
              <div className="overflow-x-auto">
                <table className="table-auto w-full">
                  <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-100 dark:bg-gray-700/50">
                    <tr>
                      <th className="p-3 whitespace-nowrap w-12 text-left">#</th>
                      <th className="p-2 whitespace-nowrap text-left">Pincode</th>
                      <th className="p-2 whitespace-nowrap text-left">Area / Village</th>
                      <th className="p-2 whitespace-nowrap text-left hidden md:table-cell">Town/City</th>
                      <th className="p-2 whitespace-nowrap text-left hidden lg:table-cell">State</th>
                      <th className="p-2 whitespace-nowrap text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700">
                    {loading ? (
                      <tr><td colSpan={6} className="p-8 text-center text-gray-400 italic">Loading records...</td></tr>
                    ) : paginatedPincodes.length === 0 ? (
                      <tr><td colSpan={6} className="p-8 text-center text-gray-400 italic">No pincodes found</td></tr>
                    ) : paginatedPincodes.map((p, index) => (
                      <tr key={p.PincodeID} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                        <td className="p-2 text-gray-500 font-medium">{(currentPage - 1) * itemsPerPage + index + 1}</td>
                        <td className="p-2 whitespace-nowrap font-bold text-green-600">{p.Pincode}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-400">{p.AreaStreetSectorVillage}</td>
                        <td className="p-2 hidden md:table-cell text-gray-600 dark:text-gray-400">{p.TownCity}</td>
                        <td className="p-2 hidden lg:table-cell text-gray-500 dark:text-gray-500">{p.State}</td>
                        <td className="p-2 whitespace-nowrap text-center">
                          <div className="flex justify-center gap-3">
                            <button onClick={() => openModal(p)} className="text-gray-500 hover:text-blue-600 transition transform hover:scale-125">✏️</button>
                            <button onClick={() => setDeleteId(p.PincodeID)} className="text-gray-500 hover:text-red-600 transition transform hover:scale-125">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* PAGINATION */}
            {totalPages > 1 && (
              <div className="flex justify-between items-center mt-6 px-2">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => p - 1)}
                    className={`px-4 py-1 rounded-lg text-sm font-medium transition ${currentPage === 1 ? "bg-gray-200 text-gray-400 cursor-not-allowed" : "bg-green-600 text-white hover:bg-green-700"
                      }`}
                  >
                    Prev
                  </button>
                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(p => p + 1)}
                    className={`px-4 py-1 rounded-lg text-sm font-medium transition ${currentPage === totalPages ? "bg-gray-200 text-gray-400 cursor-not-allowed" : "bg-green-600 text-white hover:bg-green-700"
                      }`}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* FLOATING ACTION BUTTON */}
          <button
            onClick={() => openModal()}
            className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
                         w-10 h-10 text-2xl font-bold rounded-full
                         shadow-lg flex items-center justify-center z-50"
          >
            +
          </button>
        </main>

        {/* CHANGE 3 & 4: MODAL - Removed Cancel button, added close icon, updated input styles */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-[1000] p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border dark:border-gray-700">
              <div className="bg-green-700 py-3 flex justify-between items-center px-4">
                <h3 className="text-sm uppercase tracking-widest text-white font-bold">
                  {editingItem ? "Update Pincode" : "Create Pincode"}
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-white hover:text-gray-200 text-2xl font-bold"
                >
                  ×
                </button>
              </div>
              <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Pincode</label>
                  <input
                    type="number"
                    className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="e.g. 400001"
                    value={formData.Pincode}
                    onChange={(e) => setFormData({ ...formData, Pincode: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Area / Village / Sector</label>
                  <input
                    className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="Area Details"
                    value={formData.AreaStreetSectorVillage}
                    onChange={(e) => setFormData({ ...formData, AreaStreetSectorVillage: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Town/City</label>
                    <input className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent" placeholder="City" value={formData.TownCity} onChange={(e) => setFormData({ ...formData, TownCity: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">State</label>
                    <input className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent" placeholder="State" value={formData.State} onChange={(e) => setFormData({ ...formData, State: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Description</label>
                  <textarea className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent h-20 resize-none" placeholder="Additional info..." value={formData.Description} onChange={(e) => setFormData({ ...formData, Description: e.target.value })} />
                </div>

                <div className="mt-6">
                  <button onClick={handleSave} className="w-full bg-green-700 text-white font-bold py-2 rounded-lg hover:bg-green-800 transition shadow-lg">Save Changes</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CHANGE 3 & 4: DELETE CONFIRMATION MODAL - Removed Cancel button, added close icon */}
        {deleteId && (
          <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
            <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
              <div className="bg-green-700 h-12 flex items-center justify-between px-4">
                <h3 className="text-lg text-white font-semibold">Confirm Delete</h3>
                <button
                  onClick={() => setDeleteId(null)}
                  className="text-white hover:text-gray-200 text-2xl font-bold"
                >
                  ×
                </button>
              </div>
              <div className="p-6 text-center">
                <p className="text-gray-600 dark:text-gray-300 text-sm mb-6">Are you sure you want to delete this pincode?</p>
                <div className="flex justify-end">
                  <button onClick={handleDelete} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition">Delete</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* NOTIFICATION POPUP */}
        {popupMessage && (
          <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-green-600 text-white px-8 py-3 rounded-full shadow-2xl z-[2000] animate-bounce font-bold flex items-center gap-2">
            <span>✅</span> {popupMessage}
          </div>
        )}
      </div>
    </div>
  );
};

export default PincodeManagement;