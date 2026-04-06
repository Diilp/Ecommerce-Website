const { createHttpError } = require("./httpError");

const ORDER_STATUSES = ["pending", "payment_submitted", "paid", "payment_failed", "processing", "shipped", "delivered", "cancelled"];
const PAYMENT_METHODS = ["cash_on_delivery", "bank_transfer", "esewa"];
const USER_ROLES = ["customer", "admin"];

function ensureObject(value, message) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw createHttpError(400, message);
  }
}

function readString(value, fieldName, options = {}) {
  const { required = false, minLength = 0 } = options;

  if (value === undefined || value === null || value === "") {
    if (required) {
      throw createHttpError(400, `${fieldName} is required.`);
    }

    return undefined;
  }

  if (typeof value !== "string") {
    throw createHttpError(400, `${fieldName} must be a string.`);
  }

  const trimmed = value.trim();

  if (required && trimmed.length < minLength) {
    throw createHttpError(400, `${fieldName} must be at least ${minLength} characters long.`);
  }

  if (!required && trimmed.length === 0) {
    return "";
  }

  return trimmed;
}

function readNumber(value, fieldName, options = {}) {
  const { required = false, min = Number.NEGATIVE_INFINITY, integer = false } = options;

  if (value === undefined || value === null || value === "") {
    if (required) {
      throw createHttpError(400, `${fieldName} is required.`);
    }

    return undefined;
  }

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    throw createHttpError(400, `${fieldName} must be a valid number.`);
  }

  if (integer && !Number.isInteger(numericValue)) {
    throw createHttpError(400, `${fieldName} must be an integer.`);
  }

  if (numericValue < min) {
    throw createHttpError(400, `${fieldName} must be at least ${min}.`);
  }

  return numericValue;
}

function readBoolean(value, fieldName, options = {}) {
  const { required = false } = options;

  if (value === undefined || value === null || value === "") {
    if (required) {
      throw createHttpError(400, `${fieldName} is required.`);
    }

    return undefined;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();

    if (["true", "1", "yes", "on"].includes(normalized)) {
      return true;
    }

    if (["false", "0", "no", "off"].includes(normalized)) {
      return false;
    }
  }

  throw createHttpError(400, `${fieldName} must be a boolean.`);
}

function readEnum(value, fieldName, allowedValues, options = {}) {
  const { required = false } = options;
  const normalized = readString(value, fieldName, { required, minLength: 1 });

  if (normalized === undefined) {
    return undefined;
  }

  if (!allowedValues.includes(normalized)) {
    throw createHttpError(400, `${fieldName} must be one of: ${allowedValues.join(", ")}.`);
  }

  return normalized;
}

function readStringArray(value, fieldName, options = {}) {
  const { required = false } = options;

  if (value === undefined || value === null || value === "") {
    if (required) {
      throw createHttpError(400, `${fieldName} is required.`);
    }

    return undefined;
  }

  if (!Array.isArray(value)) {
    throw createHttpError(400, `${fieldName} must be an array of strings.`);
  }

  return value.map((entry, index) => readString(entry, `${fieldName}[${index}]`, { required: true, minLength: 1 }));
}

function validateProductPayload(payload, options = {}) {
  const { partial = false } = options;
  ensureObject(payload, "Product payload must be an object.");

  const result = {};

  if (!partial || Object.hasOwn(payload, "name")) {
    result.name = readString(payload.name, "name", { required: !partial, minLength: 3 });
  }

  if (!partial || Object.hasOwn(payload, "price")) {
    result.price = readNumber(payload.price, "price", { required: !partial, min: 0 });
  }

  if (!partial || Object.hasOwn(payload, "description")) {
    result.description = readString(payload.description, "description") ?? "";
  }

  if (!partial || Object.hasOwn(payload, "category")) {
    result.category = readString(payload.category, "category") ?? "General";
  }

  if (!partial || Object.hasOwn(payload, "image")) {
    result.image = readString(payload.image, "image") ?? "";
  }

  if (!partial || Object.hasOwn(payload, "images")) {
    const images = readStringArray(payload.images, "images") ?? [];

    if (images.length > 3) {
      throw createHttpError(400, "images can contain at most 3 items.");
    }

    result.images = images;
  }

  if (!partial || Object.hasOwn(payload, "features")) {
    result.features = readStringArray(payload.features, "features") ?? [];
  }

  if (!partial || Object.hasOwn(payload, "stock")) {
    result.stock = readNumber(payload.stock, "stock", { required: !partial, min: 0, integer: true });
  }

  if (!partial || Object.hasOwn(payload, "isSpotlight")) {
    result.isSpotlight = readBoolean(payload.isSpotlight, "isSpotlight") ?? false;
  }

  if (!partial || Object.hasOwn(payload, "isNewArrival")) {
    result.isNewArrival = readBoolean(payload.isNewArrival, "isNewArrival") ?? false;
  }

  if (Object.hasOwn(result, "images") || Object.hasOwn(result, "image")) {
    const images = Array.isArray(result.images) ? result.images.filter(Boolean).slice(0, 3) : [];
    const primaryImage = typeof result.image === "string" ? result.image : "";
    const resolvedImages = images.length ? images : (primaryImage ? [primaryImage] : []);

    result.images = resolvedImages;
    result.image = resolvedImages[0] || "";
  }

  return Object.fromEntries(
    Object.entries(result).filter(([, value]) => value !== undefined)
  );
}

