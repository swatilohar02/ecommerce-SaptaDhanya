import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet } from "../../services/http.service";
 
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
      apiUrl = `/report/categoryAnalysis/1?startDate=${startDate}&endDate=${endDate}`;
    } else if (type === "BRAND") {
      apiUrl = `/report/brandAnalysis/1?startDate=${startDate}&endDate=${endDate}`;
    } else if (type === "CUSTOMER") {
      apiUrl = `/report/customerSalesByDate/1?startDate=${startDate}&endDate=${endDate}`;
    } else if (type === "REVENUE") {
      apiUrl = `/report/categoryProductSales/1?categoryId=16&startDate=${startDate}&endDate=${endDate}`;
    }

    const res = await httpGet(apiUrl);

    let responseData = res?.data?.data || res?.data || [];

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
 
        <div className="bg-green-600 mx-6 mt-6  px-6 py-4 flex justify-between">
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
                 <table className="table-auto w-full text-xs sm:text-sm">
                    <thead className="text-[10px] sm:text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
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
 
                  <tbody className="text-xs sm:text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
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
              {totalPages > 1 && (

                <div className="flex flex-col sm:flex-row justify-between items-center gap-3 px-4 sm:px-6 pb-6 mt-4">
                  <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                    Page {currentPage} of {totalPages}
                  </span>

                  <div className="flex gap-2">
                    <button
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(p => p - 1)}
                      className={`px-2 sm:px-3 py-1 text-xs sm:text-sm rounded ${currentPage === 1
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-green-600 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                        }`}
                    >
                      Prev
                    </button>

                    <button
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(p => p + 1)}
                      className={`px-2 sm:px-3 py-1 text-xs sm:text-sm rounded ${currentPage === totalPages
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-green-600 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                        }`}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
 
 
 
 
         
        </main>
      </div>
    </div>
  );
};
 
export default SalesDetails;
 