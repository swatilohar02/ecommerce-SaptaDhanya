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

  const [searchTerm, setSearchTerm] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(8);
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
}, [searchTerm]);

useEffect(() => {
  setCurrentPage(1);
}, [itemsPerPage, searchTerm]);
 

  const handleSave = async () => {
    if (!formData.Pincode.trim()) return;
    const payload: any = {
      Pincode: Number(formData.Pincode),
      AreaStreetSectorVillage: formData.AreaStreetSectorVillage,
      TownCity: formData.TownCity,
      State: formData.State,
      Description: formData.Description || "NA",
      CreatedBy: 1,
      UpdatedBy: 1,
      IsDeleted: 0
    };

    try {
      if (editingItem) {
        // PUT logic: Include PincodeID in payload
        payload.PincodeID = editingItem.PincodeID;
        await httpPut("/pincode", payload);
        showPopup("Pincode updated successfully");
      } else {
        // POST logic: PincodeID is not needed for creation
        await httpPost("/pincode", payload);
        showPopup("Pincode created successfully");
      }
      
      setIsModalOpen(false);
      setEditingItem(null);
      fetchPincodes();
    } catch (err: any) {
      console.error("Save Error:", err.response?.data);
      alert("Operation failed. check console.");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await httpDelete(`/pincode/${deleteId}`);
      showPopup("Deleted successfully");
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
      p.TownCity.toLowerCase().includes(search.toLowerCase())
    );
  }, [pincodes, search]);

  const totalPages = Math.ceil(filteredPincodes.length / itemsPerPage);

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
  <div className="px-6 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
  <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
    <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold">
      Pincode Details</h1>
              <div className="flex items-center gap-3">
                <input 
                  type="text"
                  placeholder="🔍 Search..." 
                 className="border rounded px-3 py-2 w-60 h-9
                 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)} 
                />
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5  mt-4 mb-6">
              <div className="overflow-x-auto">
                <table className="table-auto w-full">
               <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr >
                      <th className="p-3 whitespace-nowrap"><div className="font-semibold text-left">#</div></th>
                      <th className="p-2 whitespace-nowrap"><div className="font-semibold text-left">Pincode</div></th>
                      <th className="p-2 whitespace-nowrap"><div className="font-semibold text-left">Area</div></th>
                      <th className="p-2 whitespace-nowrap"><div className="font-semibold text-left">Town/City</div></th>
                      <th className="p-2 whitespace-nowrap"><div className="font-semibold text-center">Actions</div></th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
                    {loading ? (
                      <tr><td colSpan={5} className="p-3 text-center">Loading...</td></tr>
                    ) : filteredPincodes.length === 0 ? (
                        <tr><td colSpan={5} className="p-3 text-center text-gray-400">No records found</td></tr>
                    ) : paginatedPincodes.map((p, index) => (
                      <tr key={p.PincodeID} >
                        <td className="p-2 whitespace-nowrap text-gray-800 dark:text-gray-100">{index + 1}</td>
                        <td className="p-2 whitespace-nowrap font-medium text-green-600">{p.Pincode}</td>
                        <td className="p-2 whitespace-nowrap text-gray-600 dark:text-gray-400">{p.AreaStreetSectorVillage}</td>
                        <td className="p-2 whitespace-nowrap text-gray-600 dark:text-gray-400">{p.TownCity}</td>
                        <td className="p-2 whitespace-nowrap text-center">
                          <div className="flex justify-center gap-2">
                            <button onClick={() => openModal(p)}  className="
                          text-gray-500
                          hover:text-blue-600
                          transition
                          transform
                          hover:scale-120 ">
                              ✏️</button>
                            <button onClick={() => setDeleteId(p.PincodeID)} className="
                          text-gray-500
                          hover:text-blue-600
                          transition
                          transform
                          hover:scale-120 ">
                            🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          
          <button
            onClick={() => openModal()}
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

        {/* Modal matches Category Theme */}
      
         {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
                  <div className="bg-white dark:bg-gray-800 rounded-xl w-96 p-4">
                    <h3 className="text-lg text-white font-semibold w-full bg-green-700 h-8 mb-4 text-center text-gray-800 ">
                {editingItem ? "Edit Pincode" : "Add New Pincode"}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Pincode</label>
                  <input 
                    type="number"
                    className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 outline-none focus:border-green-500 transition-colors" 
                    placeholder="e.g. 421012" 
                    value={formData.Pincode} 
                    onChange={(e) => setFormData({...formData, Pincode: e.target.value})} 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Area / Village</label>
                  <input className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white outline-none focus:border-green-500" value={formData.AreaStreetSectorVillage} onChange={(e) => setFormData({...formData, AreaStreetSectorVillage: e.target.value})} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase mb-1">City</label>
                    <input className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white outline-none focus:border-green-500" placeholder="City" value={formData.TownCity} onChange={(e) => setFormData({...formData, TownCity: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase mb-1">State</label>
                    <input className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white outline-none focus:border-green-500" placeholder="State" value={formData.State} onChange={(e) => setFormData({...formData, State: e.target.value})} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Description</label>
                  <textarea className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white outline-none focus:border-green-500 h-24 resize-none" placeholder="Details..." value={formData.Description} onChange={(e) => setFormData({...formData, Description: e.target.value})} />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-8">
                <button onClick={() => setIsModalOpen(false)} 
               className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded">
                  Cancel</button>
                <button onClick={handleSave} 
                className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded">
                  Save</button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation */}
    {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
                  <div className="bg-white dark:bg-gray-800 rounded-xl w-96 p-4">
             <h3 className="text-lg text-white bg-green-700 h-8 text-center font-semibold mb-4">
              Confirm delete</h3>
              <p className="mb-4">Are you sure you want to delete this role?</p>
             <div className="flex justify-end gap-2">
              <button onClick={() => setDeleteId(null)} className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded">Cancel</button>
              <button onClick={handleDelete} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded">Delete</button>
            </div>
          </div>
        </div>
      )}

        {/* Success Popup */}
        {popupMessage && (
          <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-green-500 text-white px-8 py-3 rounded-full shadow-2xl z-50 animate-bounce font-bold flex items-center gap-2">
            <span>✅</span> {popupMessage}
          </div>
        )}
      </div>
    </div>
  );
};

export default PincodeManagement;
 