function validateRegistrationPayload(payload) {
  ensureObject(payload, "Registration payload must be an object.");

  return {
    name: readString(payload.name, "name", { required: true, minLength: 2 }),
    email: readString(payload.email, "email", { required: true, minLength: 5 }).toLowerCase(),
    password: readString(payload.password, "password", { required: true, minLength: 6 })
  };
}

function validateCustomerRegistrationPayload(payload) {
  const result = validateRegistrationPayload(payload);

  return {
    ...result,
    otp: readString(payload.otp, "otp", { required: true, minLength: 4 })
  };
}

function validateAdminRegistrationPayload(payload) {
  const result = validateRegistrationPayload(payload);

  return {
    ...result,
    otp: readString(payload.otp, "otp", { required: true, minLength: 4 })
  };
}

function validateAdminOtpRequestPayload(payload) {
  ensureObject(payload, "OTP request payload must be an object.");

  return {
    email: readString(payload.email, "email", { required: true, minLength: 5 }).toLowerCase()
  };
}

function validateCustomerRegistrationOtpRequestPayload(payload) {
  ensureObject(payload, "OTP request payload must be an object.");

  return {
    email: readString(payload.email, "email", { required: true, minLength: 5 }).toLowerCase()
  };
}

function validateLoginPayload(payload) {
  ensureObject(payload, "Login payload must be an object.");

  return {
    email: readString(payload.email, "email", { required: true, minLength: 5 }).toLowerCase(),
    password: readString(payload.password, "password", { required: true, minLength: 6 }),
    role: readEnum(payload.role, "role", USER_ROLES)
  };
}

