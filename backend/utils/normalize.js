function normalizeId(value) {
  if (value === undefined || value === null) {
    return value;
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value.toString === "function") {
    return value.toString();
  }

  return String(value);
}

function normalizeProduct(product) {
  if (!product) {
    return product;
  }

  return {
    id: normalizeId(product.id || product._id),
    name: product.name,
    price: product.price,
    description: product.description || "",
    category: product.category || "General",
    image: product.image || (Array.isArray(product.images) ? product.images[0] || "" : ""),
    images: Array.isArray(product.images)
      ? product.images.filter(Boolean)
      : (product.image ? [product.image] : []),
    features: Array.isArray(product.features) ? product.features : [],
    stock: product.stock ?? 0,
    isSpotlight: Boolean(product.isSpotlight),
    isNewArrival: Boolean(product.isNewArrival),
    createdAt: product.createdAt,
    updatedAt: product.updatedAt
  };
}

function normalizeUser(user) {
  if (!user) {
    return user;
  }

  return {
    id: normalizeId(user.id || user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

function normalizeOrder(order) {
  if (!order) {
    return order;
  }

  return {
    id: normalizeId(order.id || order._id),
    userId: normalizeId(order.userId || order.user),
    customer: order.user && typeof order.user === "object"
      ? {
        id: normalizeId(order.user._id || order.user.id),
        name: order.user.name,
        email: order.user.email,
        role: order.user.role
      }
      : undefined,
    items: Array.isArray(order.items)
      ? order.items.map((item) => ({
        productId: normalizeId(item.productId || item.product),
        name: item.name,
        price: item.price,
        quantity: item.quantity
      }))
      : [],
    products: Array.isArray(order.items)
      ? order.items.map((item) => ({
        productId: normalizeId(item.productId || item.product),
        quantity: item.quantity
      }))
      : [],
    subtotal: order.subtotal,
    shippingCost: order.shippingCost,
    codCharge: order.codCharge || 0,
    total: order.total,
    totalAmount: order.total,
    paymentMethod: order.paymentMethod,
    paymentDetailsSnapshot: order.paymentDetailsSnapshot || {
      label: "",
      bankName: "",
      bankAccountName: "",
      bankAccountNumber: "",
      bankQrImage: "",
      esewaName: "",
      esewaId: ""
    },
    paymentSubmission: order.paymentSubmission || {
      payerName: "",
      referenceNumber: "",
      paidAt: "",
      proofImage: "",
      submittedAt: null,
      verifiedAt: null
    },
    shippingAddress: order.shippingAddress || {},
    status: order.status,
    adminMessage: order.adminMessage || "",
    createdAt: order.createdAt,
    updatedAt: order.updatedAt
  };
}

module.exports = {
  normalizeProduct,
  normalizeUser,
  normalizeOrder,
  normalizeId
};
