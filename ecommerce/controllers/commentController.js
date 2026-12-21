const commentModel = require("../models/commentModel");

function sendCommentError(error, res) {
  if (error.code === "P0001") return res.status(400).json({ message: error.message });
  if (error.code === "P0002") return res.status(404).json({ message: error.message });
  if (error.code === "22P02" || error.code === "22003") {
    return res.status(400).json({ message: "Invalid ID supplied." });
  }
  console.error(error);
  res.status(500).json({ message: "Server error." });
}

module.exports.getComments = (req, res) => {
  const data = { reviewId: req.params.reviewId };
  const callback = (error, results) => {
    if (error) return sendCommentError(error, res);
    res.status(200).json({ comments: results.rows });
  };
  commentModel.selectComments(data, callback);
};

module.exports.createComment = (req, res) => {
  const { reviewId, commentText, parentId } = req.body || {};
  const data = { memberId: req.user.id, reviewId, commentText, parentId };
  const callback = (error, results) => {
    if (error) return sendCommentError(error, res);
    res.status(201).json({ id: results.rows[0].id });
  };
  commentModel.insertComment(data, callback);
};

module.exports.deleteComment = (req, res) => {
  const data = { memberId: req.user.id, commentId: req.params.commentId };
  const callback = error => {
    if (error) return sendCommentError(error, res);
    res.status(200).json({ message: "Comment deleted." });
  };
  commentModel.deleteCommentById(data, callback);
};