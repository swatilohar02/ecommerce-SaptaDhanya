import { useEffect, useState } from "react";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet } from "../../services/http.service";
import { getLoggedInUser } from "../../services/http.service";
import { useNavigate } from "react-router-dom";

// DeliveryPartner interface
interface DeliveryPartner {
  DeliveryPartnerID?: number;
  PartnerName: string;
  ContactName: string;
  MobileNumber: string;
  EmailID?: string;
  Address: string;
  VendorTypeID: number;
  GSTNumber?: string;
  BankName?: string;
  BankAccountNumber?: number;
  AccountHolderName?: string;
  IFSCCode?: string;
  CreatedBy?: number;
  CreatedDate?: string;
  UpdatedBy?: number;
  UpdatedDate?: string;
  IsDeleted?: number;
  StoreID?: number;
}

interface VendorType {
  VendorTypeID: number;
  VendorTypeName: string;
}

const loggedInUser = getLoggedInUser();

const DeliveryPartner = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [deliveryPartners, setDeliveryPartners] = useState<DeliveryPartner[]>([]);
  const [vendorTypes, setVendorTypes] = useState<VendorType[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredPartners, setFilteredPartners] = useState<DeliveryPartner[]>([]);

  const navigate = useNavigate();

  /* ================= API HELPERS ================= */
  const apiGetDeliveryPartners = async () => {
    const res = await httpGet(`/deliveryPartner`);
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  };

  const apiGetVendorTypes = async () => {
    const res = await httpGet(`/vendorType`);
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  };

  /* ================= FETCH DATA ================= */
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [partners, types] = await Promise.all([
          apiGetDeliveryPartners(),
          apiGetVendorTypes()
        ]);
        setDeliveryPartners(partners);
        setFilteredPartners(partners);
        setVendorTypes(types);
      } catch (error) {
        console.error("Failed to fetch data", error);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const filtered = deliveryPartners.filter(p =>
      p.PartnerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.ContactName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.MobileNumber?.includes(searchTerm) ||
      p.EmailID?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredPartners(filtered);
  }, [searchTerm, deliveryPartners]);

  const getVendorTypeName = (typeId: number) => {
    const vendorType = vendorTypes.find(vt => vt.VendorTypeID === typeId);
    return vendorType?.VendorTypeName || "N/A";
  };

  const handlePartnerClick = (partner: DeliveryPartner) => {
    navigate(`/delivery-partner-management/${partner.DeliveryPartnerID}`, {
      state: { partner }
    });
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-3 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">

            {/* HEADER */}
            <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-4 sm:px-6 py-4 mb-2">
              <h1 className="text-lg sm:text-xl md:text-2xl text-white dark:text-gray-100 font-bold">
                Delivery Partners
              </h1>

              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Search partners by name, email, phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="border rounded px-3 py-2 w-full sm:w-80 h-9 text-sm
                             dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
                             focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />

                {/* Add Delivery Partner Button */}
                <button
                  onClick={() => navigate("/delivery-partner/add")}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 whitespace-nowrap"
                >
                  <span className="text-lg">+</span> Add Delivery Partner
                </button>
              </div>
            </div>

            {/* Delivery Partners Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 px-2">
              {filteredPartners.length === 0 ? (
                <div className="col-span-full bg-white dark:bg-gray-800 rounded-lg p-8 text-center text-gray-500">
                  No delivery partners found
                </div>
              ) : (
                filteredPartners.map((partner) => (
                  <div
                    key={partner.DeliveryPartnerID}
                    onClick={() => handlePartnerClick(partner)}
                    className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 cursor-pointer hover:shadow-md hover:border-green-500 transition-all"
                  >
                    <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-2">
                      {partner.PartnerName}
                    </h3>

                    <div className="space-y-2">
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        📱 {partner.MobileNumber}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        📍 {partner.Address}
                      </p>
                      {partner.EmailID && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          📧 {partner.EmailID}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-800/20 dark:text-green-400">
                        {getVendorTypeName(partner.VendorTypeID)}
                      </span>
                      <span className="text-xs text-gray-500">
                        Contact: {partner.ContactName || "N/A"}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 px-2">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {filteredPartners.length} Partners
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default DeliveryPartner;