const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const AdminOtp = require("../models/adminOtp");
const CustomerRegistrationOtp = require("../models/customerRegistrationOtp");
const mockDb = require("../data/mockDb");
const appConfig = require("../config/appConfig");
const { createHttpError } = require("../utils/httpError");
const { normalizeUser } = require("../utils/normalize");
const { sendAdminOtpEmail, sendCustomerRegistrationOtpEmail } = require("./mailService");

function sanitizeUser(user) {
  return normalizeUser(user);
}

function buildAuthResponse(user) {
  return {
    user: sanitizeUser(user),
    token: signToken(user),
    tokenType: "Bearer",
    expiresIn: appConfig.jwtExpiresIn
  };
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function hashOtpCode(code) {
  return crypto.createHash("sha256").update(code).digest("hex");
}

function generateOtpCode() {
  return crypto.randomInt(100000, 1000000).toString();
}

function signToken(user) {
  return jwt.sign(
    {
      id: user.id || user._id.toString(),
      email: user.email,
      role: user.role
    },
    appConfig.jwtSecret,
    { expiresIn: appConfig.jwtExpiresIn }
  );
}

async function findUserByEmail(email) {
  const normalizedEmail = normalizeEmail(email);

  if (appConfig.useMockDb) {
    return mockDb.findOne("users", (user) => user.email === normalizedEmail);
  }

  return User.findOne({ email: normalizedEmail }).lean();
}

async function findUserById(id) {
  if (appConfig.useMockDb) {
    return mockDb.findById("users", id);
  }

  return User.findById(id).lean();
}

async function countAdmins() {
  if (appConfig.useMockDb) {
    return mockDb.list("users").filter((user) => user.role === "admin").length;
  }

  return User.countDocuments({ role: "admin" });
}

async function createUserRecord(payload) {
  const hashedPassword = await bcrypt.hash(payload.password, 10);
  const record = {
    name: payload.name,
    email: normalizeEmail(payload.email),
    password: hashedPassword,
    role: payload.role
  };

  if (appConfig.useMockDb) {
    return mockDb.insert("users", record);
  }

  return (await User.create(record)).toObject();
}

async function findAdminOtpByEmail(email) {
  const normalizedEmail = normalizeEmail(email);

  if (appConfig.useMockDb) {
    return mockDb.findOne("adminOtps", (otpEntry) => otpEntry.email === normalizedEmail);
  }

  return AdminOtp.findOne({ email: normalizedEmail }).lean();
}

async function saveAdminOtp(email, codeHash) {
  const normalizedEmail = normalizeEmail(email);
  const expiresAt = new Date(Date.now() + (appConfig.adminOtpExpiresMinutes * 60 * 1000));
  const otpPayload = {
    email: normalizedEmail,
    codeHash,
    attemptCount: 0,
    expiresAt,
    lastSentAt: new Date()
  };

  if (appConfig.useMockDb) {
    const existingRecord = await findAdminOtpByEmail(normalizedEmail);

    if (existingRecord) {
      return mockDb.update("adminOtps", existingRecord.id, otpPayload);
    }

    return mockDb.insert("adminOtps", otpPayload);
  }

  return AdminOtp.findOneAndUpdate(
    { email: normalizedEmail },
    otpPayload,
    {
      upsert: true,
      setDefaultsOnInsert: true,
      returnDocument: "after"
    }
  ).lean();
}

async function deleteAdminOtp(email) {
  const normalizedEmail = normalizeEmail(email);

  if (appConfig.useMockDb) {
    const existingRecord = await findAdminOtpByEmail(normalizedEmail);
    return existingRecord ? mockDb.remove("adminOtps", existingRecord.id) : null;
  }

  return AdminOtp.findOneAndDelete({ email: normalizedEmail }).lean();
}

async function incrementAdminOtpAttempts(email, currentOtpRecord) {
  const normalizedEmail = normalizeEmail(email);
  const nextAttemptCount = (currentOtpRecord?.attemptCount || 0) + 1;

  if (appConfig.useMockDb) {
    if (currentOtpRecord?.id) {
      return mockDb.update("adminOtps", currentOtpRecord.id, { attemptCount: nextAttemptCount });
    }

    return null;
  }

  return AdminOtp.findOneAndUpdate(
    { email: normalizedEmail },
    { attemptCount: nextAttemptCount },
    { returnDocument: "after" }
  ).lean();
}

async function findCustomerRegistrationOtpByEmail(email) {
  const normalizedEmail = normalizeEmail(email);

  if (appConfig.useMockDb) {
    return mockDb.findOne("customerRegistrationOtps", (otpEntry) => otpEntry.email === normalizedEmail);
  }

  return CustomerRegistrationOtp.findOne({ email: normalizedEmail }).lean();
}

async function saveCustomerRegistrationOtp(email, codeHash) {
  const normalizedEmail = normalizeEmail(email);
  const expiresAt = new Date(Date.now() + (appConfig.customerRegistrationOtpExpiresMinutes * 60 * 1000));
  const otpPayload = {
    email: normalizedEmail,
    codeHash,
    attemptCount: 0,
    expiresAt,
    lastSentAt: new Date()
  };

  if (appConfig.useMockDb) {
    const existingRecord = await findCustomerRegistrationOtpByEmail(normalizedEmail);

    if (existingRecord) {
      return mockDb.update("customerRegistrationOtps", existingRecord.id, otpPayload);
    }

    return mockDb.insert("customerRegistrationOtps", otpPayload);
  }

  return CustomerRegistrationOtp.findOneAndUpdate(
    { email: normalizedEmail },
    otpPayload,
    {
      upsert: true,
      setDefaultsOnInsert: true,
      returnDocument: "after"
    }
  ).lean();
}

async function deleteCustomerRegistrationOtp(email) {
  const normalizedEmail = normalizeEmail(email);

  if (appConfig.useMockDb) {
    const existingRecord = await findCustomerRegistrationOtpByEmail(normalizedEmail);
    return existingRecord ? mockDb.remove("customerRegistrationOtps", existingRecord.id) : null;
  }

  return CustomerRegistrationOtp.findOneAndDelete({ email: normalizedEmail }).lean();
}

async function incrementCustomerRegistrationOtpAttempts(email, currentOtpRecord) {
  const normalizedEmail = normalizeEmail(email);
  const nextAttemptCount = (currentOtpRecord?.attemptCount || 0) + 1;

  if (appConfig.useMockDb) {
    if (currentOtpRecord?.id) {
      return mockDb.update("customerRegistrationOtps", currentOtpRecord.id, { attemptCount: nextAttemptCount });
    }

    return null;
  }

  return CustomerRegistrationOtp.findOneAndUpdate(
    { email: normalizedEmail },
    { attemptCount: nextAttemptCount },
    { returnDocument: "after" }
  ).lean();
}

async function registerUser(payload) {
  const existingUser = await findUserByEmail(payload.email);

  if (existingUser) {
    throw createHttpError(409, "A user with that email already exists.");
  }

  const otpRecord = await findCustomerRegistrationOtpByEmail(payload.email);

  if (!otpRecord) {
    throw createHttpError(400, "Verify your email with an OTP before creating the customer account.");
  }

  if (new Date(otpRecord.expiresAt).getTime() < Date.now()) {
    await deleteCustomerRegistrationOtp(payload.email);
    throw createHttpError(400, "The email verification OTP has expired. Request a new one.");
  }

  if ((otpRecord.attemptCount || 0) >= 5) {
    await deleteCustomerRegistrationOtp(payload.email);
    throw createHttpError(429, "Too many incorrect OTP attempts. Request a new code.");
  }

  if (otpRecord.codeHash !== hashOtpCode(payload.otp)) {
    await incrementCustomerRegistrationOtpAttempts(payload.email, otpRecord);
    throw createHttpError(400, "Invalid OTP code.");
  }

  const user = await createUserRecord({
    ...payload,
    role: "customer"
  });

  await deleteCustomerRegistrationOtp(payload.email);

  return buildAuthResponse(user);
}

async function requestCustomerRegistrationOtp(payload) {
  const email = normalizeEmail(payload.email);

  if (await findUserByEmail(email)) {
    throw createHttpError(409, "A user with that email already exists.");
  }

  const otpCode = generateOtpCode();
  const codeHash = hashOtpCode(otpCode);

  await saveCustomerRegistrationOtp(email, codeHash);
  const deliveryResult = await sendCustomerRegistrationOtpEmail({
    to: email,
    otpCode,
    expiresInMinutes: appConfig.customerRegistrationOtpExpiresMinutes
  });

  return {
    message: "OTP sent to your email address.",
    email,
    expiresInMinutes: appConfig.customerRegistrationOtpExpiresMinutes,
    ...(appConfig.nodeEnv !== "production" && deliveryResult?.devOtp ? { devOtp: deliveryResult.devOtp } : {})
  };
}

async function requestAdminOtp(payload) {
  const email = normalizeEmail(payload.email);

  if (await countAdmins() >= 1) {
    throw createHttpError(409, "An admin account already exists.");
  }

  if (await findUserByEmail(email)) {
    throw createHttpError(409, "A user with that email already exists.");
  }

  const otpCode = generateOtpCode();
  const codeHash = hashOtpCode(otpCode);

  await saveAdminOtp(email, codeHash);
  const deliveryResult = await sendAdminOtpEmail({
    to: email,
    otpCode,
    expiresInMinutes: appConfig.adminOtpExpiresMinutes
  });

  return {
    message: "OTP sent to your email address.",
    email,
    expiresInMinutes: appConfig.adminOtpExpiresMinutes,
    ...(appConfig.nodeEnv !== "production" && deliveryResult?.devOtp ? { devOtp: deliveryResult.devOtp } : {})
  };
}

async function registerAdmin(payload) {
  const existingUser = await findUserByEmail(payload.email);

  if (existingUser) {
    throw createHttpError(409, "A user with that email already exists.");
  }

  const existingAdminCount = await countAdmins();

  if (existingAdminCount >= 1) {
    throw createHttpError(409, "An admin account already exists.");
  }

  const otpRecord = await findAdminOtpByEmail(payload.email);

  if (!otpRecord) {
    throw createHttpError(400, "Request an OTP first before creating the admin account.");
  }

  if (new Date(otpRecord.expiresAt).getTime() < Date.now()) {
    await deleteAdminOtp(payload.email);
    throw createHttpError(400, "The OTP has expired. Request a new one.");
  }

  if ((otpRecord.attemptCount || 0) >= 5) {
    await deleteAdminOtp(payload.email);
    throw createHttpError(429, "Too many incorrect OTP attempts. Request a new code.");
  }

  if (otpRecord.codeHash !== hashOtpCode(payload.otp)) {
    await incrementAdminOtpAttempts(payload.email, otpRecord);
    throw createHttpError(400, "Invalid OTP code.");
  }

  const user = await createUserRecord({
    ...payload,
    role: "admin"
  });

  await deleteAdminOtp(payload.email);

  return buildAuthResponse(user);
}

async function loginUser(payload) {
  const user = await findUserByEmail(payload.email);

  if (!user) {
    throw createHttpError(401, "Invalid email or password.");
  }

  const isPasswordValid = await bcrypt.compare(payload.password, user.password);

  if (!isPasswordValid) {
    throw createHttpError(401, "Invalid email or password.");
  }

  if (payload.role && user.role !== payload.role) {
    throw createHttpError(403, `This account is registered as ${user.role}, not ${payload.role}.`);
  }

  return buildAuthResponse(user);
}

async function getPublicUserById(id) {
  const user = await findUserById(id);

  if (!user) {
    throw createHttpError(404, "User not found.");
  }

  return sanitizeUser(user);
}

module.exports = {
  findUserById,
  requestAdminOtp,
  requestCustomerRegistrationOtp,
  registerUser,
  registerAdmin,
  loginUser,
  getPublicUserById
};
