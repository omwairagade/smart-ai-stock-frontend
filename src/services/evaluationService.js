import { supplierEvaluations } from "../data/evaluations";
import { simulateRequest, apiClient, isRealApi } from "./api";
import toast from "react-hot-toast";

function mockGetSupplierEvaluations() {
  return simulateRequest(supplierEvaluations);
}

// ---------------------------------------------------------------
// Public API: real backend when the evaluations service is switched on, otherwise the mock above
// ---------------------------------------------------------------
function failWith(error) {
  toast.error((error && error.message) || "Something went wrong", { id: "evaluation-error" });
  return Promise.reject(error);
}

export function getSupplierEvaluations() {
  if (!isRealApi("evaluations")) {
    return mockGetSupplierEvaluations();
  }
  return apiClient
    .get("/api/evaluations")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}