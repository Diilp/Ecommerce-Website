const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true
  },
  name: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  }
}, { _id: false });

const paymentSubmissionSchema = new mongoose.Schema({
  payerName: {
    type: String,
    default: "",
    trim: true
  },
  referenceNumber: {
    type: String,
    default: "",
    trim: true
  },
  paidAt: {
    type: String,
    default: ""
  },
  proofImage: {
    type: String,
    default: ""
  },
  submittedAt: {
    type: Date,
    default: null
  },
  verifiedAt: {
    type: Date,
    default: null
  }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  items: {
    type: [orderItemSchema],
    default: []
  },
  subtotal: {
    type: Number,
    required: true,
    min: 0
  },
  shippingCost: {
    type: Number,
    required: true,
    min: 0
  },
  codCharge: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  total: {
    type: Number,
    required: true,
    min: 0
  },
  paymentMethod: {
    type: String,
    default: "cash_on_delivery"
  },
  paymentDetailsSnapshot: {
    label: {
      type: String,
      default: ""
    },
    bankName: String,
    bankAccountName: String,
    bankAccountNumber: String,
    bankQrImage: String,
    esewaName: String,
    esewaId: String
  },
  shippingAddress: {
    fullName: String,
    phoneNumber: String,
    addressLine1: String,
    addressLine2: String,
    landmark: String,
    city: String,
    district: String,
    province: String,
    country: String,
    postalCode: String
  },
  status: {
    type: String,
    enum: ["pending", "payment_submitted", "paid", "payment_failed", "processing", "shipped", "delivered", "cancelled"],
    default: "pending"
  },
  paymentSubmission: {
    type: paymentSubmissionSchema,
    default: () => ({})
  },
  adminMessage: {
    type: String,
    default: "",
    trim: true
  }
}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);
