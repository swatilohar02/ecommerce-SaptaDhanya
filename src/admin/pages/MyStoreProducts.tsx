import StoreProducts from "./StoreProducts";

const MyStoreProducts = () => {
  const storeId = localStorage.getItem("storeId");

  if (!storeId || storeId === "0") {
    return <div>No store assigned</div>;
  }

  // reuse SAME component
  return <StoreProducts storeId={storeId} />;
};

export default MyStoreProducts;