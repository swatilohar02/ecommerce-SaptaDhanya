// Tabs.tsx
import { useState, useEffect } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import Sidebar from '../../../partials/Sidebar';
import Header from '../../../partials/Header';
import ModulePermissions from './ModulePermissions';
import RolePermissions from './RolePermissions';
import ModuleSettings from './ModuleSettings';
import { httpGet } from "../../../services/http.service";

interface LocationState {
  moduleName: string;
  moduleId: number;
}

interface Module {
  ModuleID: number;
  Modulename: string;
  Description: string;
  MenuName: string;
  Icon: string;
}

const Tabs = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { moduleId } = useParams<{ moduleId: string }>();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [moduleName, setModuleName] = useState<string>("");
  const [loading, setLoading] = useState(false);

  // Get moduleName from location state or fetch it
  useEffect(() => {
    const state = location.state as LocationState;
    if (state?.moduleName) {
      setModuleName(state.moduleName);
    } else if (moduleId) {
      // If no state, fetch module details
      fetchModuleDetails();
    }
  }, [location.state, moduleId]);

  const fetchModuleDetails = async () => {
    if (!moduleId) return;
    
    try {
      setLoading(true);
      const res = await httpGet("/module");
      const modules = Array.isArray(res?.data?.data) ? res.data.data : [];
      const module = modules.find((m: Module) => m.ModuleID === Number(moduleId));
      if (module) {
        setModuleName(module.Modulename);
      }
    } catch (error) {
      console.error("Failed to fetch module details", error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { name: "Module Permissions", component: <ModulePermissions moduleId={Number(moduleId)} moduleName={moduleName} /> },
    { name: "Role Permissions", component: <RolePermissions moduleId={Number(moduleId)} moduleName={moduleName} /> },
    { name: "Module Settings", component: <ModuleSettings moduleId={Number(moduleId)} moduleName={moduleName} /> }
  ];

  const handleBack = () => {
    navigate(-1); // Go back to previous page
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-4 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
            {/* Green header */}
            <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3 sm:py-4 rounded-lg">
              <div className="flex items-center">
                <button
                  onClick={handleBack}
                  className="text-white mr-3 hover:opacity-80 text-xl sm:text-2xl"
                  title="Go back"
                >
                  ←
                </button>
                <h1 className="text-base sm:text-xl md:text-2xl text-white dark:text-gray-100 font-bold truncate">
                  {loading ? "Loading..." : `Module - ${moduleName || 'Brands'}`}
                </h1>
              </div>
            </div>

            {/* Two Column Layout - Tabs on Left, Content on Right */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 mt-4">
              {/* Left Column - Sections Sidebar (visible on both mobile and desktop) */}
              <div className="w-full sm:w-64 flex-shrink-0">
                <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl overflow-hidden">
                  <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-750">
                    <h3 className="font-medium text-gray-700 dark:text-gray-300">Sections</h3>
                  </div>
                  <nav className="p-2">
                    {tabs.map((tab, index) => (
                      <button
                        key={index}
                        onClick={() => setActiveTab(index)}
                        className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-colors mb-1 ${
                          activeTab === index
                            ? "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400 border-l-4 border-green-600"
                            : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/50 hover:text-gray-900 dark:hover:text-gray-200"
                        }`}
                      >
                        {tab.name}
                      </button>
                    ))}
                  </nav>
                </div>
              </div>

              {/* Right Column - Content */}
              <div className="flex-1 min-w-0">
                <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-4 sm:p-5 overflow-x-auto">
                  {/* Tab Content */}
                  {tabs[activeTab].component}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Tabs;