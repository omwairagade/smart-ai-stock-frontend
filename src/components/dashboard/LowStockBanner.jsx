import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { getProducts, getStockStatus } from "../../services/productService";

function label(p) {
  var name = p.name || p.productName || p.sku;
  var stock = p.currentStock === 0 ? "out of stock" : p.currentStock + " left";
  return name + " (" + stock + ", reorder at " + p.reorderPoint + ")";
}

export default function LowStockBanner() {
  const [items, setItems] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    var active = true;
    getProducts()
      .then((data) => {
        if (!active) return;
        var low = (data || []).filter(function (p) { return getStockStatus(p) !== "healthy"; });
        low.sort(function (a, b) { return a.currentStock - b.currentStock; });
        setItems(low);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  if (items.length === 0) return null;
  var shown = items.slice(0, 4);
  var extra = items.length - shown.length;
  var title = items.length === 1 ? "1 product needs restocking" : items.length + " products need restocking";
  var detail = shown.map(label).join(", ") + (extra > 0 ? " and " + extra + " more" : "");

  return (
    <div className="bg-surface border border-border rounded-xl p-4 mb-4 flex flex-col md:flex-row md:items-center gap-3">
      <div className="flex items-start gap-3 flex-1">
        <AlertTriangle className="text-danger flex-shrink-0 mt-0.5" size={20} />
        <div>
          <p className="text-sm font-semibold text-textPrimary">{title}</p>
          <p className="text-xs text-textMuted">{detail}</p>
        </div>
      </div>
      <button
        onClick={function () { navigate("/reorder"); }}
        className="bg-primary text-white font-semibold text-sm px-4 py-2 rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap"
      >
        Open Smart Reorder
      </button>
    </div>
  );
}