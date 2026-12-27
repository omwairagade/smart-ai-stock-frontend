import { initialNotifications } from "../data/notifications";
import { simulateRequest, apiClient, isRealApi } from "./api";
import toast from "react-hot-toast";

function failWith(error) {
  toast.error((error && error.message) || "Something went wrong", { id: "notifications-error" });
  return Promise.reject(error);
}

export function getNotifications() {
  if (!isRealApi("notifications")) {
    return simulateRequest(initialNotifications);
  }
  return apiClient
    .get("/api/notifications")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function markNotificationRead(id) {
  if (!isRealApi("notifications")) {
    return simulateRequest({ id: id, read: true }, 100);
  }
  return apiClient
    .patch("/api/notifications/" + id + "/read")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function markAllNotificationsRead() {
  if (!isRealApi("notifications")) {
    return simulateRequest({ success: true }, 100);
  }
  return apiClient
    .post("/api/notifications/read-all")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}