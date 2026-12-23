const adminModel = require("../models/adminModel");

module.exports.getSalesSummary = (req, res) => {
  const data = {
    startDate: req.query.startDate || null,
    endDate: req.query.endDate || null,
    category: req.query.category || null,
    gender: req.query.gender || null,
    status: req.query.status || null,
    sortBy: req.query.sortBy || "order_date"
  };

  const callback = (error, results) => {
    if (error) {
      if (error.code === "22023") {
        return res.status(400).json({ message: error.message });
      }
      if (error.code === "22007" || error.code === "22008") {
        return res.status(400).json({ message: "Enter valid start and end dates." });
      }
      console.error(error);
      return res.status(500).json({ message: "Server error." });
    }
    res.status(200).json(results.rows[0].summary);
  };

  adminModel.selectSalesSummary(data, callback);
};