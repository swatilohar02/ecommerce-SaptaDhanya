// ModuleSettings.tsx
import { useEffect, useState } from "react";
import { httpGet, httpPost, httpPut, httpDelete } from "../../../services/http.service";

interface ModuleSetting {
  ModuleSettingsID: number;
  ModuleID: number;
  Modulename?: string;
  SettingName: string;
  SettingValue: string;
}

interface ModuleSettingsProps {
  moduleId: number;
  moduleName: string;
}

const ModuleSettings = ({ moduleId, moduleName }: ModuleSettingsProps) => {
  const [settings, setSettings] = useState<ModuleSetting[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentSetting, setCurrentSetting] = useState<ModuleSetting | null>(null);
  const [settingName, setSettingName] = useState("");
  const [settingValue, setSettingValue] = useState("");
  const [popupMessage, setPopupMessage] = useState("");

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await httpGet(`/moduleSettings/bymodule/${moduleId}`);
      
      const settingsData = Array.isArray(res?.data?.data) ? res.data.data : [];
      setSettings(settingsData);
    } catch (error) {
      console.error("Failed to fetch settings", error);
      setSettings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [moduleId]);

  const handleAddSetting = async () => {
    if (!settingName.trim() || !settingValue.trim()) {
      showPopup("Please enter both setting name and value");
      return;
    }

    try {
      const userId = localStorage.getItem('userID') || '1';
      
      const settingToSave = {
        ModuleID: moduleId,
        SettingName: settingName.trim(),
        SettingValue: settingValue.trim(),
        CreatedBy: userId,
        UpdatedBy: userId,
        IsDeleted: 0
      };

      const res = await httpPost("/moduleSettings", settingToSave);
      
      if (res?.data?.success === 1 || res?.data?.success === '1') {
        showPopup("Setting saved successfully!");
        await fetchSettings();
        closeAddModal();
      } else {
        showPopup(res?.data?.message || "Failed to save setting");
      }
    } catch (error) {
      console.error("Save failed", error);
      showPopup("Error saving setting");
    }
  };

  const handleEditSetting = async () => {
    if (!currentSetting || !settingName.trim() || !settingValue.trim()) {
      showPopup("Please enter both setting name and value");
      return;
    }

    try {
      const userId = localStorage.getItem('userID') || '1';
      
      const settingToUpdate = {
        ModuleSettingsID: currentSetting.ModuleSettingsID,
        ModuleID: moduleId,
        SettingName: settingName.trim(),
        SettingValue: settingValue.trim(),
        UpdatedBy: userId,
        IsDeleted: 0
      };

      const res = await httpPut("/moduleSettings", settingToUpdate);

      if (res?.data?.success === 1 || res?.data?.success === '1') {
        showPopup("Setting updated successfully!");
        await fetchSettings();
        closeEditModal();
      } else {
        showPopup("Failed to update setting");
      }
    } catch (error) {
      console.error("Update failed", error);
      showPopup("Error updating setting");
    }
  };

  const handleDeleteSetting = async () => {
    if (!currentSetting) return;

    try {
      const res = await httpDelete(`/moduleSettings/${currentSetting.ModuleSettingsID}`);

      if (res?.data?.success === 1 || res?.data?.success === '1') {
        showPopup("Setting deleted successfully!");
        await fetchSettings();
        closeDeleteModal();
      } else {
        showPopup("Failed to delete setting");
      }
    } catch (error) {
      console.error("Delete failed", error);
      showPopup("Error deleting setting");
    }
  };

  const openAddModal = () => {
    setSettingName("");
    setSettingValue("");
    setIsAddModalOpen(true);
  };

  const openEditModal = (setting: ModuleSetting) => {
    setCurrentSetting(setting);
    setSettingName(setting.SettingName);
    setSettingValue(setting.SettingValue);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (setting: ModuleSetting) => {
    setCurrentSetting(setting);
    setIsDeleteModalOpen(true);
  };

  const closeAddModal = () => {
    setIsAddModalOpen(false);
    setSettingName("");
    setSettingValue("");
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setCurrentSetting(null);
    setSettingName("");
    setSettingValue("");
  };

  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setCurrentSetting(null);
  };

  return (
    <div>
      {/* Header with title and add button */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Module Settings
        </h2>
        <button
          onClick={openAddModal}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 w-fit"
        >
          <span>+</span> Add Setting
        </button>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-auto w-full">
            <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
              <tr>
                <th className="p-3 text-center">#</th>
                <th className="p-2 whitespace-nowrap">
                  <div className="font-semibold text-left">Setting Name</div>
                </th>
                <th className="p-2 whitespace-nowrap">
                  <div className="font-semibold text-left">Setting Value</div>
                </th>
                <th className="p-2 whitespace-nowrap">
                  <div className="font-semibold text-center">Actions</div>
                </th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
              {loading ? (
                <tr>
                  <td colSpan={4} className="p-4 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>
                    </div>
                  </td>
                </tr>
              ) : settings.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-gray-500">
                    Module Settings Listing Will Appear Here
                  </td>
                </tr>
              ) : (
                settings.map((setting, index) => (
                  <tr key={setting.ModuleSettingsID}>
                    <td className="p-3 text-center">{index + 1}</td>
                    <td className="p-2 whitespace-nowrap">
                      <div className="text-gray-800 dark:text-gray-100">
                        {setting.SettingName}
                      </div>
                    </td>
                    <td className="p-2 whitespace-nowrap">
                      <div className="text-gray-800 dark:text-gray-100 max-w-md truncate">
                        {setting.SettingValue}
                      </div>
                    </td>
                    <td className="p-2 whitespace-nowrap text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => openEditModal(setting)}
                          className="text-gray-500 hover:text-blue-600 transition transform hover:scale-110 p-1"
                          title="Edit"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => openDeleteModal(setting)}
                          className="text-gray-500 hover:text-red-600 transition transform hover:scale-110 p-1"
                          title="Delete"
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

      {/* Add Setting Modal - Full width green header */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
            {/* Full-width green header */}
            <div className="bg-green-700 px-4 py-3">
              <h3 className="text-lg text-white font-semibold text-center">
                Add New Setting
              </h3>
            </div>
            
            {/* Content with padding */}
            <div className="p-4">
              <label className="block mb-2 text-gray-700 dark:text-gray-400">
                Setting Name
              </label>
              <input
                className="w-full border rounded px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                value={settingName}
                onChange={(e) => setSettingName(e.target.value)}
                placeholder="Enter setting name"
              />

              <label className="block mb-2 text-gray-700 dark:text-gray-400">
                Setting Value
              </label>
              <textarea
                className="w-full border rounded px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                value={settingValue}
                onChange={(e) => setSettingValue(e.target.value)}
                placeholder="Enter setting value"
                rows={5}
              />

              <div className="flex justify-end gap-2">
                <button
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
                  onClick={closeAddModal}
                >
                  Cancel
                </button>
                <button
                  className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded"
                  onClick={handleAddSetting}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Setting Modal - Full width green header */}
      {isEditModalOpen && currentSetting && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
            {/* Full-width green header */}
            <div className="bg-green-700 px-4 py-3">
              <h3 className="text-lg text-white font-semibold text-center">
                Edit Setting
              </h3>
            </div>
            
            {/* Content with padding */}
            <div className="p-4">
              <label className="block mb-2 text-gray-700 dark:text-gray-400">
                Setting Name
              </label>
              <input
                className="w-full border rounded px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                value={settingName}
                onChange={(e) => setSettingName(e.target.value)}
              />

              <label className="block mb-2 text-gray-700 dark:text-gray-400">
                Setting Value
              </label>
              <textarea
                className="w-full border rounded px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                value={settingValue}
                onChange={(e) => setSettingValue(e.target.value)}
                rows={5}
              />

              <div className="flex justify-end gap-2">
                <button
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
                  onClick={closeEditModal}
                >
                  Cancel
                </button>
                <button
                  className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded"
                  onClick={handleEditSetting}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal - Full width green header */}
      {isDeleteModalOpen && currentSetting && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
            {/* Full-width green header */}
            <div className="bg-green-700 px-4 py-3">
              <h3 className="text-lg text-white font-semibold text-center">
                Confirm Delete
              </h3>
            </div>
            
            {/* Content with padding */}
            <div className="p-4">
              <p className="mb-4 text-center">Are you sure you want to delete this setting?</p>
              <div className="flex justify-end gap-2">
                <button
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
                  onClick={closeDeleteModal}
                >
                  Cancel
                </button>
                <button
                  className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded"
                  onClick={handleDeleteSetting}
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

export default ModuleSettings;