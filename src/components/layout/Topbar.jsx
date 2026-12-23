import { useState, useRef, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Search, Bell, ChevronDown } from "lucide-react";
import ThemeToggle from "../common/ThemeToggle";
import { useNotifications } from "../../context/NotificationContext";
import { useAuth } from "../../context/AuthContext";
import NotificationDropdown from "../notifications/NotificationDropdown";
import ProfileDropdown from "./ProfileDropdown";

var pathLabels = {
  "/": "Overview",
  "/suppliers": "Suppliers",
  "/inventory": "Inventory",
  "/purchases": "Purchase Orders",
  "/forecasting": "AI Forecasting",
  "/notifications": "Notifications",
  "/settings": "Settings",
  "/communication-log": "Communication Log",
  "/evaluation": "Evaluation",
  "/reorder": "Smart Reorder",
  "/reports": "Reports",
};

function Topbar() {
  const location = useLocation();
  const { unreadCount } = useNotifications();
  const { user } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  var currentLabel = pathLabels[location.pathname] || "Overview";
  var userName = user && user.name ? user.name : "Guest";
  var userRole = user && user.role ? user.role : "Admin";
  var userInitials = userName.split(" ").filter(function (part) { return part; }).slice(0, 2).map(function (part) { return part.charAt(0).toUpperCase(); }).join("") || "U";

  useEffect(function () {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return function () {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <header className="sticky top-0 z-20 bg-surface border-b border-border">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4">
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-textMuted">Workspace</span>
          <span className="hidden sm:inline text-textMuted">/</span>
          <span className="text-textPrimary font-semibold truncate">{currentLabel}</span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <button className="text-textSecondary hover:text-textPrimary transition-colors">
            <Search size={20} />
          </button>

          <div className="relative" ref={notifRef}>
            <button
              onClick={function () { setNotifOpen(!notifOpen); }}
              className="relative text-textSecondary hover:text-textPrimary transition-colors"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-danger border-2 border-surface"></span>
              )}
            </button>
            {notifOpen && (
              <NotificationDropdown onClose={function () { setNotifOpen(false); }} />
            )}
          </div>

          <ThemeToggle />

          <div className="relative" ref={profileRef}>
            <button
              onClick={function () { setProfileOpen(!profileOpen); }}
              className="flex items-center gap-2 pl-3 border-l border-border"
            >
              <div className="w-9 h-9 rounded-full bg-warning/20 text-warning flex items-center justify-center text-sm font-bold">
                {userInitials}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-semibold text-textPrimary leading-tight truncate max-w-[140px]">{userName}</p>
                <p className="text-xs text-textMuted leading-tight">{userRole}</p>
              </div>
              <ChevronDown size={16} className="hidden sm:block text-textMuted" />
            </button>
            {profileOpen && (
              <ProfileDropdown onClose={function () { setProfileOpen(false); }} />
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default Topbar;
