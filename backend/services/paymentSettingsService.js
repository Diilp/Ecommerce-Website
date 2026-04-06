const PaymentSettings = require("../models/paymentSettings");
const mockDb = require("../data/mockDb");
const appConfig = require("../config/appConfig");

function normalizePaymentSettings(settings) {
  if (!settings) {
    return {
      bankAccountName: "",
      bankAccountNumber: "",
      bankName: "",
      bankQrImage: "",
      esewaId: "",
      esewaName: "",
      whatsappNumber: ""
    };
  }

  return {
    id: settings.id || settings._id?.toString?.(),
    bankAccountName: settings.bankAccountName || "",
    bankAccountNumber: settings.bankAccountNumber || "",
    bankName: settings.bankName || "",
    bankQrImage: settings.bankQrImage || "",
    esewaId: settings.esewaId || "",
    esewaName: settings.esewaName || "",
    whatsappNumber: settings.whatsappNumber || "",
    createdAt: settings.createdAt,
    updatedAt: settings.updatedAt
  };
}

async function getPaymentSettings() {
  if (appConfig.useMockDb) {
    const settings = mockDb.findOne("paymentSettings", () => true);
    return normalizePaymentSettings(settings);
  }

  const settings = await PaymentSettings.findOne({}).sort({ createdAt: 1 }).lean();
  return normalizePaymentSettings(settings);
}

async function updatePaymentSettings(payload) {
  if (appConfig.useMockDb) {
    const existing = mockDb.findOne("paymentSettings", () => true);

    if (existing) {
      return normalizePaymentSettings(mockDb.update("paymentSettings", existing.id, payload));
    }

    return normalizePaymentSettings(mockDb.insert("paymentSettings", payload));
  }

  const existing = await PaymentSettings.findOne({}).sort({ createdAt: 1 }).lean();

  if (!existing) {
    const created = await PaymentSettings.create(payload);
    return normalizePaymentSettings(created.toObject());
  }

  const updated = await PaymentSettings.findByIdAndUpdate(existing._id, payload, {
    returnDocument: "after",
    runValidators: true
  }).lean();

  return normalizePaymentSettings(updated);
}

module.exports = {
  getPaymentSettings,
  updatePaymentSettings,
  normalizePaymentSettings
};
