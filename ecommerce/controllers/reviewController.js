const reviewModel = require("../models/reviewModel");

function sendReviewError(error, res) {
  if (error.code === "P0001") {
    return res.status(400).json({ success: false, message: error.message });
  }
  if (error.code === "P0002") {
    return res.status(404).json({ success: false, message: error.message });
  }
  if (error.code === "22P02" || error.code === "22003") {
    return res.status(400).json({ success: false, message: "Invalid number supplied." });
  }
  console.error(error);
  return res.status(500).json({ success: false, message: "Server error." });
}

module.exports.getReviews = (req, res) => {
  const data = { memberId: req.user.id };
  const callback = (error, results) => {
    if (error) return sendReviewError(error, res);
    res.status(200).json({ success: true, reviews: results.rows });
  };
  reviewModel.selectReviews(data, callback);
};

module.exports.createReview = (req, res) => {
  const { productId, rating, reviewText } = req.body || {};
  const data = { memberId: req.user.id, productId, rating, reviewText };
  const callback = (error, results) => {
    if (error) return sendReviewError(error, res);
    res.status(201).json({ success: true, id: results.rows[0].id });
  };
  reviewModel.insertReview(data, callback);
};

module.exports.updateReview = (req, res) => {
  const { rating, reviewText } = req.body || {};
  const data = { memberId: req.user.id, reviewId: req.params.reviewId, rating, reviewText };
  const callback = (error, results) => {
    if (error) return sendReviewError(error, res);
    res.status(200).json({ success: true, id: results.rows[0].id });
  };
  reviewModel.updateReviewById(data, callback);
};

module.exports.deleteReview = (req, res) => {
  const data = { memberId: req.user.id, reviewId: req.params.reviewId };
  const callback = (error, results) => {
    if (error) return sendReviewError(error, res);
    res.status(200).json({ success: true, id: results.rows[0].id });
  };
  reviewModel.deleteReviewById(data, callback);
};