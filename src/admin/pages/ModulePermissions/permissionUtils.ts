// src/utils/permissionUtils.ts

import { httpGet } from "../../../services/http.service";
type PermissionMap = {
  [moduleName: string]: string[];
};

/* ================= INITIALIZE PERMISSIONS ================= */
/* Call this once after login */

export const initializePermissions = async (): Promise<void> => {
  try {
    const storedRoles = localStorage.getItem("roles");
    console.log("roles", storedRoles)
    if (!storedRoles) return;

    const roles = JSON.parse(storedRoles);

    const primaryRole = roles.find((r: any) => r.IsPrimary === 1);
    if (!primaryRole) return;

    const roleId = primaryRole.RoleID;

    const res = await httpGet(
      `/permissions/getpermissionsbyroleid/${roleId}`
    );

    const list = res.data?.data || [];

    const grouped: PermissionMap = {};

    list.forEach((item: any) => {
      const moduleName = item.Modulename?.trim();
      const permissionName = item.PermissionName?.trim();

      if (!moduleName || !permissionName) return;

      if (!grouped[moduleName]) {
        grouped[moduleName] = [];
      }

      if (!grouped[moduleName].includes(permissionName)) {
        grouped[moduleName].push(permissionName);
      }
    });

    localStorage.setItem("permissions", JSON.stringify(grouped));
  } catch (error) {
    console.error("Permission initialization failed:", error);
  }
};

/* ================= GET ALL PERMISSIONS ================= */

export const getAllPermissions = (): PermissionMap => {
  const stored = localStorage.getItem("permissions");
  return stored ? JSON.parse(stored) : {};
};

/* ================= GET MODULE PERMISSIONS ================= */

export const getModulePermissions = (
  moduleName: string
): string[] => {
  console.log("getModulepermissions called")
  const allPermissions = getAllPermissions();
  console.log("all permissions",allPermissions)
  return allPermissions[moduleName] || [];

};