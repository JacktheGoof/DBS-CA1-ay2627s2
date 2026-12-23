require("dotenv").config();
const express = require("express");
const path = require("path");

const authRoutes = require("./routes/auth");
const productRoutes = require("./routes/products");
const reviewRoutes = require("./routes/reviewRoutes");
const commentRoutes = require("./routes/commentRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/product", productRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/admin", adminRoutes);


// Serve HTML pages
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "auth", "login", "index.html"));
});
app.get("/auth/login", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "auth", "login", "index.html"));
});
app.get("/auth/register", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "auth", "register", "index.html"));
});
app.get("/product/retrieve", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "product", "retrieve", "index.html"));
});
app.get([
  "/review/create",
  "/review/retrieve/all",
  "/review/update",
  "/review/delete"
], (req, res) => {
  res.sendFile(path.join(__dirname, "public", "review", "index.html"));
});
app.get("/admin/dashboard/salesOrderSummary", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin", "dashboard", "salesOrderSummary", "index.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});