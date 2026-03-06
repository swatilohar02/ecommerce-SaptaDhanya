import { useEffect, useState } from "react";
import Sidebar from "../../partials/Sidebar";
import Header from "../../partials/Header";
import { httpDelete, httpGet, httpPost, httpPut, httpUploadImage } from "../../services/http.service";
import type { Category } from "../types/Categories";


const CategoryManagement = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentCategory, setCurrentCategory] = useState<Category | null>(null);

  const [categoryName, setCategoryName] = useState("");
  const [profileIcon, setProfileIcon] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [uploadedImagePath, setUploadedImagePath] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);

  const [isBulkDelete, setIsBulkDelete] = useState(false);

  const [deleteCategoryId, setDeleteCategoryId] = useState<number | null>(null);
  const [popupMessage, setPopupMessage] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);



  const showPopup = (message: string) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 2000);
  };

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await httpGet("/categories").then((res) => res.data?.data || []);
      setCategories(data);
    } catch (error) {
      console.error("Failed to fetch categories", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    setSelectedCategories([]);
  }, [searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);
  useEffect(() => {
    setCurrentPage(1);
  }, [itemsPerPage, searchTerm]);

  const openModal = (category?: Category) => {
    if (category) {
      setCurrentCategory(category);
      setCategoryName(category.CategoryName);

      //  KEEP EXISTING IMAGE
      setUploadedImagePath(category.ProfileIcon || null);

      setProfileIcon(null);
      setPreviewImage(null);
    } else {
      setCurrentCategory(null);
      setCategoryName("");
      setProfileIcon(null);
      setPreviewImage(null);
      setUploadedImagePath(null);
    }

    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setProfileIcon(null);
    setPreviewImage(null);
    setUploadedImagePath(null);
  };


  const handleSave = async () => {
    if (!categoryName.trim()) return;

    try {
      if (currentCategory) {
        //  UPDATE WITH IMAGE
        await httpPut("/categories", {
          CategoryID: currentCategory.CategoryID,
          CategoryName: categoryName,
          ProfileIcon: uploadedImagePath,
          IsDeleted: 0,
        });
      } else {
        //  CREATE WITH IMAGE
        await httpPost("/categories", {
          CategoryID: 0,
          CategoryName: categoryName,
          ProfileIcon: uploadedImagePath,
          IsDeleted: 0,
        });
      }

      await fetchCategories();

      showPopup(
        currentCategory
          ? "Category updated successfully"
          : "Category created successfully"
      );

      closeModal();
    } catch (error) {
      console.error("Save failed", error);
    }
  };

  const confirmDelete = async () => {
    try {
      if (isBulkDelete) {
        await Promise.all(
          selectedCategories.map((id) => httpDelete(`/categories/${id}`))
        );
        setSelectedCategories([]);
        showPopup("Selected categories deleted successfully");
      } else if (deleteCategoryId) {
        await httpDelete(`/categories/${deleteCategoryId}`);
        showPopup("Category deleted successfully");
      }

      await fetchCategories();
    } catch (error) {
      console.error("Delete failed", error);
    } finally {
      setDeleteCategoryId(null);
      setIsBulkDelete(false);
    }
  };


  //for checkbox
  const handleBulkDelete = async () => {
    if (selectedCategories.length === 0) return;

    const confirm = window.confirm(
      `Delete ${selectedCategories.length} selected categories?`
    );
    if (!confirm) return;

    try {
      await Promise.all(
        selectedCategories.map((id) => httpDelete(`/categories/${id}`))
      );

      await fetchCategories();
      setSelectedCategories([]);
      showPopup("Selected categories deleted successfully");
    } catch (error) {
      console.error("Bulk delete failed", error);
    }
  };


  const getImageUrl = (path: string) => {
    if (!path) return null;

    if (path.startsWith("http")) return path;

    // REMOVE leading slash if present
    const cleanPath = path.startsWith("/") ? path.slice(1) : path;

    return `http://56.152.66.148.host.secureserver.net:7000/api/getimage/${cleanPath}`;
  };

  const filteredCategories = categories.filter((cat) =>
    cat.CategoryName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredCategories.length / itemsPerPage);

  const paginatedCategories = filteredCategories.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      {/* Content */}
      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        {/* Header */}
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow bg-gray-50 dark:bg-gray-900">
          <div className="px-6 sm:px-6 lg:px-8 py-4 w-full max-w-9xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:justify-between bg-green-700 sm:items-center gap-4 px-6 py-4">
              <h1 className="text-xl md:text-2xl text-white dark:text-gray-100 font-bold">
                Category Management
              </h1>




              <div className="flex items-center gap-3">
                {selectedCategories.length > 0 && (
                  <button
                    onClick={() => {
                      setIsBulkDelete(true);
                      setDeleteCategoryId(-1);
                    }}

                    className="bg-red-500 hover:bg-red-600 text-white px-2 py-2 rounded shadow"
                  >
                    Delete ({selectedCategories.length})
                  </button>
                )}

                <input
                  type="text"
                  placeholder="🔍 Search category"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="border rounded px-3 py-2 w-60 h-9
                 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>




              {/* Floating Add Button */}
              <button
                onClick={() => openModal()}
                className="fixed bottom-6 right-6 bg-green-700 hover:bg-green-800 text-white 
                         w-10 h-10 text-2xl font-bold rounded 
                         shadow-lg flex items-center justify-center z-50"
              >
                +
              </button>
            </div>
          </div>
          {/* Card */}
          <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl p-5 ml-8 mr-8 mb-6">
            {/* Table */}
            <div className="overflow-x-auto">
              <table className="table-auto w-full">
                <thead className="text-xs font-semibold uppercase text-gray-600 ml-4 mr-4 dark:text-gray-500 bg-gray-200 dark:bg-gray-700/50">
                  <tr>
                    {/* <th className="p-3 text-center">
    <input
      type="checkbox"
      checked={
        filteredCategories.length > 0 &&
        selectedCategories.length === filteredCategories.length
      }
      onChange={(e) => {
        if (e.target.checked) {
          setSelectedCategories(
            paginatedCategories.map((c) => c.CategoryID)
          );
        } else {
          setSelectedCategories([]);
        }
      }}
    />
  </th> */}

                    <th className="p-3 text-center">#</th>


                    <th className="p-2 whitespace-nowrap">
                      <div className="font-semibold text-left">Category Name</div>
                    </th>

                    <th className="p-2 whitespace-nowrap text-center">
                      <div className="font-semibold">Profile Icon</div>
                    </th>


                    <th className="p-2 whitespace-nowrap">
                      <div className="font-semibold text-center">Actions</div>
                    </th>
                  </tr>

                  {/* <tr>
                      <th className="p-2 whitespace-nowrap">
                        <div className="font-semibold text-left">
                          Category Name
                        </div>
                      </th>
                      <th className="p-2 whitespace-nowrap">
                        <div className="font-semibold text-center">
                          Profile Icon
                        </div>
                      </th>
                      <th className="p-2 whitespace-nowrap">
                        <div className="font-semibold text-center">
                          Actions
                        </div>
                      </th>
                    </tr> */}
                </thead>

                <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
                  {loading ? (
                    <tr>
                      {/* <td colSpan={4} className="p-3 text-center">Loading...</td> */}
                    </tr>
                  ) : filteredCategories.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-3 text-center">
                        {/* No categories found */}
                      </td>
                    </tr>
                  ) : (
                    paginatedCategories.map((cat, index) => (
                      <tr key={cat.CategoryID}>
                        {/* <td className="p-2 text-center">
          <input
            type="checkbox"
            checked={selectedCategories.includes(cat.CategoryID)}
            onChange={(e) => {
              if (e.target.checked) {
                setSelectedCategories([...selectedCategories, cat.CategoryID]);
              } else {
                setSelectedCategories(
                  selectedCategories.filter((id) => id !== cat.CategoryID)
                );
              }
            }}
          />
        </td> */}
                        <td className="p-2 text-center">
                          {(currentPage - 1) * itemsPerPage + index + 1}
                        </td>

                        <td className="p-2 whitespace-nowrap">
                          <div className="text-gray-800 dark:text-gray-100">
                            {cat.CategoryName}
                          </div>
                        </td>

                        <td className="p-2 text-center align-middle">
                          <div className="flex justify-center">
                            {cat.ProfileIcon ? (
                              <img
                                src={getImageUrl(cat.ProfileIcon)}
                                alt={cat.CategoryName}
                                className="h-15 w-20 rounded object-cover border dark:border-gray-700"
                              />
                            ) : (
                              <div className="h-12 w- rounded bg-gray-200 dark:bg-gray-700" />
                            )}
                          </div>
                        </td>

                        <td className="p-2 whitespace-nowrap text-center">
                          <div className="flex justify-center gap-2">
                            <button

                              onClick={() => openModal(cat)}
                              className="
                          text-gray-500
                          hover:text-blue-600
                          transition
                          transform
                          hover:scale-120 ">

                              ✏️
                            </button>
                            <button
                              className="
                          text-gray-500
                          hover:text-blue-600
                          transition
                          transform
                          hover:scale-120 "
                              onClick={() => setDeleteCategoryId(cat.CategoryID)}>

                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>

              </table>
            </div>

            {/* Add / Edit Modal */}
            {isModalOpen && (
              <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
                <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">
                  <h3 className="text-lg text-white text-center bg-green-700 h-10 flex items-center justify-center font-semibold">
                    {currentCategory ? "Edit Category" : "Add Category"}
                  </h3>
                  <div className="p-4">
                    <label className="block mb-2 text-gray-700 dark:text-gray-500">
                      Category Name
                    </label>
                    <input
                      className="w-full border rounded px-3 py-2 mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                      value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                    />

                    <label className="block mb-2 text-gray-700 dark:text-gray-500">
                      Profile Icon
                    </label>

                    <div className="flex items-center gap-3 mb-4 ">
                      {/* Hidden file input */}
                      <input
                        type="file"
                        id="profileIcon"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;

                          setProfileIcon(file);
                          setPreviewImage(URL.createObjectURL(file));

                          try {
                            const categoryId = currentCategory
                              ? currentCategory.CategoryID   // EDIT
                              : 0;                            // ADD

                            const imagePath = await httpUploadImage(categoryId, file, "category");
                            setUploadedImagePath(imagePath);
                          } catch (err) {
                            console.error("Image upload failed", err);
                          }
                        }}
                      />



                      {/* Choose File Button */}
                      <label
                        htmlFor="profileIcon"
                        className="cursor-pointer bg-gray-200 dark:bg-gray-700 
               text-gray-800 dark:text-gray-200 
               px-4 py-2 rounded border 
               hover:bg-gray-300 dark:hover:bg-gray-600"
                      >
                        Choose File
                      </label>

                      {/* File name */}
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {profileIcon ? profileIcon.name : "No file chosen"}
                      </span>
                    </div>


                    {/* Image Preview */}
                    {previewImage ? (
                      <img
                        src={previewImage}
                        className="h-16 w-16 rounded mb-4 border dark:border-gray-700"
                      />
                    ) : (
                      currentCategory?.ProfileIcon && (
                        <img
                          src={getImageUrl(currentCategory.ProfileIcon)}
                          className="h-16 w-16 rounded mb-4 border dark:border-gray-700"
                        />
                      )
                    )}


                    <div className="flex justify-end gap-2">
                      <button
                        className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
                        onClick={closeModal}
                      >
                        Cancel
                      </button>
                      <button
                        className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded"
                        onClick={handleSave}
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Delete Confirmation */}
            {deleteCategoryId && (
              <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
                <div className="bg-white dark:bg-gray-800 rounded-xl w-96 overflow-hidden">

                  <h3 className="text-lg text-white text-center bg-green-700 h-10 flex items-center justify-center font-semibold">
                    {isBulkDelete ? "Delete Selected Categories" : "Confirm Delete"}
                  </h3>
                  <div className="p-4">
                    <p className="mb-4 ">
                      {isBulkDelete
                        ? `Are you sure you want to delete ${selectedCategories.length} categories?`
                        : "Are you sure you want to delete this category?"}
                    </p>

                    <div className="flex justify-end gap-2">
                      <button
                        className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
                        onClick={() => setDeleteCategoryId(null)}
                      >
                        Cancel
                      </button>
                      <button
                        className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded"
                        onClick={confirmDelete}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}



            {/* Success Popup */}
            {popupMessage && (
              <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded shadow z-50">
                {popupMessage}
              </div>
            )}
          </div>
          {totalPages > 1 && (

            <div className="flex justify-between items-center px-6 pb-6">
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

        </main>
      </div>
    </div>
  );
};

export default CategoryManagement;
