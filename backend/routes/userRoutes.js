const express = require("express");
const router = express.Router();
const {
  requestCustomerRegistrationOtp,
  requestAdminOtp,
  registerUser,
  registerAdmin,
  loginUser,
  getCurrentUser
} = require("../controllers/userController");
const { protect } = require("../middleware/auth");

router.post("/register/customer/request-otp", requestCustomerRegistrationOtp);
router.post("/register", registerUser);
router.post("/register/admin/request-otp", requestAdminOtp);
router.post("/register/admin/verify-otp", registerAdmin);
router.post("/login", loginUser);
router.get("/profile/me", protect, getCurrentUser);

module.exports = router;
