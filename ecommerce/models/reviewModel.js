const { query } = require("../config/database");

module.exports.selectReviews = (data, callback) => {
  const SQLSTATEMENT = "SELECT * FROM public.get_reviews($1)";
  query(SQLSTATEMENT, [data.memberId]).then(results => callback(null, results), callback);
};

module.exports.insertReview = (data, callback) => {
  const SQLSTATEMENT = "SELECT public.create_review($1, $2, $3, $4) AS id";
  const VALUES = [data.memberId, data.productId, data.rating, data.reviewText];
  query(SQLSTATEMENT, VALUES).then(results => callback(null, results), callback);
};

module.exports.updateReviewById = (data, callback) => {
  const SQLSTATEMENT = "SELECT public.update_review($1, $2, $3, $4) AS id";
  const VALUES = [data.memberId, data.reviewId, data.rating, data.reviewText];
  query(SQLSTATEMENT, VALUES).then(results => callback(null, results), callback);
};

module.exports.deleteReviewById = (data, callback) => {
  const SQLSTATEMENT = "SELECT public.delete_review($1, $2) AS id";
  const VALUES = [data.memberId, data.reviewId];
  query(SQLSTATEMENT, VALUES).then(results => callback(null, results), callback);
};