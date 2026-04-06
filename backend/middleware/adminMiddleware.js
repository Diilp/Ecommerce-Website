const { protect, requireAdmin } = require("./auth");

module.exports = {
  protectAdmin: [protect, requireAdmin]
};
