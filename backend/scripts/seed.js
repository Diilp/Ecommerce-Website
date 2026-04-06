const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const appConfig = require("../config/appConfig");
const Product = require("../models/product");
const User = require("../models/user");
const Order = require("../models/order");
const { sampleProducts, sampleUsers } = require("../data/sampleData");

async function seedDatabase() {
  if (!appConfig.mongoUri) {
    throw new Error("MONGO_URI is required to seed the database.");
  }

  await mongoose.connect(appConfig.mongoUri, {
    serverSelectionTimeoutMS: 5000
  });

  try {
    await Promise.all([
      Order.deleteMany({}),
      Product.deleteMany({}),
      User.deleteMany({})
    ]);

    await Product.insertMany(sampleProducts);

    const users = await Promise.all(
      sampleUsers.map(async (user) => ({
        name: user.name,
        email: user.email,
        password: await bcrypt.hash(user.password, 10),
        role: user.role
      }))
    );

    await User.insertMany(users);

    console.log("Database seeded successfully.");
    console.log(`Products: ${sampleProducts.length}`);
    console.log(`Users: ${sampleUsers.length}`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  seedDatabase().catch((error) => {
    console.error("Failed to seed database.");
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = {
  seedDatabase
};
