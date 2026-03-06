// import { httpGet, httpPost } from "../services/http.service";

// /* ===== Request & Response Types ===== */

// export interface LoginRequest {
//   mobileNumber: string;
//   password: string;
// }

// export interface LoginResponse {
//   success: number;
//   message: string;
//   data: {
//     roles: any[];
//     userSpecificInfo: {};
//     user: {
//       UserTypeID: any;
//       UserID: number;
//       FullName: string;
//       MobileNumber: string;
//       EmailID: string;
//       PincodeID?: number;
//     };
//     token: string;
//   };
// }

// /* ===== Signup ===== */
// export interface SignupPayload {
//   UserTypeID: number;
//   FullName: string;
//   MobileNumber: string;
//   EmailID: string;
//   Password: string;
//   IsDeleted: number;
//   PincodeID: number;
// }

// export interface SignupResponse {
//   message: string;
// }

// /* ===== Pincode ===== */
// export interface Pincode {
//   PincodeID: number;
//   Pincode: number;
// }

// export interface PincodeResponse {
//   data: Pincode[];
// }


// /* ===== API Call ===== */
// export const loginUser = (payload: LoginRequest) => {
//   return httpPost<LoginResponse>("/user/login", payload);
// };

// export const signupUser = (payload: SignupPayload) => {
//   return httpPost<SignupResponse>("/signup", payload);
// };

// /* ================= PINCODES ================= */

// export const getPincodes = () => {
//   return httpGet<PincodeResponse>("/pincode");
// };

import { httpGet, httpPost } from "../services/http.service";

/* ===== Request & Response Types ===== */

export interface LoginRequest {
  mobileNumber: string;
  password: string;
}

export interface LoginResponse {
  success: number;
  message: string;
  data: {
    roles: any[];
    userSpecificInfo: {};
    user: {
      UserTypeID: any;
      UserID: number;
      FullName: string;
      MobileNumber: string;
      EmailID: string;
      PincodeID?: number;
    };
    token: string;
  };
}

/* ===== Signup ===== */
export interface SignupPayload {
  UserTypeID: number;
  FullName: string;
  MobileNumber: string;
  EmailID: string;
  Password: string;
  IsDeleted: number;
  //PincodeID: number;
}

export interface SignupResponse {
  message: string;
}

/* ===== Mobile Number Check ===== */
export interface MobileCheckResponse {
  success: number;
  message: string;
  data?: {
    UserID: number;
    FullName: string;
    MobileNumber: string;
    EmailID: string;
  };
}

/* ===== Pincode ===== */
export interface Pincode {
  PincodeID: number;
  Pincode: number;
}

export interface PincodeResponse {
  data: Pincode[];
}


/* ===== API Call ===== */
export const loginUser = (payload: LoginRequest) => {
  return httpPost<LoginResponse>("/user/login", payload);
};

export const signupUser = (payload: SignupPayload) => {
  return httpPost<SignupResponse>("/signup", payload);
};

/**
 * Check if a mobile number already exists in the system
 * @param mobileNumber - 10-digit mobile number to check
 */
export const checkMobileExists = (mobileNumber: string) => {
  return httpGet<MobileCheckResponse>(`/user/searchUser/${mobileNumber}`);
};

/* ================= PINCODES ================= */

export const getPincodes = () => {
  return httpGet<PincodeResponse>("/pincode");
};

// Add this to your existing auth.service.ts

export interface GoogleSignInRequest {
  email: string;
  fcmToken?: string;
}

export const googleSignIn = (payload: GoogleSignInRequest) => {
  return httpPost<LoginResponse>("/user/loginbyemailormobile", payload);
};