const paymentSettingsService = require("../services/paymentSettingsService");
const { validatePaymentSettingsPayload } = require("../utils/validators");

exports.getPublicPaymentSettings = async (req, res) => {
  const settings = await paymentSettingsService.getPaymentSettings();
  res.json(settings);
};

exports.getAdminPaymentSettings = async (req, res) => {
  const settings = await paymentSettingsService.getPaymentSettings();
  res.json(settings);
};

exports.updateAdminPaymentSettings = async (req, res) => {
  const payload = validatePaymentSettingsPayload(req.body);
  const settings = await paymentSettingsService.updatePaymentSettings(payload);

  res.json(settings);
};
