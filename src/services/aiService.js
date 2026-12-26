import { forecastSummary, aiInsights, productForecasts } from "../data/forecasts";
import { simulateRequest, apiClient, isRealApi } from "./api";
import toast from "react-hot-toast";

function mockGetForecastSummary() {
  return simulateRequest(forecastSummary);
}

function mockGetAiInsights() {
  return simulateRequest(aiInsights);
}

function mockGetProductForecasts() {
  return simulateRequest(productForecasts);
}

function mockRefreshForecast() {
  return simulateRequest({ lastRun: "Just now" }, 1200);
}

// ---------------------------------------------------------------
// Public API: real backend when the forecasts service is switched on, otherwise the mock above
// ---------------------------------------------------------------
function failWith(error) {
  toast.error((error && error.message) || "Something went wrong", { id: "forecast-error" });
  return Promise.reject(error);
}

export function getForecastSummary() {
  if (!isRealApi("forecasts")) {
    return mockGetForecastSummary();
  }
  return apiClient
    .get("/api/forecasts/summary")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function getAiInsights() {
  if (!isRealApi("forecasts")) {
    return mockGetAiInsights();
  }
  return apiClient
    .get("/api/forecasts/insights")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function getProductForecasts() {
  if (!isRealApi("forecasts")) {
    return mockGetProductForecasts();
  }
  return apiClient
    .get("/api/forecasts")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function refreshForecast() {
  if (!isRealApi("forecasts")) {
    return mockRefreshForecast();
  }
  return apiClient
    .post("/api/forecasts/refresh")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}