function validateOrderPayload(payload) {
  ensureObject(payload, "Order payload must be an object.");

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    throw createHttpError(400, "items must be a non-empty array.");
  }

  const items = payload.items.map((item, index) => {
    ensureObject(item, `items[${index}] must be an object.`);

    return {
      productId: readString(item.productId, `items[${index}].productId`, { required: true, minLength: 1 }),
      quantity: readNumber(item.quantity, `items[${index}].quantity`, {
        required: true,
        min: 1,
        integer: true
      })
    };
  });

  const paymentMethod = readEnum(payload.paymentMethod, "paymentMethod", PAYMENT_METHODS) || "cash_on_delivery";
  const shippingAddress = payload.shippingAddress && typeof payload.shippingAddress === "object"
    ? {
      fullName: readString(payload.shippingAddress.fullName, "shippingAddress.fullName", { required: true, minLength: 2 }),
      phoneNumber: readString(payload.shippingAddress.phoneNumber, "shippingAddress.phoneNumber", { required: true, minLength: 7 }),
      addressLine1: readString(payload.shippingAddress.addressLine1, "shippingAddress.addressLine1", { required: true, minLength: 4 }),
      addressLine2: readString(payload.shippingAddress.addressLine2, "shippingAddress.addressLine2") ?? "",
      landmark: readString(payload.shippingAddress.landmark, "shippingAddress.landmark", { required: true, minLength: 2 }),
      city: readString(payload.shippingAddress.city, "shippingAddress.city", { required: true, minLength: 2 }),
      district: readString(payload.shippingAddress.district, "shippingAddress.district", { required: true, minLength: 2 }),
      province: readString(payload.shippingAddress.province, "shippingAddress.province", { required: true, minLength: 2 }),
      country: readString(payload.shippingAddress.country, "shippingAddress.country", { required: true, minLength: 2 }),
      postalCode: readString(payload.shippingAddress.postalCode, "shippingAddress.postalCode") ?? ""
    }
    : null;

  if (!shippingAddress) {
    throw createHttpError(400, "shippingAddress is required.");
  }

  const paymentSubmission = payload.paymentSubmission && typeof payload.paymentSubmission === "object"
    ? {
      payerName: readString(payload.paymentSubmission.payerName, "paymentSubmission.payerName") ?? "",
      referenceNumber: readString(payload.paymentSubmission.referenceNumber, "paymentSubmission.referenceNumber") ?? "",
      paidAt: readString(payload.paymentSubmission.paidAt, "paymentSubmission.paidAt") ?? "",
      proofImage: readString(payload.paymentSubmission.proofImage, "paymentSubmission.proofImage") ?? ""
    }
    : {
      payerName: "",
      referenceNumber: "",
      paidAt: "",
      proofImage: ""
    };

  if (paymentMethod !== "cash_on_delivery") {
    if (!paymentSubmission.payerName || paymentSubmission.payerName.length < 2) {
      throw createHttpError(400, "paymentSubmission.payerName is required for online payments.");
    }

    if (!paymentSubmission.referenceNumber || paymentSubmission.referenceNumber.length < 3) {
      throw createHttpError(400, "paymentSubmission.referenceNumber is required for online payments.");
    }

    if (!paymentSubmission.paidAt) {
      throw createHttpError(400, "paymentSubmission.paidAt is required for online payments.");
    }

    if (!paymentSubmission.proofImage) {
      throw createHttpError(400, "paymentSubmission.proofImage is required for online payments.");
    }
  }

  return {
    items,
    paymentMethod,
    shippingAddress,
    paymentSubmission
  };
}

function validateOrderOtpRequestPayload(payload) {
  return validateOrderPayload(payload);
}

function validateOrderConfirmationPayload(payload) {
  const orderPayload = validateOrderPayload(payload);

  return {
    ...orderPayload,
    otp: readString(payload.otp, "otp", { required: true, minLength: 4 })
  };
}

function validateOrderStatusPayload(payload) {
  ensureObject(payload, "Status payload must be an object.");
  const status = readString(payload.status, "status", { required: true, minLength: 3 });

  if (!ORDER_STATUSES.includes(status)) {
    throw createHttpError(400, `status must be one of: ${ORDER_STATUSES.join(", ")}.`);
  }

  return {
    status,
    adminMessage: readString(payload.adminMessage, "adminMessage") ?? ""
  };
}

function validateStockPayload(payload) {
  ensureObject(payload, "Stock payload must be an object.");

  return {
    stock: readNumber(payload.stock, "stock", { required: true, min: 0, integer: true })
  };
}

function validatePaymentSettingsPayload(payload) {
  ensureObject(payload, "Payment settings payload must be an object.");

  return {
    bankAccountName: readString(payload.bankAccountName, "bankAccountName") ?? "",
    bankAccountNumber: readString(payload.bankAccountNumber, "bankAccountNumber") ?? "",
    bankName: readString(payload.bankName, "bankName") ?? "",
    bankQrImage: readString(payload.bankQrImage, "bankQrImage") ?? "",
    esewaId: readString(payload.esewaId, "esewaId") ?? "",
    esewaName: readString(payload.esewaName, "esewaName") ?? "",
    whatsappNumber: readString(payload.whatsappNumber, "whatsappNumber") ?? ""
  };
}

module.exports = {
  validateProductPayload,
  validateAdminOtpRequestPayload,
  validateAdminOtpVerificationPayload: validateAdminRegistrationPayload,
  validateCustomerRegistrationOtpRequestPayload,
  validateCustomerRegistrationPayload,
  validateRegistrationPayload,
  validateLoginPayload,
  validateOrderPayload,
  validateOrderOtpRequestPayload,
  validateOrderConfirmationPayload,
  validateOrderStatusPayload,
  validateStockPayload,
  validatePaymentSettingsPayload
};
