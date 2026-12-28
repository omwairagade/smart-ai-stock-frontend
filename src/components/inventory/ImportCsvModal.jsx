import { useState } from "react";
import { X, Upload, Download } from "lucide-react";
import toast from "react-hot-toast";
import { addProduct } from "../../services/productService";

var MAX_ROWS = 100;
var FIELDS = ["name", "sku", "category", "unit", "currentStock", "reorderPoint", "costPrice", "unitPrice", "supplier", "lastRestocked"];
var REQUIRED = FIELDS.slice(0, 9);
var INT_FIELDS = ["currentStock", "reorderPoint"];
var PRICE_FIELDS = ["costPrice", "unitPrice"];

function norm(s) {
  return String(s).toLowerCase().replace(/[^a-z]/g, "");
}

function today() {
  var d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function findIn(list, value) {
  var v = String(value).trim().toLowerCase();
  for (var i = 0; i < list.length; i++) {
    if (String(list[i]).toLowerCase() === v) return list[i];
  }
  return null;
}

function csvCell(v) {
  var s = String(v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function parseCsv(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  var rows = [];
  var row = [];
  var cell = "";
  var inQuotes = false;
  for (var i = 0; i < text.length; i++) {
    var ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      rows.push(row);
      row = [];
    } else {
      cell += ch;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter(function (r) {
    return r.some(function (c) { return String(c).trim() !== ""; });
  });
}

function checkRow(raw, ctx) {
  var errors = [];
  var p = {};
  FIELDS.forEach(function (f) {
    p[f] = String(raw[f] === undefined ? "" : raw[f]).trim();
  });
  REQUIRED.forEach(function (f) {
    if (p[f] === "") errors.push(f + " is empty");
  });
  if (p.name.length > 200) errors.push("name is too long");
  if (p.sku.length > 50) errors.push("sku is too long");
  if (p.unit.length > 50) errors.push("unit is too long");
  if (p.sku !== "") {
    var key = p.sku.toLowerCase();
    if (ctx.existing[key]) errors.push("SKU already in inventory");
    else if (ctx.seen[key]) errors.push("SKU repeated in this file");
    ctx.seen[key] = true;
  }
  if (p.category !== "") {
    var cat = findIn(ctx.categories, p.category);
    if (cat === null) errors.push("unknown category");
    else p.category = cat;
  }
  if (p.supplier !== "") {
    var sup = findIn(ctx.suppliers, p.supplier);
    if (sup === null) errors.push("unknown supplier");
    else p.supplier = sup;
  }
  INT_FIELDS.forEach(function (f) {
    if (p[f] === "") return;
    var n = Number(p[f]);
    if (!Number.isInteger(n) || n < 0) errors.push(f + " must be a whole number, 0 or more");
    else p[f] = n;
  });
  PRICE_FIELDS.forEach(function (f) {
    if (p[f] === "") return;
    var n = Number(p[f]);
    if (isNaN(n) || n < 0) errors.push(f + " must be a number, 0 or more");
    else p[f] = n;
  });
  if (p.lastRestocked === "") {
    delete p.lastRestocked;
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(p.lastRestocked)) {
    errors.push("lastRestocked must look like 2025-01-31");
  }
  return { errors: errors, product: p };
}

function buildPreview(text, ctx) {
  var table = parseCsv(text);
  if (table.length < 2) return { error: "The file has no data rows." };
  var map = {};
  table[0].forEach(function (h, i) {
    FIELDS.forEach(function (f) {
      if (norm(h) === norm(f)) map[f] = i;
    });
  });
  var missing = REQUIRED.filter(function (f) { return map[f] === undefined; });
  if (missing.length > 0) return { error: "Missing column(s): " + missing.join(", ") + ". Please use the template." };
  if (table.length - 1 > MAX_ROWS) return { error: "Too many rows. The limit is " + MAX_ROWS + " per file." };
  var rows = [];
  for (var i = 1; i < table.length; i++) {
    var raw = {};
    FIELDS.forEach(function (f) {
      if (map[f] !== undefined) raw[f] = table[i][map[f]];
    });
    var res = checkRow(raw, ctx);
    rows.push({ row: i, product: res.product, errors: res.errors });
  }
  return { rows: rows };
}

export default function ImportCsvModal({ existingProducts, categories, suppliers, onClose, onImported }) {
  const [rows, setRows] = useState(null);
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  var valid = rows ? rows.filter(function (r) { return r.errors.length === 0; }) : [];
  var bad = rows ? rows.length - valid.length : 0;

  function close() {
    if (!busy) onClose();
  }

  function downloadTemplate() {
    var example = [
      "Sample Product", "SAMPLE-001", categories[0] || "Plumbing", "pcs", "50", "20", "100", "130",
      suppliers[0] || "Your Supplier Name", today(),
    ];
    var text = FIELDS.join(",") + "\r\n" + example.map(csvCell).join(",") + "\r\n";
    var url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "products-template.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function handleFile(e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    setFileName(file.name);
    e.target.value = "";
    if (file.size > 500000) {
      setRows(null);
      setFileError("The file is too big (limit 500 KB).");
      return;
    }
    file.text().then(function (text) {
      var existing = {};
      (existingProducts || []).forEach(function (p) {
        existing[String(p.sku).toLowerCase()] = true;
      });
      var result = buildPreview(text, { existing: existing, seen: {}, categories: categories || [], suppliers: suppliers || [] });
      if (result.error) {
        setRows(null);
        setFileError(result.error);
      } else {
        setFileError("");
        setRows(result.rows);
      }
    }).catch(function () {
      setRows(null);
      setFileError("Could not read that file.");
    });
  }

  function runImport() {
    if (valid.length === 0 || busy) return;
    setBusy(true);
    setProgress(0);
    var added = [];
    var failed = 0;
    var chain = Promise.resolve();
    valid.forEach(function (r, idx) {
      chain = chain.then(function () {
        return addProduct(r.product)
          .then(function (p) { added.push(p); })
          .catch(function () { failed++; })
          .then(function () { setProgress(idx + 1); });
      });
    });
    chain.then(function () {
      if (added.length > 0) onImported(added);
      if (added.length > 0) toast.success("Imported " + added.length + (added.length === 1 ? " product" : " products"));
      if (failed > 0) toast.error(failed + (failed === 1 ? " product was" : " products were") + " rejected by the server");
      setBusy(false);
      onClose();
    });
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={close}>
      <div
        className="bg-surface border border-border rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-surface border-b border-border p-5 flex justify-between items-center">
          <h2 className="font-semibold text-textPrimary">Import products from CSV</h2>
          <button onClick={close} className="p-1.5 hover:bg-surfaceLight rounded-lg">
            <X className="w-4 h-4 text-textMuted" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-textMuted">
            Columns: {FIELDS.join(", ")}. The last column (lastRestocked) is optional. Category and supplier must match existing ones. Up to {MAX_ROWS} rows per file.
          </p>

          <div className="flex flex-wrap gap-3 items-center">
            <button
              type="button"
              onClick={downloadTemplate}
              className="bg-surfaceLight text-textPrimary text-sm font-semibold px-3 py-2 rounded-lg hover:bg-border flex items-center gap-2"
            >
              <Download className="w-4 h-4" /> Download template
            </button>
            <label className="bg-primary text-white text-sm font-semibold px-3 py-2 rounded-lg hover:opacity-90 flex items-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4" /> Choose CSV file
              <input type="file" accept=".csv,text/csv" onChange={handleFile} disabled={busy} className="hidden" />
            </label>
            {fileName && <span className="text-xs text-textMuted">{fileName}</span>}
          </div>

          {(!suppliers || suppliers.length === 0) && (
            <p className="text-xs text-danger">The supplier list has not loaded, so every row would be rejected. Close this window and try again.</p>
          )}

          {fileError && <p className="text-sm text-danger">{fileError}</p>}

          {rows && (
            <div>
              <p className="text-sm text-textPrimary mb-2">
                {valid.length} ready to import, {bad} with problems
              </p>
              <div className="border border-border rounded-lg max-h-72 overflow-auto">
                <table className="w-full text-xs">
                  <thead className="bg-surfaceLight text-textMuted">
                    <tr>
                      <th className="text-left px-3 py-2">Row</th>
                      <th className="text-left px-3 py-2">Name</th>
                      <th className="text-left px-3 py-2">SKU</th>
                      <th className="text-left px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.row} className="border-t border-border">
                        <td className="px-3 py-2 text-textMuted">{r.row}</td>
                        <td className="px-3 py-2 text-textPrimary">{r.product.name}</td>
                        <td className="px-3 py-2 text-textPrimary">{r.product.sku}</td>
                        <td className={"px-3 py-2 " + (r.errors.length === 0 ? "text-success" : "text-danger")}>
                          {r.errors.length === 0 ? "OK" : r.errors.join("; ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={runImport}
              disabled={valid.length === 0 || busy}
              className="flex-1 bg-primary text-white text-sm font-semibold py-2.5 rounded-lg hover:opacity-90 disabled:opacity-50"
            >
              {busy ? "Importing " + progress + " of " + valid.length + "..." : "Import " + valid.length + (valid.length === 1 ? " product" : " products")}
            </button>
            <button
              type="button"
              onClick={close}
              disabled={busy}
              className="flex-1 bg-surfaceLight text-textPrimary text-sm font-semibold py-2.5 rounded-lg hover:bg-border disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}