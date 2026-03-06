import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, User, Phone, Mail, Lock } from "lucide-react";
// import logo from "../../images/logo.png";
import { signupUser, checkMobileExists } from '../../services/auth.service';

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
  });
  
  const [loading, setLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [mobileExists, setMobileExists] = useState(false);
  const [checkingMobile, setCheckingMobile] = useState(false);
  const [mobileError, setMobileError] = useState('');

  // Check mobile number existence
  useEffect(() => {
    const checkMobileNumber = async () => {
      if (formData.MobileNumber.length === 10) {
        setCheckingMobile(true);
        setMobileError('');
        
        try {
          const response = await checkMobileExists(formData.MobileNumber);
          
          // Check if the API returns data with actual user data (non-empty array)
          const exists = 
            response.data?.success === 1 && 
            response.data?.data && 
            Array.isArray(response.data.data) && 
            response.data.data.length > 0;
          
          setMobileExists(exists);
          
          if (exists) {
            setMobileError("This phone number is already registered. Please use a different number.");
          }
        } catch (error) {
          // Error means number doesn't exist or API error - either way, don't show error
          setMobileExists(false);
          setMobileError('');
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

  const isEmailValid = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  
  const isPasswordStrong = (pw: string) => /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{6,}$/.test(pw);
  
  const isWeakPattern = (pw: string) => pw && (/^\d+$/.test(pw) || /^[a-zA-Z]+$/.test(pw));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.FullName.trim().length < 3) return alert("Enter valid full name.");
    if (formData.MobileNumber.length !== 10) return alert("Mobile must be 10 digits.");
    
    if (mobileExists) {
      return alert("This phone number is already registered.\n\nPlease use a different number.");
    }
    
    if (!isEmailValid(formData.EmailID)) return alert("Invalid email address.");
    if (!isPasswordStrong(formData.Password)) return alert("Password must be at least 6 characters and include letters, numbers, and symbols.");
    if (formData.Password !== formData.confirmPassword) return alert("Passwords do not match!");
    
    setLoading(true);
    try {
      await signupUser({
        UserTypeID: 2, 
        FullName: formData.FullName,
        MobileNumber: formData.MobileNumber,
        EmailID: formData.EmailID,
        Password: formData.Password,
        IsDeleted: 0,
      });
      alert("Account Created Successfully!");
      if (onLoginClick) onLoginClick();
    } catch (error: any) {
      alert("Signup Failed: " + (error.response?.data?.message || "Registration error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* <img src={logo} alt="Logo" style={styles.logo} /> */}
      <h3 style={styles.welcomeText}>Create Account</h3>
      
      <form style={styles.form} onSubmit={handleSignup}>
        <div style={styles.inputWrapper}>
          <User size={18} color="#999" style={styles.leftIcon} />
          <input 
            type="text" 
            name="FullName" 
            placeholder="Full Name" 
            style={styles.input} 
            value={formData.FullName} 
            onChange={handleChange} 
            required 
          />
        </div>

        <div style={styles.inputWrapper}>
          <Phone size={18} color="#999" style={styles.leftIcon} />
          <input 
            type="tel" 
            name="MobileNumber" 
            placeholder="Mobile Number" 
            style={{
              ...styles.input,
              borderColor: mobileError ? '#ff4d4d' : (formData.MobileNumber.length === 10 && !mobileExists && !mobileError ? '#2d5a27' : '#ddd') as any,
              marginBottom: mobileError ? '4px' : '0'
            }}
            value={formData.MobileNumber} 
            onChange={handleChange} 
            required 
          />
          {checkingMobile && formData.MobileNumber.length === 10 && (
            <div style={{...styles.alertBox, backgroundColor: "#666", right: "12px", left: "auto"}}>
              Checking...
            </div>
          )}
        </div>
        
        {mobileError && (
          <div style={styles.errorText}>
            {mobileError}
          </div>
        )}

        <div style={styles.inputWrapper}>
          <Mail size={18} color="#999" style={styles.leftIcon} />
          <input 
            type="email" 
            name="EmailID" 
            placeholder="Email Address" 
            style={styles.input} 
            value={formData.EmailID} 
            onChange={handleChange} 
            required 
          />
        </div>
        
        <div style={styles.inputWrapper}>
          <Lock size={18} color="#999" style={styles.leftIcon} />
          <input 
            type={showPassword ? "text" : "password"} 
            name="Password" 
            placeholder="Password" 
            style={styles.input} 
            value={formData.Password} 
            onChange={handleChange} 
            onFocus={() => setIsFocused(true)} 
            onBlur={() => setIsFocused(false)} 
            required 
          />
          <div style={styles.iconContainer} onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? <EyeOff size={18} color="#999" /> : <Eye size={18} color="#999" />}
          </div>
          {isFocused && isWeakPattern(formData.Password) && (
            <div style={styles.alertBox}>Add symbols & numbers!</div>
          )}
          {isFocused && isPasswordStrong(formData.Password) && (
            <div style={{...styles.alertBox, backgroundColor: "#2d5a27"}}>Strong Password! ✅</div>
          )}
        </div>

        <div style={styles.inputWrapper}>
          <Lock size={18} color="#999" style={styles.leftIcon} />
          <input 
            type={showConfirmPassword ? "text" : "password"} 
            name="confirmPassword" 
            placeholder="Confirm Password" 
            style={{
              ...styles.input, 
              border: (formData.confirmPassword && formData.Password !== formData.confirmPassword) ? '1.5px solid #ff4d4d' : '1px solid #ddd'
            } as any} 
            value={formData.confirmPassword} 
            onChange={handleChange} 
            required 
          />
          <div style={styles.iconContainer} onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
            {showConfirmPassword ? <EyeOff size={18} color="#999" /> : <Eye size={18} color="#999" />}
          </div>
        </div>
        
        <button 
          type="submit" 
          style={{
            ...styles.actionBtn, 
            backgroundColor: (loading || mobileExists || checkingMobile) ? '#ccc' : "#2d5a27"
          } as any} 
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
    textAlign: 'center' as const,
    boxSizing: 'border-box' as const,
  },
  logo: {
    width: '110px',
    marginBottom: '10px'
  },
  welcomeText: {
    color: "#2d5a27",
    fontSize: '22px',
    fontWeight: '700' as const,
    margin: '0 0 15px 0'
  },
  form: {
    display: 'flex' as const,
    flexDirection: 'column' as const,
    gap: '12px'
  },
  inputWrapper: {
    position: 'relative' as const,
    display: 'flex' as const,
    alignItems: 'center' as const,
    width: '100%',
  },
  leftIcon: {
    position: 'absolute' as const,
    left: '12px',
    pointerEvents: 'none' as const,
  },
  iconContainer: {
    position: 'absolute' as const,
    right: '12px',
    cursor: 'pointer' as const,
    display: 'flex' as const,
    alignItems: 'center' as const,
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
    boxSizing: 'border-box' as const,
  },
  errorText: {
    color: '#ff4d4d',
    fontSize: '13px',
    textAlign: 'left' as const,
    marginTop: '-8px',
    marginBottom: '4px',
    lineHeight: '1.4',
  },
  actionBtn: {
    padding: '10px',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer' as const,
    fontWeight: '700' as const,
    fontSize: '14px',
    marginTop: '2px'
  },
  footerRow: {
    marginTop: '10px'
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    color: '#555',
    fontWeight: '600' as const,
    cursor: 'pointer' as const,
    fontSize: '14px'
  },
  alertBox: {
    position: 'absolute' as const,
    bottom: '100%',
    left: '0',
    marginBottom: '5px',
    padding: '4px 8px',
    backgroundColor: '#ff4d4d',
    color: '#fff',
    fontSize: '10px',
    borderRadius: '4px',
    zIndex: 10,
  }
};

export default Signup;