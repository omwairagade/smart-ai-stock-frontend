import { purchaseOrders } from "../data/purchaseOrders";
import { simulateRequest, apiClient, isRealApi } from "./api";
import toast from "react-hot-toast";

function mockGetPurchaseOrders() {
  return simulateRequest(purchaseOrders);
}

function mockCreatePurchaseOrder(newOrder) {
  purchaseOrders.unshift(newOrder);
  return simulateRequest(newOrder, 700);
}

function mockUpdateOrderStatus(id, status) {
  var index = purchaseOrders.findIndex(function (po) { return po.id === id; });
  if (index === -1) {
    return simulateRequest(null);
  }
  purchaseOrders[index] = Object.assign({}, purchaseOrders[index], { status: status });
  return simulateRequest(purchaseOrders[index]);
}

// ---------------------------------------------------------------
// Public API: real backend when isRealApi("orders"), otherwise the mock above
// ---------------------------------------------------------------
function failWith(error) {
  toast.error((error && error.message) || "Something went wrong", { id: "orders-error" });
  return Promise.reject(error);
}

// The backend sends expectedDelivery as null until a date is known.
// The pages print the value directly, so show "TBD" instead of a blank.
function showDelivery(order) {
  if (order && order.expectedDelivery === null) {
    return Object.assign({}, order, { expectedDelivery: "TBD" });
  }
  return order;
}

export function getPurchaseOrders() {
  if (!isRealApi("orders")) {
    return mockGetPurchaseOrders();
  }
  return apiClient
    .get("/api/orders")
    .then(function (res) {
      return res.data.map(showDelivery);
    })
    .catch(failWith);
}

export function createPurchaseOrder(newOrder) {
  if (!isRealApi("orders")) {
    return mockCreatePurchaseOrder(newOrder);
  }
  var body = {
    supplier: newOrder.supplier,
    items: newOrder.items.map(function (it) {
      return { product: it.product, qty: it.qty, unitPrice: it.unitPrice };
    }),
  };
  return apiClient
    .post("/api/orders", body)
    .then(function (res) {
      return showDelivery(res.data);
    })
    .catch(failWith);
}

export function updateOrderStatus(id, status) {
  if (!isRealApi("orders")) {
    return mockUpdateOrderStatus(id, status);
  }
  return apiClient
    .patch("/api/orders/" + id + "/status", { status: status })
    .then(function (res) {
      return showDelivery(res.data);
    })
    .catch(failWith);
}