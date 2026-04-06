const mongoose = require("mongoose");

const paymentSettingsSchema = new mongoose.Schema({
  bankAccountName: {
    type: String,
    default: "",
    trim: true
  },
  bankAccountNumber: {
    type: String,
    default: "",
    trim: true
  },
  bankName: {
    type: String,
    default: "",
    trim: true
  },
  bankQrImage: {
    type: String,
    default: ""
  },
  esewaId: {
    type: String,
    default: "",
    trim: true
  },
  esewaName: {
    type: String,
    default: "",
    trim: true
  },
  whatsappNumber: {
    type: String,
    default: "",
    trim: true
  }
}, { timestamps: true });

module.exports = mongoose.model("PaymentSettings", paymentSettingsSchema);
