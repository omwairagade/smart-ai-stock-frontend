import { simulateRequest, apiClient, isRealApi } from "./api";
import toast from "react-hot-toast";
import { products, getStockStatus } from "../data/products";
import { suppliers } from "../data/suppliers";
import { purchaseOrders } from "../data/purchaseOrders";
import {
  dashboardStats,
  inventoryValueSummary,
  stockDistribution,
  attentionAlerts,
  aiForecastSummary,
} from "../data/dashboard";

function failWith(error) {
  toast.error((error && error.message) || "Something went wrong", { id: "dashboard-error" });
  return Promise.reject(error);
}

function fetchDashboard(path) {
  return apiClient
    .get("/api/dashboard/" + path)
    .then(function (response) {
      return response.data;
    })
    .catch(failWith);
}

function formatRs(n) {
  return "Rs " + Number(n).toLocaleString("en-IN");
}

function plural(n, one, many) {
  return n + " " + (n === 1 ? one : many);
}

function computeMetrics() {
  var healthy = 0;
  var low = 0;
  var out = 0;
  var totalValue = 0;
  products.forEach(function (p) {
    var status = getStockStatus(p);
    if (status === "out") out++;
    else if (status === "low") low++;
    else healthy++;
    totalValue += p.currentStock * p.costPrice;
  });
  var total = products.length;
  return {
    healthy: healthy,
    low: low,
    out: out,
    totalValue: totalValue,
    healthyPercent: total === 0 ? 0 : Math.round((healthy / total) * 100),
    activeSuppliers: suppliers.filter(function (s) { return s.status === "active"; }).length,
    atRiskSuppliers: suppliers.filter(function (s) { return s.status === "at-risk"; }).length,
    openOrders: purchaseOrders.filter(function (po) {
      return po.status !== "delivered" && po.status !== "cancelled";
    }).length,
    pendingOrders: purchaseOrders.filter(function (po) { return po.status === "pending"; }).length,
  };
}

export function getDashboardStats() {
  if (isRealApi("dashboard")) {
    return fetchDashboard("stats");
  }
  var m = computeMetrics();
  var values = {
    inventory: formatRs(m.totalValue),
    suppliers: String(m.activeSuppliers),
    orders: String(m.openOrders),
    lowstock: String(m.low),
  };
  return simulateRequest(
    dashboardStats.map(function (s) {
      return Object.assign({}, s, { value: values[s.key] });
    })
  );
}

export function getInventoryValueSummary() {
  if (isRealApi("dashboard")) {
    return fetchDashboard("inventory-value");
  }
  var m = computeMetrics();
  var base = inventoryValueSummary.series;
  var last = base[base.length - 1].value;
  return simulateRequest(
    Object.assign({}, inventoryValueSummary, {
      total: formatRs(m.totalValue),
      series: base.map(function (point) {
        return { date: point.date, value: Math.round((m.totalValue * point.value) / last) };
      }),
    })
  );
}

export function getStockDistribution() {
  if (isRealApi("dashboard")) {
    return fetchDashboard("stock-distribution");
  }
  var m = computeMetrics();
  var counts = [m.healthy, m.low, m.out];
  return simulateRequest({
    healthyPercent: m.healthyPercent,
    segments: stockDistribution.segments.map(function (seg, i) {
      return Object.assign({}, seg, { value: counts[i] });
    }),
  });
}

export function getAttentionAlerts() {
  if (isRealApi("dashboard")) {
    return fetchDashboard("alerts");
  }
  var m = computeMetrics();
  var below = m.low + m.out;
  var titles = {
    reorder: below === 0 ? "No items below reorder point" : plural(below, "item", "items") + " at or below reorder point",
    po: m.pendingOrders === 0 ? "No purchase orders need review" : plural(m.pendingOrders, "purchase order", "purchase orders") + (m.pendingOrders === 1 ? " needs review" : " need review"),
    supplier: m.atRiskSuppliers === 0 ? "No suppliers marked at-risk" : plural(m.atRiskSuppliers, "supplier", "suppliers") + " marked at-risk",
  };
  var subs = {
    reorder: "Smart Reorder System",
    po: "Purchase Management",
    supplier: "Supplier Evaluation",
  };
  return simulateRequest(
    attentionAlerts.map(function (a) {
      return Object.assign({}, a, { title: titles[a.key], sub: subs[a.key] });
    })
  );
}

export function getAIForecastSummary() {
  if (isRealApi("dashboard")) {
    return fetchDashboard("ai-forecast");
  }
  return simulateRequest(aiForecastSummary);
}