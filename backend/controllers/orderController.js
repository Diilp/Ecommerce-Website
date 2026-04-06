const orderService = require("../services/orderService");
const {
  validateOrderOtpRequestPayload,
  validateOrderConfirmationPayload,
  validateOrderStatusPayload
} = require("../utils/validators");

exports.getOrders = async (req, res) => {
  const orders = await orderService.listOrders(req.user);
  res.json(orders);
};

exports.getMyOrders = async (req, res) => {
  const orders = await orderService.listOrders({
    ...req.user,
    role: "customer"
  });
  res.json(orders);
};

exports.getOrderById = async (req, res) => {
  const order = await orderService.getOrderById(req.params.id, req.user);
  res.json(order);
};

exports.requestOrderOtp = async (req, res) => {
  const payload = validateOrderOtpRequestPayload(req.body);
  const result = await orderService.requestOrderOtp(req.user, payload);

  res.json(result);
};

exports.createOrder = async (req, res) => {
  const payload = validateOrderConfirmationPayload(req.body);
  const order = await orderService.createOrder(req.user, payload);

  res.status(201).json(order);
};

exports.updateOrderStatus = async (req, res) => {
  const payload = validateOrderStatusPayload(req.body);
  const order = await orderService.updateOrderStatus(req.params.id, payload);

  res.json(order);
};
