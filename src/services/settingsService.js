import { profileData, businessData, notificationPrefs } from "../data/settings";
import { simulateRequest, apiClient, isRealApi } from "./api";
import toast from "react-hot-toast";

var PROFILE_KEY = "stocksync_profile";
var BUSINESS_KEY = "stocksync_business";
var PREFS_KEY = "stocksync_notification_prefs";
var CREDENTIALS_KEY = "stocksync_credentials";

function failWith(error) {
  toast.error((error && error.message) || "Something went wrong", { id: "settings-error" });
  return Promise.reject(error);
}

function readStorage(key) {
  try {
    var saved = localStorage.getItem(key);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    return null;
  }
  return null;
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    // storage unavailable, changes last until reload only
  }
}

function makeInitials(name) {
  var parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(function (p) {
      return p.length > 0;
    });
  if (parts.length === 0) return profileData.initials;
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

function buildProfile() {
  var saved = readStorage(PROFILE_KEY);
  var profile = Object.assign({}, profileData, saved || {});
  var credentials = readStorage(CREDENTIALS_KEY);
  if (credentials && credentials.email) {
    profile.email = credentials.email;
  }
  profile.initials = makeInitials(profile.name);
  return profile;
}

function buildBusiness() {
  var saved = readStorage(BUSINESS_KEY);
  return Object.assign({}, businessData, saved || {});
}

function buildPrefs() {
  var saved = readStorage(PREFS_KEY);
  return notificationPrefs.map(function (pref) {
    var match = null;
    if (Array.isArray(saved)) {
      for (var i = 0; i < saved.length; i++) {
        if (saved[i] && saved[i].id === pref.id) {
          match = saved[i];
          break;
        }
      }
    }
    if (match && typeof match.enabled === "boolean") {
      return Object.assign({}, pref, { enabled: match.enabled });
    }
    return Object.assign({}, pref);
  });
}

export function getProfile() {
  if (!isRealApi("settings")) {
    return simulateRequest(buildProfile());
  }
  return apiClient
    .get("/api/settings/profile")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function getBusiness() {
  if (!isRealApi("settings")) {
    return simulateRequest(buildBusiness());
  }
  return apiClient
    .get("/api/settings/business")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function getNotificationPrefs() {
  if (!isRealApi("settings")) {
    return simulateRequest(buildPrefs());
  }
  return apiClient
    .get("/api/settings/notification-preferences")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function updateProfile(data) {
  if (!isRealApi("settings")) {
    var toSave = Object.assign({}, data, { initials: makeInitials(data.name) });
    writeStorage(PROFILE_KEY, toSave);
    return simulateRequest(toSave, 600);
  }
  // The server ignores role, email and initials. Email changes go through auth.
  var body = { name: data.name, phone: data.phone };
  return apiClient
    .put("/api/settings/profile", body)
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function updateBusiness(data) {
  if (!isRealApi("settings")) {
    writeStorage(BUSINESS_KEY, data);
    return simulateRequest(data, 600);
  }
  return apiClient
    .put("/api/settings/business", data)
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function updateNotificationPrefs(data) {
  if (!isRealApi("settings")) {
    writeStorage(PREFS_KEY, data);
    return simulateRequest(data, 400);
  }
  var body = data.map(function (p) {
    return { id: p.id, enabled: p.enabled };
  });
  return apiClient
    .put("/api/settings/notification-preferences", body)
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function updatePassword(data) {
  return simulateRequest({ success: true }, 600);
}