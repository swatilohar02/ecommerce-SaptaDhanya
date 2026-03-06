import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
 
const BASE_URL = "http://56.152.66.148.host.secureserver.net:9000/api";
 
const SalesDetails: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
 
  const { type, startDate, endDate, title } = location.state || {};
 
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
 
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;
 
  useEffect(() => {
    if (!type) {
      navigate("/sales-summary");
      return;
    }
    fetchDetails();
  }, [type]);
 
  const fetchDetails = async () => {
    setLoading(true);
    try {
      let apiUrl = "";
 
      if (type === "CATEGORY") {
        apiUrl = `${BASE_URL}/report/categoryAnalysis/1?startDate=${startDate}&endDate=${endDate}`;
      } else if (type === "BRAND") {
        apiUrl = `${BASE_URL}/report/brandAnalysis/1?startDate=${startDate}&endDate=${endDate}`;
      } else if (type === "CUSTOMER") {
        apiUrl = `${BASE_URL}/report/customerSalesByDate/1?startDate=${startDate}&endDate=${endDate}`;
      } else if (type === "REVENUE") {
        apiUrl = `${BASE_URL}/report/categoryProductSales/1?categoryId=16&startDate=${startDate}&endDate=${endDate}`;
      }
 
      const res = await axios.get(apiUrl);
      let responseData = res.data?.data || res.data;
 
      if (Array.isArray(responseData)) {
        setData(responseData);
      } else if (responseData && typeof responseData === "object") {
        setData([responseData]);
      } else {
        setData([]);
      }
 
      setCurrentPage(1);
    } catch (err) {
      console.error(err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };
 
  // Pagination logic
  const indexOfLastRow = currentPage * rowsPerPage;
  const indexOfFirstRow = indexOfLastRow - rowsPerPage;
  const currentRows = data.slice(indexOfFirstRow, indexOfLastRow);
  const totalPages = Math.ceil(data.length / rowsPerPage);
 
  return (
    <div className="flex min-h-screen bg-gray-100 dark:bg-black transition-colors duration-300">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
 
      <div className="flex flex-col flex-1 overflow-y-auto">
        {/* Header NOT changed */}
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
 
        <div className="bg-green-600 mx-6 mt-6 rounded-lg px-6 py-4 flex justify-between">
          <h2 className="text-white text-xl font-semibold">
            {title} Details
          </h2>
 
          <button
            onClick={() => navigate(-1)}
            className="bg-white text-black px-4 py-1 rounded-md"
          >
            Back
          </button>
        </div>
 
        <main className="p-6 text-gray-800 dark:text-white">
          {loading ? (
            <p>Loading...</p>
          ) : (
            <>
              <div className="overflow-x-auto bg-white dark:bg-gray-900 rounded-lg shadow">
                <table className="w-full border dark:border-gray-700">
                  <thead className="bg-gray-100 dark:bg-gray-800">
                    <tr>
                      {data.length > 0 &&
                        Object.keys(data[0]).map((key) => (
                          <th
                            key={key}
                            className="border dark:border-gray-700 px-3 py-2 text-left"
                          >
                            {key}
                          </th>
                        ))}
                    </tr>
                  </thead>
 
                  <tbody>
                    {currentRows.length > 0 ? (
                      currentRows.map((row, i) => (
                        <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                          {Object.keys(row).map((key, idx) => {
                            const value = row[key];
                            return (
                              <td
                                key={idx}
                                className="border dark:border-gray-700 px-3 py-2"
                              >
                                {value === null || value === undefined
                                  ? "-"
                                  : typeof value === "object"
                                  ? Object.values(value).join(" - ")
                                  : value}
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={10}
                          className="text-center py-4 text-gray-500"
                        >
                          No Data Available
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
 
              {/* Professional Pagination */}
              <div className="flex justify-between items-center mt-4">
                <div className="text-sm">
                  Showing{" "}
                  {data.length === 0 ? 0 : indexOfFirstRow + 1} to{" "}
                  {indexOfLastRow > data.length
                    ? data.length
                    : indexOfLastRow}{" "}
                  of {data.length} entries
                </div>
 
                <div className="flex items-center gap-1">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(currentPage - 1)}
                    className="px-3 py-1 border dark:border-gray-600 rounded disabled:opacity-40"
                  >
                    ‹
                  </button>
 
                  {[...Array(totalPages)].map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentPage(index + 1)}
                      className={`px-3 py-1 rounded border dark:border-gray-600 ${
                        currentPage === index + 1
                          ? "bg-green-600 text-white"
                          : "bg-white dark:bg-gray-800"
                      }`}
                    >
                      {index + 1}
                    </button>
                  ))}
 
                  <button
                    disabled={currentPage === totalPages || totalPages === 0}
                    onClick={() => setCurrentPage(currentPage + 1)}
                    className="px-3 py-1 border dark:border-gray-600 rounded disabled:opacity-40"
                  >
                    ›
                  </button>
                </div>
              </div>
            </>
          )}
 
 
 
 
         
        </main>
      </div>
    </div>
  );
};
 
export default SalesDetails;
 