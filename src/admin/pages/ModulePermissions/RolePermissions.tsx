// RolePermissions.tsx
import { useEffect, useState } from "react";
import { httpGet, httpPost, httpPut } from "../../../services/http.service";

interface RoleGroup {
  RoleGroupID: number;
  RoleGroupName: string;
}

interface Role {
  RoleID: number;
  RoleName: string;
  RoleGroupID?: number;
}

interface Permission {
  PermissionID: number;
  PermissionName: string;
  ModuleID: number;
}

interface ModulePermission {
  ModulePermissionID?: number;
  RoleID: number;
  RoleName?: string;
  PermissionID: number;
  PermissionName?: string;
}

interface RolePermissionsProps {
  moduleId: number;
  moduleName: string;
}

const RolePermissions = ({ moduleId, moduleName }: RolePermissionsProps) => {
  const [roleGroups, setRoleGroups] = useState<RoleGroup[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [permittedRoles, setPermittedRoles] = useState<Map<number, ModulePermission[]>>(new Map());
  const [rolePermissionSelections, setRolePermissionSelections] = useState<Map<number, Map<string, boolean>>>(new Map());
  
  const [selectedRoleGroup, setSelectedRoleGroup] = useState<RoleGroup | null>(null);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [expandedRoleId, setExpandedRoleId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };

  const fetchRoleGroups = async () => {
    try {
      const res = await httpGet("/rolegroup");
      const data = Array.isArray(res?.data?.data) ? res.data.data : [];
      setRoleGroups(data);
    } catch (error) {
      console.error("Failed to fetch role groups", error);
    }
  };

  const fetchRolesByRoleGroup = async (roleGroupId: number) => {
    try {
      const res = await httpGet(`/rolegroup/getrolebyrolegroupid/${roleGroupId}`);
      const data = Array.isArray(res?.data?.data) ? res.data.data : [];
      
      const permittedRoleIds = Array.from(permittedRoles.keys());
      const filteredRoles = data.filter((role: Role) => !permittedRoleIds.includes(role.RoleID));
      
      setRoles(filteredRoles);
      setSelectedRole(null);
    } catch (error) {
      console.error("Failed to fetch roles", error);
    }
  };

  const fetchPermissions = async () => {
    try {
      const res = await httpGet("/permissions");
      const allPermissions = Array.isArray(res?.data?.data) ? res.data.data : [];
      const modulePermissions = allPermissions.filter(
        (perm: Permission) => perm.ModuleID === moduleId
      );
      setPermissions(modulePermissions);
    } catch (error) {
      console.error("Failed to fetch permissions", error);
    }
  };

  const fetchPermittedRolesByModule = async () => {
    try {
      const res = await httpGet(`/module/getrolebymoduleid/${moduleId}`);
      const data = Array.isArray(res?.data?.data) ? res.data.data : [];
      
      const permittedMap = new Map<number, ModulePermission[]>();
      const selectionsMap = new Map<number, Map<string, boolean>>();

      data.forEach((item: any) => {
        const roleId = item.RoleID;
        if (!permittedMap.has(roleId)) {
          permittedMap.set(roleId, []);
          selectionsMap.set(roleId, new Map());
        }
        permittedMap.get(roleId)?.push(item);
      });

      if (permissions.length > 0) {
        permittedMap.forEach((perms, roleId) => {
          const roleSelections = selectionsMap.get(roleId) || new Map();
          permissions.forEach(perm => {
            roleSelections.set(perm.PermissionName, 
              perms.some(p => p.PermissionID === perm.PermissionID)
            );
          });
          selectionsMap.set(roleId, roleSelections);
        });
      }

      setPermittedRoles(permittedMap);
      setRolePermissionSelections(selectionsMap);
      setDataLoaded(true);

      if (selectedRoleGroup) {
        fetchRolesByRoleGroup(selectedRoleGroup.RoleGroupID);
      }
    } catch (error) {
      console.error("Failed to fetch permitted roles", error);
    }
  };

  const grantPermission = async (roleId: number, permissionId: number) => {
    try {
      const userId = localStorage.getItem('userID') || '1';
      
      const body = {
        RoleID: roleId,
        PermissionID: permissionId,
        CreatedBy: userId,
        UpdatedBy: userId,
        IsDeleted: 0
      };

      const res = await httpPost("/modulePermissions", body);
      
      if (res?.data?.success === 1 || res?.data?.success === '1') {
        showPopup("Permission granted successfully");
      }
    } catch (error) {
      console.error("Failed to grant permission", error);
      throw error;
    }
  };

  const updatePermission = async (roleId: number, permissionId: number, modulePermissionId: number) => {
    try {
      const userId = localStorage.getItem('userID') || '1';
      
      const body = {
        ModulePermissionID: modulePermissionId,
        RoleID: roleId,
        PermissionID: permissionId,
        UpdatedBy: userId,
        IsDeleted: 1
      };

      const res = await httpPut("/modulePermissions", body);
      
      if (res?.data?.success === 1 || res?.data?.success === '1') {
        showPopup("Permission updated successfully");
      }
    } catch (error) {
      console.error("Failed to update permission", error);
      throw error;
    }
  };

  const savePermissions = async (roleId: number) => {
    try {
      setLoading(true);
      
      for (const perm of permissions) {
        const isChecked = rolePermissionSelections.get(roleId)?.get(perm.PermissionName) || false;
        
        const existingPerm = permittedRoles.get(roleId)?.find(
          p => p.PermissionID === perm.PermissionID
        );
        const modulePermissionId = existingPerm?.ModulePermissionID;

        if (isChecked && !modulePermissionId) {
          await grantPermission(roleId, perm.PermissionID);
        } else if (!isChecked && modulePermissionId) {
          await updatePermission(roleId, perm.PermissionID, modulePermissionId);
        }
      }

      await fetchPermittedRolesByModule();
      setExpandedRoleId(null);
      showPopup("Permissions saved successfully");
    } catch (error) {
      console.error("Failed to save permissions", error);
      showPopup("Error saving permissions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initializeData = async () => {
      await fetchRoleGroups();
      await fetchPermissions();
    };
    initializeData();
  }, []);

  useEffect(() => {
    if (permissions.length > 0) {
      fetchPermittedRolesByModule();
    }
  }, [permissions]);

  const handleRoleGroupChange = (roleGroup: RoleGroup) => {
    setSelectedRoleGroup(roleGroup);
    fetchRolesByRoleGroup(roleGroup.RoleGroupID);
  };

  const handleRoleChange = (role: Role) => {
    setSelectedRole(role);
    
    const roleSelections = rolePermissionSelections.get(role.RoleID) || new Map();
    permissions.forEach(perm => {
      if (!roleSelections.has(perm.PermissionName)) {
        roleSelections.set(perm.PermissionName, false);
      }
    });
    
    const newSelections = new Map(rolePermissionSelections);
    newSelections.set(role.RoleID, roleSelections);
    setRolePermissionSelections(newSelections);
    
    setExpandedRoleId(role.RoleID);
  };

  const togglePermission = (roleId: number, permissionName: string, checked: boolean) => {
    const roleSelections = rolePermissionSelections.get(roleId) || new Map();
    roleSelections.set(permissionName, checked);
    
    const newSelections = new Map(rolePermissionSelections);
    newSelections.set(roleId, roleSelections);
    setRolePermissionSelections(newSelections);
  };

  if (!dataLoaded) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">
        Role Permissions
      </h2>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Role Selection */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
              Select Role
            </h3>
            
            {/* Role Group Dropdown */}
            <div className="mb-4">
              <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-400">
                Role Group
              </label>
              <select
                className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                value={selectedRoleGroup?.RoleGroupID || ""}
                onChange={(e) => {
                  const roleGroup = roleGroups.find(rg => rg.RoleGroupID === Number(e.target.value));
                  if (roleGroup) handleRoleGroupChange(roleGroup);
                }}
              >
                <option value="">Select Role Group</option>
                {roleGroups.map((rg) => (
                  <option key={rg.RoleGroupID} value={rg.RoleGroupID}>
                    {rg.RoleGroupName}
                  </option>
                ))}
              </select>
            </div>

            {/* Role Dropdown */}
            <div className="mb-4">
              <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-400">
                Role
              </label>
              <select
                className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                value={selectedRole?.RoleID || ""}
                onChange={(e) => {
                  const role = roles.find(r => r.RoleID === Number(e.target.value));
                  if (role) handleRoleChange(role);
                }}
                disabled={!selectedRoleGroup}
              >
                <option value="">Select Role</option>
                {roles.map((role) => (
                  <option key={role.RoleID} value={role.RoleID}>
                    {role.RoleName}
                  </option>
                ))}
              </select>
            </div>

            {/* Info Message */}
            {selectedRoleGroup && roles.length === 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                No available roles in this group
              </p>
            )}
          </div>
        </div>

        {/* Right Column - Permitted Roles */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
              Permitted Roles
            </h3>

            {/* Permitted Roles List */}
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
              {Array.from(permittedRoles.entries()).map(([roleId, rolePerms]) => {
                const role = rolePerms[0];
                return (
                  <div key={roleId} className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <div
                      className="p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 flex justify-between items-center"
                      onClick={() => setExpandedRoleId(expandedRoleId === roleId ? null : roleId)}
                    >
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {role.RoleName}
                      </span>
                      <span className="text-gray-500 text-lg">
                        {expandedRoleId === roleId ? "−" : "+"}
                      </span>
                    </div>

                    {expandedRoleId === roleId && (
                      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                        <div className="space-y-2 mb-4">
                          {permissions.map((perm) => (
                            <div key={perm.PermissionID} className="flex items-center">
                              <input
                                type="checkbox"
                                id={`perm-${roleId}-${perm.PermissionID}`}
                                className="mr-3 h-4 w-4 text-green-600 rounded border-gray-300 focus:ring-green-500"
                                checked={rolePermissionSelections.get(roleId)?.get(perm.PermissionName) || false}
                                onChange={(e) => togglePermission(roleId, perm.PermissionName, e.target.checked)}
                              />
                              <label
                                htmlFor={`perm-${roleId}-${perm.PermissionID}`}
                                className="text-gray-700 dark:text-gray-300"
                              >
                                {perm.PermissionName}
                              </label>
                            </div>
                          ))}
                        </div>
                        <div className="flex justify-end">
                          <button
                            onClick={() => savePermissions(roleId)}
                            disabled={loading}
                            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50 text-sm"
                          >
                            {loading ? "Saving..." : "Save Permissions"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Selected Role from Dropdown */}
              {selectedRole && !Array.from(permittedRoles.keys()).includes(selectedRole.RoleID) && (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 overflow-hidden">
                  <div
                    className="p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 flex justify-between items-center"
                    onClick={() => setExpandedRoleId(expandedRoleId === selectedRole.RoleID ? null : selectedRole.RoleID)}
                  >
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {selectedRole.RoleName}
                    </span>
                    <span className="text-gray-500 text-lg">
                      {expandedRoleId === selectedRole.RoleID ? "−" : "+"}
                    </span>
                  </div>

                  {expandedRoleId === selectedRole.RoleID && (
                    <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                      <div className="space-y-2 mb-4">
                        {permissions.map((perm) => (
                          <div key={perm.PermissionID} className="flex items-center">
                            <input
                              type="checkbox"
                              id={`perm-new-${selectedRole.RoleID}-${perm.PermissionID}`}
                              className="mr-3 h-4 w-4 text-green-600 rounded border-gray-300 focus:ring-green-500"
                              checked={rolePermissionSelections.get(selectedRole.RoleID)?.get(perm.PermissionName) || false}
                              onChange={(e) => togglePermission(selectedRole.RoleID, perm.PermissionName, e.target.checked)}
                            />
                            <label
                              htmlFor={`perm-new-${selectedRole.RoleID}-${perm.PermissionID}`}
                              className="text-gray-700 dark:text-gray-300"
                            >
                              {perm.PermissionName}
                            </label>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-end">
                        <button
                          onClick={() => savePermissions(selectedRole.RoleID)}
                          disabled={loading}
                          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50 text-sm"
                        >
                          {loading ? "Saving..." : "Save Permissions"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* No Permitted Roles Message */}
              {permittedRoles.size === 0 && !selectedRole && (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                  No roles have permissions for this module yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Success Popup */}
      {popupMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded shadow z-50">
          {popupMessage}
        </div>
      )}
    </div>
  );
};

export default RolePermissions;