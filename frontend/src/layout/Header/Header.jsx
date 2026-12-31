import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bot, LogOut } from "lucide-react"; // Removed Bell, User
import "./Header.scss";
import { toast } from "react-toastify";

const Header = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    // ✅ IMPORTANT: Auth cleanup
    localStorage.removeItem("token");
    localStorage.removeItem("user_id");
    localStorage.removeItem("active_chat_id"); // Clean start for next login

    toast.success("Logged out successfully");
    navigate("/login");
  };

  return (
    <header className="app-header">
      <div className="header-container">
        {/* LEFT: Logo */}
        <Link to="/default" className="brand-logo">
          <div className="logo-icon">
            <Bot size={24} color="#fff" />
          </div>
          <span className="brand-name">ProductMuse</span>
        </Link>

        {/* RIGHT: Actions (Only Logout) */}
        <div className="header-actions">
          <div className="user-menu">
            <button className="btn-logout" onClick={handleLogout}>
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;