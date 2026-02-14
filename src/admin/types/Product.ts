
export interface Product {
  ProductID?: number;          
  StoreID: number;

  CategoryID: number;
  BrandID: number;

  ProductName: string;
  SubProduct: number;

  Descriptions: string;

  Rate: number;
  Unit: string;
  Quantity: number;
  Discounts: number;

  ProfileUrl: string;

  Cgst: number;
  Sgst: number;

  VendorInfoID: number;

  IsReturnable: number;
  IsCancellable: number;
  IsDeleted: number;

  CreatedBy: number;
  UpdatedBy: number;

  CreatedDate?: string;        
  UpdatedDate?: string;

  //  UI helpers (not sent to backend)
  CategoryName?: string;
  BrandName?: string;
}
export interface CheckProductResponse {
  exists: 0 | 1;
}
