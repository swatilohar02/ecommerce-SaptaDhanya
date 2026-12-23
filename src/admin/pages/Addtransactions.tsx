import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpGet, httpPost } from "../../services/http.service";
import { useParams, useLocation } from "react-router-dom";
import { FaUser, FaBoxOpen, FaClipboardList, FaSearch, FaMoneyBillWave, FaCreditCard } from "react-icons/fa";

const AddTransaction = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [paymentModes, setPaymentModes] = useState<any[]>([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const storeId = localStorage.getItem("storeId");
  const [stores, setStores] = useState<any[]>([]);
  const [selectedStore, setSelectedStore] = useState<string>(
  () => localStorage.getItem("selectedStoreId") || ""
);
  const storedUser = localStorage.getItem("user");
  const parsedUser = storedUser ? JSON.parse(storedUser) : null;
  const deviceId = localStorage.getItem("deviceId")
  const currentUserId = parsedUser?.userId || 0;
  const location = useLocation();
  const productFromAdd = location.state?.product;
  const [products, setProducts] = useState<any[]>([]);
  const [summary, setSummary] = useState({ subtotal: 0, tax: 0, discount: 0, total: 0 });
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<number | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [selectedUserAddressId, setSelectedUserAddressId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().slice(0, 19).replace("T", " "));
  const updatedProduct = location.state?.updatedProduct;
  const allProductsFromEdit = location.state?.allProducts;
  const [errors, setErrors] = useState<any>({});
  const [popupMessage, setPopupMessage] = useState("");
  /* ---------------- PAGE LOAD APIS ---------------- */
  useEffect(() => {
    if (allProductsFromEdit) {
      setProducts(allProductsFromEdit);
    }
  }, []);
  useEffect(() => {
    httpGet("/paymentmode")
      .then(res => {
        setPaymentModes(res?.data?.data || []);
      })
      .catch(err => {
        console.error("Payment mode error:", err);
      });
  }, []);

  // FETCH STORES
useEffect(() => {
  httpGet("/stores")
    .then(res => {
      setStores(res?.data?.data || []);
    })
    .catch(err => {
      console.error("Store fetch error:", err);
    });
}, []);

  useEffect(() => {
    if (productFromAdd) {
      setProducts(prev => [...prev, productFromAdd]);

      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [productFromAdd]);

  useEffect(() => {
    if (!updatedProduct) return;

    setProducts(prev =>
      prev.map(p =>
        p.ProductID === updatedProduct.ProductID
          ? updatedProduct
          : p
      )
    );

    navigate(location.pathname, { replace: true, state: {} });

  }, [updatedProduct]);

  useEffect(() => {
    let subtotal = 0;
    let discount = 0;
    let total = 0;

    products.forEach(p => {
      subtotal += p.Subtotal || 0;
      discount += p.DiscountAmount || 0;
      total += p.NetAmount || 0;
    });

    const tax = total - (subtotal - discount);

    setSummary({ subtotal, discount, tax, total });

  }, [products]);
  /* ---------------- CUSTOMER SEARCH ---------------- */

  useEffect(() => {
    if (customerSearch.length >= 3) {
      httpGet(`/user/searchUser/${customerSearch}`)
        .then(res => {
          setCustomers(res?.data?.data || []);
          setShowDropdown(true);
        })
        .catch(err => {
          console.error("Search error:", err);
        });
    } else {
      setCustomers([]);
      setShowDropdown(false);
    }
  }, [customerSearch]);

  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };
  // functions
  //delete
  const handleDeleteProduct = (index: number) => {
    setProducts(prev => prev.filter((_, i) => i !== index));
  };
  //edit
  const handleEditProduct = (product: any) => {
    navigate(`/transaction/${selectedStore}/add-product`, {
      state: {
        editProduct: product,
        allProducts: products
      }
    });
  };

  //submitfunction

  const handleSubmit = async () => {
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);

      let newErrors: any = {};
      if (!selectedStore) {
        newErrors.store = "Please select a store";
      }

      if (products.length === 0) {
        newErrors.products = "Please add at least one product";
      }

      if (!selectedUserId) {
        newErrors.customer = "Customer is required";
      }

      if (!selectedPaymentMode) {
        newErrors.payment = "Payment mode is required";
      }

      if (!transactionDate) {
        newErrors.date = "Transaction date is required";
      }

      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        return;
      }

      setErrors({});
      /* ================= STEP 1: CREATE TRANSACTION ================= */

      const transactionDetails = products.map((product) => ({
        StoreID: Number(selectedStore),
        StoreProductID: product.StoreProductID,
        Quantity: product.Quantity,
        Rate: product.Rate,
        Discounts: product.DiscountPercent,
        Amount: product.NetAmount,
        Descriptions: "",
        GrindTypeID: product.GrindTypeID ?? 0,
        GrindDescription: product.GrindDescription ?? "",
        CreatedBy: currentUserId,
        UpdatedBy: currentUserId,
      }));

      const transactionPayload = {
        TransactionID: 0,
        UserID: selectedUserId,
        StoreID: Number(selectedStore),
        UserAddressID: selectedUserAddressId,
        TotalDiscounts: summary.discount,
        Total: summary.total,
        Cgst: 0,
        Sgst: 0,
        DeliveryCharges: 0,
        GrossTotal: summary.total,
        TransactionDate: transactionDate,
        PaymentMode: selectedPaymentMode,
        DeliveryDate: null,
        Descriptions: "",
        CreatedBy: currentUserId,
        UpdatedBy: currentUserId,
        DeviceID: deviceId,
        CreatedDate: transactionDate,
        UpdatedDate: transactionDate,
        TransactionBy: currentUserId,
        TransactionDetails: transactionDetails,
      };

      const transactionRes = await httpPost("/transactions", transactionPayload);

      if (transactionRes.data?.success !== 1) {
        throw new Error("Transaction failed");
      }

      const transactionID = transactionRes.data.data.TransactionID;

      console.log("Transaction Created:", transactionID);
      /* ================= STEP 2: GET DETAILS ================= */

      const detailsRes = await httpGet(`/admin/gettransactionsdetails/${transactionID}`);

      if (detailsRes.data?.success !== 1) {
        throw new Error("Failed to fetch transaction details");
      }

      const detailsList = detailsRes.data.data;

      /* ================= STEP 3: DELIVERY STATUS ================= */

      for (const detail of detailsList) {
        const deliveryRes = await httpPost("/deliverystatus", {
          UserID: selectedUserId,
          OldDeliveryStatusID: detail.DeliveryStatusID ?? 1,
          TransactionID: transactionID,
          TransactionDetailsID: detail.TransactionDetailsID,
          DeliveryStatus: "Delivered",
          AssignTo: currentUserId,
          IsCompleted: 1,
          IsDeleted: 0,
        });

        if (deliveryRes.data?.success !== 1) {
          throw new Error("Delivery status failed");
        }
      }

      setSelectedStore("");
      localStorage.removeItem("selectedStoreId");

      /* ================= STEP 4: PAYMENT RECEIPT ================= */

      const selectedPayment = paymentModes.find(
        (mode) => mode.paymentModeID === selectedPaymentMode
      );

      const paymentRes = await httpPost("/paymentreceipt", {
        userID: selectedUserId,
        transactionID: transactionID,
        userAddressID: selectedUserAddressId,
        paymentType: selectedPayment?.paymentMode,
        paymentTransactionID: null,
        amount: summary.total,
        paymentStatus: "Complete",
        paymentReceived: summary.total,
        createdBy: currentUserId,
        isDeleted: 0,
      });

      if (paymentRes.data?.success !== 1) {
        throw new Error("Payment failed");
      }

      console.log("Payment Completed");

      /* ================= SUCCESS ================= */

      showPopup("Transaction completed successfully");

      setProducts([]);
      setCustomerSearch("");
      setSelectedUserId(null);
      setSelectedUserAddressId(null);
      setSelectedPaymentMode(null);
      setSelectedStore("");
      localStorage.removeItem("selectedStoreId");

    } catch (error) {
      console.error("ERROR:", error);
      alert(error.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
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

              <div className="sticky top-0 z-40 flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">

              <h1 className="text-xl md:text-2xl text-white font-bold">
                  Add Transaction</h1>
              </div>
            </div>

            {/* MAIN GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* LEFT SIDE */}
              <div className="lg:col-span-2 space-y-6">

                {/* CUSTOMER DETAILS */}
                <div className="bg-white rounded-xl shadow p-4 mt-4  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100">
                  <h2 className="font-bold text-lg mb-3 flex items-center gap-2">
                    <FaUser className="text-green-600" />
                    Customer Details
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 ">
                    <input
                      type="date"
                      value={transactionDate.slice(0, 10)}
                      className="border rounded px-3 py-2  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                      onChange={(e) => {
                        const selected = new Date(e.target.value);
                        const formatted = selected.toISOString().slice(0, 19).replace("T", " ");
                        setTransactionDate(formatted);
                      }}
                    />
                    {errors.date && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.date}
                      </p>
                    )}
                    <div className="relative">

                      <input
                        type="text"
                        placeholder="🔍Search Name or Mobile"
                        className="border rounded px-3 py-2 w-full  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                        value={customerSearch}
                        onChange={e => setCustomerSearch(e.target.value)}
                      />
                      {errors.customer && (
                        <p className="text-red-500 text-sm mt-1">
                          {errors.customer}
                        </p>
                      )}
                      {showDropdown && customers.length > 0 && (
                        <div className="absolute bg-white border rounded shadow w-full mt-1 max-h-40 overflow-y-auto z-50">
                          {customers.map((cust: any) => (
                            <div
                              key={cust.UserID}
                              onClick={() => {
                                setCustomerSearch(cust.FullName);
                                setSelectedUserId(cust.UserID);
                                setSelectedUserAddressId(cust.UserAddressID ?? null);
                                setShowDropdown(false);
                              }}
                              className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                            >
                              {cust.FullName} - {cust.MobileNumber}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* STORE SELECTION */}
               <div className="bg-white rounded-xl shadow p-4 mt-4 dark:bg-gray-700">
                 <label className="block text-sm font-medium mb-2">
                     Select Store
                 </label>

                <select
                   value={selectedStore}
                   onChange={(e) => {
                   const value = e.target.value;
                    setSelectedStore(value);
                    localStorage.setItem("selectedStoreId", value);
                    setErrors((prev: any) => ({ ...prev, store: "" }));
                  }}
                   className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600"
                  >
                <option value="">Select Store</option>
                   {stores.map((store: any) => (
                <option key={store.StoreID} value={store.StoreID}>
                   {store.StoreName}
                </option>
            ))}
               </select>
               {errors.store && (
                 <p className="text-red-500 text-sm mt-1">{errors.store}</p>
                )}
             </div>

                {/* PRODUCTS */}
                <div className="bg-white rounded-xl shadow p-4  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="font-bold text-lg flex items-center gap-2">
                      <FaBoxOpen className="text-green-600" />
                      Products
                    </h2>

                    <button
                      onClick={() => {
                       if (!selectedStore) {
                        setErrors((prev: any) => ({
                          ...prev,
                       store: "Please select a store",
                       }));
                    return;
                  }

                setErrors((prev: any) => ({ ...prev, store: "" }));
                navigate(`/transaction/${selectedStore}/add-product`, {
                  state: { allProducts: products },
                });
                }}
                      className="bg-green-600 text-white bg-green-700 hover:bg-green-800 text-white 
                         w-10 h-10 text-2xl font-bold rounded 
                         shadow-lg flex items-center justify-center z-50"
                    >
                      +
                    </button>
                  </div>

                  {products.length === 0 ? (
                    <div className="text-center text-gray-400 py-10">
                      No products added
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="table-auto w-full text-sm">
                        <thead className="bg-gray-200 text-gray-700 uppercase text-xs  dark:bg-gray-500 dark:border-gray-600 dark:text-gray-100">
                          <tr>
                            <th className="p-2 text-left">#</th>
                            <th className="p-2 text-left">Product Name</th>
                            <th className="p-2 text-right">Rate</th>
                            <th className="p-2 text-center">Qty</th>
                            <th className="p-2 text-center">Discount</th>
                            <th className="p-2 text-center">Amount</th>
                            <th className="p-2 text-center">Actions</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y">
                          {products.map((p, index) => (
                            <tr key={index} >

                              <td className="p-2 text-center">
                                {index + 1}
                              </td>

                              <td className="p-2 font-medium">
                                {p.ProductName}
                              </td>

                              <td className="p-2 text-right">
                                ₹{p.Rate}
                              </td>

                              <td className="p-2 text-center">
                                {p.Quantity}
                              </td>

                              <td className="p-2 text-center">
                                {p.DiscountPercent}%
                              </td>

                              <td className="p-2 text-center font-semibold text-green-600">
                                ₹{p.NetAmount.toFixed(2)}
                              </td>

                              <td className="p-2 text-center">
                                <div className="flex justify-center gap-3">

                                  <button
                                    onClick={() => handleEditProduct(p)}
                                    className="text-gray-500 hover:text-blue-600 transform hover:scale-110 transition"
                                  >
                                    ✏️
                                  </button>

                                  <button
                                    onClick={() => handleDeleteProduct(index)}
                                    className="text-gray-500 hover:text-red-600 transform hover:scale-110 transition"
                                  >
                                    🗑️
                                  </button>

                                </div>
                              </td>

                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT SIDE SUMMARY */}
              <div className="bg-white rounded-xl shadow p-4 h-fit sticky top-24 mt-4  dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100">
                <h2 className="font-bold text-lg mb-2 flex items-center gap-2">
                  <FaClipboardList className="text-green-600" />
                  Summary
                </h2>

                <div className="mb-4">
                  <p className="font-medium mb-2">Payment Mode</p>

                  {paymentModes.map((pm: any) => (
                    <label
                      key={pm.paymentModeID}
                      className="flex items-center gap-2 mb-2"
                    >
                      <input
                        type="radio"
                        name="payment"
                        onChange={() => setSelectedPaymentMode(pm.paymentModeID)}
                      />

                      {pm.paymentMode.toLowerCase().includes("cash") ? (
                        <FaMoneyBillWave className="text-green-600" />
                      ) : (
                        <FaCreditCard className="text-blue-600" />
                      )}

                      {pm.paymentMode}
                    </label>
                  ))}

                </div>

                <hr />

                <div className="space-y-2 mt-4 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal</span><span>₹{summary.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tax</span><span>₹{summary.tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Discount</span><span>₹{summary.discount.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between font-semibold text-lg pt-2">
                    <span>Total</span><span>₹{summary.total.toFixed(2)}</span>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="flex-1 bg-green-700 text-white py-2 rounded hover:bg-green-800"
                  >
                    {isSubmitting ? "Submitting..." : "Submit"}
                  </button>
                  <button
                    onClick={() => {
                      setProducts([]);
                      setCustomerSearch("");
                      setSelectedUserId(null);
                      setSelectedUserAddressId(null);
                      setSelectedPaymentMode(null);
                      setTransactionDate(
                        new Date().toISOString().slice(0, 19).replace("T", " ")
                      );
                      setSelectedStore("");
                      localStorage.removeItem("selectedStoreId");
                      setErrors({});
                    }}
                    className="flex-1 border border-orange-400 hover:border-orange-500 hover:bg-gray-200 text-orange-500 py-2 rounded"
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>
          </div>
          {popupMessage && (
            <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded shadow z-50">
              {popupMessage}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AddTransaction;

