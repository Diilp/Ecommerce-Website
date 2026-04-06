const nodemailer = require("nodemailer");
const appConfig = require("../config/appConfig");
const { createHttpError } = require("../utils/httpError");

let transporterPromise = null;

function hasSmtpConfig() {
  const blockedValues = new Set([
    "",
    "your-email@example.com",
    "yourgmail@gmail.com",
    "your-app-password",
    "your-16-digit-google-app-password",
    "electroshop@example.com"
  ]);

  return Boolean(
    appConfig.smtpHost
    && !blockedValues.has(appConfig.smtpUser)
    && !blockedValues.has(appConfig.smtpPass)
    && !blockedValues.has(appConfig.smtpFrom)
  );
}

async function getTransporter() {
  if (!hasSmtpConfig()) {
    throw createHttpError(503, "Email service is not configured yet. Add SMTP settings in backend/.env to send OTP emails.");
  }

  if (!transporterPromise) {
    transporterPromise = Promise.resolve(
      nodemailer.createTransport({
        host: appConfig.smtpHost,
        port: appConfig.smtpPort,
        secure: appConfig.smtpSecure,
        auth: {
          user: appConfig.smtpUser,
          pass: appConfig.smtpPass
        }
      })
    );
  }

  return transporterPromise;
}

async function sendOtpEmail({ to, otpCode, expiresInMinutes, subject, title, intro }) {
  const transporter = await getTransporter();

  try {
    await transporter.sendMail({
      from: appConfig.smtpFrom,
      to,
      subject,
      text: `${intro} ${otpCode}. It expires in ${expiresInMinutes} minutes.`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2>${title}</h2>
          <p>${intro}</p>
          <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px;">${otpCode}</p>
          <p>This code expires in ${expiresInMinutes} minutes.</p>
        </div>
      `
    });
  } catch (error) {
    throw createHttpError(503, `OTP email could not be sent. Check SMTP settings. ${error.message}`);
  }

  return {
    delivery: "smtp"
  };
}

async function sendAdminOtpEmail({ to, otpCode, expiresInMinutes }) {
  return sendOtpEmail({
    to,
    otpCode,
    expiresInMinutes,
    subject: "ElectroShop admin verification code",
    title: "ElectroShop Admin Verification",
    intro: "Your one-time verification code is:"
  });
}

async function sendOrderOtpEmail({ to, otpCode, expiresInMinutes }) {
  return sendOtpEmail({
    to,
    otpCode,
    expiresInMinutes,
    subject: "ElectroShop order confirmation code",
    title: "ElectroShop Order Confirmation",
    intro: "Use this one-time code to confirm your order:"
  });
}

async function sendCustomerRegistrationOtpEmail({ to, otpCode, expiresInMinutes }) {
  return sendOtpEmail({
    to,
    otpCode,
    expiresInMinutes,
    subject: "ElectroShop customer email verification code",
    title: "ElectroShop Customer Email Verification",
    intro: "Use this one-time code to verify your email and create your customer account:"
  });
}

module.exports = {
  sendAdminOtpEmail,
  sendCustomerRegistrationOtpEmail,
  sendOrderOtpEmail
};
