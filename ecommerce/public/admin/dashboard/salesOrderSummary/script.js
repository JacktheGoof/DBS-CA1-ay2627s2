// Basic instructions are provided to guide students.
// Students are required to implement any additional code deem necessary
// for their app to work.
const filterIds = {
  startDate: "startDate",
  endDate: "endDate",
  category: "productCategory",
  gender: "genderFilter",
  status: "statusFilter",
  sortBy: "sortBy"
};

const columns = [
  ["orderId", "Order ID"], ["orderDate", "Order Date"],
  ["customerName", "Customer Name"], ["gender", "Gender"],
  ["productName", "Product Name"], ["category", "Category"],
  ["quantity", "Qty"], ["unitPrice", "Unit Price"],
  ["totalAmount", "Total Amount"], ["status", "Status"]
];

let currentRows = [];
let latestRequest = 0;

document.addEventListener("DOMContentLoaded", () => {
  if (!localStorage.getItem("token") || Number(localStorage.getItem("role")) !== 1) {
    window.location.href = "/auth/login";
    return;
  }
  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "Admin";
  loadSummary();
});

function showSummaryMessage(text, type = "info") {
  const message = document.getElementById("message");
  message.textContent = text;
  message.className = text ? `message ${type}` : "message hidden";
}

function money(value) {
  return `S$${Number(value).toFixed(2)}`;
}

function renderSummary(rows, stats) {
  const body = document.getElementById("summaryTableBody");
  body.replaceChildren();

  for (const row of rows) {
    const tr = document.createElement("tr");
    for (const [key] of columns) {
      const cell = document.createElement("td");
      if (key === "unitPrice" || key === "totalAmount") {
        cell.textContent = money(row[key]);
        cell.className = "amount-cell";
      } else if (key === "orderDate") {
        cell.textContent = row[key].replace("T", " ");
      } else {
        cell.textContent = row[key] ?? "";
      }
      tr.append(cell);
    }
    body.append(tr);
  }

  document.getElementById("resultCount").textContent = `${rows.length} results`;
  document.getElementById("statTotalOrders").textContent = stats.totalOrders;
  document.getElementById("statTotalCustomers").textContent = stats.totalCustomers;
  document.getElementById("statTotalRevenue").textContent = money(stats.totalRevenue);
  document.getElementById("statAvgOrder").textContent = money(stats.avgOrderValue);
  document.getElementById("exportButton").disabled = rows.length === 0;
}

async function loadSummary() {
  const requestId = ++latestRequest;
  const params = new URLSearchParams();

  for (const [key, id] of Object.entries(filterIds)) {
    const value = document.getElementById(id).value;
    if (value) params.set(key, value);
  }

  currentRows = [];
  renderSummary([], { totalOrders: 0, totalCustomers: 0, totalRevenue: 0, avgOrderValue: 0 });
  showSummaryMessage("Loading sales summary…");

  try {
    const response = await fetch(`/api/admin/sales-order-summary?${params}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
    });
    const data = await response.json();
    if (requestId !== latestRequest) return;
    if (!response.ok) throw new Error(data.message || "Could not load sales summary.");

    currentRows = data.rows;
    renderSummary(data.rows, data.stats);
    showSummaryMessage(data.rows.length ? "" : "No orders match those filters.");
  } catch (error) {
    if (requestId === latestRequest) showSummaryMessage(error.message, "error");
  }
}

function resetFilters() {
  for (const [key, id] of Object.entries(filterIds)) {
    document.getElementById(id).value = key === "sortBy" ? "order_date" : "";
  }
  loadSummary();
}

function csvCell(value) {
  let text = String(value ?? "");
  if (typeof value === "string" && /^[=+@-]/.test(text.trimStart())) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

function exportCSV() {
  if (currentRows.length === 0) return;

  const lines = [columns.map(([, label]) => csvCell(label)).join(",")];
  for (const row of currentRows) {
    lines.push(columns.map(([key]) => csvCell(row[key])).join(","));
  }

  const file = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "sales-order-summary.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}