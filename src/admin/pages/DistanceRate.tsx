import React, { useEffect, useState } from "react";

import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";

import { httpGet, httpPost, httpDelete } from "../../services/http.service";

const DistanceRate: React.FC = () => {

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rates, setRates] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [popupMessage, setPopupMessage] = useState("");
  const [form, setForm] = useState({
    StartDate: "",
    EndDate: "",
    MinDistance: "",
    MaxDistance: "",
    DistanceRate: "",
  });

  const token = localStorage.getItem("token");
  const userId = JSON.parse(localStorage.getItem("user") || "{}")?.userId;
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // ---------------- GET DATA ----------------

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };

  const getRates = async () => {
    try {

      const token = localStorage.getItem("token");

      const res = await httpGet("/distancerate");

      console.log("API Response:", res.data);

      if (Array.isArray(res.data)) {
        setRates(res.data);
      } else if (Array.isArray(res.data.data)) {
        setRates(res.data.data);
      } else {
        setRates([]);
      }

    } catch (error) {
      console.log("GET Error:", error);
    }
  };

  useEffect(() => {
    getRates();
  }, []);

  // ---------------- INPUT CHANGE ----------------

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {

    const { name, value } = e.target;

    setForm({
      ...form,
      [name]: value,
    });
  };

  // ---------------- ADD RATE ----------------

  const addRate = async () => {
    try {

      const payload = {
        StartDate: form.StartDate,
        EndDate: form.EndDate,
        MinDistance: Number(form.MinDistance),
        MaxDistance: Number(form.MaxDistance),
        DistanceRate: Number(form.DistanceRate),
        RainRate: 0,
        PeakHourRate: 0,
        IsDeleted: 0,
        CreatedBy: userId,
        UpdatedBy: userId,
      };

      await httpPost("/distancerate", payload);
      setShowForm(false);

      setForm({
        StartDate: "",
        EndDate: "",
        MinDistance: "",
        MaxDistance: "",
        DistanceRate: "",
      });

      getRates();
      showPopup("Distance rate added successfully");

    } catch (error: any) {
      console.log("API Error:", error.response?.data || error);
    }

  };

  // ---------------- DELETE RATE ----------------

  const confirmDelete = async () => {
    if (!deleteId) return;

    try {
      await httpDelete(`/distancerate/${deleteId}`);
      getRates();
      showPopup("Distance rate deleted successfully");
    } catch (error) {
      console.log("DELETE Error:", error);
    } finally {
      setDeleteId(null);
    }
  };

  // ---------------- PAGINATION ----------------

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  const currentRates = rates.slice(indexOfFirstItem, indexOfLastItem);

  const totalPages = Math.ceil(rates.length / itemsPerPage);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100 dark:bg-gray-900">

      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="relative flex flex-col flex-1 overflow-y-auto">

        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="p-6">

          {/* CHANGE 1: Added rounded-t-xl for header border radius */}
          <div className="sticky top-0 z-20 flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4 mb-4 rounded-t-xl">
            <h1 className="text-xl md:text-2xl text-white font-bold">
              Distance Rate Management
            </h1>

            <button
              onClick={() => setShowForm(true)}
              className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
               w-10 h-10 text-2xl font-bold rounded-full
               shadow-lg flex items-center justify-center z-50"
            >
              +
            </button>
          </div>

          {/* CHANGE 1: Card - changed rounded-xl to rounded-b-xl */}
          <div className="bg-white dark:bg-gray-800 shadow-xs rounded-b-xl p-5 ml-2 mr-2 mb-6">

            <div className="overflow-x-auto">
              <table className="table-auto w-full">

                <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr>
                    <th className="p-3 text-center">#</th>
                    <th className="p-2 text-left">Start Date</th>
                    <th className="p-2 text-left">End Date</th>
                    <th className="p-2 text-center">Min Distance</th>
                    <th className="p-2 text-center">Max Distance</th>
                    <th className="p-2 text-center">Rate</th>
                    <th className="p-2 text-center">Actions</th>
                   </tr>
                </thead>

                <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">

                  {currentRates.map((item, index) => (
                    <tr key={item.DistanceRateID}>

                      <td className="p-2 text-center">
                        {indexOfFirstItem + index + 1}
                       </td>

                      <td className="p-2">{item.StartDate}</td>
                      <td className="p-2">{item.EndDate}</td>

                      <td className="p-2 text-center">{item.MinDistance}</td>
                      <td className="p-2 text-center">{item.MaxDistance}</td>
                      <td className="p-2 text-center">{item.DistanceRate}</td>

                      <td className="p-2 text-center">
                        <button
                          onClick={() => setDeleteId(item.DistanceRateID)}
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

          {/* CHANGE 3 & 4: ADD MODAL - Removed Cancel button, added close icon, updated input styles */}
          {showForm && (
            <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
              <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
                <div className="bg-green-700 h-12 flex items-center justify-between px-4">
                  <h3 className="text-lg text-white font-semibold">
                    Add Distance Rate
                  </h3>
                  <button
                    onClick={() => setShowForm(false)}
                    className="text-white hover:text-gray-200 text-2xl font-bold"
                  >
                    ×
                  </button>
                </div>

                <div className="p-4">
                  <div className="flex gap-2 mb-3">
                    <input
                      type="date"
                      name="StartDate"
                      value={form.StartDate}
                      onChange={handleChange}
                      className="w-1/2 border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />

                    <input
                      type="date"
                      name="EndDate"
                      value={form.EndDate}
                      onChange={handleChange}
                      className="w-1/2 border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <div className="flex gap-2 mb-3">
                    <input
                      type="number"
                      name="MinDistance"
                      placeholder="Min Distance"
                      value={form.MinDistance}
                      onChange={handleChange}
                      className="w-1/2 border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />

                    <input
                      type="number"
                      name="MaxDistance"
                      placeholder="Max Distance"
                      value={form.MaxDistance}
                      onChange={handleChange}
                      className="w-1/2 border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <input
                    type="number"
                    name="DistanceRate"
                    placeholder="Distance Rate"
                    value={form.DistanceRate}
                    onChange={handleChange}
                    className="w-full border rounded-lg px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />

                  <div className="flex justify-end">
                    <button
                      onClick={addRate}
                      className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg transition"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PAGINATION */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center px-6 pb-6 mt-2">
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

          {/* CHANGE 3 & 4: DELETE CONFIRMATION MODAL - Removed Cancel button, added close icon */}
          {deleteId && (
            <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
              <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
                <div className="bg-green-700 h-12 flex items-center justify-between px-4">
                  <h3 className="text-lg text-white font-semibold">
                    Confirm Delete
                  </h3>
                  <button
                    onClick={() => setDeleteId(null)}
                    className="text-white hover:text-gray-200 text-2xl font-bold"
                  >
                    ×
                  </button>
                </div>
                <div className="p-4">
                  <p className="mb-4">
                    Are you sure you want to delete this distance rate?
                  </p>
                  <div className="flex justify-end">
                    <button
                      className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition"
                      onClick={confirmDelete}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Success Popup */}
        {popupMessage && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded shadow z-50">
            {popupMessage}
          </div>
        )}
      </div>
    </div>
  );
};

export default DistanceRate;