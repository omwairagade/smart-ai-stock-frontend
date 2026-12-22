import { profileData, businessData, notificationPrefs } from "../data/settings";
import { simulateRequest } from "./api";

var PROFILE_KEY = "stocksync_profile";
var BUSINESS_KEY = "stocksync_business";
var PREFS_KEY = "stocksync_notification_prefs";
var CREDENTIALS_KEY = "stocksync_credentials";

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
  return simulateRequest(buildProfile());
}

export function getBusiness() {
  return simulateRequest(buildBusiness());
}

export function getNotificationPrefs() {
  return simulateRequest(buildPrefs());
}

export function updateProfile(data) {
  var toSave = Object.assign({}, data, { initials: makeInitials(data.name) });
  writeStorage(PROFILE_KEY, toSave);
  return simulateRequest(toSave, 600);
}

export function updateBusiness(data) {
  writeStorage(BUSINESS_KEY, data);
  return simulateRequest(data, 600);
}

export function updateNotificationPrefs(data) {
  writeStorage(PREFS_KEY, data);
  return simulateRequest(data, 400);
}

export function updatePassword(data) {
  return simulateRequest({ success: true }, 600);
}
