import { reorderSuggestions } from "../data/reorderSuggestions";
import { simulateRequest, apiClient, isRealApi } from "./api";
import toast from "react-hot-toast";

function mockGetReorderSuggestions() {
  return simulateRequest(reorderSuggestions);
}

function mockApproveReorderSuggestion(id) {
  var index = reorderSuggestions.findIndex(function (s) { return s.id === id; });
  if (index !== -1) {
    reorderSuggestions[index] = Object.assign({}, reorderSuggestions[index], { status: "approved" });
  }
  return simulateRequest(reorderSuggestions[index], 600);
}

// ---------------------------------------------------------------
// Public API: real backend when the reorder service is switched on, otherwise the mock above
// ---------------------------------------------------------------
function failWith(error) {
  toast.error((error && error.message) || "Something went wrong", { id: "reorder-error" });
  return Promise.reject(error);
}

export function getReorderSuggestions() {
  if (!isRealApi("reorder")) {
    return mockGetReorderSuggestions();
  }
  return apiClient
    .get("/api/reorder-suggestions")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function approveReorderSuggestion(id) {
  if (!isRealApi("reorder")) {
    return mockApproveReorderSuggestion(id);
  }
  return apiClient
    .post("/api/reorder-suggestions/" + id + "/approve")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}