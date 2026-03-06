import React, { useEffect, useState } from "react";
import axios from "axios";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { FaPlus, FaTimes } from "react-icons/fa";
 
const BASE_URL = "http://56.152.66.148.host.secureserver.net:7000/api";
 
const VersionManagement: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [versions, setVersions] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
 
  const [formData, setFormData] = useState({
    Major: "",
    Minor: "",
    Build: "",
    Name: "",
    Description: "",
  });
 
  // GET API
  const fetchVersions = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/version`);
 
      if (Array.isArray(res.data)) {
        setVersions(res.data);
      } else if (Array.isArray(res.data.data)) {
        setVersions(res.data.data);
      } else if (Array.isArray(res.data.result)) {
        setVersions(res.data.result);
      } else {
        setVersions([]);
      }
    } catch (error) {
      console.error("GET VERSION ERROR:", error);
    }
  };
 
  const [currentPage, setCurrentPage] = useState(1);
  const versionsPerPage = 10;
 
  // ADD VERSION
  const addVersion = async () => {
    try {
      const payload = {
        Major: Number(formData.Major),
        Minor: Number(formData.Minor),
        Build: Number(formData.Build),
        Name: formData.Name,
        Description: formData.Description,
        CreatedDate: new Date().toISOString().slice(0, 19).replace("T", " "),
      };
 
      await axios.post(`${BASE_URL}/version`, payload, {
        headers: {
          "Content-Type": "application/json",
        },
      });
 
      alert("Version Added Successfully");
 
      setShowModal(false);
 
      setFormData({
        Major: "",
        Minor: "",
        Build: "",
        Name: "",
        Description: "",
      });
 
      fetchVersions();
    } catch (error: any) {
      console.error("API Error:", error.response?.data);
    }
  };
 
  useEffect(() => {
    fetchVersions();
  }, []);
 
  const handleDeleteVersion = async (id: number) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this version?"
    );
 
    if (!confirmDelete) return;
 
    try {
      await axios.delete(`${BASE_URL}/version/${id}`);
 
      alert("Version Deleted Successfully");
 
      fetchVersions();
    } catch (error) {
      console.error("Delete Error:", error);
    }
  };
 
  const filteredVersions = versions.filter((v: any) => {
    const versionString = `${v.Major}.${v.Minor}.${v.Build}`.toLowerCase();
    const name = v.Name?.toLowerCase() || "";
 
    return (
      versionString.includes(search.toLowerCase()) ||
      name.includes(search.toLowerCase())
    );
  });
 
  // pagination logic
  const indexOfLastItem = currentPage * versionsPerPage;
  const indexOfFirstItem = indexOfLastItem - versionsPerPage;
 
  const currentVersions = filteredVersions.slice(
    indexOfFirstItem,
    indexOfLastItem
  );
 
  const totalPages = Math.ceil(filteredVersions.length / versionsPerPage);
 
  return (
    <div className="flex h-screen overflow-hidden bg-gray-100 dark:bg-gray-900">
 
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
 
      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
 
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
 
        <main>
 
          <div className="px-6 py-8 w-full max-w-9xl mx-auto">
 
            {/* HEADER */}
            <div className="bg-green-600 text-white px-6 py-4 rounded flex justify-between items-center">
 
              <h1 className="text-xl font-bold">Version Management</h1>
 
              <input
                type="text"
                placeholder="Search Version"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 rounded text-black dark:bg-gray-700 dark:text-white"
              />
            </div>
 
            {/* TABLE */}
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mt-6">
 
              <table className="w-full">
 
                <thead>
                  <tr className="bg-gray-100 dark:bg-gray-700 text-left dark:text-gray-200">
                    <th className="p-3">#</th>
                    <th className="p-3">Version</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Description</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
 
                <tbody>
 
                  {currentVersions.map((v: any, index: number) => (
 
                    <tr
                      key={index}
                      className="border-b dark:border-gray-700 dark:text-gray-200"
                    >
 
                      <td className="p-3">
                        {indexOfFirstItem + index + 1}
                      </td>
 
                      <td className="p-3">
                        {v.Major}.{v.Minor}.{v.Build}
                      </td>
 
                      <td className="p-3">{v.Name}</td>
 
                      <td className="p-3">{v.Description}</td>
 
                      <td className="p-3 text-center">
 
                        <button
                          onClick={() => handleDeleteVersion(v.VersionID)}
                          className="text-red-500"
                        >
                          🗑️
                        </button>
 
                      </td>
 
                    </tr>
 
                  ))}
 
                </tbody>
 
              </table>
 
              {/* PAGINATION */}
              {totalPages >= 1 && (
 
                <div className="flex justify-between items-center px-3 pb-5 mt-4">
 
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    Page {currentPage} of {totalPages}
                  </span>
 
                  <div className="flex gap-3">
 
                    <button
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage((p) => p - 1)}
                      className={`px-4 py-1 rounded ${
                        currentPage === 1
                          ? "bg-gray-300 cursor-not-allowed"
                          : "bg-green-600 text-white hover:bg-green-700"
                      }`}
                    >
                      Prev
                    </button>
 
                    <button
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage((p) => p + 1)}
                      className={`px-4 py-1 rounded ${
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
 
            </div>
 
          </div>
 
        </main>
 
        {/* FLOATING BUTTON */}
        <button
          onClick={() => setShowModal(true)}
          className="fixed bottom-8 right-8 bg-green-600 text-white p-4 rounded-full shadow-lg"
        >
          <FaPlus />
        </button>
 
        {/* MODAL */}
        {showModal && (
 
          <div className="fixed inset-0 flex justify-center items-center bg-black/40">
 
            <div className="bg-white dark:bg-gray-800 rounded-lg w-[600px] shadow-lg overflow-hidden">
 
              {/* HEADER */}
              <div className="bg-green-600 text-white px-6 py-3 flex justify-between items-center">
 
                <h2 className="text-lg font-semibold">Add Version</h2>
 
                <FaTimes
                  className="cursor-pointer"
                  onClick={() => setShowModal(false)}
                />
 
              </div>
 
              {/* BODY */}
              <div className="p-6">
 
                <div className="grid grid-cols-2 gap-4">
 
                  <input
                    type="number"
                    placeholder="Major"
                    value={formData.Major}
                    onChange={(e) =>
                      setFormData({ ...formData, Major: e.target.value })
                    }
                    className="border p-2 rounded dark:bg-gray-700 dark:text-white"
                  />
 
                  <input
                    type="number"
                    placeholder="Minor"
                    value={formData.Minor}
                    onChange={(e) =>
                      setFormData({ ...formData, Minor: e.target.value })
                    }
                    className="border p-2 rounded dark:bg-gray-700 dark:text-white"
                  />
 
                  <input
                    type="number"
                    placeholder="Build"
                    value={formData.Build}
                    onChange={(e) =>
                      setFormData({ ...formData, Build: e.target.value })
                    }
                    className="border p-2 rounded dark:bg-gray-700 dark:text-white"
                  />
 
                  <input
                    type="text"
                    placeholder="Name"
                    value={formData.Name}
                    onChange={(e) =>
                      setFormData({ ...formData, Name: e.target.value })
                    }
                    className="border p-2 rounded dark:bg-gray-700 dark:text-white"
                  />
 
                  <input
                    type="text"
                    placeholder="Description"
                    value={formData.Description}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        Description: e.target.value,
                      })
                    }
                    className="border p-2 rounded col-span-2 dark:bg-gray-700 dark:text-white"
                  />
 
                </div>
 
                <button
                  onClick={addVersion}
                  className="mt-6 bg-green-600 text-white px-5 py-2 rounded hover:bg-green-700"
                >
                  Save Version
                </button>
 
              </div>
 
            </div>
 
          </div>
 
        )}
 
      </div>
 
    </div>
  );
};
 
export default VersionManagement;
 