import React, { useState, useEffect, useRef } from "react";
import { Eye, EyeOff, Phone, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { loginUser, googleSignIn } from "../../services/auth.service";

interface UserSpecificInfo {
  StoreID?: number;
  StoreName?: string;
}

type LoginProps = {
  onSuccess?: () => void;
  onCreateAccount?: () => void;
  onForgotPassword?: () => void;
};

declare global {
  interface Window {
    google?: any;
  }
}

const Login = ({ onSuccess, onCreateAccount, onForgotPassword }: LoginProps) => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    mobileNumber: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const googleInitialized = useRef(false);

  /* clear locals  */
  const clearLocalStorages = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("roles");
    localStorage.removeItem("roleName");
    localStorage.removeItem("storeName");
    localStorage.removeItem("storeId");
    localStorage.removeItem("pincodeId");
    localStorage.removeItem("userId");
  };

  // Load Google Sign-In script on component mount
  useEffect(() => {
    loadGoogleScript();

    // Check for saved credentials (but don't auto-login Google)
    checkSavedCredentials();

    return () => {
      // Cleanup
      const script = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
      if (script) {
        document.body.removeChild(script);
      }
    };
  }, []);

  const loadGoogleScript = () => {
    // Check if script already exists
    if (document.querySelector('script[src="https://accounts.google.com/gsi/client"]')) {
      if (!googleInitialized.current) {
        initializeGoogleSignIn();
      }
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      initializeGoogleSignIn();
    };
    script.onerror = () => {
      console.error('Failed to load Google Sign-In script');
      setErrorMsg('Failed to load Google Sign-In. Please refresh the page.');
    };
    document.body.appendChild(script);
  };

  const initializeGoogleSignIn = () => {
    if (window.google && window.google.accounts && !googleInitialized.current) {
      try {
        window.google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
          callback: handleGoogleResponse,
          auto_select: false, // This prevents automatic sign-in
          cancel_on_tap_outside: true,
        });
        
        // Render the Google button
        const buttonElement = document.getElementById('googleSignInButton');
        if (buttonElement) {
          window.google.accounts.id.renderButton(
            buttonElement,
            {
              type: 'standard',
              theme: 'outline',
              size: 'large',
              text: 'signin_with',
              shape: 'rectangular',
              width: '100%',
              logo_alignment: 'center'
            }
          );
          googleInitialized.current = true;
        }
      } catch (error) {
        console.error('Error initializing Google Sign-In:', error);
      }
    }
  };

  // Check for saved credentials (only for normal login, not Google)
  const checkSavedCredentials = async () => {
    try {
      const savedUsername = localStorage.getItem('saved_username');
      const savedPassword = localStorage.getItem('saved_password');

      // Only auto-populate for normal users (mobile numbers), not Google users
      if (savedUsername && savedPassword && savedPassword !== 'google_auth' && !savedUsername.includes('@')) {
        // Normal user with mobile number - populate form
        setFormData({
          mobileNumber: savedUsername,
          password: savedPassword
        });
        
        // Optional: Show a message that credentials are loaded
        console.log('Saved credentials loaded for:', savedUsername);
      }
    } catch (error) {
      console.error('Error checking saved credentials:', error);
    }
  };

  // Manual Google sign-in (called when user clicks the button)
  const handleGoogleSignIn = () => {
    if (window.google && window.google.accounts) {
      window.google.accounts.id.prompt(); // This triggers the Google sign-in popup
    } else {
      setErrorMsg('Google Sign-In is not loaded. Please refresh the page.');
    }
  };

  // Handle Google sign-in response
  const handleGoogleResponse = async (response: any) => {
    try {
      setGoogleLoading(true);
      setErrorMsg(null);

      if (!response || !response.credential) {
        throw new Error("No credential received from Google");
      }

      // Decode the JWT token to get user info
      const base64Url = response.credential.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));

      const userInfo = JSON.parse(jsonPayload);
      const email = userInfo.email;
      const name = userInfo.name;
      const picture = userInfo.picture;
      
      console.log('Google user info:', { email, name });

      // Get FCM token (if you have one)
      const fcmToken = localStorage.getItem('fcmToken') || '';

      try {
        // Call API to login/check user with Google email
        const result = await googleSignIn({
          email: email,
          fcmToken: fcmToken
        });

        // If we get here, it means the request was successful (2xx status code)
        if (result.data?.success === 1) {
          // Existing user - login successful
          console.log('Google sign-in successful for existing user');
          await processGoogleLoginResponse(result.data.data, email);
        } else {
          // This case might not happen with 400 status, but handle it just in case
          console.log('Unexpected success response:', result.data);
          setErrorMsg(result.data?.message || 'Unexpected response from server');
        }
      } catch (err: any) {
        // This catches the 400 Bad Request error
        console.log('Error response from server:', err.response?.data);
        
        // Check if it's a 400 error with "User not found" message
        if (err.response?.status === 400 && err.response?.data) {
          const errorData = err.response.data;
          
          if (errorData.success === 0 && 
              (errorData.message?.toLowerCase().includes('user not found') || 
               errorData.message?.toLowerCase().includes('not exist'))) {
            
            // NEW USER - Navigate to create account page with Google user data
            console.log('New Google user - navigating to create account');
            
            // Clear any existing credentials
            localStorage.removeItem('saved_username');
            localStorage.removeItem('saved_password');
            
            // Navigate to create account with Google user data
            if (onCreateAccount) {
              // If parent component provided onCreateAccount prop
              onCreateAccount();
            } else {
              // Navigate to create account page with user data from Google
              navigate('/create-account', { 
                state: { 
                  email: email,
                  fullName: name,
                  profilePicture: picture,
                  isGoogleUser: true,
                  registrationMethod: 'google'
                } 
              });
            }
          } else {
            // Other error from API
            setErrorMsg(errorData.message || 'Login failed. Please try again.');
          }
        } else {
          // Network error or other unexpected error
          console.error('Error in Google sign-in:', err);
          setErrorMsg('Service is temporarily down. Please try later.');
        }
      }
    } catch (err: any) {
      console.error('Error in Google sign-in:', err);
      setErrorMsg('Service is temporarily down. Please try later.');
    } finally {
      setGoogleLoading(false);
    }
  };

  // Process Google login response
  const processGoogleLoginResponse = async (apiData: any, email: string) => {
    const apiUser = apiData.user;
    const token = apiData.token;

    if (!apiUser || !token) {
      throw new Error("Invalid server response");
    }

    /* ================= SAVE TOKEN ================= */
    localStorage.setItem("token", token);

    /* ================= SAVE USER ================= */
    const userForStorage = {
      userId: apiUser.UserID,
      userTypeId: apiUser.UserTypeID,
      name: apiUser.FullName,
      mobileNumber: apiUser.MobileNumber,
      email: apiUser.EmailID,
      pincodeId: apiUser.PincodeID,
    };

    localStorage.setItem("user", JSON.stringify(userForStorage));

    /* ================= SAVE PINCODE ================= */
    if (apiUser.PincodeID) {
      localStorage.setItem("pincodeId", String(apiUser.PincodeID));
    }

    // Save credentials for auto-login
    localStorage.setItem('saved_username', email);
    localStorage.setItem('saved_password', 'google_auth');

    /* ================= PROCESS ROLES ================= */
    if (apiData.roles && apiData.roles.length > 0) {
      const roles = apiData.roles;
      
      // Save role group name
      if (roles[0]?.RoleGroupName) {
        localStorage.setItem("roleGroupName", roles[0].RoleGroupName);
      }

      // Handle primary role
      if (roles.length === 1) {
        localStorage.setItem("roleId", String(roles[0].RoleID));
      } else {
        const allNonPrimary = roles.every((role: any) => role.IsPrimary === 0);
        let primaryRole;

        if (allNonPrimary) {
          primaryRole = roles[0];
        } else {
          primaryRole = roles.find((role: any) => role.IsPrimary === 1);
        }

        if (primaryRole) {
          localStorage.setItem("roleId", String(primaryRole.RoleID));
        }

        // Save non-primary roles
        const nonPrimaryRoles = roles
          .filter((role: any) => role.IsPrimary === 0)
          .map((role: any) => role.RoleID);
        
        localStorage.setItem("roles", JSON.stringify(nonPrimaryRoles));
      }
    }

    /* ================= ADMIN EXTRA DATA ================= */
    if (apiUser.UserTypeID !== 2) {
      localStorage.setItem("roles", JSON.stringify(apiData.roles || []));
      localStorage.setItem(
        "companyInfo",
        JSON.stringify(apiData.userSpecificInfo || {})
      );

      const storeInfo = apiData.userSpecificInfo as UserSpecificInfo;
      localStorage.setItem("storeName", storeInfo?.StoreName || "");
      localStorage.setItem("storeId", String(storeInfo?.StoreID || 0));
    }

    // Save full response
    localStorage.setItem("LoginFullResponse", JSON.stringify(apiData));

    /* ================= CHECK PINCODE ================= */
    const storedPincode = localStorage.getItem("pincodeId");
    const pincodeID = apiUser.PincodeID || (storedPincode ? parseInt(storedPincode) : null);

    if (!pincodeID && apiUser.UserTypeID === 2) {
      // Show pincode dialog for customer
      showPincodeDialog(apiUser.UserTypeID);
    } else {
      if (pincodeID) {
        localStorage.setItem("pincodeId", String(pincodeID));
      }

      /* ================= NAVIGATION ================= */
      if (apiUser.UserTypeID !== 2) {
        navigate("/admin");
      } else {
        navigate("/");
      }

      onSuccess?.();
    }
  };

  // Show pincode selection dialog
  const showPincodeDialog = (userTypeID: number) => {
    // You can implement a modal dialog here
    // For now, we'll navigate to a pincode selection page
    navigate('/select-pincode', { state: { userTypeID } });
  };

  /* ================= INPUT ================= */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name === "mobileNumber") {
      const onlyNums = value.replace(/[^0-9]/g, "");
      if (onlyNums.length <= 10) {
        setFormData((prev) => ({ ...prev, [name]: onlyNums }));
      }
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    setErrorMsg(null); // Clear error on input change
  };

  /* ================= SUBMIT ================= */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
 
    if (formData.mobileNumber.length !== 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }
 
    setLoading(true);
    setErrorMsg(null);
 
    try {
      const response = await loginUser({
        mobileNumber: formData.mobileNumber,
        password: formData.password,
      });
 
      if (response.data?.success !== 1) {
        throw new Error(response.data?.message || "Login failed");
      }
 
      const apiData = response.data.data;
      const apiUser = apiData.user;
      const token = apiData.token;
 
      if (!apiUser || !token) {
        throw new Error("Invalid server response");
      }
 
      /* ================= SAVE TOKEN ================= */
      localStorage.setItem("token", token);
 
      /* ================= SAVE USER ================= */
      const userForStorage = {
        userId: apiUser.UserID,
        userTypeId: apiUser.UserTypeID,
        name: apiUser.FullName,
        mobileNumber: apiUser.MobileNumber,
        email: apiUser.EmailID,
        pincodeId: apiUser.PincodeID,
      };
 
      localStorage.setItem("user", JSON.stringify(userForStorage));
 
      /* ================= SAVE PINCODE ================= */
      if (apiUser.PincodeID) {
        localStorage.setItem("pincodeId", String(apiUser.PincodeID));
      }

      // Save credentials for auto-login (only for normal users)
      localStorage.setItem('saved_username', formData.mobileNumber);
      localStorage.setItem('saved_password', formData.password);

      // Save full response
      localStorage.setItem("LoginFullResponse", JSON.stringify(apiData));
 
      /* ================= ADMIN EXTRA DATA ================= */
      if (apiUser.UserTypeID !== 2) {
        localStorage.setItem("roles", JSON.stringify(apiData.roles || []));
        localStorage.setItem(
          "companyInfo",
          JSON.stringify(apiData.userSpecificInfo || {})
        );

        const storeInfo = apiData.userSpecificInfo as UserSpecificInfo;
        localStorage.setItem("storeName", storeInfo?.StoreName || "");
        localStorage.setItem("storeId", String(storeInfo?.StoreID || 0));
      }

      /* ================= CHECK PINCODE ================= */
      const storedPincode = localStorage.getItem("pincodeId");
      const pincodeID = apiUser.PincodeID || (storedPincode ? parseInt(storedPincode) : null);

      if (!pincodeID && apiUser.UserTypeID === 2) {
        // Show pincode dialog for customer
        showPincodeDialog(apiUser.UserTypeID);
      } else {
        if (pincodeID) {
          localStorage.setItem("pincodeId", String(pincodeID));
        }

        /* ================= NAVIGATION ================= */
        if (apiUser.UserTypeID !== 2) {
          navigate("/admin");
        } else {
          navigate("/");
        }

        onSuccess?.();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || "Login failed";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  /* ================= UI ================= */

  return (
    <div style={styles.container}>
      <h3 style={styles.welcomeText}>Welcome Back</h3>

      {errorMsg && (
        <div style={styles.errorContainer}>
          <span style={styles.errorText}>{errorMsg}</span>
        </div>
      )}

      <form style={styles.form} onSubmit={handleSubmit}>
        {/* Mobile */}
        <div style={styles.inputWrapper}>
          <Phone size={18} color="#999" style={styles.leftIcon} />
          <input
            type="tel"
            name="mobileNumber"
            placeholder="Mobile Number"
            style={styles.inputWithIcon}
            value={formData.mobileNumber}
            onChange={handleChange}
            required
          />
        </div>

        {/* Password */}
        <div style={styles.inputWrapper}>
          <Lock size={18} color="#999" style={styles.leftIcon} />
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            placeholder="Password"
            style={styles.inputWithIcon}
            value={formData.password}
            onChange={handleChange}
            required
          />
          <div
            style={styles.iconContainer}
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? (
              <EyeOff size={20} color="#999" />
            ) : (
              <Eye size={20} color="#999" />
            )}
          </div>
        </div>

        <div style={styles.forgotRow}>
          <span style={styles.forgotText} onClick={onForgotPassword}>
            Forgot Password?
          </span>
        </div>

        <button
          type="submit"
          style={{
            ...styles.actionBtn,
            backgroundColor:
              loading || formData.mobileNumber.length < 10
                ? "#ccc"
                : "#2d5a27",
          }}
          disabled={loading || formData.mobileNumber.length < 10}
        >
          {loading ? "Loading..." : "LOG IN"}
        </button>

        {/* OR Divider */}
        <div style={styles.divider}>
          <span style={styles.dividerLine}></span>
          <span style={styles.dividerText}>OR</span>
          <span style={styles.dividerLine}></span>
        </div>

        {/* Google Sign-In Button */}
        <div style={styles.googleButtonContainer}>
          <div 
            id="googleSignInButton" 
            onClick={handleGoogleSignIn}
            style={{ cursor: 'pointer' }}
          ></div>
          {googleLoading && (
            <div style={styles.googleLoading}>Connecting to Google...</div>
          )}
        </div>

        <div style={styles.footerRow}>
          <button type="button" style={styles.linkBtn} onClick={onCreateAccount}>
            Don't have an account?{" "}
            <span style={{ color: "#2d5a27" }}>Create Account</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default Login;

/* ================= STYLES ================= */

const styles: any = {
  container: {
    width: "350px",
    padding: "40px 30px",
    backgroundColor: "#fff",
    borderRadius: "12px",
    boxShadow: "0 15px 35px rgba(0,0,0,0.2)",
    textAlign: "center",
  },
  welcomeText: {
    color: "#2d5a27",
    fontSize: "22px",
    fontWeight: "700",
    marginBottom: "20px",
  },
  errorContainer: {
    backgroundColor: "#ffebee",
    border: "1px solid #ffcdd2",
    borderRadius: "6px",
    padding: "10px",
    marginBottom: "15px",
  },
  errorText: {
    color: "#b71c1c",
    fontSize: "14px",
  },
  form: { display: "flex", flexDirection: "column", gap: "12px" },
  inputWrapper: { position: "relative", display: "flex", alignItems: "center" },
  leftIcon: { position: "absolute", left: "12px" },
  iconContainer: { position: "absolute", right: "12px", cursor: "pointer" },
  inputWithIcon: {
    width: "100%",
    padding: "12px 40px",
    border: "1px solid #ddd",
    borderRadius: "6px",
    backgroundColor: "#f9f9f9",
    outline: "none",
    fontSize: "14px",
  },
  forgotRow: { textAlign: "right" },
  forgotText: { color: "#2d5a27", fontSize: "14px", cursor: "pointer" },
  actionBtn: {
    padding: "12px",
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    fontWeight: "700",
    cursor: "pointer",
    fontSize: "14px",
  },
  divider: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    margin: "10px 0",
  },
  dividerLine: {
    flex: 1,
    height: "1px",
    backgroundColor: "#ddd",
  },
  dividerText: {
    color: "#999",
    fontSize: "14px",
  },
  googleButtonContainer: {
    width: "100%",
    minHeight: "40px",
    display: "flex",
    justifyContent: "center",
    marginBottom: "10px",
  },
  googleLoading: {
    color: "#999",
    fontSize: "14px",
    padding: "10px",
  },
  footerRow: { marginTop: "10px" },
  linkBtn: {
    background: "none",
    border: "none",
    color: "#555",
    fontWeight: "600",
    cursor: "pointer",
    fontSize: "13px",
  },
};