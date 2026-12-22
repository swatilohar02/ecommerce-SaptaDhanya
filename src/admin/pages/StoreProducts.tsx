import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet,API_BASE_URL_Image } from "../../services/http.service";

interface StoreProductsProps {
  storeId?: string;
}

const ITEMS_PER_PAGE = 10;

const StoreProducts: React.FC<StoreProductsProps> = ({ storeId: propStoreId }) => {
  const params = useParams();
  const storeId = propStoreId || params.storeId;
  const navigate = useNavigate();
  // const roleName = localStorage.getItem("roleName");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const roleName = localStorage.getItem("roleName");
  // const isStoreIncharge = roleName === "Store Incharge";
  const isAdmin = roleName === "Admin";
  const [products, setProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [currentPage, setCurrentPage] = useState(1);

  /* ================= FETCH ================= */

  const fetchStoreProducts = async () => {
    try {
      setLoading(true);

      const res = await httpGet(`/stores/getstoreproducts/${storeId}`);
      const list = Array.isArray(res?.data?.data) ? res.data.data : [];

      //  FILTER OUT DELETED PRODUCTS
      const activeProducts = list.filter(
        (p: any) => p.IsDeleted === 0
      );

      setProducts(activeProducts);
      setFilteredProducts(activeProducts);
    } catch (e) {
      console.error(e);
      setProducts([]);
      setFilteredProducts([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchStoreProducts();
  }, []);

  /* ================= SEARCH ================= */
  useEffect(() => {
    const filtered = products.filter(p =>
      p.ProductName?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredProducts(filtered);
    setCurrentPage(1);
  }, [searchTerm, products]);

  /* ================= PAGINATION ================= */
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);

  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="flex flex-col flex-1 overflow-y-auto">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-6 py-4 w-full max-w-9xl mx-auto">

            {/* HEADER + SEARCH (SAME AS PRODUCT MANAGEMENT) */}
            <div className="sticky top-16 z-30
              before:absolute before:inset-0
              before:backdrop-blur-md
              before:bg-white/90 dark:before:bg-gray-900/90
              before:-z-10">

              <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
                <div className="flex items-center gap-3">
                  {isAdmin && (
                    <button
                      onClick={() => navigate("/stores")}
                      title="Back to Store Management"
                      className="
      w-9 h-9
      flex items-center justify-center
      rounded-full
      bg-green-600
      
      text-white text-lg font-bold
      hover:bg-green-500
      active:scale-95
      transition-all duration-150
      shadow
    "
                    >
                      ←
                    </button>
                  )}
                  <h1 className="text-xl md:text-2xl text-white font-bold">
                    Store Products
                  </h1>
                </div>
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
                      <th className="px-4 py-2 text-center">#</th>
                      <th className="px-4 py-2 text-center">Profile</th>
                      <th className="px-4 py-2 text-left">Product Name</th>
                      <th className="px-4 py-2 text-left">Category</th>
                      <th className="px-4 py-2 text-center">Brand</th>
                      <th className="px-5 py-2 text-right">Rate</th>
                      <th className="px-5 py-2 text-center">Discount</th>
                      <th className="px-5 py-2 text-left">Description</th>

                    </tr>
                  </thead>

                  <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
                    {loading || paginatedProducts.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-4 text-center text-gray-500">
                          No products found
                        </td>
                      </tr>
                    ) : (
                      paginatedProducts.map((p, index) => (
                        <tr key={p.ProductID}>
                          <td className="p-2 text-center font-medium">
                            {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                          </td>
                          <td className="p-2 text-center">
                            {p.ProfileUrl ? (
                             <img
                                                             src={`${API_BASE_URL_Image}${p.ProfileUrl}`}
                                                           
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

            {/* PAGINATION CONTROLS (EXACT SAME) */}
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
        </main>

        {/* FLOATING ADD */}
        <button
          onClick={() => navigate(
            roleName === "Store Incharge"
              ? "/my-store/products/add"
              : `/store/${storeId}/products/add`)}
          className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white
                     w-10 h-10 text-2xl font-bold rounded shadow-lg
                     flex items-center justify-center z-50"
        >
          +
        </button>
      </div>
    </div>
  );
};

export default StoreProducts;