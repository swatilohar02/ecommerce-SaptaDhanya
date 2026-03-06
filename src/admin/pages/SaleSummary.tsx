import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import {
  FaRupeeSign,
  FaShoppingCart,
  FaUsers,
  FaChartLine,
} from "react-icons/fa";
 
const BASE_URL = "http://56.152.66.148.host.secureserver.net:9000/api";
 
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
      const res = await axios.get(
        `${BASE_URL}/report/1?startDate=${startDate}&endDate=${endDate}`
      );
 
      setSummaryCards([
        {
          label: "Total Sales",
          type: "CATEGORY",
          value: res.data.totalSales,
          icon: <FaChartLine size={26} />,
          bg: "from-indigo-500 to-indigo-700",
        },
        {
          label: "Total Orders",
          type: "BRAND",
          value: res.data.totalOrders,
          icon: <FaShoppingCart size={26} />,
          bg: "from-emerald-500 to-emerald-700",
        },
        {
          label: "Total Revenue",
          type: "REVENUE",
          value: `₹ ${res.data.totalRevenue}`,
          icon: <FaRupeeSign size={26} />,
          bg: "from-amber-500 to-amber-700",
        },
        {
          label: "Total Customers",
          type: "CUSTOMER",
          value: res.data.totalCustomers,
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
          <div className="bg-green-600 dark:bg-gray-800 mx-6 mt-6 rounded-lg px-6 py-4 flex justify-between">
            <h2 className="text-white text-xl font-semibold">
              Sales Summary
            </h2>
 
         
          </div>
 
          <main className="p-6">
            <div className="flex gap-4 mb-8">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border p-2 rounded-md dark:bg-gray-800 dark:border-gray-600 dark:text-white"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="border p-2 rounded-md dark:bg-gray-800 dark:border-gray-600 dark:text-white"
              />
              <button
                onClick={fetchAllReports}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-md"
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
 
                    <button
                      onClick={() => handleViewDetails(card)}
                      className="mt-4 bg-white text-gray-800 text-sm font-semibold py-2 rounded-md hover:bg-gray-100"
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
 