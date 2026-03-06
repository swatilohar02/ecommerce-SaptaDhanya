
//ui changes
import { useEffect, useMemo, useState } from "react";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpDelete, httpGet, httpPost, httpPut } from "../../services/http.service";

interface Role {
  RoleID: number;
  RoleName: string;
  RoleGroupID: number;
  IsDeleted: number;
}

interface RoleGroup {
  RoleGroupID: number;
  RoleGroupName: string;
}

const RoleManagement = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [roleGroups, setRoleGroups] = useState<RoleGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [roleName, setRoleName] = useState("");
  const [roleGroupId, setRoleGroupId] = useState<number | "">("");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [popupMessage, setPopupMessage] = useState("");

  const showPopup = (msg: string) => {
    setPopupMessage(msg);
    setTimeout(() => setPopupMessage(""), 2500);
  };

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [rolesData, groupsData] = await Promise.all([
        httpGet("/role"),
        httpGet("/rolegroup"),
      ]);
      const rolesArray = Array.isArray(rolesData?.data?.data) ? rolesData.data.data : Array.isArray(rolesData?.data) ? rolesData.data : [];
      const groupsArray = Array.isArray(groupsData?.data?.data) ? groupsData.data.data : Array.isArray(groupsData?.data) ? groupsData.data : [];

      setRoles(rolesArray.filter((r: Role) => Number(r.IsDeleted) === 0));
      setRoleGroups(groupsArray);
    } catch (error) {
      console.error("Network Problem:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const filteredRoles = useMemo(() => {
    return roles.filter((r) =>
      r.RoleName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [roles, searchTerm]);

  const totalPages = Math.ceil(filteredRoles.length / itemsPerPage);
  const paginatedRoles = filteredRoles.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleSave = async () => {
    if (!roleName || roleGroupId === "") return;
    const payload = { RoleName: roleName, RoleGroupID: Number(roleGroupId), IsDeleted: 0 };
    try {
      if (editing) {
        await httpPut(`/role`, { ...payload, RoleID: editing.RoleID });
        showPopup("Role updated successfully");
      } else {
        await httpPost("/role", payload);
        showPopup("Role added successfully");
      }
      setIsModalOpen(false);
      fetchAllData();
    } catch (err) {
      console.error(err);
    }
  };

  const confirmDelete = async () => {
    if (deleteId) {
      try {
        // Option A: If your API supports Soft Delete via PUT IsDeleted: 1
        const roleToDelete = roles.find(r => r.RoleID === deleteId);
        await httpPut(`/role`, { ...roleToDelete, IsDeleted: 1 });

        // Option B: If your API uses hard delete, use: await httpDelete(`/role/${deleteId}`);

        showPopup("Role deleted successfully");
        fetchAllData();
      } catch (err) {
        console.error(err);
      } finally {
        setDeleteId(null);
      }
    }
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-4 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">

            {/* HEADER SECTION */}
            <div className="sticky top-16 z-30 before:absolute before:inset-0 before:backdrop-blur-md before:bg-white/90 dark:before:bg-gray-900/90 before:-z-10">
              <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
                <h1 className="text-xl md:text-2xl text-white font-bold">Role Management</h1>
                <input
                  type="text"
                  placeholder="🔍 Search role"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="border rounded px-3 py-2 w-full sm:w-60 h-9 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
            </div>

            {/* TABLE CARD */}
            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5 mt-4">
              <div className="overflow-x-auto">
                <table className="table-auto w-full">
                  <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                    <tr>
                      <th className="p-3 text-center">#</th>
                      <th className="p-2 text-left">Role Name</th>
                      <th className="p-2 text-left">Role Group</th>
                      <th className="p-2 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
                    {loading ? (
                      <tr><td colSpan={4} className="p-10 text-center text-gray-500">Loading...</td></tr>
                    ) : paginatedRoles.length === 0 ? (
                      <tr><td colSpan={4} className="p-10 text-center text-gray-500">No roles found</td></tr>
                    ) : (
                      paginatedRoles.map((role, index) => (
                        <tr key={role.RoleID}>
                          <td className="p-2 text-center font-medium text-gray-600">
                            {(currentPage - 1) * itemsPerPage + index + 1}
                          </td>
                          <td className="p-2 font-medium">{role.RoleName}</td>
                          <td className="p-2">
                            {roleGroups.find((g) => g.RoleGroupID === role.RoleGroupID)?.RoleGroupName || "N/A"}
                          </td>
                          <td className="p-2 text-center">
                            <div className="flex justify-center gap-4">
                              <button
                                onClick={() => {
                                  setEditing(role);
                                  setRoleName(role.RoleName);
                                  setRoleGroupId(role.RoleGroupID);
                                  setIsModalOpen(true);
                                }}
                                className="text-gray-500 hover:text-blue-600 transition transform hover:scale-125"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => setDeleteId(role.RoleID)}
                                className="text-gray-500 hover:text-red-600 transition transform hover:scale-125"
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

            {/* PAGINATION */}
            {totalPages > 1 && (
              <div className="flex justify-between items-center mt-4 px-2">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => p - 1)}
                    className={`px-3 py-1 rounded ${currentPage === 1 ? "bg-gray-300" : "bg-green-600 text-white"}`}
                  >
                    Prev
                  </button>
                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => p + 1)}
                    className={`px-3 py-1 rounded ${currentPage === totalPages ? "bg-gray-300" : "bg-green-600 text-white"}`}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* FLOATING ADD BUTTON */}
        <button
          onClick={() => {
            setEditing(null);
            setRoleName("");
            setRoleGroupId("");
            setIsModalOpen(true);
          }}
          className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
                         w-10 h-10 text-2xl font-bold rounded
                         shadow-lg flex items-center justify-center z-50"
        >
          +
        </button>
      </div>

      {/* ADD/EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md overflow-hidden shadow-2xl">
            <h3 className="text-lg text-white text-center bg-green-700 h-12 flex items-center justify-center font-semibold">
              {editing ? "Edit Role" : "Add New Role"}
            </h3>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Role Name</label>
                <input
                  className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:ring-2 focus:ring-green-500 outline-none"
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  placeholder="Enter role name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Role Group</label>
                <select
                  className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:ring-2 focus:ring-green-500 outline-none"
                  value={roleGroupId}
                  onChange={(e) => setRoleGroupId(Number(e.target.value))}
                >
                  <option value="">Select Group</option>
                  {roleGroups.map((g) => (
                    <option key={g.RoleGroupID} value={g.RoleGroupID}>{g.RoleGroupName}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 transition">Cancel</button>
                <button onClick={handleSave} className="px-4 py-2 bg-green-700 text-white rounded hover:bg-green-800 transition">Save Changes</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteId !== null && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1100] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-sm overflow-hidden shadow-2xl">
            <h3 className="text-lg text-white text-center bg-green-700 h-12 flex items-center justify-center font-semibold">Confirm Delete</h3>
            <div className="p-6 text-center">
              <p className="text-gray-600 dark:text-gray-300 mb-6">Are you sure you want to delete this role?</p>
              <div className="flex justify-center gap-3">
                <button onClick={() => setDeleteId(null)} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 transition">Cancel</button>
                <button onClick={confirmDelete} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition">Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* POPUP NOTIFICATION */}
      {popupMessage && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-green-600 text-white px-6 py-3 rounded-full shadow-2xl z-[2000] animate-bounce">
          {popupMessage}
        </div>
      )}
    </div>
  );
};

export default RoleManagement;