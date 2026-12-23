import { simulateRequest, simulateError, apiClient, isRealApi, setToken, clearToken } from "./api";

var STORAGE_KEY = "stocksync_credentials";

var mockUser = {
  id: "u1",
  name: "Om Wairagade",
  email: "tejas@enterprises.com",
  role: "Admin",
  workspace: "Tejas Enterprises",
};

var mockCredentials = {
  email: "tejas@enterprises.com",
  password: "admin123",
};

function loadSavedCredentials() {
  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      var parsed = JSON.parse(saved);
      if (parsed && parsed.email && parsed.password) {
        return parsed;
      }
    }
  } catch (e) {
    return null;
  }
  return null;
}

function saveCredentials() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mockCredentials));
  } catch (e) {
    // storage unavailable, changes last until reload only
  }
}

var savedCredentials = loadSavedCredentials();
if (savedCredentials) {
  mockCredentials.email = savedCredentials.email;
  mockCredentials.password = savedCredentials.password;
  mockUser.email = savedCredentials.email;
}

function getSessionUser() {
  var user = Object.assign({}, mockUser);
  try {
    var saved = localStorage.getItem("stocksync_profile");
    if (saved) {
      var parsed = JSON.parse(saved);
      if (parsed && parsed.name) {
        user.name = parsed.name;
      }
    }
  } catch (e) {
    // storage unavailable, fall back to default name
  }
  return user;
}
function mockLogin(email, password) {
  if (email === mockCredentials.email && password === mockCredentials.password) {
    var response = {
      user: getSessionUser(),
      token: "mock-token-" + Date.now(),
    };
    return simulateRequest(response, 700);
  }
  return simulateError({ message: "Invalid email or password" }, 700);
}

function mockLogout() {
  return simulateRequest({ success: true }, 200);
}

function mockChangePassword(currentPassword, newPassword) {
  if (currentPassword !== mockCredentials.password) {
    return simulateError({ message: "Current password is incorrect" }, 600);
  }
  mockCredentials.password = newPassword;
  saveCredentials();
  return simulateRequest({ success: true }, 600);
}

function mockUpdateEmail(newEmail) {
  mockCredentials.email = newEmail;
  mockUser.email = newEmail;
  saveCredentials();
  return simulateRequest({ success: true }, 400);
}

// ---------------------------------------------------------------
// Public API: real backend when isRealApi("auth"), otherwise the mock above
// ---------------------------------------------------------------
export function login(email, password) {
  if (!isRealApi("auth")) {
    return mockLogin(email, password);
  }
  return apiClient
    .post("/api/auth/login", { email: email, password: password })
    .then(function (res) {
      setToken(res.data.token);
      return res.data;
    });
}

export function logout() {
  if (!isRealApi("auth")) {
    return mockLogout();
  }
  return apiClient
    .post("/api/auth/logout")
    .catch(function () {
      // sign out locally even if the server call fails
    })
    .then(function () {
      clearToken();
      return { success: true };
    });
}

export function changePassword(currentPassword, newPassword) {
  if (!isRealApi("auth")) {
    return mockChangePassword(currentPassword, newPassword);
  }
  return apiClient
    .post("/api/auth/change-password", {
      currentPassword: currentPassword,
      newPassword: newPassword,
    })
    .then(function (res) {
      return res.data;
    });
}

export function updateEmail(newEmail) {
  if (!isRealApi("auth")) {
    return mockUpdateEmail(newEmail);
  }
  return apiClient.put("/api/auth/email", { email: newEmail }).then(function (res) {
    return res.data;
  });
}