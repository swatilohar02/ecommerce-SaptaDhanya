import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  FaShoppingCart,
  FaMoneyBillWave,
  FaTimesCircle,
  FaStore,
} from "react-icons/fa";

import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";

/* ================= TYPES ================= */

interface DashboardCounts {
  totalOrders: number;
  paidOrders: number;
  unpaidOrders: number;
  totalStores: number;
}

interface DashboardCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  onView: () => void;
}

interface PieLabelProps {
  percent?: number;
}

/* ================= MAIN COMPONENT ================= */

const Dashboard: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const navigate = useNavigate();

  const [counts, setCounts] = useState<DashboardCounts>({
    totalOrders: 0,
    paidOrders: 0,
    unpaidOrders: 0,
    totalStores: 0,
  });

  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchDashboardCounts();
  }, []);

  const fetchDashboardCounts = async (): Promise<void> => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        "http://56.152.66.148.host.secureserver.net:7000/api/admin/getdashboardcount",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const rows: any[] = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
          ? res.data.data
          : [];

      let totalOrders = 0;
      let paidOrders = 0;
      let unpaidOrders = 0;

      rows.forEach((item) => {
        totalOrders += Number(item.Total_Orders || 0);
        paidOrders += Number(item.Paid_Orders || 0);
        unpaidOrders += Number(item.Unpaid_Orders || 0);
      });

      setCounts({
        totalOrders,
        paidOrders,
        unpaidOrders,
        totalStores: rows.length,
      });
    } catch (error) {
      console.error("Dashboard API error:", error);
    } finally {
      setLoading(false);
    }
  };

  const totalForChart = counts.paidOrders + counts.unpaidOrders;

  const renderLabel = ({ percent = 0 }: PieLabelProps): string =>
    `${(percent * 100).toFixed(0)}%`;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100 dark:bg-gray-900">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="flex-1 flex flex-col overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="p-6 max-w-9xl mx-auto w-full text-gray-800 dark:text-gray-100">
          <div className="flex flex-col sm:flex-row mb-8 sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
            <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold">
              Dashboard Overview
            </h1>
          </div>

          <div className="grid grid-cols-12 gap-6 mb-8">
            {/* PIE CARD */}
            <div className="col-span-12 lg:col-span-5 bg-white dark:bg-gray-800 rounded-xl shadow p-6 flex flex-col">
              <h2 className="text-lg font-semibold mb-4">
                Orders Status
              </h2>

              {loading ? (
                <p>Loading...</p>
              ) : (
                <>
                  <div className="flex-1 flex items-center justify-center">
                    <ResponsiveContainer width="100%" height={260}>
                      <PieChart>
                        <Pie
                          data={
                            totalForChart
                              ? [
                                { name: "Paid Orders", value: counts.paidOrders },
                                { name: "Unpaid Orders", value: counts.unpaidOrders },
                              ]
                              : [{ name: "No Data", value: 1 }]
                          }
                          dataKey="value"
                          innerRadius={70}
                          outerRadius={110}
                          label={renderLabel}
                          labelLine={false}
                        >
                          <Cell fill="#22c55e" />
                          <Cell fill="#ef4444" />
                        </Pie>

                        <text
                          x="50%"
                          y="45%"
                          textAnchor="middle"
                          className="fill-gray-500 dark:fill-gray-400 text-sm"
                        >
                          Total Orders
                        </text>
                        <text
                          x="50%"
                          y="55%"
                          textAnchor="middle"
                          className="fill-gray-800 dark:fill-white text-xl font-bold"
                        >
                          {counts.totalOrders}
                        </text>

                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-4 text-center">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Total Stores
                    </p>
                    <p className="text-2xl font-bold">
                      {counts.totalStores}
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* DASHBOARD CARDS */}
            <div className="col-span-12 lg:col-span-7 grid grid-cols-12 gap-6">
              <DashboardCard
                title="Total Orders"
                value={counts.totalOrders}
                icon={<FaShoppingCart />}
                onView={() => navigate("/orderdetails")}
              />

              <DashboardCard
                title="Paid Orders"
                value={counts.paidOrders}
                icon={<FaMoneyBillWave />}
                onView={() => navigate("/orderdetails")}
              />

              <DashboardCard
                title="Unpaid Orders"
                value={counts.unpaidOrders}
                icon={<FaTimesCircle />}
                onView={() => navigate("/orderdetails")}
              />

              <DashboardCard
                title="Total Stores"
                value={counts.totalStores}
                icon={<FaStore />}
                onView={() => navigate("/stores")}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

/* ================= CARD COMPONENT ================= */

const DashboardCard: React.FC<DashboardCardProps> = ({
  title,
  value,
  icon,
  onView,
}) => (
  <div
    className="col-span-12 sm:col-span-6 
      bg-white dark:bg-gray-800 
      rounded-xl shadow p-6 
      transition 
      hover:shadow-xl hover:-translate-y-1 
      flex flex-col justify-between"
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {title}
        </p>
        <p className="text-3xl font-bold mt-2">
          {value}
        </p>
      </div>
      <div className="text-green-600 text-4xl">
        {icon}
      </div>
    </div>

    <button
      onClick={onView}
      className="mt-6 text-green-600 font-semibold self-start hover:underline"
    >
      View Details →
    </button>
  </div>
);

export default Dashboard;