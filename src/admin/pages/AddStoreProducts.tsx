import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { httpGet, httpPost, httpPut } from "../../services/http.service";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
interface StoreProductPayload {
  StoreProductID?: number;
  Rate: number;
  Quantity: number;
  Description: string;
}
interface AddStoreProductsProps {
  storeId?: string;
}
const ITEMS_PER_PAGE = 10;

const AddStoreProducts: React.FC<AddStoreProductsProps> = ({ storeId: propStoreId }) => {
  const params = useParams();
  const storeId = propStoreId || params.storeId;
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);

  // const [storeProducts, setStoreProducts] = useState<number[]>([]);
  const [storeProducts, setStoreProducts] = useState<Record<number, StoreProductPayload>>({});
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [initialStoreProducts, setInitialStoreProducts] = useState<Record<number, StoreProductPayload>>({});
  const [popupMessage, setPopupMessage] = useState("");
  const userId = JSON.parse(localStorage.getItem("user") || "{}")?.userId;
  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };
  /* ================= FETCH ================= */


  const fetchData = async () => {
    try {
      setLoading(true);

      const all = await httpGet("/products");
      const store = await httpGet(`/stores/getstoreproducts/${storeId}`);

      const list = Array.isArray(all?.data?.data) ? all.data.data : [];
      setAllProducts(list);
      setFilteredProducts(list);


      const mapped =
        Array.isArray(store?.data?.data)
          ? store.data.data

            .filter((p: any) => p.IsDeleted === 0)
            .reduce((acc: any, p: any) => {
              acc[p.ProductID] = {
                StoreProductID: p.StoreProductID,
                Rate: p.Rate ?? 0,
                Quantity: p.Quantity ?? 1,
                Description: p.Descriptions ?? "",
              };
              return acc;
            }, {})
          : {};
      setInitialStoreProducts(mapped);
      setStoreProducts(mapped);
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    fetchData();
  }, []);

  /* ================= SEARCH ================= */
  useEffect(() => {
    const filtered = allProducts.filter(p =>
      p.ProductName?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredProducts(filtered);
    setCurrentPage(1);
  }, [searchTerm, allProducts]);

  /* ================= PAGINATION ================= */
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  /* ================= TOGGLE ================= */
  const toggleProduct = async (p: any) => {
    const exists = storeProducts[p.ProductID];
    setLoading(true);

    try {
      if (!exists) {

        const res = await httpPost("/storeProducts", {
          StoreID: Number(storeId),
          ProductID: p.ProductID,
          Rate: p.Rate ?? 0,
          Quantity: p.Quantity,
          Description: p.Descriptions ?? "",
          IsActive: 1,
          IsDeleted: 0,
          CreatedBy: userId,
          UpdatedBy: userId,
        });


        setStoreProducts(prev => ({
          ...prev,
          [p.ProductID]: {
            StoreProductID: res?.data?.data?.StoreProductID,
            Rate: p.Rate ?? 0,
            Quantity: 1,
            Description: p.Descriptions ?? "",
          },
        }));
      } else {

        await httpPut("/storeProducts", {
          StoreProductID: exists.StoreProductID,
          StoreID: Number(storeId),
          ProductID: p.ProductID,
          Rate: exists.Rate,
          Quantity: exists.Quantity,
          Description: exists.Description,
          IsActive: 0,
          IsDeleted: 1,
          CreatedBy: userId,
          UpdatedBy: userId,
        });


        setStoreProducts(prev => {
          const copy = { ...prev };
          delete copy[p.ProductID];
          return copy;
        });
      }
    } finally {
      setLoading(false);
    }
  };
  /* ================= SAVE ================= */


  const saveChanges = () => {
    showPopup("Store products updated successfully");

    // navigate AFTER popup shows
    setTimeout(() => {
      navigate(`/store/${storeId}/products`);
    }, 1500);
  };

  // all products on current page
  const allSelectedOnPage =
    paginatedProducts.length > 0 &&
    paginatedProducts.every(p => storeProducts[p.ProductID]);

  const toggleSelectAll = (checked: boolean) => {
    setStoreProducts(prev => {
      const updated = { ...prev };

      if (checked) {
        paginatedProducts.forEach(p => {
          updated[p.ProductID] = {
            StoreProductID: initialStoreProducts[p.ProductID]?.StoreProductID,
            Rate: p.Rate ?? 0,
            Quantity: 1,
            Description: p.Descriptions ?? "",
          };
        });
      } else {
        paginatedProducts.forEach(p => {
          delete updated[p.ProductID];
        });
      }

      return updated;
    });
  };
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-6 py-4 w-full max-w-9xl mx-auto">

            {/* HEADER + SEARCH */}
            <div className="sticky top-16 z-30
              before:absolute before:inset-0
              before:backdrop-blur-md
              before:bg-white/90 dark:before:bg-gray-900/90
              before:-z-10">

              <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
                <h1 className="text-xl md:text-2xl text-white font-bold">
                  Add Products to Store
                </h1>

                <input
                  type="text"
                  placeholder="🔍 Search product"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="border rounded px-3 py-2 w-60 h-9
                             dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
            </div>

            {/* TABLE */}
            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5 mt-4">
              <div className="overflow-x-auto">
                <table className="table-auto w-full">
                  <thead className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                    <tr>
                      <th className="p-2 text-center">
                        <input
                          type="checkbox"
                          checked={allSelectedOnPage}
                          onChange={e => toggleSelectAll(e.target.checked)}
                        />
                      </th>

                      <th className="px-3 py-2 text-center">#</th>
                      <th className="px-3 py-2 text-center">Profile</th>
                      <th className="px-3 py-2 text-left">Product Name</th>
                      <th className="px-3 py-2 text-left">Category</th>
                      <th className="px-3 py-2 text-center">Brand</th>
                      <th className="px-3 py-2 text-right">Rate</th>
                      <th className="px-3 py-2 text-center">Discount</th>
                      <th className="px-3 py-2 text-left">Description</th>
                    </tr>
                  </thead>

                  <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
                    {loading || paginatedProducts.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="p-4 text-center text-gray-500">
                          No products found
                        </td>
                      </tr>
                    ) : (
                      paginatedProducts.map((p, index) => (
                        <tr key={p.ProductID}>
                          <td className="px-4 py-2 text-center">

                            <input
                              type="checkbox"
                              checked={!!storeProducts[p.ProductID]}
                              onChange={() => toggleProduct(p)}
                            />
                          </td>

                          <td className="p-2 text-center font-medium">
                            {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                          </td>

                          <td className="p-2 text-center">
                            {p.ProfileUrl ? (
                              <img
                                src={`http://56.152.66.148.host.secureserver.net:7000/api/getimage/${p.ProfileUrl}`}
                                className="h-12 w-16 object-cover rounded border mx-auto"
                              />
                            ) : (
                              <div className="h-12 w-16 bg-gray-200 dark:bg-gray-700 rounded mx-auto" />
                            )}
                          </td>

                          <td className="p-2 font-medium">{p.ProductName}</td>
                          <td className="p-2">{p.CategoryName}</td>
                          <td className="p-2 text-center">{p.BrandName}</td>
                          <td className="p-2 text-right font-semibold">₹{p.Rate}</td>
                          <td className="p-2 text-center">{p.Discounts ?? 0}%</td>
                          <td className="p-2 w-60 line-clamp-3">
                            {p.Descriptions || "-"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* PAGINATION */}
            {totalPages > 1 && (
              <div className="flex justify-between items-center px-6 pb-6 mt-4">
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



          </div>
          {popupMessage && (
            <div className="fixed bottom-5 left-1/2 -translate-x-1/2 
                  bg-green-500 text-white px-4 py-2 
                  rounded shadow z-50">
              {popupMessage}
            </div>
          )}
        </main>
        {/* STICKY UPDATE BAR */}
        <div className="sticky bottom-0 z-40 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
          <div className="max-w-9xl mx-auto px-6 py-3 flex justify-center">
            <button
              onClick={saveChanges}
              className="bg-green-700 hover:bg-green-800 text-white px-8 py-2 rounded shadow font-semibold"
            >
              Update
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddStoreProducts;