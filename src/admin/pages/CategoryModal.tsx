import { useState } from "react";
import { httpPost, httpPut, httpUploadImage } from "../../services/http.service";
import type { Category } from "../types/Categories";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (category: Category) => void;
  category?: Category | null;
}

const CategoryModal = ({ isOpen, onClose, onSaved, category }: Props) => {
  const [categoryName, setCategoryName] = useState(category?.CategoryName || "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [imagePath, setImagePath] = useState<string | null>(
    category?.ProfileIcon || null
  );

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!categoryName.trim()) return;

    let savedCategory;

    if (category) {
      await httpPut("/categories", {
        CategoryID: category.CategoryID,
        CategoryName: categoryName,
        ProfileIcon: imagePath,
        IsDeleted: 0,
      });

      savedCategory = {
        ...category,
        CategoryName: categoryName,
        ProfileIcon: imagePath,
      };
    } else {
      const res = await httpPost("/categories", {
        CategoryID: 0,
        CategoryName: categoryName,
        ProfileIcon: imagePath,
        IsDeleted: 0,
      });

      savedCategory = res.data.data;
    }

    onSaved(savedCategory);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
      <div className="bg-white rounded-xl w-96 p-4">
        <h3 className="bg-green-700 text-white text-center py-2 rounded mb-4">
          Add Category
        </h3>

        <label className="text-sm">Category Name</label>
        <input
          className="w-full border rounded px-3 py-2 mb-3"
          value={categoryName}
          onChange={(e) => setCategoryName(e.target.value)}
        />

        <input
          type="file"
          className="hidden"
          id="catFile"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setFile(f);
            setPreview(URL.createObjectURL(f));

            const path = await httpUploadImage(category?.CategoryID || 0, f, "category");
            setImagePath(path);
          }}
        />

        <label
          htmlFor="catFile"
          className="cursor-pointer bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded"
        >
          Upload Profile
        </label>

        {preview && (
          <img src={preview} className="h-25 w-30 mt-3 rounded border" />
        )}

        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="bg-gray-400 hover:bg-gray-500 px-4 py-2 rounded">
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default CategoryModal;
