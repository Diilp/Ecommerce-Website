const Order = require("../models/order");
const OrderOtp = require("../models/orderOtp");
const mockDb = require("../data/mockDb");
const appConfig = require("../config/appConfig");
const productService = require("./productService");
const paymentSettingsService = require("./paymentSettingsService");
const { createHttpError } = require("../utils/httpError");
const { normalizeOrder } = require("../utils/normalize");
const { sendOrderOtpEmail } = require("./mailService");
const crypto = require("crypto");

const DELIVERY_CHARGE = 20;
const CASH_ON_DELIVERY_CHARGE = 20;

function isAdmin(user) {
  return user?.role === "admin";
}

function canAccessOrder(order, user) {
  const ownerId = order.userId
    || order.user?._id?.toString?.()
    || order.user?.id
    || order.user?.toString?.();

  return isAdmin(user) || ownerId === user.id;
}

function hashOtpCode(code) {
  return crypto.createHash("sha256").update(code).digest("hex");
}

function generateOtpCode() {
  return crypto.randomInt(100000, 1000000).toString();
}

function calculateShipping() {
  return DELIVERY_CHARGE;
}

function calculateCodCharge(paymentMethod) {
  return paymentMethod === "cash_on_delivery" ? CASH_ON_DELIVERY_CHARGE : 0;
}

function isOnlinePayment(paymentMethod) {
  return paymentMethod === "bank_transfer" || paymentMethod === "esewa";
}

function hasBankTransferDetails(settings) {
  return Boolean(settings.bankName && settings.bankAccountName && settings.bankAccountNumber);
}

function hasEsewaDetails(settings) {
  return Boolean(settings.esewaName && settings.esewaId);
}

function buildOrderHash(payload) {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify({
      items: payload.items,
      paymentMethod: payload.paymentMethod,
      shippingAddress: payload.shippingAddress,
      paymentSubmission: payload.paymentSubmission
    }))
    .digest("hex");
}

async function findOrderOtpByUser(userId) {
  if (appConfig.useMockDb) {
    return mockDb.findOne("orderOtps", (entry) => entry.userId === userId);
  }

  return OrderOtp.findOne({ user: userId }).lean();
}

async function saveOrderOtp(user, payload, codeHash) {
  const orderHash = buildOrderHash(payload);
  const expiresAt = new Date(Date.now() + (appConfig.orderOtpExpiresMinutes * 60 * 1000));
  const otpPayload = {
    userId: user.id,
    user: user.id,
    email: user.email,
    orderHash,
    codeHash,
    attemptCount: 0,
    expiresAt,
    lastSentAt: new Date()
  };

  if (appConfig.useMockDb) {
    const existing = await findOrderOtpByUser(user.id);

    if (existing) {
      return mockDb.update("orderOtps", existing.id, otpPayload);
    }

    return mockDb.insert("orderOtps", otpPayload);
  }

  return OrderOtp.findOneAndUpdate(
    { user: user.id },
    otpPayload,
    {
      upsert: true,
      setDefaultsOnInsert: true,
      returnDocument: "after"
    }
  ).lean();
}

async function deleteOrderOtpByUser(userId) {
  if (appConfig.useMockDb) {
    const existing = await findOrderOtpByUser(userId);
    return existing ? mockDb.remove("orderOtps", existing.id) : null;
  }

  return OrderOtp.findOneAndDelete({ user: userId }).lean();
}

async function incrementOrderOtpAttempts(userId, currentOtpRecord) {
  const nextAttemptCount = (currentOtpRecord?.attemptCount || 0) + 1;

  if (appConfig.useMockDb) {
    if (currentOtpRecord?.id) {
      return mockDb.update("orderOtps", currentOtpRecord.id, { attemptCount: nextAttemptCount });
    }

    return null;
  }

  return OrderOtp.findOneAndUpdate(
    { user: userId },
    { attemptCount: nextAttemptCount },
    { returnDocument: "after" }
  ).lean();
}

