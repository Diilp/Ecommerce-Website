const productService = require("../services/productService");
const { validateProductPayload } = require("../utils/validators");

exports.getProducts = async (req, res) => {
  const products = await productService.listProducts({
    category: req.query.category,
    search: req.query.search
  });

  res.json(products);
};

exports.getProductById = async (req, res) => {
  const product = await productService.getProductById(req.params.id);
  res.json(product);
};

exports.createProduct = async (req, res) => {
  const payload = validateProductPayload(req.body);
  const product = await productService.createProduct(payload);

  res.status(201).json(product);
};

exports.updateProduct = async (req, res) => {
  const payload = validateProductPayload(req.body, { partial: true });
  const product = await productService.updateProduct(req.params.id, payload);

  res.json(product);
};

exports.deleteProduct = async (req, res) => {
  await productService.deleteProduct(req.params.id);
  res.status(204).send();
};
