const express = require("express");
const router = express.Router();
const commentController = require("../controllers/commentController");
const { verifyToken } = require("../middleware/auth");

router.get("/review/:reviewId", verifyToken, commentController.getComments);
router.post("/", verifyToken, commentController.createComment);
router.delete("/:commentId", verifyToken, commentController.deleteComment);

module.exports = router;