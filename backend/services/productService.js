const Product = require("../models/product");
const mockDb = require("../data/mockDb");
const appConfig = require("../config/appConfig");
const { createHttpError } = require("../utils/httpError");
const { normalizeProduct } = require("../utils/normalize");

function matchesFilter(product, filters) {
  const category = filters.category?.trim().toLowerCase();
  const search = filters.search?.trim().toLowerCase();

  if (category && product.category.toLowerCase() !== category) {
    return false;
  }

  if (search) {
    const haystack = `${product.name} ${product.description} ${product.category}`.toLowerCase();
    if (!haystack.includes(search)) {
      return false;
    }
  }

  return true;
}

async function listProducts(filters = {}) {
  if (appConfig.useMockDb) {
    return mockDb
      .list("products")
      .filter((product) => matchesFilter(product, filters))
      .map(normalizeProduct);
  }

  const query = {};

  if (filters.category) {
    query.category = filters.category.trim();
  }

  if (filters.search) {
    query.$or = [
      { name: { $regex: filters.search.trim(), $options: "i" } },
      { description: { $regex: filters.search.trim(), $options: "i" } },
      { category: { $regex: filters.search.trim(), $options: "i" } }
    ];
  }

  const products = await Product.find(query).sort({ createdAt: -1 }).lean();
  return products.map(normalizeProduct);
}

async function getProductById(id) {
  const product = appConfig.useMockDb
    ? mockDb.findById("products", id)
    : await Product.findById(id).lean();

  if (!product) {
    throw createHttpError(404, "Product not found.");
  }

  return normalizeProduct(product);
}

async function createProduct(payload) {
  if (appConfig.useMockDb) {
    return normalizeProduct(mockDb.insert("products", payload));
  }

  const product = await Product.create(payload);
  return normalizeProduct(product.toObject());
}

async function updateProduct(id, payload) {
  const product = appConfig.useMockDb
    ? mockDb.update("products", id, payload)
    : await Product.findByIdAndUpdate(id, payload, {
      returnDocument: "after",
      runValidators: true
    }).lean();

  if (!product) {
    throw createHttpError(404, "Product not found.");
  }

  return normalizeProduct(product);
}

async function deleteProduct(id) {
  const product = appConfig.useMockDb
    ? mockDb.remove("products", id)
    : await Product.findByIdAndDelete(id).lean();

  if (!product) {
    throw createHttpError(404, "Product not found.");
  }

  return normalizeProduct(product);
}

async function updateProductStock(id, stock) {
  return updateProduct(id, { stock });
}

async function ensureProductsAvailable(items) {
  const resolvedItems = [];

  for (const item of items) {
    const product = await getProductById(item.productId);

    if (product.stock < item.quantity) {
      throw createHttpError(400, `Only ${product.stock} unit(s) left for ${product.name}.`);
    }

    resolvedItems.push({ product, quantity: item.quantity });
  }

  return resolvedItems;
}

async function decreaseStock(productId, quantity) {
  if (appConfig.useMockDb) {
    const product = await getProductById(productId);
    const nextStock = product.stock - quantity;

    if (nextStock < 0) {
      throw createHttpError(400, `Insufficient stock for ${product.name}.`);
    }

    return updateProduct(productId, { stock: nextStock });
  }

  const updatedProduct = await Product.findOneAndUpdate(
    {
      _id: productId,
      stock: { $gte: quantity }
    },
    {
      $inc: { stock: -quantity }
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  ).lean();

  if (!updatedProduct) {
    const product = await Product.findById(productId).lean();

    if (!product) {
      throw createHttpError(404, "Product not found.");
    }

    throw createHttpError(400, `Insufficient stock for ${product.name}.`);
  }

  return normalizeProduct(updatedProduct);
}

async function increaseStock(productId, quantity) {
  const product = await getProductById(productId);

  if (appConfig.useMockDb) {
    return updateProduct(productId, { stock: product.stock + quantity });
  }

  const updatedProduct = await Product.findByIdAndUpdate(
    productId,
    { $inc: { stock: quantity } },
    {
      returnDocument: "after",
      runValidators: true
    }
  ).lean();

  return normalizeProduct(updatedProduct || product);
}

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  updateProductStock,
  deleteProduct,
  ensureProductsAvailable,
  decreaseStock,
  increaseStock
};
