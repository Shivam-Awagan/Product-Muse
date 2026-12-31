import React, { useState } from "react";
import "./Register.scss";
import { Link, useNavigate } from "react-router-dom";
import ApiService from "../../services/Api.service";
import { toast } from "react-toastify";
import { motion } from "framer-motion"; // Smooth animations
import { 
  User, Mail, Phone, Building, Lock, ArrowRight, Loader2, Bot 
} from "lucide-react"; // Pro icons

const Register = () => {
  let navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone_number: "",
    company_name: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, email, phone_number, company_name, password } = formData;

    if (!name || !email || !phone_number || !company_name || !password) {
      toast.error("Please fill in all fields.");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    if (!/^[0-9]{10}$/.test(phone_number)) {
      toast.error("Please enter a valid 10-digit phone number.");
      return;
    }

    setLoading(true);

    let { data, error } = await ApiService.register(formData);

    setLoading(false);

    if (error) {
      toast.error(error.response.data.error);
      return;
    }

    if (data) {
      toast.success(data.message);
      navigate("/login");
    }
  };

  return (
    <div className="register-container">
      {/* Animated Background Mesh */}
      <div className="bg-mesh">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
      </div>

      <motion.div 
        className="register-card"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        {/* Header Section */}
        <div className="card-header text-center">
          <div className="brand-logo mb-3">
            <div className="logo-icon">
              <Bot size={28} />
            </div>
          </div>
          <h3 className="fw-bold mb-1">Create Account</h3>
          <p className="text-muted">Join ProductMuse and start creating today</p>
        </div>

        <form>
          {/* Grid Layout for compact view */}
          <div className="form-grid">
            
            {/* Full Name */}
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <div className="input-group-custom">
                <span className="input-icon"><User size={18} /></span>
                <input
                  type="text"
                  name="name"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={handleChange}
                  autoComplete="name"
                />
              </div>
            </div>

            {/* Email */}
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="input-group-custom">
                <span className="input-icon"><Mail size={18} /></span>
                <input
                  type="email"
                  name="email"
                  placeholder="name@company.com"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Phone */}
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <div className="input-group-custom">
                <span className="input-icon"><Phone size={18} /></span>
                <input
                  type="text" // Changed to text to prevent scroll wheels changing numbers
                  name="phone_number"
                  placeholder="9876543210"
                  value={formData.phone_number}
                  onChange={handleChange}
                  autoComplete="tel"
                />
              </div>
            </div>

            {/* Company */}
            <div className="form-group">
              <label className="form-label">Company Name</label>
              <div className="input-group-custom">
                <span className="input-icon"><Building size={18} /></span>
                <input
                  type="text"
                  name="company_name"
                  placeholder="Acme Inc."
                  value={formData.company_name}
                  onChange={handleChange}
                  autoComplete="organization"
                />
              </div>
            </div>
          </div>

          {/* Password (Full Width) */}
          <div className="form-group mb-4">
            <label className="form-label">Password</label>
            <div className="input-group-custom">
              <span className="input-icon"><Lock size={18} /></span>
              <input
                type="password"
                name="password"
                placeholder="Create a strong password"
                value={formData.password}
                onChange={handleChange}
                autoComplete="new-password"
              />
            </div>
          </div>

          <button
            onClick={handleSubmit}
            type="submit"
            className="btn-register w-100"
            disabled={loading}
          >
            {loading ? (
               <>
               <Loader2 className="spinner me-2" size={18} />
               Creating Account...
             </>
            ) : (
              <>
                Get Started <ArrowRight size={18} className="ms-2 arrow-icon" />
              </>
            )}
          </button>

          <div className="text-center mt-4 footer-text">
            <p className="text-muted mb-0">
              Already have an account?{" "}
              <Link
                to="/login"
                className="link-primary fw-semibold"
              >
                Sign in here
              </Link>
            </p>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default Register;