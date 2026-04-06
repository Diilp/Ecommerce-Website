const express = require("express");
const router = express.Router();
const {
  getAdminProducts,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
  updateAdminProductStock,
  getAdminOrders,
  updateAdminOrder,
  getAdminPaymentSettings,
  updateAdminPaymentSettings
} = require("../controllers/adminController");
const { protect, requireAdmin } = require("../middleware/auth");

router.use(protect, requireAdmin);

router.route("/products")
  .get(getAdminProducts)
  .post(createAdminProduct);

router.route("/products/:id")
  .put(updateAdminProduct)
  .delete(deleteAdminProduct);

router.patch("/products/:id/stock", updateAdminProductStock);

router.route("/orders")
  .get(getAdminOrders);

router.route("/orders/:id")
  .put(updateAdminOrder);

router.route("/payment-settings")
  .get(getAdminPaymentSettings)
  .put(updateAdminPaymentSettings);

module.exports = router;
