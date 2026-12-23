const { query } = require("../config/database");

module.exports.selectSalesSummary = (data, callback) => {
  const SQLSTATEMENT = "SELECT public.get_sale_order_summary($1, $2, $3, $4, $5, $6) AS summary";
  const VALUES = [
    data.startDate, data.endDate, data.category,
    data.gender, data.status, data.sortBy
  ];
  query(SQLSTATEMENT, VALUES).then(results => callback(null, results), callback);
};