async function buildPaymentDetailsSnapshot(paymentMethod) {
  const settings = await paymentSettingsService.getPaymentSettings();

  if (paymentMethod === "bank_transfer") {
    if (!hasBankTransferDetails(settings)) {
      throw createHttpError(400, "Bank transfer is not available yet. The seller has not added bank payment details.");
    }

    return {
      label: "Bank Transfer",
      bankName: settings.bankName || "",
      bankAccountName: settings.bankAccountName || "",
      bankAccountNumber: settings.bankAccountNumber || "",
      bankQrImage: settings.bankQrImage || "",
      esewaName: "",
      esewaId: ""
    };
  }

  if (paymentMethod === "esewa") {
    if (!hasEsewaDetails(settings)) {
      throw createHttpError(400, "eSewa is not available yet. The seller has not added eSewa payment details.");
    }

    return {
      label: "eSewa",
      bankName: "",
      bankAccountName: "",
      bankAccountNumber: "",
      bankQrImage: "",
      esewaName: settings.esewaName || "",
      esewaId: settings.esewaId || ""
    };
  }

  return {
    label: "Cash on Delivery",
    bankName: "",
    bankAccountName: "",
    bankAccountNumber: "",
    bankQrImage: "",
    esewaName: "",
    esewaId: ""
  };
}

async function listOrders(user) {
  if (appConfig.useMockDb) {
    const orders = mockDb.list("orders");
    const visibleOrders = isAdmin(user)
      ? orders
      : orders.filter((order) => order.userId === user.id);

    return visibleOrders.map(normalizeOrder);
  }

  const query = isAdmin(user) ? {} : { user: user.id };
  const orders = await Order.find(query)
    .populate("user", "name email role")
    .sort({ createdAt: -1 })
    .lean();
  return orders.map(normalizeOrder);
}

async function buildOrderPreview(payload) {
  const resolvedItems = await productService.ensureProductsAvailable(payload.items);
  const items = resolvedItems.map(({ product, quantity }) => ({
    productId: product.id || product._id.toString(),
    name: product.name,
    price: product.price,
    quantity
  }));
  const subtotal = items.reduce((total, item) => total + (item.price * item.quantity), 0);
  const shippingCost = calculateShipping(subtotal);
  const codCharge = calculateCodCharge(payload.paymentMethod);
  const total = subtotal + shippingCost + codCharge;
  const paymentDetailsSnapshot = await buildPaymentDetailsSnapshot(payload.paymentMethod);

  return {
    items,
    subtotal,
    shippingCost,
    codCharge,
    total,
    paymentDetailsSnapshot
  };
}

function buildPaymentSubmission(payload) {
  if (!isOnlinePayment(payload.paymentMethod)) {
    return {
      payerName: "",
      referenceNumber: "",
      paidAt: "",
      proofImage: "",
      submittedAt: null,
      verifiedAt: null
    };
  }

  return {
    payerName: payload.paymentSubmission?.payerName || "",
    referenceNumber: payload.paymentSubmission?.referenceNumber || "",
    paidAt: payload.paymentSubmission?.paidAt || "",
    proofImage: payload.paymentSubmission?.proofImage || "",
    submittedAt: new Date(),
    verifiedAt: null
  };
}

async function getOrderById(id, user) {
  const order = appConfig.useMockDb
    ? mockDb.findById("orders", id)
    : await Order.findById(id).populate("user", "name email role").lean();

  if (!order) {
    throw createHttpError(404, "Order not found.");
  }

  if (!canAccessOrder(order, user)) {
    throw createHttpError(403, "You do not have access to this order.");
  }

  return normalizeOrder(order);
}

async function requestOrderOtp(user, payload) {
  if (!user || user.role !== "customer") {
    throw createHttpError(403, "Only customer accounts can place orders.");
  }

  const preview = await buildOrderPreview(payload);
  const otpCode = generateOtpCode();

  await saveOrderOtp(user, payload, hashOtpCode(otpCode));

  const deliveryResult = await sendOrderOtpEmail({
    to: user.email,
    otpCode,
    expiresInMinutes: appConfig.orderOtpExpiresMinutes
  });

  return {
    message: "Order confirmation OTP sent to your registered email.",
    email: user.email,
    expiresInMinutes: appConfig.orderOtpExpiresMinutes,
    subtotal: preview.subtotal,
    shippingCost: preview.shippingCost,
    codCharge: preview.codCharge,
    totalAmount: preview.total,
    ...(appConfig.nodeEnv !== "production" && deliveryResult?.devOtp ? { devOtp: deliveryResult.devOtp } : {})
  };
}

