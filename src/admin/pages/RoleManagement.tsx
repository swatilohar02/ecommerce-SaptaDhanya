import { useEffect, useMemo, useState } from "react";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet, httpPost, httpPut ,httpDelete, getDeviceId, API_BASE_URL_Image,} from "../../services/http.service";
 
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
  const [roleGroups, setRoleGroups] = useState<RoleGroup[]>([]); // Dynamic state
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
 
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [roleName, setRoleName] = useState("");
  const [roleGroupId, setRoleGroupId] = useState<number | "">("");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [popupMessage, setPopupMessage] = useState("");
  const showPopup = (msg: string) => {
    setPopupMessage(msg);
    setTimeout(() => setPopupMessage(""), 2000);
  }
 const fetchAllData = async () => {
  try {
    setLoading(true);

    const [rolesData, groupsData] = await Promise.all([
      httpGet("/role"),
      httpGet("/rolegroup"),
    ]);

    const rolesArray = Array.isArray(rolesData?.data)
      ? rolesData.data
      : Array.isArray(rolesData?.data?.data)
      ? rolesData.data.data
      : [];

      const groupsArray = Array.isArray(groupsData?.data)
      ? groupsData.data
      : Array.isArray(groupsData?.data?.data)
      ? groupsData.data.data
      : [];

    setRoles(rolesArray.filter((r: Role) => Number(r.IsDeleted) === 0));
    setRoleGroups(groupsArray);

    console.log("Fetched Roles:", rolesArray);
    console.log("Fetched Role Groups:", groupsArray);

  } catch (error) {
    console.error("Network Problem :", error);
  } finally {
    setLoading(false);
  }
};

 
  useEffect(() => {
    fetchAllData();
  }, []);

  useEffect(() => {
  setCurrentPage(1);
}, [searchTerm]);

useEffect(() => {
  setCurrentPage(1);
}, [itemsPerPage, searchTerm]);
 
  const filteredRoles = useMemo(() => {
    return roles.filter((r) => r.RoleName.toLowerCase().includes(search.toLowerCase()));
  }, [roles, search]);
 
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
        payload["RoleID"] = editing.RoleID;
        await httpPut(`/role`, payload);
      } else {
        await httpPost("/role", payload);
      }
      setIsModalOpen(false);
      fetchAllData();
    } catch (err) {
      alert("Failed to save. Check network connection.");
    }
  };
 
  const handleDelete = async () => {
    if (!roleName || roleGroupId === "") return;
    const payload = {RoleID : deleteId, RoleName: roleName, RoleGroupID: Number(roleGroupId), IsDeleted: 1 };
   
    if (deleteId) {
      await httpPut(`/role`, payload);
      setDeleteId(null);
      fetchAllData();
    }
  };
 
  return (
    <div className="flex h-screen overflow-hidden font-sans bg-[#1a2236]">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
       
         <main className="grow bg-gray-50 dark:bg-gray-900">
            <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4 mt-4 mr-6 ml-6 ">
    <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold ">Role Management</h1>
            
               <input
              type="text"
              placeholder="🔍 Search Store"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="border rounded px-3 py-2 w-60 h-9
                 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"/>
    
          </div>
 
          <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5 mt-4 ml-6 mr-6 mb-6">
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
                  <tr><td colSpan={4} className="p-10 text-center">Loading ...</td></tr>
                ) : (
                 
                    paginatedRoles.map((role, index) => (
                     <tr key={role.RoleID}>
                      <td className="p-2 text-center font-medium text-gray-600">
                    {(currentPage - 1) * itemsPerPage + index + 1}
                  </td>
                      
                      <td className="p-2 ">{role.RoleName}</td>
                      <td className="p-2">
                        {roleGroups.find(g => g.RoleGroupID === role.RoleGroupID)?.RoleGroupName || "Loading..."}
                      </td>
                      <td className="p-2 whitespace-nowrap text-center">
          <div className="flex justify-center gap-2">
                          <button
                            onClick={() => { setEditing(role); setRoleName(role.RoleName); setRoleGroupId(role.RoleGroupID); setIsModalOpen(true); }}
                            className="
                          text-gray-500
                          hover:text-blue-600
                          transition
                          transform
                          hover:scale-120 ">
            
              ✏️
            </button>
                          <button
                            onClick={() => setDeleteId(role.RoleID)}
                            className="
                          text-gray-500
                          hover:text-blue-600
                          transition
                          transform
                          hover:scale-120 ">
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

  {totalPages >= 1 && (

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
 
        <button
          onClick={() => { setEditing(null); setRoleName(""); setRoleGroupId(""); setIsModalOpen(true); }}
           className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
                         w-10 h-10 text-2xl font-bold rounded 
                         shadow-lg flex items-center justify-center z-50"
            >
          +
        </button>
      </div>
 
      {/* MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
                  <div className="bg-white dark:bg-gray-800 rounded-xl w-96 p-4">
                    <h3 className="text-lg text-white font-semibold w-full bg-green-700 h-8 mb-4 text-center text-gray-800 ">
                      {editing ? "Edit Role" : "Add New Role"}</h3>
            <div className="space-y-4">
               <label className="block mb-2 text-gray-700 dark:text-gray-500">Role Name</label>
              <input
                className="w-full border rounded px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
              />
              <select
                className="w-full block mb-2 text-gray-700 dark:text-gray-500 dark:bg-gray-700"
                value={roleGroupId}
                onChange={(e) => setRoleGroupId(Number(e.target.value))}
              >
                <option value="">Select Group</option>
                {/* Dynamically rendering from API state */}
                {roleGroups.length > 0 ? (
                  roleGroups.map(g => (
                    <option key={g.RoleGroupID} value={g.RoleGroupID}>{g.RoleGroupName}</option>
                  ))
                ) : (
                  <option disabled>Loading groups from network...</option>
                )}
              </select>
            </div>
            <div className="flex justify-end gap-3 mt-8">
              <button onClick={() => setIsModalOpen(false)} className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded">
                Cancel</button>
              <button onClick={handleSave} className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded">
                Save</button>
            </div>
          </div>
        </div>
      )}


    

 
      {/* DELETE DIALOG */}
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

      
    </div>
  );
};
 
export default RoleManagement;
 