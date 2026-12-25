import { suppliers } from "../data/suppliers";
import { simulateRequest, apiClient, isRealApi } from "./api";
import toast from "react-hot-toast";

function mockGetSuppliers() {
  return simulateRequest(suppliers);
}

function mockGetSupplierById(id) {
  var found = suppliers.find(function (s) { return s.id === id; });
  return simulateRequest(found);
}

function mockAddSupplier(data) {
  var newSupplier = {
    id: Date.now(),
    name: data.name,
    contactPerson: data.contactPerson,
    email: data.email,
    phone: data.phone,
    category: data.category,
    paymentTerms: data.paymentTerms,
    status: data.status,
    reliabilityScore: 0,
    avgDeliveryDays: 0,
    totalOrders: 0,
    onTimeRate: 0,
    productsSupplied: [],
  };
  suppliers.unshift(newSupplier);
  return simulateRequest(newSupplier);
}

function mockUpdateSupplier(id, data) {
  var index = suppliers.findIndex(function (s) { return s.id === id; });
  if (index === -1) {
    return simulateRequest(null);
  }
  suppliers[index] = Object.assign({}, suppliers[index], data);
  return simulateRequest(suppliers[index]);
}

// ---------------------------------------------------------------
// Public API: real backend when isRealApi("suppliers"), otherwise the mock above
// ---------------------------------------------------------------
function failWith(error) {
  toast.error((error && error.message) || "Something went wrong", { id: "suppliers-error" });
  return Promise.reject(error);
}

export function getSuppliers() {
  if (!isRealApi("suppliers")) {
    return mockGetSuppliers();
  }
  return apiClient
    .get("/api/suppliers")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function getSupplierById(id) {
  if (!isRealApi("suppliers")) {
    return mockGetSupplierById(id);
  }
  return apiClient
    .get("/api/suppliers/" + id)
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function addSupplier(data) {
  if (!isRealApi("suppliers")) {
    return mockAddSupplier(data);
  }
  return apiClient
    .post("/api/suppliers", data)
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function updateSupplier(id, data) {
  if (!isRealApi("suppliers")) {
    return mockUpdateSupplier(id, data);
  }
  return apiClient
    .put("/api/suppliers/" + id, data)
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}