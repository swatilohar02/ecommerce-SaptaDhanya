import React, { useEffect, useState } from "react";

import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { FaPlus, FaTimes } from "react-icons/fa";
import { httpGet, httpPost, httpDelete } from "../../services/http.service";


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
      const res = await httpGet("/version");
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

      await httpPost("/version", payload);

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
      await httpDelete(`/version/${id}`);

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

        <main className="grow bg-gray-50 dark:bg-gray-900 px-2 sm:px-6 py-4">

          <div className="px-6 py-8 w-full max-w-9xl mx-auto">

            {/* HEADER */}
            {/* CHANGE 1: Added rounded-t-xl for header border radius */}
            <div className="sticky top-0 z-20 flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4 rounded-t-xl">

              <h1 className="text-xl md:text-2xl text-white font-bold">
                Version Management
              </h1>

              {/* CHANGE 2: Search box with search icon inside */}
              <div className="relative">
                <input
                  type="text"
                  placeholder=""
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="border rounded-lg px-3 py-2 pl-9 w-full sm:w-60 h-9
                  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
                  focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
                <svg
                  className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>

              {/* Floating Add Button */}
              <button
                onClick={() => setShowModal(true)}
                className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
                w-10 h-10 text-2xl font-bold rounded-full
                shadow-lg flex items-center justify-center z-50"
              >
                +
              </button>

            </div>

            {/* CHANGE 1: Card - changed rounded-xl to rounded-b-xl */}
            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-b-xl p-5 mt-6">

              <div className="overflow-x-auto">

                <table className="table-auto w-full">

                  <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                    <tr>
                      <th className="p-3 text-center">#</th>
                      <th className="p-2 text-left">Version</th>
                      <th className="p-2 text-left">Name</th>
                      <th className="p-2 text-left">Description</th>
                      <th className="p-2 text-center">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">

                    {currentVersions.map((v: any, index: number) => (

                      <tr key={v.VersionID}>

                        <td className="p-2 text-center">
                          {indexOfFirstItem + index + 1}
                        </td>

                        <td className="p-2">
                          {v.Major}.{v.Minor}.{v.Build}
                        </td>

                        <td className="p-2">{v.Name}</td>

                        <td className="p-2 truncate max-w-xs">
                          {v.Description}
                        </td>

                        <td className="p-2 text-center">
                          <button
                            onClick={() => handleDeleteVersion(v.VersionID)}
                            className="text-gray-500 hover:text-red-600 transition transform hover:scale-110"
                          >
                            🗑️
                          </button>
                        </td>

                      </tr>

                    ))}

                  </tbody>
                </table>
              </div>
            </div>
            {/* PAGINATION */}
            {totalPages > 1 && (

              <div className="flex justify-between items-center px-3 pb-5 mt-4">

                <span className="text-sm text-gray-600 dark:text-gray-300">
                  Page {currentPage} of {totalPages}
                </span>

                <div className="flex gap-3">

                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => p - 1)}
                    className={`px-4 py-1 rounded ${currentPage === 1
                      ? "bg-gray-300 cursor-not-allowed"
                      : "bg-green-600 text-white hover:bg-green-700"
                      }`}
                  >
                    Prev
                  </button>

                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => p + 1)}
                    className={`px-4 py-1 rounded ${currentPage === totalPages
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

        </main>

        {/* CHANGE 3 & 4: MODAL - Removed Cancel button, added close icon, updated input styles */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
            <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md mx-4 overflow-hidden">
              <div className="bg-green-700 h-12 flex items-center justify-between px-4">
                <h3 className="text-lg text-white font-semibold">
                  Add Version
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-white hover:text-gray-200 text-2xl font-bold"
                >
                  ×
                </button>
              </div>

              <div className="p-4">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    placeholder="Major"
                    value={formData.Major}
                    onChange={(e) =>
                      setFormData({ ...formData, Major: e.target.value })
                    }
                    className="border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />

                  <input
                    type="number"
                    placeholder="Minor"
                    value={formData.Minor}
                    onChange={(e) =>
                      setFormData({ ...formData, Minor: e.target.value })
                    }
                    className="border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />

                  <input
                    type="number"
                    placeholder="Build"
                    value={formData.Build}
                    onChange={(e) =>
                      setFormData({ ...formData, Build: e.target.value })
                    }
                    className="border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />

                  <input
                    type="text"
                    placeholder="Name"
                    value={formData.Name}
                    onChange={(e) =>
                      setFormData({ ...formData, Name: e.target.value })
                    }
                    className="border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <input
                  type="text"
                  placeholder="Description"
                  value={formData.Description}
                  onChange={(e) =>
                    setFormData({ ...formData, Description: e.target.value })
                  }
                  className="w-full border rounded-lg px-3 py-2 mt-3 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />

                <div className="flex justify-end mt-4">
                  <button
                    onClick={addVersion}
                    className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg transition"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

    </div>
  );
};

export default VersionManagement;