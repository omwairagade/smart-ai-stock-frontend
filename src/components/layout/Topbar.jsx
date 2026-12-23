import { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search, Bell, ChevronDown } from "lucide-react";
import ThemeToggle from "../common/ThemeToggle";
import { useNotifications } from "../../context/NotificationContext";
import { useAuth } from "../../context/AuthContext";
import { getProducts } from "../../services/productService";
import { getSuppliers } from "../../services/supplierService";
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

  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchData, setSearchData] = useState({ products: [], suppliers: [] });
  const searchRef = useRef(null);
  useEffect(function () {
    if (!searchOpen) { return; }
    Promise.all([getProducts(), getSuppliers()]).then(function (results) {
      setSearchData({ products: results[0] || [], suppliers: results[1] || [] });
    });
    function handleSearchOutside(e) {
      var onToggle = e.target.closest && e.target.closest("[data-search-toggle]");
      if (searchRef.current && !searchRef.current.contains(e.target) && !onToggle) {
        setSearchOpen(false);
      }
    }
    function handleSearchKey(e) {
      if (e.key === "Escape") { setSearchOpen(false); }
    }
    document.addEventListener("mousedown", handleSearchOutside);
    document.addEventListener("keydown", handleSearchKey);
    return function () {
      document.removeEventListener("mousedown", handleSearchOutside);
      document.removeEventListener("keydown", handleSearchKey);
    };
  }, [searchOpen]);
  function goTo(path) {
    setSearchOpen(false);
    setQuery("");
    navigate(path);
  }
  var q = query.trim().toLowerCase();
  var pageItems = Object.keys(pathLabels).filter(function (path) {
    return q === "" || pathLabels[path].toLowerCase().indexOf(q) !== -1;
  }).map(function (path) {
    return { key: path, label: pathLabels[path], sub: "Page", path: path };
  });
  var productItems = q === "" ? [] : searchData.products.filter(function (p) {
    return (p.name || "").toLowerCase().indexOf(q) !== -1 || (p.sku || "").toLowerCase().indexOf(q) !== -1;
  }).slice(0, 5).map(function (p) {
    return { key: "p" + p.id, label: p.name, sub: p.sku + " - " + p.category, path: "/inventory" };
  });
  var supplierItems = q === "" ? [] : searchData.suppliers.filter(function (s) {
    return (s.name || "").toLowerCase().indexOf(q) !== -1 || (s.contactPerson || "").toLowerCase().indexOf(q) !== -1;
  }).slice(0, 5).map(function (s) {
    return { key: "s" + s.id, label: s.name, sub: s.contactPerson + " - " + s.category, path: "/suppliers" };
  });
  function renderGroup(title, items) {
    if (items.length === 0) { return null; }
    return (
      <div className="mb-2">
        <p className="px-2 py-1 text-xs font-semibold uppercase text-textMuted">{title}</p>
        {items.map(function (item) {
          return (
            <button key={item.key} onClick={function () { goTo(item.path); }} className="w-full text-left px-2 py-2 rounded-lg hover:bg-surfaceLight">
              <p className="text-sm text-textPrimary truncate">{item.label}</p>
              <p className="text-xs text-textMuted truncate">{item.sub}</p>
            </button>
          );
        })}
      </div>
    );
  }
  var noResults = pageItems.length + productItems.length + supplierItems.length === 0;
  return (
    <header className="sticky top-0 z-20 bg-surface border-b border-border">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4">
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-textMuted">Workspace</span>
          <span className="hidden sm:inline text-textMuted">/</span>
          <span className="text-textPrimary font-semibold truncate">{currentLabel}</span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <button onClick={function () { setSearchOpen(!searchOpen); }} data-search-toggle="true" aria-label="Search" className="text-textSecondary hover:text-textPrimary transition-colors">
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
      {searchOpen && (
        <div ref={searchRef} className="absolute left-0 right-0 top-full px-4 sm:px-6 pt-2">
          <div className="max-w-xl ml-auto bg-surface border border-border rounded-xl shadow-lg overflow-hidden">
            <div className="p-3 border-b border-border">
              <input
                autoFocus
                value={query}
                onChange={function (e) { setQuery(e.target.value); }}
                placeholder="Search pages, products, suppliers"
                className="w-full bg-surfaceLight border border-border rounded-lg px-3 py-2 text-sm text-textPrimary placeholder:text-textMuted outline-none"
              />
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {renderGroup("Pages", pageItems)}
              {renderGroup("Products", productItems)}
              {renderGroup("Suppliers", supplierItems)}
              {noResults && (
                <p className="px-2 py-6 text-center text-sm text-textMuted">No results found</p>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export default Topbar;
