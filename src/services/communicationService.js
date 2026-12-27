import { communicationLogs } from "../data/communicationLogs";
import { simulateRequest, apiClient, isRealApi } from "./api";
import toast from "react-hot-toast";

function failWith(error) {
  toast.error((error && error.message) || "Something went wrong", { id: "communications-error" });
  return Promise.reject(error);
}

export function getCommunicationLogs() {
  if (!isRealApi("communications")) {
    return simulateRequest(communicationLogs);
  }
  return apiClient
    .get("/api/communications")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function logCommunication(data) {
  if (!isRealApi("communications")) {
    return simulateRequest(data, 600);
  }
  // The backend fills in id, supplierName, date, loggedBy and status itself.
  var body = {
    supplierId: data.supplierId,
    poId: data.poId,
    type: data.type,
    subject: data.subject,
    notes: data.notes,
    followUpRequired: data.followUpRequired,
    followUpDate: data.followUpDate,
  };
  return apiClient
    .post("/api/communications", body)
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}