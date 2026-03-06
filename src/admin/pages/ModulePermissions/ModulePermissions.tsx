// ModulePermissions.tsx
import { useEffect, useState } from "react";
import { httpGet, httpPost, httpPut } from "../../../services/http.service";

interface Permission {
  PermissionID: number;
  PermissionName: string;
  ModuleID: number;
}

interface ModulePermissionsProps {
  moduleId: number;
  moduleName: string;
}

const ModulePermissions = ({ moduleId, moduleName }: ModulePermissionsProps) => {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentPermission, setCurrentPermission] = useState<Permission | null>(null);
  const [permissionName, setPermissionName] = useState("");
  const [popupMessage, setPopupMessage] = useState("");

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };

  const fetchPermissions = async () => {
    try {
      setLoading(true);
      const res = await httpGet("/permissions");
      
      const allPermissions = Array.isArray(res?.data?.data) ? res.data.data : [];
      const modulePermissions = allPermissions.filter(
        (perm: Permission) => perm.ModuleID === moduleId
      );
      setPermissions(modulePermissions);
    } catch (error) {
      console.error("Failed to fetch permissions", error);
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPermissions();
  }, [moduleId]);

  const handleAddPermission = async () => {
    if (!permissionName.trim()) {
      showPopup("Please enter a permission name");
      return;
    }

    try {
      const userId = localStorage.getItem('userID') || '1';
      
      const permissionToSave = {
        PermissionName: permissionName.trim(),
        ModuleID: moduleId,
        CreatedBy: userId,
        UpdatedBy: userId,
        IsDeleted: 0
      };

      const res = await httpPost("/permissions", permissionToSave);
      
      if (res?.data?.success === 1 || res?.data?.success === '1') {
        showPopup("Permission added successfully");
        await fetchPermissions();
        closeModal();
      } else {
        showPopup("Failed to add permission");
      }
    } catch (error) {
      console.error("Save failed", error);
      showPopup("Error adding permission");
    }
  };

  const handleEditPermission = async () => {
    if (!currentPermission || !permissionName.trim()) {
      showPopup("Please enter a permission name");
      return;
    }

    try {
      const userId = localStorage.getItem('userID') || '1';
      
      const permissionToUpdate = {
        PermissionID: currentPermission.PermissionID,
        PermissionName: permissionName.trim(),
        ModuleID: moduleId,
        UpdatedBy: userId,
        IsDeleted: 0
      };

      const res = await httpPut("/permissions", permissionToUpdate);

      if (res?.data?.success === 1 || res?.data?.success === '1') {
        showPopup("Permission updated successfully");
        await fetchPermissions();
        closeEditModal();
      } else {
        showPopup("Failed to update permission");
      }
    } catch (error) {
      console.error("Update failed", error);
      showPopup("Error updating permission");
    }
  };

  const handleDeletePermission = async () => {
    if (!currentPermission) return;

    try {
      const userId = localStorage.getItem('userID') || '1';
      
      const permissionToDelete = {
        PermissionID: currentPermission.PermissionID,
        PermissionName: currentPermission.PermissionName,
        ModuleID: moduleId,
        UpdatedBy: userId,
        IsDeleted: 1
      };

      const res = await httpPut("/permissions", permissionToDelete);

      if (res?.data?.success === 1 || res?.data?.success === '1') {
        showPopup("Permission deleted successfully");
        await fetchPermissions();
        closeDeleteModal();
      } else {
        showPopup("Failed to delete permission");
      }
    } catch (error) {
      console.error("Delete failed", error);
      showPopup("Error deleting permission");
    }
  };

  const openAddModal = () => {
    setPermissionName("");
    setIsModalOpen(true);
  };

  const openEditModal = (permission: Permission) => {
    setCurrentPermission(permission);
    setPermissionName(permission.PermissionName);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (permission: Permission) => {
    setCurrentPermission(permission);
    setIsDeleteModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setPermissionName("");
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setCurrentPermission(null);
    setPermissionName("");
  };

  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setCurrentPermission(null);
  };

  return (
    <div>
      {/* Header with title and add button in same row like BrandManagement */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Permissions
        </h2>
        <button
          onClick={openAddModal}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 w-fit"
        >
          <span>+</span> Add Permission
        </button>
      </div>

      {/* Table like BrandManagement */}
      <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-auto w-full">
            <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
              <tr>
                <th className="p-3 text-center">#</th>
                <th className="p-2 whitespace-nowrap">
                  <div className="font-semibold text-left">Permission Name</div>
                </th>
                <th className="p-2 whitespace-nowrap">
                  <div className="font-semibold text-center">Actions</div>
                </th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
              {loading ? (
                <tr>
                  <td colSpan={3} className="p-4 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>
                    </div>
                  </td>
                </tr>
              ) : permissions.length === 0 ? (
                <tr>
                  <td colSpan={3} className="p-4 text-center text-gray-500">
                    No permissions found
                  </td>
                </tr>
              ) : (
                permissions.map((permission, index) => (
                  <tr key={permission.PermissionID}>
                    <td className="p-3 text-center">{index + 1}</td>
                    <td className="p-2 whitespace-nowrap">
                      <div className="text-gray-800 dark:text-gray-100">
                        {permission.PermissionName}
                      </div>
                    </td>
                    <td className="p-2 whitespace-nowrap text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => openEditModal(permission)}
                          className="text-gray-500 hover:text-blue-600 transition transform hover:scale-110 p-1"
                          title="Edit"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => openDeleteModal(permission)}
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

      {/* Add Permission Modal - Full width green header */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
            {/* Full-width green header */}
            <div className="bg-green-700 px-4 py-3">
              <h3 className="text-lg text-white font-semibold text-center">
                Add Permission
              </h3>
            </div>
            
            {/* Content with padding */}
            <div className="p-4">
              <label className="block mb-2 text-gray-700 dark:text-gray-400">
                Permission Name
              </label>
              <input
                className="w-full border rounded px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                value={permissionName}
                onChange={(e) => setPermissionName(e.target.value)}
                placeholder="Enter permission name"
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
                  onClick={handleAddPermission}
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Permission Modal - Full width green header */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
            {/* Full-width green header */}
            <div className="bg-green-700 px-4 py-3">
              <h3 className="text-lg text-white font-semibold text-center">
                Edit Permission
              </h3>
            </div>
            
            {/* Content with padding */}
            <div className="p-4">
              <label className="block mb-2 text-gray-700 dark:text-gray-400">
                Permission Name
              </label>
              <input
                className="w-full border rounded px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                value={permissionName}
                onChange={(e) => setPermissionName(e.target.value)}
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
                  onClick={handleEditPermission}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal - Full width green header */}
      {isDeleteModalOpen && currentPermission && (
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
              <p className="mb-4 text-center">
                Are you sure you want to delete the permission "{currentPermission.PermissionName}"?
              </p>
              <div className="flex justify-end gap-2">
                <button
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
                  onClick={closeDeleteModal}
                >
                  Cancel
                </button>
                <button
                  className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded"
                  onClick={handleDeletePermission}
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

export default ModulePermissions;