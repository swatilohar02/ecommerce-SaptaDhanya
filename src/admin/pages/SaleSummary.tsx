import React, { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import {
  FaRupeeSign,
  FaShoppingCart,
  FaUsers,
  FaChartLine,
} from "react-icons/fa";
import { httpGet } from "../../services/http.service";

const SaleSummary: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
 
  const [startDate, setStartDate] = useState("2026-02-01");
  const [endDate, setEndDate] = useState("2026-02-25");
 
  const [summaryCards, setSummaryCards] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
 
  useEffect(() => {
    fetchAllReports();
  }, []);
 
  const fetchAllReports = async () => {
  setLoading(true);
  try {
    const storeId = localStorage.getItem("storeId") || "1";

    const res = await httpGet(
      `/report/${storeId}?startDate=${startDate}&endDate=${endDate}`
    );

    const response = res?.data || {};

    setSummaryCards([
      {
        label: "Total Sales",
        type: "CATEGORY",
        value: response.totalSales || 0,
        icon: <FaChartLine size={26} />,
        bg: "from-indigo-500 to-indigo-700",
      },
      {
        label: "Total Orders",
        type: "BRAND",
        value: response.totalOrders || 0,
        icon: <FaShoppingCart size={26} />,
        bg: "from-emerald-500 to-emerald-700",
      },
      {
        label: "Total Revenue",
        type: "REVENUE",
        value: `₹ ${response.totalRevenue || 0}`,
        icon: <FaRupeeSign size={26} />,
        bg: "from-amber-500 to-amber-700",
      },
      {
        label: "Total Customers",
        type: "CUSTOMER",
        value: response.totalCustomers || 0,
        icon: <FaUsers size={26} />,
        bg: "from-rose-500 to-rose-700",
      },
    ]);
  } catch (error) {
    console.error(error);
  } finally {
    setLoading(false);
  }
};
  const handleViewDetails = (card: any) => {
    navigate("/sales-details", {
      state: {
        type: card.type,
        startDate,
        endDate,
        title: card.label,
      },
    });
  };
 
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
 
      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
 
        {/* ❌ HEADER NOT TOUCHED (No dark class here) */}
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
 
        {/* ✅ Everything BELOW header will change in dark mode */}
        <div className="flex-1 bg-gray-100 dark:bg-black dark:text-white transition-colors duration-300">
 
          {/* Top Section */}
            <div className="sticky top-0 z-20 flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 mb-4 mt-4 ml-4 mr-4 px-6 py-4 rounded-t-xl">
            <h1 className="text-xl md:text-2xl text-white font-bold">
              Sales Summary
            </h1>
 
         
          </div>
 
          <main className="p-6">
            <div className="flex flex-col sm:flex-row gap-4 mb-8 w-full">
              {/* CHANGE 2: Date inputs with rounded-lg and focus styles */}
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border rounded-lg p-2 dark:bg-gray-800 dark:border-gray-600 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="border rounded-lg p-2 dark:bg-gray-800 dark:border-gray-600 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
              {/* CHANGE 2: Apply button with rounded-lg and focus styles */}
              <button
                onClick={fetchAllReports}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              >
                Apply
              </button>
            </div>
 
            {loading ? (
              <p className="text-gray-600 dark:text-gray-300">Loading...</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {summaryCards.map((card, index) => (
                  <div
                    key={index}
                    className={`bg-gradient-to-br ${card.bg} text-white rounded-xl shadow-lg p-5 flex flex-col justify-between`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-sm opacity-90">{card.label}</p>
                        <h3 className="text-2xl font-bold">{card.value}</h3>
                      </div>
                      <div className="bg-white/20 p-3 rounded-full">
                        {card.icon}
                      </div>
                    </div>
 
                    {/* CHANGE 2: View Details button with rounded-lg and focus styles */}
                    <button
                      onClick={() => handleViewDetails(card)}
                      className="mt-4 bg-white text-gray-800 text-sm font-semibold py-2 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-white transition"
                    >
                      View Details
                    </button>
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
 
export default SaleSummary;