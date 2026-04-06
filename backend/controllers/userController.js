const userService = require("../services/userService");
const {
  validateAdminOtpRequestPayload,
  validateAdminOtpVerificationPayload,
  validateCustomerRegistrationOtpRequestPayload,
  validateCustomerRegistrationPayload,
  validateLoginPayload,
  validateRegistrationPayload
} = require("../utils/validators");

exports.requestCustomerRegistrationOtp = async (req, res) => {
  const payload = validateCustomerRegistrationOtpRequestPayload(req.body);
  const result = await userService.requestCustomerRegistrationOtp(payload);

  res.status(200).json(result);
};

exports.registerUser = async (req, res) => {
  const payload = validateCustomerRegistrationPayload(req.body);
  const result = await userService.registerUser(payload);

  res.status(201).json(result);
};

exports.requestAdminOtp = async (req, res) => {
  const payload = validateAdminOtpRequestPayload(req.body);
  const result = await userService.requestAdminOtp(payload);

  res.status(200).json(result);
};

exports.registerAdmin = async (req, res) => {
  const payload = validateAdminOtpVerificationPayload(req.body);
  const result = await userService.registerAdmin(payload);

  res.status(201).json(result);
};

exports.loginUser = async (req, res) => {
  const payload = validateLoginPayload(req.body);
  const result = await userService.loginUser(payload);

  res.json(result);
};

exports.getCurrentUser = async (req, res) => {
  const user = await userService.getPublicUserById(req.user.id);
  res.json(user);
};
