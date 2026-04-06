const dotenv = require("dotenv");

dotenv.config({ quiet: true });

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const normalized = String(value).trim().toLowerCase();
  return !["false", "0", "no", "off"].includes(normalized);
}

function parseNumber(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseList(value) {
  if (!value) {
    return [];
  }

  return String(value)
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function isPlaceholderSecret(value) {
  const normalized = String(value || "").trim().toLowerCase();
  return !normalized || [
    "development-secret",
    "supersecretkey",
    "change-this-before-production",
    "replace-with-a-long-random-secret"
  ].includes(normalized);
}

function validateProductionConfig(config) {
  if (config.nodeEnv !== "production") {
    return config;
  }

  if (config.useMockDb) {
    throw new Error("USE_MOCK_DB must be false in production.");
  }

  if (isPlaceholderSecret(config.jwtSecret) || config.jwtSecret.length < 24) {
    throw new Error("JWT_SECRET must be a strong production secret with at least 24 characters.");
  }

  if (!config.smtpHost || !config.smtpUser || !config.smtpPass || !config.smtpFrom) {
    throw new Error("SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM must be configured in production to send OTP emails.");
  }

  return config;
}

const appConfig = validateProductionConfig({
  port: Number.parseInt(process.env.PORT, 10) || 5000,
  host: process.env.HOST || "localhost",
  nodeEnv: process.env.NODE_ENV || "development",
  useMockDb: parseBoolean(process.env.USE_MOCK_DB, true),
  mongoUri: process.env.MONGO_URI || "mongodb://localhost:27017/ecommerce",
  jwtSecret: process.env.JWT_SECRET || "development-secret",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  requestBodyLimit: process.env.REQUEST_BODY_LIMIT || "10mb",
  adminOtpExpiresMinutes: parseNumber(process.env.ADMIN_OTP_EXPIRES_MINUTES, 10),
  customerRegistrationOtpExpiresMinutes: parseNumber(process.env.CUSTOMER_REGISTRATION_OTP_EXPIRES_MINUTES, 10),
  orderOtpExpiresMinutes: parseNumber(process.env.ORDER_OTP_EXPIRES_MINUTES, 10),
  smtpHost: process.env.SMTP_HOST || "",
  smtpPort: parseNumber(process.env.SMTP_PORT, 587),
  smtpSecure: parseBoolean(process.env.SMTP_SECURE, false),
  smtpUser: process.env.SMTP_USER || "",
  smtpPass: process.env.SMTP_PASS || "",
  smtpFrom: process.env.SMTP_FROM || "",
  corsAllowedOrigins: parseList(process.env.CORS_ALLOWED_ORIGINS)
});

module.exports = Object.freeze(appConfig);
