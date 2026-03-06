// Modules.tsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from '../../partials/Sidebar';
import Header from '../../partials/Header';
import { httpGet, httpPost, httpPut, httpDelete } from "../../services/http.service";

// Define interfaces
interface Module {
  ModuleID: number;
  Modulename: string;
  Description: string;
  MenuName: string;
  Icon: string;
  IsDeleted?: number;
}

interface ModulesPageProps {
  permissions: string[];
}

const ModulesPage: React.FC<ModulesPageProps> = ({ permissions }) => {
  const navigate = useNavigate();

  // State management
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentModule, setCurrentModule] = useState<Module | null>(null);
  const [moduleName, setModuleName] = useState("");
  const [description, setDescription] = useState("");
  const [menuName, setMenuName] = useState("");
  const [icon, setIcon] = useState("");

  // Search states
  const [searchTerm, setSearchTerm] = useState("");

  // Delete confirmation
  const [deleteModuleId, setDeleteModuleId] = useState<number | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  // Success popup
  const [popupMessage, setPopupMessage] = useState("");

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };

  // Fetch modules - exactly like BrandManagement pattern
  const fetchModules = async () => {
    try {
      setLoading(true);
      const res = await httpGet("/module");
      console.log("API =", res);

      setModules(Array.isArray(res?.data?.data) ? res.data.data : []);
    } catch (error) {
      console.error("Failed to fetch modules", error);
      setModules([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModules();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // Module CRUD operations
  const handleSave = async () => {
    if (!moduleName.trim() || !description.trim() || !menuName.trim() || !icon.trim()) {
      showPopup('Please fill out all fields');
      return;
    }

    try {
      const userId = localStorage.getItem('userID') || '1';

      const moduleToSave = {
        MenuName: menuName.trim(),
        Icon: icon.trim(),
        Modulename: moduleName.trim(),
        Description: description.trim(),
        CreatedBy: userId,
        UpdatedBy: userId,
        IsDeleted: 0
      };

      if (currentModule) {
        // Update existing module
        const updateData = {
          ...moduleToSave,
          ModuleID: currentModule.ModuleID,
          UpdatedBy: userId
        };
        await httpPut("/module", updateData);
        showPopup("Module updated successfully");
      } else {
        // Create new module
        await httpPost("/module", moduleToSave);
        showPopup("Module created successfully");
      }

      await fetchModules();
      closeModal();
    } catch (error) {
      console.error("Save failed", error);
      showPopup("Error saving module");
    }
  };

  const confirmDelete = async () => {
    if (!deleteModuleId) return;

    try {
      await httpDelete(`/module/${deleteModuleId}`);
      showPopup("Module deleted successfully");
      await fetchModules();
    } catch (error) {
      console.error("Delete failed", error);
      showPopup("Error deleting module");
    } finally {
      setDeleteModuleId(null);
    }
  };

  // Modal handlers
  const openModal = (module?: Module) => {
    if (module) {
      setCurrentModule(module);
      setModuleName(module.Modulename || "");
      setDescription(module.Description || "");
      setMenuName(module.MenuName || "");
      setIcon(module.Icon || "");
    } else {
      setCurrentModule(null);
      setModuleName("");
      setDescription("");
      setMenuName("");
      setIcon("");
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setCurrentModule(null);
  };

  // In Modules.tsx - update the navigateToTabs function
  const navigateToTabs = (moduleName: string, moduleId: number) => {
    navigate(`/tabs/${moduleId}`, {
      state: {
        moduleName: moduleName,
        moduleId: moduleId
      }
    });
  };

  // Filter modules based on search
  const filteredModules = modules.filter((module) =>
    module.Modulename?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredModules.length / itemsPerPage);
  const paginatedModules = filteredModules.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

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
            {/* Green header exactly like BrandManagement */}
            <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
              <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold">
                Modules
              </h1>

              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="🔍 Search module"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="border rounded px-3 py-2 w-60 h-9
                           dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>

              {/* Floating Add Button - moved inside header but positioned fixed */}
              {permissions.includes('Add') && (
                <button
                  onClick={() => openModal()}
                  className="fixed bottom-24 right-6 bg-green-700 hover:bg-green-800 text-white 
                           w-10 h-10 text-2xl font-bold rounded
                           shadow-lg flex items-center justify-center z-50"
                >
                  +
                </button>
              )}
            </div>
          </div>

          {/* Card */}
          <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5 ml-8 mr-8 mb-6">
            {/* Table */}
            <div className="overflow-x-auto">
              <table className="table-auto w-full">
                <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr>
                    <th className="p-3 text-center">#</th>
                    <th className="p-2 whitespace-nowrap">
                      <div className="font-semibold text-left">Module Name</div>
                    </th>
                    <th className="p-2 whitespace-nowrap">
                      <div className="font-semibold text-left">Menu Name</div>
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
                      <td colSpan={5} className="p-3 text-center"></td>
                    </tr>
                  ) : filteredModules.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-3 text-center">
                        No modules found
                      </td>
                    </tr>
                  ) : (
                    paginatedModules.map((module, index) => (
                      <tr key={module.ModuleID}>
                        <td className="p-2 text-center">
                          {(currentPage - 1) * itemsPerPage + index + 1}
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          <div className="text-gray-800 dark:text-gray-100">
                            {module.Modulename}
                          </div>
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          <div className="text-gray-800 dark:text-gray-100">
                            {module.MenuName}
                          </div>
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          <div className="text-gray-800 dark:text-gray-100">
                            {module.Description}
                          </div>
                        </td>
                        <td className="p-2 whitespace-nowrap text-center">
                          <div className="flex justify-center gap-2">
                            {permissions.includes('Edit') && (
                              <button
                                onClick={() => openModal(module)}
                                className="text-gray-500 hover:text-blue-600 transition transform hover:scale-120"
                                title="Edit"
                              >
                                ✏️
                              </button>
                            )}
                            {permissions.includes('Settings') && (
                              <button
                                onClick={() => navigateToTabs(module.Modulename, module.ModuleID)}
                                className="text-gray-500 hover:text-blue-600 transition transform hover:scale-120"
                                title="Settings"
                              >
                                ⚙️
                              </button>
                            )}
                            {permissions.includes('Delete') && (
                              <button
                                onClick={() => setDeleteModuleId(module.ModuleID)}
                                className="text-gray-500 hover:text-blue-600 transition transform hover:scale-120"
                                title="Delete"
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

            {/* Add / Edit Modal - with full-width green header */}
            {isModalOpen && (
              <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
                <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
                  {/* Full-width green header - no padding */}
                  <div className="bg-green-700 px-4 py-3">
                    <h3 className="text-lg text-white font-semibold text-center">
                      {currentModule ? "Edit Module" : "Add Module"}
                    </h3>
                  </div>

                  {/* Content with padding */}
                  <div className="p-4">
                    <label className="block mb-2 text-gray-700 dark:text-gray-400">
                      Module Name
                    </label>
                    <input
                      className="w-full border rounded px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                      value={moduleName}
                      onChange={(e) => setModuleName(e.target.value)}
                      placeholder="Enter module name"
                    />

                    <label className="block mb-2 text-gray-700 dark:text-gray-400">
                      Menu Name
                    </label>
                    <input
                      className="w-full border rounded px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                      value={menuName}
                      onChange={(e) => setMenuName(e.target.value)}
                      placeholder="Enter menu name"
                    />

                    <label className="block mb-2 text-gray-700 dark:text-gray-400">
                      Icon
                    </label>
                    <input
                      className="w-full border rounded px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                      value={icon}
                      onChange={(e) => setIcon(e.target.value)}
                      placeholder="Enter icon name"
                    />

                    <label className="block mb-2 text-gray-700 dark:text-gray-400">
                      Description
                    </label>
                    <textarea
                      className="w-full border rounded px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Enter description"
                      rows={3}
                    />

                    <div className="flex justify-end gap-2">
                      <button
                        className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
                        onClick={closeModal}
                      >
                        Cancel
                      </button>
                      <button
                        className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded"
                        onClick={handleSave}
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Delete Confirmation - with full-width green header */}
            {deleteModuleId && (
              <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
                <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
                  {/* Full-width green header - no padding */}
                  <div className="bg-green-700 px-4 py-3">
                    <h3 className="text-lg text-white font-semibold text-center">
                      Confirm Delete
                    </h3>
                  </div>

                  {/* Content with padding */}
                  <div className="p-4">
                    <p className="mb-4 text-center">Are you sure you want to delete this module?</p>
                    <div className="flex justify-end gap-2">
                      <button
                        className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
                        onClick={() => setDeleteModuleId(null)}
                      >
                        Cancel
                      </button>
                      <button
                        className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded"
                        onClick={confirmDelete}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Success Popup - exactly like BrandManagement */}
            {popupMessage && (
              <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded shadow z-50">
                {popupMessage}
              </div>
            )}
          </div>

          {/* Pagination - exactly like BrandManagement */}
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

export default ModulesPage;