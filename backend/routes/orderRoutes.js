const express = require("express");
const router = express.Router();
const {
  getOrders,
  getMyOrders,
  getOrderById,
  requestOrderOtp,
  createOrder,
  updateOrderStatus
} = require("../controllers/orderController");
const { protect, requireAdmin } = require("../middleware/auth");

router.use(protect);

router.route("/")
  .get(getOrders)
  .post(createOrder);

router.post("/request-otp", requestOrderOtp);
router.get("/my", getMyOrders);
router.get("/:id", getOrderById);
router.patch("/:id/status", requireAdmin, updateOrderStatus);

module.exports = router;
