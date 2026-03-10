import React, { useEffect, useState } from "react";
import axios from "axios";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
 
const BASE_URL = "http://56.152.66.148.host.secureserver.net:7000/api";
 
const DistanceRate: React.FC = () => {
 
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rates, setRates] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
 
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
 
  const getRates = async () => {
    try {
 
      const token = localStorage.getItem("token");
 
      const res = await axios.get(`${BASE_URL}/distancerate`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
 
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
 
      await axios.post(`${BASE_URL}/distancerate`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
 
      setShowForm(false);
 
      setForm({
        StartDate: "",
        EndDate: "",
        MinDistance: "",
        MaxDistance: "",
        DistanceRate: "",
      });
 
      getRates();
 
    } catch (error: any) {
      console.log("API Error:", error.response?.data || error);
    }
  };
 
  // ---------------- DELETE RATE ----------------
 
  const deleteRate = async (id: number) => {
 
    if (!id) {
      console.log("Delete ID missing");
      return;
    }
 
    try {
 
      const token = localStorage.getItem("token");
 
      await axios.delete(`${BASE_URL}/distancerate/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
 
      getRates();
 
    } catch (error) {
      console.log("DELETE Error:", error);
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
 
          <div className="bg-green-600 text-white text-xl font-semibold p-4 rounded mb-6">
            Distance Rate Management
          </div>
 
          {/* TABLE */}
 
          <div className="bg-white dark:bg-gray-800 shadow rounded">
 
            <table className="w-full">
 
              <thead className="bg-gray-200 dark:bg-gray-700 text-left dark:text-gray-200">
 
                <tr>
                  <th className="p-3">#</th>
                  <th className="p-3">Start Date</th>
                  <th className="p-3">End Date</th>
                  <th className="p-3">Min Distance</th>
                  <th className="p-3">Max Distance</th>
                  <th className="p-3">Rate</th>
                  <th className="p-3">Action</th>
                </tr>
 
              </thead>
 
              <tbody>
 
                {currentRates.map((item, index) => (
 
                  <tr
                    key={item.DistanceRateID}
                    className="border-t dark:border-gray-700 dark:text-gray-200"
                  >
 
                    <td className="p-3">
                      {indexOfFirstItem + index + 1}
                    </td>
 
                    <td className="p-3">{item.StartDate}</td>
                    <td className="p-3">{item.EndDate}</td>
                    <td className="p-3">{item.MinDistance}</td>
                    <td className="p-3">{item.MaxDistance}</td>
                    <td className="p-3">{item.DistanceRate}</td>
 
                    <td className="p-3">
                      <button
                        onClick={() => deleteRate(item.DistanceRateID)}
                        className="text-red-500"
                      >
                        🗑️
                      </button>
                    </td>
 
                  </tr>
 
                ))}
 
              </tbody>
 
            </table>
 
           
 
          </div>
 
          {/* ADD BUTTON */}
 
          <button
            onClick={() => setShowForm(true)}
            className="fixed bottom-10 right-10 bg-green-600 text-white w-12 h-12 rounded-full text-2xl shadow"
          >
            +
          </button>
 
          {/* MODAL */}
 
          {showForm && (
            <div className="fixed inset-0 flex justify-center items-center bg-black/40">
 
              <div className="bg-white dark:bg-gray-800 rounded w-96 overflow-hidden shadow-lg">
 
                {/* Header */}
 
                <div className="bg-green-600 p-4">
                  <h2 className="text-lg font-semibold text-white">
                    Add Distance Rate
                  </h2>
                </div>
 
                <div className="p-4">
 
                  {/* Dates */}
 
                  <div className="flex gap-2 mb-2">
 
                    <input
                      type="date"
                      name="StartDate"
                      value={form.StartDate}
                      onChange={handleChange}
                      className="border p-2 w-1/2 rounded dark:bg-gray-700 dark:text-white dark:border-gray-600"
                    />
 
                    <input
                      type="date"
                      name="EndDate"
                      value={form.EndDate}
                      onChange={handleChange}
                      className="border p-2 w-1/2 rounded dark:bg-gray-700 dark:text-white dark:border-gray-600"
                    />
 
                  </div>
 
                  {/* Distance */}
 
                  <div className="flex gap-2 mb-2">
 
                    <input
                      type="number"
                      name="MinDistance"
                      placeholder="Min Distance"
                      value={form.MinDistance}
                      onChange={handleChange}
                      className="border p-2 w-1/2 rounded dark:bg-gray-700 dark:text-white dark:border-gray-600"
                    />
 
                    <input
                      type="number"
                      name="MaxDistance"
                      placeholder="Max Distance"
                      value={form.MaxDistance}
                      onChange={handleChange}
                      className="border p-2 w-1/2 rounded dark:bg-gray-700 dark:text-white dark:border-gray-600"
                    />
 
                  </div>
 
                  {/* Rate */}
 
                  <input
                    type="number"
                    name="DistanceRate"
                    placeholder="Distance Rate"
                    value={form.DistanceRate}
                    onChange={handleChange}
                    className="border p-2 w-full mb-4 rounded dark:bg-gray-700 dark:text-white dark:border-gray-600"
                  />
 
                  <div className="flex justify-end gap-2">
 
                    <button
                      onClick={() => setShowForm(false)}
                      className="px-4 py-2 bg-gray-400 text-white rounded"
                    >
                      Cancel
                    </button>
 
                    <button
                      onClick={addRate}
                      className="px-4 py-2 bg-green-600 text-white rounded"
                    >
                      Save
                    </button>
 
                  </div>
 
                </div>
 
              </div>
 
            </div>
          )}
  {/* PAGINATION */}
 
            {totalPages >= 1 && (
 
              <div className="flex justify-between items-center px-6 pb-6 mt-2">
 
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
 
      </div>
 
    </div>
  );
};
 
export default DistanceRate;
 