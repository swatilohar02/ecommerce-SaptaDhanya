export interface Product {
  StoreProductID: number;
  ProductName: string;
  CalculatedAmount: string;
  ProfileUrl?: string;
}

export interface Category {
  CategoryID: number | string;
  CategoryName: string;
}

export interface ProductsProps {
  searchQuery?: string;
  showCategoriesOnly?: boolean;
  onCategoryClick?: (id: string | number) => void;
  activeCategory?: string | number;
}
