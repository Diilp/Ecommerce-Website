const express = require("express");
const router = express.Router();
const { getPublicPaymentSettings } = require("../controllers/paymentSettingsController");

router.get("/", getPublicPaymentSettings);

module.exports = router;
