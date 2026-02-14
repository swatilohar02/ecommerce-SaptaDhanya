import React, { useState } from "react";
import { Eye, EyeOff, Phone, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../../services/auth.service";

type LoginProps = {
  onSuccess?: () => void;
  onCreateAccount?: () => void;
  onForgotPassword?: () => void;
};

const Login = ({ onSuccess, onCreateAccount, onForgotPassword }: LoginProps) => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    mobileNumber: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
  };

  /* ================= SUBMIT ================= */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.mobileNumber.length !== 10) {
      alert("Please enter a valid 10-digit mobile number.");
      return;
    }

    setLoading(true);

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

      /* ================= ADMIN EXTRA DATA ================= */
      if (apiUser.UserTypeID !== 2) {
        localStorage.setItem("roles", JSON.stringify(apiData.roles || []));
        localStorage.setItem(
          "companyInfo",
          JSON.stringify(apiData.userSpecificInfo || {})
        );
      }

      /* ================= NAVIGATION ================= */

      if (apiUser.UserTypeID !== 2) {
        // ADMIN
        navigate("/admin");
      } else {
        // CUSTOMER
        navigate("/");
      }

      onSuccess?.();
    } catch (err: any) {
      const msg =
        err.response?.data?.message || err.message || "Login failed";
      alert(msg);
    } finally {
      setLoading(false);
    }
  };

  /* ================= UI ================= */

  return (
    <div style={styles.container}>
      <h3 style={styles.welcomeText}>Welcome Back</h3>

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
          {loading ? "..." : "LOG IN"}
        </button>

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
  },
  forgotRow: { textAlign: "right" },
  forgotText: { color: "#2d5a27", fontSize: "14px", cursor: "pointer" },
  actionBtn: {
    padding: "12px",
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    fontWeight: "700",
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
