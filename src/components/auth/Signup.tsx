import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, User, Phone, Mail, Lock, MapPin } from "lucide-react";
// import logo from "../../images/logo.png";
import { signupUser, getPincodes, checkMobileExists } from '../../services/auth.service';

type SignupProps = {
  onSuccess?: () => void;
  onLoginClick?: () => void;
};

const Signup = ({ onSuccess, onLoginClick }: SignupProps) => {
  const [formData, setFormData] = useState({
    FullName: '',
    MobileNumber: '',
    EmailID: '',
    Password: '',
    confirmPassword: '',
    // PincodeID: ''  // Commented out pincode field
  });
  
  // const [pincodes, setPincodes] = useState([]); // Commented out pincodes state
  const [loading, setLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [mobileExists, setMobileExists] = useState(false);
  const [checkingMobile, setCheckingMobile] = useState(false);
  const [mobileError, setMobileError] = useState('');

  // Commented out useEffect for fetching pincodes
  // useEffect(() => {
  //   const fetchPincodes = async () => {
  //     try {
  //       const response = await getPincodes();
  //       setPincodes(response.data.data || []);
  //     } catch (error) {
  //       console.error("Error fetching pincodes:", error);
  //     }
  //   };
  //   fetchPincodes();
  // }, []);

  // Check mobile number existence
  useEffect(() => {
    const checkMobileNumber = async () => {
      if (formData.MobileNumber.length === 10) {
        setCheckingMobile(true);
        setMobileError('');
        try {
          const response = await checkMobileExists(formData.MobileNumber);
          // Check if the API returns data with success=1 and has user data
          const exists = response.data?.success === 1 && response.data?.data !== null && response.data?.data !== undefined;
          setMobileExists(exists);
          
          if (exists) {
            setMobileError("This phone number is already registered. Please use a different number.");
          }
        } catch (error: any) {
          // If error is 404 or user not found, number doesn't exist (this is fine)
          if (error.response?.status === 404 || error.response?.data?.message?.toLowerCase().includes('not found')) {
            setMobileExists(false);
            setMobileError('');
          } else {
            // Other errors - show generic message
            setMobileExists(false);
            setMobileError('Error checking mobile number. Please try again.');
          }
        } finally {
          setCheckingMobile(false);
        }
      } else {
        setMobileExists(false);
        setMobileError('');
      }
    };

    const timeoutId = setTimeout(() => {
      checkMobileNumber();
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [formData.MobileNumber]);

  const isEmailValid = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  
  const isPasswordStrong = (pw) => /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{6,}$/.test(pw);
  
  const isWeakPattern = (pw) => pw && (/^\d+$/.test(pw) || /^[a-zA-Z]+$/.test(pw));

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "MobileNumber") {
      const onlyNums = value.replace(/[^0-9]/g, ''); 
      if (onlyNums.length <= 10) setFormData(prev => ({ ...prev, [name]: onlyNums }));
    } else if (name === "FullName") {
      setFormData(prev => ({ ...prev, [name]: value.replace(/[0-9]/g, '') }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    
    if (formData.FullName.trim().length < 3) return alert("Enter valid full name.");
    if (formData.MobileNumber.length !== 10) return alert("Mobile must be 10 digits.");
    
    // Check if mobile number already exists
    if (mobileExists) {
      return alert("This phone number is already registered.\n\nPlease use a different number.");
    }
    
    if (!isEmailValid(formData.EmailID)) return alert("Invalid email address.");
    if (!isPasswordStrong(formData.Password)) return alert("Password must be at least 6 characters and include letters, numbers, and symbols.");
    if (formData.Password !== formData.confirmPassword) return alert("Passwords do not match!");
    
    // Commented out pincode validation
    // const selectedPincode = pincodes.find(p => p.Pincode.toString() === formData.PincodeID.toString());
    
    // if (!selectedPincode) {
    //   return alert("Please select a valid Pincode from the list.");
    // }

    setLoading(true);
    try {
      await signupUser({
        UserTypeID: 2, 
        FullName: formData.FullName,
        MobileNumber: formData.MobileNumber,
        EmailID: formData.EmailID,
        Password: formData.Password,
        IsDeleted: 0,
        // PincodeID: selectedPincode.PincodeID  // Commented out PincodeID from API call
      });
      alert("Account Created Successfully!");
      if (onLoginClick) onLoginClick();
    } catch (error) {
      alert("Signup Failed: " + (error.response?.data?.message || "Registration error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container as React.CSSProperties}>
      {/* <img src={logo} alt="Logo" style={styles.logo} /> */}
      <h3 style={styles.welcomeText}>Create Account</h3>
      
      <form style={styles.form as React.CSSProperties} onSubmit={handleSignup}>
        <div style={styles.inputWrapper as React.CSSProperties}>
          <User size={18} color="#999" style={styles.leftIcon as React.CSSProperties} />
          <input 
            type="text" 
            name="FullName" 
            placeholder="Full Name" 
            style={styles.input as React.CSSProperties} 
            value={formData.FullName} 
            onChange={handleChange} 
            required 
          />
        </div>

        <div style={styles.inputWrapper as React.CSSProperties}>
          <Phone size={18} color="#999" style={styles.leftIcon as React.CSSProperties} />
          <input 
            type="tel" 
            name="MobileNumber" 
            placeholder="Mobile Number" 
            style={{
              ...styles.input as React.CSSProperties,
              borderColor: mobileError ? '#ff4d4d' : (formData.MobileNumber.length === 10 && !mobileExists && !mobileError ? '#2d5a27' : '#ddd'),
              marginBottom: mobileError ? '4px' : '0'
            }}
            value={formData.MobileNumber} 
            onChange={handleChange} 
            required 
          />
          {checkingMobile && formData.MobileNumber.length === 10 && (
            <div style={{...styles.alertBox as React.CSSProperties, backgroundColor: "#666", right: "12px", left: "auto"}}>
              Checking...
            </div>
          )}
        </div>
        
        {/* Mobile Error Message - Simple red text without border */}
        {mobileError && (
          <div style={styles.errorText as React.CSSProperties}>
            {mobileError}
          </div>
        )}

        <div style={styles.inputWrapper as React.CSSProperties}>
          <Mail size={18} color="#999" style={styles.leftIcon as React.CSSProperties} />
          <input 
            type="email" 
            name="EmailID" 
            placeholder="Email Address" 
            style={styles.input as React.CSSProperties} 
            value={formData.EmailID} 
            onChange={handleChange} 
            required 
          />
        </div>
        
        {/* Password Field */}
        <div style={styles.inputWrapper as React.CSSProperties}>
          <Lock size={18} color="#999" style={styles.leftIcon as React.CSSProperties} />
          <input 
            type={showPassword ? "text" : "password"} 
            name="Password" 
            placeholder="Password" 
            style={styles.input as React.CSSProperties} 
            value={formData.Password} 
            onChange={handleChange} 
            onFocus={() => setIsFocused(true)} 
            onBlur={() => setIsFocused(false)} 
            required 
          />
          <div style={styles.iconContainer as React.CSSProperties} onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? <EyeOff size={18} color="#999" /> : <Eye size={18} color="#999" />}
          </div>
          {isFocused && isWeakPattern(formData.Password) && (
            <div style={styles.alertBox as React.CSSProperties}>Add symbols & numbers!</div>
          )}
          {isFocused && isPasswordStrong(formData.Password) && (
            <div style={{...styles.alertBox as React.CSSProperties, backgroundColor: "#2d5a27"}}>Strong Password! ✅</div>
          )}
        </div>

        {/* Confirm Password Field */}
        <div style={styles.inputWrapper as React.CSSProperties}>
          <Lock size={18} color="#999" style={styles.leftIcon as React.CSSProperties} />
          <input 
            type={showConfirmPassword ? "text" : "password"} 
            name="confirmPassword" 
            placeholder="Confirm Password" 
            style={{...styles.input as React.CSSProperties, border: (formData.confirmPassword && formData.Password !== formData.confirmPassword) ? '1.5px solid #ff4d4d' : '1px solid #ddd'}} 
            value={formData.confirmPassword} 
            onChange={handleChange} 
            required 
          />
          <div style={styles.iconContainer as React.CSSProperties} onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
            {showConfirmPassword ? <EyeOff size={18} color="#999" /> : <Eye size={18} color="#999" />}
          </div>
        </div>

        {/* Pincode Field - Commented Out as per manager's instruction */}
        {/* <div style={styles.inputWrapper as React.CSSProperties}>
          <MapPin size={18} color="#999" style={styles.leftIcon as React.CSSProperties} />
          <input 
            list="pincode-list"
            type="text" 
            name="PincodeID" 
            placeholder="Select Pincode" 
            style={styles.input as React.CSSProperties} 
            value={formData.PincodeID} 
            onChange={handleChange} 
            autoComplete="off"
            required 
          />
        </div>
        <datalist id="pincode-list">
          {pincodes.map((p) => (
            <option key={p.PincodeID} value={p.Pincode} />
          ))}
        </datalist> */}
        
        <button 
          type="submit" 
          style={{...styles.actionBtn, backgroundColor: (loading || mobileExists || checkingMobile) ? '#ccc' : "#2d5a27"}} 
          disabled={loading || mobileExists || checkingMobile}
        >
          {loading ? "Creating Account..." : "SIGN UP"}
        </button>

        <div style={styles.footerRow}>
          <button type="button" style={styles.linkBtn} onClick={onLoginClick}>
            Already have an account? <span style={{color: "#2d5a27"}}>Login</span>
          </button>
        </div>
      </form>
    </div>
  );
};

const styles = {
  container: { 
    width: '350px', 
    padding: '40px 30px', 
    backgroundColor: '#ffffff', 
    borderRadius: '12px', 
    boxShadow: '0 15px 35px rgba(0,0,0,0.2)', 
    textAlign: 'center', 
    boxSizing: 'border-box' 
  },
  logo: { width: '110px', marginBottom: '10px' }, 
  welcomeText: { color: "#2d5a27", fontSize: '22px', fontWeight: '700', margin: '0 0 15px 0' }, 
  form: { display: 'flex', flexDirection: 'column', gap: '12px' }, 
  inputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    width: '100%',
  },
  leftIcon: {
    position: 'absolute',
    left: '12px',
    pointerEvents: 'none',
  },
  iconContainer: {
    position: 'absolute',
    right: '12px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    zIndex: 2,
  },
  input: { 
    width: '100%', 
    padding: '12px', 
    paddingLeft: '40px',
    paddingRight: '40px',
    border: '1px solid #ddd', 
    borderRadius: '6px', 
    fontSize: '14px', 
    outline: 'none', 
    backgroundColor: '#f9f9f9', 
    boxSizing: 'border-box' 
  },
  errorText: {
    color: '#ff4d4d',
    fontSize: '13px',
    textAlign: 'left',
    marginTop: '-8px',
    marginBottom: '4px',
    lineHeight: '1.4',
  },
  actionBtn: { 
    padding: '10px', 
    color: '#fff', 
    border: 'none', 
    borderRadius: '6px', 
    cursor: 'pointer', 
    fontWeight: '700', 
    fontSize: '14px', 
    marginTop: '2px' 
  },
  footerRow: { marginTop: '10px' },
  linkBtn: { 
    background: 'none', 
    border: 'none', 
    color: '#555', 
    fontWeight: '600', 
    cursor: 'pointer', 
    fontSize: '14px' 
  },
  alertBox: { 
    position: 'absolute', 
    bottom: '100%', 
    left: '0', 
    marginBottom: '5px', 
    padding: '4px 8px', 
    backgroundColor: '#ff4d4d', 
    color: '#fff', 
    fontSize: '10px', 
    borderRadius: '4px', 
    zIndex: 10 
  }
};

export default Signup;