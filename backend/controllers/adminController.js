const productService = require("../services/productService");
const orderService = require("../services/orderService");
const paymentSettingsService = require("../services/paymentSettingsService");
const {
  validateOrderStatusPayload,
  validatePaymentSettingsPayload,
  validateProductPayload,
  validateStockPayload
} = require("../utils/validators");

exports.getAdminProducts = async (req, res) => {
  const products = await productService.listProducts({
    category: req.query.category,
    search: req.query.search
  });

  res.json(products);
};

exports.createAdminProduct = async (req, res) => {
  const payload = validateProductPayload(req.body);
  const product = await productService.createProduct(payload);

  res.status(201).json(product);
};

exports.updateAdminProduct = async (req, res) => {
  const payload = validateProductPayload(req.body, { partial: true });
  const product = await productService.updateProduct(req.params.id, payload);

  res.json(product);
};

exports.deleteAdminProduct = async (req, res) => {
  await productService.deleteProduct(req.params.id);
  res.status(204).send();
};

exports.updateAdminProductStock = async (req, res) => {
  const payload = validateStockPayload(req.body);
  const product = await productService.updateProductStock(req.params.id, payload.stock);

  res.json(product);
};

exports.getAdminOrders = async (req, res) => {
  const orders = await orderService.listOrders(req.user);
  res.json(orders);
};

exports.updateAdminOrder = async (req, res) => {
  const payload = validateOrderStatusPayload(req.body);
  const order = await orderService.updateOrderStatus(req.params.id, payload);

  res.json(order);
};

exports.getAdminPaymentSettings = async (req, res) => {
  const settings = await paymentSettingsService.getPaymentSettings();
  res.json(settings);
};

exports.updateAdminPaymentSettings = async (req, res) => {
  const payload = validatePaymentSettingsPayload(req.body);
  const settings = await paymentSettingsService.updatePaymentSettings(payload);

  res.json(settings);
};