async function createOrder(user, payload) {
  if (!user || user.role !== "customer") {
    throw createHttpError(403, "Only customer accounts can place orders.");
  }

  const otpRecord = await findOrderOtpByUser(user.id);

  if (!otpRecord) {
    throw createHttpError(400, "Request an order OTP first before confirming checkout.");
  }

  if (new Date(otpRecord.expiresAt).getTime() < Date.now()) {
    await deleteOrderOtpByUser(user.id);
    throw createHttpError(400, "Your order OTP has expired. Request a new code.");
  }

  if ((otpRecord.attemptCount || 0) >= 5) {
    await deleteOrderOtpByUser(user.id);
    throw createHttpError(429, "Too many incorrect OTP attempts. Request a new order code.");
  }

  if (otpRecord.orderHash !== buildOrderHash(payload)) {
    throw createHttpError(400, "Your checkout details changed. Request a fresh OTP to confirm this order.");
  }

  if (otpRecord.codeHash !== hashOtpCode(payload.otp)) {
    await incrementOrderOtpAttempts(user.id, otpRecord);
    throw createHttpError(400, "Invalid order OTP.");
  }

  const preview = await buildOrderPreview(payload);
  const {
    items,
    subtotal,
    shippingCost,
    codCharge,
    total,
    paymentDetailsSnapshot
  } = preview;
  const paymentSubmission = buildPaymentSubmission(payload);

  const decrementedItems = [];

  try {
    for (const item of items) {
      await productService.decreaseStock(item.productId, item.quantity);
      decrementedItems.push(item);
    }

    const orderPayload = {
      userId: user.id,
      items,
      subtotal,
      shippingCost,
      codCharge,
      total,
      paymentMethod: payload.paymentMethod,
      paymentDetailsSnapshot,
      paymentSubmission,
      shippingAddress: payload.shippingAddress,
      status: isOnlinePayment(payload.paymentMethod) ? "payment_submitted" : "pending",
      adminMessage: ""
    };

    if (appConfig.useMockDb) {
      const createdOrder = normalizeOrder(mockDb.insert("orders", orderPayload));
      await deleteOrderOtpByUser(user.id);
      return createdOrder;
    }

    const order = await Order.create({
      user: user.id,
      items: items.map((item) => ({
        product: item.productId,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      })),
      subtotal,
      shippingCost,
      codCharge,
      total,
      paymentMethod: payload.paymentMethod,
      paymentDetailsSnapshot,
      paymentSubmission,
      shippingAddress: payload.shippingAddress,
      status: isOnlinePayment(payload.paymentMethod) ? "payment_submitted" : "pending",
      adminMessage: ""
    });

    const populatedOrder = await Order.findById(order._id).populate("user", "name email role").lean();
    await deleteOrderOtpByUser(user.id);
    return normalizeOrder(populatedOrder);
  } catch (error) {
    for (const item of decrementedItems.reverse()) {
      try {
        await productService.increaseStock(item.productId, item.quantity);
      } catch (rollbackError) {
        console.error("Failed to restore product stock after checkout error:", rollbackError.message);
      }
    }

    throw error;
  }
}

async function updateOrderStatus(id, payload) {
  const statusChanges = typeof payload === "string"
    ? { status: payload }
    : {
      status: payload.status,
      adminMessage: payload.adminMessage ?? ""
    };

  const existingOrder = appConfig.useMockDb
    ? mockDb.findById("orders", id)
    : await Order.findById(id).lean();

  if (!existingOrder) {
    throw createHttpError(404, "Order not found.");
  }

  const changes = {
    ...statusChanges
  };

  if (statusChanges.status === "paid") {
    changes.paymentSubmission = {
      ...(existingOrder.paymentSubmission || {}),
      verifiedAt: new Date()
    };
  } else if (["payment_submitted", "payment_failed"].includes(statusChanges.status)) {
    changes.paymentSubmission = {
      ...(existingOrder.paymentSubmission || {}),
      verifiedAt: null
    };
  }

  const order = appConfig.useMockDb
    ? mockDb.update("orders", id, changes)
    : await Order.findByIdAndUpdate(id, changes, {
      returnDocument: "after",
      runValidators: true
    }).populate("user", "name email role").lean();
  return normalizeOrder(order);
}

module.exports = {
  listOrders,
  getOrderById,
  requestOrderOtp,
  createOrder,
  updateOrderStatus
};
