import AddStoreProducts from "./AddStoreProducts";

const AddMyStoreProducts = () => {
  const storeId = localStorage.getItem("storeId");

  if (!storeId || storeId === "0") {
    return <div>No store assigned</div>;
  }

  return <AddStoreProducts storeId={storeId} />;
};

export default AddMyStoreProducts;