const { query } = require("../config/database");

module.exports.selectComments = (data, callback) => {
  const SQLSTATEMENT = "SELECT * FROM public.get_comments($1)";
  query(SQLSTATEMENT, [data.reviewId]).then(results => callback(null, results), callback);
};

module.exports.insertComment = (data, callback) => {
  const SQLSTATEMENT = "SELECT public.create_comment($1, $2, $3, $4) AS id";
  const VALUES = [data.memberId, data.reviewId, data.commentText, data.parentId];
  query(SQLSTATEMENT, VALUES).then(results => callback(null, results), callback);
};

module.exports.deleteCommentById = (data, callback) => {
  const SQLSTATEMENT = "CALL public.delete_comment($1, $2)";
  const VALUES = [data.memberId, data.commentId];
  query(SQLSTATEMENT, VALUES).then(results => callback(null, results), callback);
};