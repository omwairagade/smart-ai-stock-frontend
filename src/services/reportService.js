import { reportsList } from "../data/reports";
import { simulateRequest, apiClient, isRealApi } from "./api";
import toast from "react-hot-toast";

function failWith(error) {
  toast.error((error && error.message) || "Something went wrong", { id: "reports-error" });
  return Promise.reject(error);
}

export function getReports() {
  if (!isRealApi("reports")) {
    return simulateRequest(reportsList);
  }
  return apiClient
    .get("/api/reports")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function generateReport(data) {
  if (!isRealApi("reports")) {
    var newReport = {
      id: Date.now(),
      name: data.name,
      category: data.category,
      generatedDate: new Date().toISOString().slice(0, 10),
      type: data.type,
      size: "\u2014",
    };
    return simulateRequest(newReport, 900);
  }
  // The backend fills in id, generatedDate and size itself.
  var body = { name: data.name, category: data.category, type: data.type };
  return apiClient
    .post("/api/reports", body)
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}