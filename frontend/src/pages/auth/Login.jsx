import React, { useState } from "react";
import "./Login.scss";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import ApiService from "../../services/Api.service";
import { motion } from "framer-motion"; // Smooth animations
import { Mail, Lock, ArrowRight, Loader2, Bot } from "lucide-react"; // Pro icons

const Login = () => {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  let navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const { email, password } = formData;

    if (!email || !password) {
      toast.error("Please fill in all fields.");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    let { data, error } = await ApiService.login(formData);

    setLoading(false);

    if (error) {
      toast.error(error.response.data.message);
      return;
    }

    if (data) {
      toast.success(data.message);

      // ✅ REQUIRED & IMPORTANT
      // Each user gets a UNIQUE id → chat isolation works
      if (data.user && data.user.id) {
        localStorage.setItem("user_id", String(data.user.id));
      }

      // ✅ optional but safe (if backend sends token)
      if (data.token) {
        localStorage.setItem("token", data.token);
      }

      // 🔥 VERY IMPORTANT FIX
      // Login ke time purana active chat hata do
      // taaki new user ko purani chat na dikhe
      localStorage.removeItem("active_chat_id");

      navigate("/default");
    }
  };

  return (
    <div className="login-container">
      {/* Animated Background Mesh */}
      <div className="bg-mesh">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
      </div>

      <motion.div 
        className="login-card"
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
          <h3 className="fw-bold mb-1">Welcome back</h3>
          <p className="text-muted">Enter your details to access your Muses</p>
        </div>

        {/* Form Section */}
        <form>
          <div className="form-group mb-3">
            <label className="form-label">Email</label>
            <div className="input-group-custom">
              <span className="input-icon">
                <Mail size={18} />
              </span>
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

          <div className="form-group mb-4">
            <label className="form-label">Password</label>
            <div className="input-group-custom">
              <span className="input-icon">
                <Lock size={18} />
              </span>
              <input
                type="password"
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                autoComplete="current-password"
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn-login w-100"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="spinner me-2" size={18} />
                Signing in...
              </>
            ) : (
              <>
                Sign In <ArrowRight size={18} className="ms-2 arrow-icon" />
              </>
            )}
          </button>

          <div className="text-center mt-4 footer-text">
            <p className="text-muted mb-0">
              Don't have an account?{" "}
              <Link to="/register" className="link-primary fw-semibold">
                Sign up for free
              </Link>
            </p>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default Login;