const jwt = require("jsonwebtoken");
const appConfig = require("../config/appConfig");
const userService = require("../services/userService");
const { createHttpError } = require("../utils/httpError");

async function protect(req, res, next) {
  const authHeader = req.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    return next(createHttpError(401, "Authentication required."));
  }

  const token = authHeader.slice(7).trim();

  try {
    const decoded = jwt.verify(token, appConfig.jwtSecret);
    const user = await userService.getPublicUserById(decoded.id);

    req.user = {
      id: user.id || user._id?.toString(),
      email: user.email,
      role: user.role,
      name: user.name
    };

    return next();
  } catch (error) {
    return next(createHttpError(401, "Invalid or expired token."));
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return next(createHttpError(403, "Admin access required."));
  }

  return next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return next(createHttpError(403, "You do not have permission to access this resource."));
    }

    return next();
  };
}

module.exports = {
  protect,
  requireAdmin,
  requireRole
};
