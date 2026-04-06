const mongoose = require("mongoose");
const appConfig = require("./appConfig");

const connectDB = async () => {
  if (appConfig.useMockDb) {
    console.log("Using in-memory mock database");
    return null;
  }

  await mongoose.connect(appConfig.mongoUri, {
    serverSelectionTimeoutMS: 5000
  });
  console.log("MongoDB connected");
  return mongoose.connection;
};

module.exports = connectDB;
module.exports.isMockDbEnabled = () => appConfig.useMockDb;
