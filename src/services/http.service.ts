import axios, { AxiosRequestConfig, AxiosResponse } from "axios";

const API_BASE_URL =
  "https://saptdhanya.sculptortechpvtltd.com/api";

export const API_BASE_URL_Image =
  "https://saptdhanya.sculptortechpvtltd.com/api/getimage/";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});
export const httpGetImageUrl = (path: string) => {
  if (!path) return "";

  if (path.startsWith("http")) return path;

  const cleanPath = path.startsWith("/") ? path.slice(1) : path;

  return API_BASE_URL_Image + cleanPath;
};

export const getDeviceId = () => {
  console.log("http service -- ",localStorage.getItem("deviceId"))
  return localStorage.getItem("deviceId");
};

/* ================= REQUEST INTERCEPTOR ================= */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/* ================= RESPONSE INTERCEPTOR ================= */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API Error:", error.response?.data || error.message);
    return Promise.reject(error);
  }
);

/* ================= Local storage  ================= */
export const getLoggedInUser = () => {
  const user = localStorage.getItem("user");
  return user ? JSON.parse(user) : null;
};


/* ================= COMMON METHODS ================= */

export const httpUploadImage = async (
  id: number,
  file: File,
  type: "category" | "product" | "brand" | "user"
): Promise<string> => {
  const formData = new FormData();

  formData.append("file", file);
  formData.append("type", type);

  const idFieldMap = {
    product: "productID",
    category: "categoryID",
    brand: "brandID",
    user: "userID",
  };

  formData.append(idFieldMap[type], String(id));

  const res = await api.post("/uploadproductimage", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return res.data?.fullPath;   // ✅ IMPORTANT CHANGE
};




export const httpGet = <T = any>(
  url: string,
  config?: AxiosRequestConfig
): Promise<AxiosResponse<T>> => {
  return api.get<T>(url, config);
};

export const httpPost = <T = any>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<AxiosResponse<T>> => {
  return api.post<T>(url, data, config);
};

export const httpPut = <T = any>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<AxiosResponse<T>> => {
  return api.put<T>(url, data, config);
};

export const httpDelete = <T = any>(
  url: string,
  config?: AxiosRequestConfig
): Promise<AxiosResponse<T>> => {
  return api.delete<T>(url, config);
};

export default api;
