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
            <div className="sticky top-16 z-30 before:absolute before:inset-0 before:backdrop-blur-md before:bg-white/90 dark:before:bg-gray-900/90 before:-z-10">
              <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4 shadow-lg">
                <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold">
                  Pincode Management
                </h1>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    placeholder="🔍 Search"
                    className="border rounded-lg px-3 py-2 w-full sm:w-60 h-9 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 outline-none focus:ring-2 focus:ring-green-400"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* TABLE SECTION */}
            <div className="bg-white dark:bg-gray-800 shadow-sm rounded-xl p-5 mt-6">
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
                         w-10 h-10 text-2xl font-bold rounded
                         shadow-lg flex items-center justify-center z-50"
          >
            +
          </button>
        </main>

        {/* MODAL */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-[1000] p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border dark:border-gray-700">
              <h3 className="text-sm uppercase tracking-widest text-white text-center bg-green-700 py-3 font-bold">
                {editingItem ? "Update Pincode" : "Create Pincode"}
              </h3>
              <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Pincode</label>
                  <input
                    type="number"
                    className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 outline-none focus:border-green-500"
                    placeholder="e.g. 400001"
                    value={formData.Pincode}
                    onChange={(e) => setFormData({ ...formData, Pincode: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Area / Village / Sector</label>
                  <input
                    className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white outline-none focus:border-green-500"
                    placeholder="Area Details"
                    value={formData.AreaStreetSectorVillage}
                    onChange={(e) => setFormData({ ...formData, AreaStreetSectorVillage: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Town/City</label>
                    <input className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white outline-none focus:border-green-500" placeholder="City" value={formData.TownCity} onChange={(e) => setFormData({ ...formData, TownCity: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">State</label>
                    <input className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white outline-none focus:border-green-500" placeholder="State" value={formData.State} onChange={(e) => setFormData({ ...formData, State: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Description</label>
                  <textarea className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white outline-none focus:border-green-500 h-20 resize-none" placeholder="Additional info..." value={formData.Description} onChange={(e) => setFormData({ ...formData, Description: e.target.value })} />
                </div>

                <div className="flex gap-3 mt-6">
                  <button onClick={() => setIsModalOpen(false)} className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-bold py-2 rounded-lg hover:bg-gray-200 transition">Cancel</button>
                  <button onClick={handleSave} className="flex-1 bg-green-700 text-white font-bold py-2 rounded-lg hover:bg-green-800 transition shadow-lg">Save Changes</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DELETE CONFIRMATION */}
        {deleteId && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-[1100] p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-xs overflow-hidden shadow-2xl border dark:border-gray-700">
              <h3 className="text-sm text-white text-center bg-red-600 py-2 font-bold uppercase tracking-widest">Confirm Delete</h3>
              <div className="p-6 text-center">
                <p className="text-gray-600 dark:text-gray-300 text-sm mb-6">Are you sure you want to remove this pincode entry? This action cannot be undone.</p>
                <div className="flex gap-3">
                  <button onClick={() => setDeleteId(null)} className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-500 py-2 rounded-lg font-bold">No</button>
                  <button onClick={handleDelete} className="flex-1 bg-red-600 text-white py-2 rounded-lg font-bold hover:bg-red-700 shadow-lg">Yes, Delete</button>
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
