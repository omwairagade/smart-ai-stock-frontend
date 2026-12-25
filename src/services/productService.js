import { products, getStockStatus } from "../data/products";
import { simulateRequest, apiClient, isRealApi } from "./api";
import toast from "react-hot-toast";

function mockGetProducts() {
  return simulateRequest(products);
}

function mockAddProduct(data) {
  var newProduct = Object.assign({}, data, { id: Date.now() });
  products.push(newProduct);
  return simulateRequest(newProduct);
}

function mockUpdateProduct(id, data) {
  var index = products.findIndex(function (p) { return p.id === id; });
  if (index === -1) {
    return simulateRequest(null);
  }
  products[index] = Object.assign({}, products[index], data, { id: id });
  return simulateRequest(products[index]);
}

function mockDeleteProduct(id) {
  var index = products.findIndex(function (p) { return p.id === id; });
  if (index !== -1) {
    products.splice(index, 1);
  }
  return simulateRequest({ success: true });
}

export { getStockStatus };

// ---------------------------------------------------------------
// Public API: real backend when isRealApi("products"), otherwise the mock above
// ---------------------------------------------------------------
function withRestockDate(data) {
  if (data && data.lastRestocked) {
    return data;
  }
  var d = new Date();
  var month = String(d.getMonth() + 1).padStart(2, "0");
  var day = String(d.getDate()).padStart(2, "0");
  var today = d.getFullYear() + "-" + month + "-" + day;
  return Object.assign({}, data, { lastRestocked: today });
}
function failWith(error) {
  toast.error((error && error.message) || "Something went wrong", { id: "products-error" });
  return Promise.reject(error);
}

export function getProducts() {
  if (!isRealApi("products")) {
    return mockGetProducts();
  }
  return apiClient
    .get("/api/products")
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function addProduct(data) {
  if (!isRealApi("products")) {
    return mockAddProduct(data);
  }
  return apiClient
    .post("/api/products", withRestockDate(data))
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function updateProduct(id, data) {
  if (!isRealApi("products")) {
    return mockUpdateProduct(id, data);
  }
  return apiClient
    .put("/api/products/" + id, data)
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}

export function deleteProduct(id) {
  if (!isRealApi("products")) {
    return mockDeleteProduct(id);
  }
  return apiClient
    .delete("/api/products/" + id)
    .then(function (res) {
      return res.data;
    })
    .catch(failWith);
}