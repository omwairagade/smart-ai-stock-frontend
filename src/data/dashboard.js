export var dashboardStats = [
  { key: "inventory", label: "Total Inventory Value", value: "Rs 6,24,200", change: "12.6% vs last month", trend: "up", color: "primary" },
  { key: "suppliers", label: "Active Suppliers", value: "3", change: "4.2% vs last month", trend: "up", color: "info" },
  { key: "orders", label: "Open Purchase Orders", value: "3", change: "8.1% vs last month", trend: "down", color: "warning" },
  { key: "lowstock", label: "Low Stock Items", value: "3", change: "16.4% vs last month", trend: "down", color: "danger" },
];

export var inventoryValueSummary = {
  total: "Rs 6,24,200",
  changePercent: "12.6%",
  badge: "Healthy",
  series: [
    { date: "Apr 01", value: 2400000 },
    { date: "Apr 08", value: 2550000 },
    { date: "Apr 15", value: 2500000 },
    { date: "Apr 22", value: 2700000 },
    { date: "Apr 30", value: 2843920 },
  ],
};

export var stockDistribution = {
  healthyPercent: 56,
  segments: [
    { name: "Healthy", value: 5, color: "#2DD4BF" },
    { name: "Low stock", value: 3, color: "#F59E0B" },
    { name: "Out of stock", value: 1, color: "#F43F5E" },
  ],
};

export var attentionAlerts = [
  { key: "reorder", color: "danger", title: "4 items at or below reorder point", sub: "Smart Reorder System" },
  { key: "po", color: "warning", title: "1 purchase order needs review", sub: "Purchase Management" },
  { key: "supplier", color: "info", title: "1 supplier marked at-risk", sub: "Supplier Evaluation" },
];

export var aiForecastSummary = {
  confidence: 86,
  confidenceLabel: "High confidence",
  trendText: "Forecast accuracy is trending up",
  lastRefreshed: "Model refreshed 1h ago",
};
