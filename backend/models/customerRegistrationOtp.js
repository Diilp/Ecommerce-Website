const mongoose = require("mongoose");

const customerRegistrationOtpSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  codeHash: {
    type: String,
    required: true
  },
  attemptCount: {
    type: Number,
    default: 0
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 0 }
  },
  lastSentAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

module.exports = mongoose.model("CustomerRegistrationOtp", customerRegistrationOtpSchema);
