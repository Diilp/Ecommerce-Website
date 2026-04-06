const express = require("express");
const cors = require("cors");
const appConfig = require("./config/appConfig");
const connectDB = require("./config/db");
const productRoutes = require("./routes/productRoutes");
const userRoutes = require("./routes/userRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");
const paymentSettingsRoutes = require("./routes/paymentSettingsRoutes");
const requestLogger = require("./middleware/requestLogger");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();
let startupPromise;

const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      callback(null, true);
      return;
    }

    if (!appConfig.corsAllowedOrigins.length) {
      callback(null, true);
      return;
    }

    if (appConfig.corsAllowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error("Origin is not allowed by CORS."));
  }
};

function initializeApp() {
  if (!startupPromise) {
    startupPromise = connectDB();
  }

  return startupPromise;
}

app.disable("x-powered-by");
if (appConfig.nodeEnv !== "production" || appConfig.corsAllowedOrigins.length) {
  app.use(cors(corsOptions));
}
app.use(express.json({ limit: appConfig.requestBodyLimit }));
app.use(express.urlencoded({ extended: false, limit: appConfig.requestBodyLimit }));
app.use(requestLogger);
app.use(async (req, res, next) => {
  try {
    await initializeApp();
    next();
  } catch (error) {
    next(error);
  }
});

app.get("/", (req, res) => {
  res.json({
    message: "E-commerce API is running",
    mode: appConfig.useMockDb ? "mock" : "mongodb"
  });
});

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    environment: appConfig.nodeEnv,
    mode: appConfig.useMockDb ? "mock" : "mongodb",
    timestamp: new Date().toISOString()
  });
});

app.use("/api/products", productRoutes);
app.use("/api/users", userRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payment-settings", paymentSettingsRoutes);

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  try {
    await initializeApp();

    return app.listen(appConfig.port, appConfig.host, () => {
      console.log(`Server running on http://${appConfig.host}:${appConfig.port}`);
    });
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

module.exports = {
  app,
  startServer,
  initializeApp
};
