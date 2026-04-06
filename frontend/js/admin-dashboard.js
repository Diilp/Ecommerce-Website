let selectedProductImages = [];
let selectedBankQrImage = "";
let adminProductsCache = [];
let adminOrdersCache = [];
const ADMIN_VIEW_META = Object.freeze({
  orders: {
    eyebrow: "Order Desk",
    title: "Active and recent customer orders",
    note: "Review new checkouts, update statuses, and keep customers informed from one compact workspace."
  },
  delivered: {
    eyebrow: "Delivered Orders",
    title: "Completed delivery history",
    note: "Track finished orders without mixing them into the live action queue."
  },
  "new-arrivals": {
    eyebrow: "New Arrivals",
    title: "Choose which products appear as fresh launches on the homepage",
    note: "Control the products that feel newest and most current to shoppers."
  },
  spotlight: {
    eyebrow: "Spotlight Items",
    title: "Choose the strongest products to feature first",
    note: "Curate the products customers see first on your featured spotlight page."
  },
  products: {
    eyebrow: "Catalog Updates",
    title: "Add, edit, and maintain products from one place",
    note: "Keep product edits, stock updates, and featured flags inside one tighter workflow."
  },
  payments: {
    eyebrow: "Payment Verification",
    title: "Review payments and keep customer updates in sync",
    note: "Verify online payment proofs, send quick status updates, and maintain payment instructions in one place."
  }
});

const ONLINE_PAYMENT_METHODS = new Set(["bank_transfer", "esewa"]);
const PAYMENT_REVIEW_STATUSES = ["payment_submitted", "paid", "payment_failed", "processing", "shipped", "delivered", "cancelled"];

function populateProductCategoryOptions(selectedValue = "") {
  const categorySelect = document.getElementById("product-category");

  if (!categorySelect || !window.storeUtils?.getStoreCategories) {
    return;
  }

  const categories = window.storeUtils.getStoreCategories();
  const trimmedSelectedValue = String(selectedValue || "").trim();
  const needsLegacyOption = trimmedSelectedValue && !categories.includes(trimmedSelectedValue);
  const options = [
    '<option value="">Select a category</option>',
    ...categories.map((category) => `<option value="${window.storeUtils.escapeHtml(category)}">${window.storeUtils.escapeHtml(category)}</option>`)
  ];

  if (needsLegacyOption) {
    options.push(`<option value="${window.storeUtils.escapeHtml(trimmedSelectedValue)}">${window.storeUtils.escapeHtml(trimmedSelectedValue)} (legacy)</option>`);
  }

  categorySelect.innerHTML = options.join("");
  categorySelect.value = trimmedSelectedValue;
}

function splitFeatures(value) {
  return String(value || "")
    .split(",")
    .map((feature) => feature.trim())
    .filter(Boolean);
}

function setMessage(elementId, text, type = "info") {
  const message = document.getElementById(elementId);

  if (!message) {
    return;
  }

  if (!text) {
    message.textContent = "";
    message.className = "form-message hidden";
    return;
  }

  message.textContent = text;
  message.className = `form-message is-${type}`;
}QQW  

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve("");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the selected image file."));
    reader.readAsDataURL(file);
  });
}

function updateSingleImagePreview(previewCardId, previewImageId, image) {
  const previewCard = document.getElementById(previewCardId);
  const previewImage = document.getElementById(previewImageId);

  if (!previewCard || !previewImage) {
    return;
  }

  previewCard.classList.toggle("hidden", !image);
  previewImage.src = image || "";
}

async function handleImageSelection(inputId, onLoaded, previewCardId, previewImageId) {
  const input = document.getElementById(inputId);

  if (!input?.files?.[0]) {
    onLoaded("");
    updateSingleImagePreview(previewCardId, previewImageId, "");
    return;
  }

  const image = await readFileAsDataUrl(input.files[0]);
  onLoaded(image);
  updateSingleImagePreview(previewCardId, previewImageId, image);
}

function updateProductImagePreview(images) {
  const previewCard = document.getElementById("product-image-preview-card");
  const previewGrid = document.getElementById("product-image-preview-grid");

  if (!previewCard || !previewGrid) {
    return;
  }

  previewCard.classList.toggle("hidden", !images.length);
  previewGrid.innerHTML = images
    .map((image, index) => `
      <div class="product-image-preview-item">
        <img class="image-preview product-image-preview-thumb" src="${window.storeUtils.escapeHtml(image)}" alt="Product preview ${index + 1}">
        <button class="product-image-preview-remove" type="button" data-admin-action="remove-product-image" data-remove-product-image="${index}" aria-label="Remove image ${index + 1}">&times;</button>
      </div>
    `)
    .join("");
}

function mergeProductImages(existingImages, newImages) {
  const mergedImages = [...existingImages];

  newImages.forEach((image) => {
    if (mergedImages.length >= 3) {
      return;
    }

    if (!mergedImages.includes(image)) {
      mergedImages.push(image);
    }
  });

  return mergedImages.slice(0, 3);
}

async function handleProductImageSelection(inputId, onLoaded) {
  const input = document.getElementById(inputId);
  const files = Array.from(input?.files || []).slice(0, 3);

  if (!files.length) {
    return;
  }

  const images = await Promise.all(files.map((file) => readFileAsDataUrl(file)));
  onLoaded(images);
  if (input) {
    input.value = "";
  }
}

function getProductPayload() {
  return {
    name: document.getElementById("product-name").value.trim(),
    price: Number(document.getElementById("product-price").value),
    description: document.getElementById("product-description").value.trim(),
    category: document.getElementById("product-category").value.trim(),
    image: selectedProductImages[0] || "",
    images: selectedProductImages.slice(0, 3),
    features: splitFeatures(document.getElementById("product-features").value),
    stock: Number(document.getElementById("product-stock").value),
    isSpotlight: document.getElementById("product-is-spotlight").checked,
    isNewArrival: document.getElementById("product-is-new-arrival").checked
  };
}

function getPaymentPayload() {
  return {
    bankName: document.getElementById("payment-bank-name").value.trim(),
    bankAccountName: document.getElementById("payment-bank-account-name").value.trim(),
    bankAccountNumber: document.getElementById("payment-bank-account-number").value.trim(),
    bankQrImage: selectedBankQrImage,
    esewaName: document.getElementById("payment-esewa-name").value.trim(),
    esewaId: document.getElementById("payment-esewa-id").value.trim(),
    whatsappNumber: document.getElementById("payment-whatsapp-number").value.trim()
  };
}

function resetProductForm() {
  document.getElementById("product-form").reset();
  document.getElementById("product-id").value = "";
  document.getElementById("product-form-title").textContent = "Add New Product";
  document.getElementById("product-submit-button").textContent = "Add Product";
  document.getElementById("cancel-product-edit").classList.add("hidden");
  populateProductCategoryOptions("");
  document.getElementById("product-is-spotlight").checked = false;
  document.getElementById("product-is-new-arrival").checked = false;
  selectedProductImages = [];
  updateProductImagePreview([]);
  setMessage("product-form-message", "");
  updateAdminRoute("products");
}

function fillProductForm(product) {
  switchAdminView("products", { productId: product.id });
  document.getElementById("product-id").value = product.id;
  document.getElementById("product-name").value = product.name;
  document.getElementById("product-price").value = product.price;
  document.getElementById("product-description").value = product.description;
  populateProductCategoryOptions(product.category);
  document.getElementById("product-features").value = (product.features || []).join(", ");
  document.getElementById("product-stock").value = product.stock;
  document.getElementById("product-is-spotlight").checked = Boolean(product.isSpotlight);
  document.getElementById("product-is-new-arrival").checked = Boolean(product.isNewArrival);
  document.getElementById("product-image-file").value = "";
  document.getElementById("product-form-title").textContent = "Edit Product";
  document.getElementById("product-submit-button").textContent = "Save Changes";
  document.getElementById("cancel-product-edit").classList.remove("hidden");
  selectedProductImages = Array.isArray(product.uploadedImages)
    ? product.uploadedImages.slice(0, 3)
    : [];
  updateProductImagePreview(selectedProductImages);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function getOpenOrders(orders = adminOrdersCache) {
  return orders.filter((order) => !["delivered", "cancelled"].includes(order.status));
}

function getDeliveredOrders(orders = adminOrdersCache) {
  return orders.filter((order) => order.status === "delivered");
}

function isOnlinePaymentOrder(order) {
  return ONLINE_PAYMENT_METHODS.has(order?.paymentMethod);
}

function getPaymentQueueOrders(orders = adminOrdersCache) {
  return orders.filter((order) => isOnlinePaymentOrder(order) && ["payment_submitted", "payment_failed"].includes(order.status));
}

function getPaymentHistoryOrders(orders = adminOrdersCache) {
  return orders.filter((order) => isOnlinePaymentOrder(order) && !["payment_submitted", "payment_failed"].includes(order.status));
}

function getSpotlightProducts(products = adminProductsCache) {
  return products.filter((product) => product.isSpotlight);
}

function getRegularProducts(products = adminProductsCache) {
  return products.filter((product) => !product.isSpotlight);
}

function getNewArrivalProducts(products = adminProductsCache) {
  return products.filter((product) => product.isNewArrival);
}

function getNonNewArrivalProducts(products = adminProductsCache) {
  return products.filter((product) => !product.isNewArrival);
}

function updateDashboardMetrics() {
  const productCount = document.getElementById("dashboard-product-count");
  const spotlightCount = document.getElementById("dashboard-spotlight-count");
  const newArrivalCount = document.getElementById("dashboard-new-arrival-count");
  const openOrderCount = document.getElementById("dashboard-open-order-count");
  const deliveredCount = document.getElementById("dashboard-delivered-count");
  const navProductCount = document.getElementById("admin-nav-products-count");
  const navSpotlightCount = document.getElementById("admin-nav-spotlight-count");
  const navNewArrivalCount = document.getElementById("admin-nav-new-arrival-count");
  const navOpenOrderCount = document.getElementById("admin-nav-orders-count");
  const navDeliveredCount = document.getElementById("admin-nav-delivered-count");
  const productTotal = adminProductsCache.length;
  const spotlightTotal = adminProductsCache.filter((product) => product.isSpotlight).length;
  const newArrivalTotal = getNewArrivalProducts().length;
  const openOrderTotal = getOpenOrders().length;
  const deliveredTotal = getDeliveredOrders().length;

  if (productCount) {
    productCount.textContent = String(productTotal);
  }

  if (spotlightCount) {
    spotlightCount.textContent = String(spotlightTotal);
  }

  if (newArrivalCount) {
    newArrivalCount.textContent = String(newArrivalTotal);
  }

  if (openOrderCount) {
    openOrderCount.textContent = String(openOrderTotal);
  }

  if (deliveredCount) {
    deliveredCount.textContent = String(deliveredTotal);
  }

  if (navProductCount) {
    navProductCount.textContent = String(productTotal);
  }

  if (navSpotlightCount) {
    navSpotlightCount.textContent = String(spotlightTotal);
  }

  if (navNewArrivalCount) {
    navNewArrivalCount.textContent = String(newArrivalTotal);
  }

  if (navOpenOrderCount) {
    navOpenOrderCount.textContent = String(openOrderTotal);
  }

  if (navDeliveredCount) {
    navDeliveredCount.textContent = String(deliveredTotal);
  }
}

function updateAdminRoute(viewName, productId = "") {
  const params = new URLSearchParams(window.location.search);

  if (viewName) {
    params.set("view", viewName);
  } else {
    params.delete("view");
  }

  if (productId) {
    params.set("product", productId);
  } else {
    params.delete("product");
  }

  const query = params.toString();
  const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}`;
  window.history.replaceState({}, "", nextUrl);
}

function updateAdminWorkspaceHeader(viewName) {
  const meta = ADMIN_VIEW_META[viewName] || ADMIN_VIEW_META.orders;
  const eyebrow = document.getElementById("admin-current-view-eyebrow");
  const title = document.getElementById("admin-current-view-title");
  const note = document.getElementById("admin-current-view-note");

  if (eyebrow) {
    eyebrow.textContent = meta.eyebrow;
  }

  if (title) {
    title.textContent = meta.title;
  }

  if (note) {
    note.textContent = meta.note;
  }
}

function switchAdminView(viewName = "orders", options = {}) {
  const { updateRoute = true, productId = "" } = options;

  document.querySelectorAll("[data-admin-view-button]").forEach((button) => {
    const isActive = button.dataset.adminViewButton === viewName;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-current", isActive ? "page" : "false");
  });

  document.querySelectorAll("[data-admin-view]").forEach((panel) => {
    panel.classList.toggle("hidden", panel.dataset.adminView !== viewName);
  });

  updateAdminWorkspaceHeader(viewName);

  if (updateRoute) {
    updateAdminRoute(viewName, productId);
  }
}

function applyDashboardRouteState() {
  const params = new URLSearchParams(window.location.search);
  const requestedView = params.get("view");
  const requestedProductId = params.get("product");
  const availableViews = new Set(["orders", "delivered", "new-arrivals", "spotlight", "products", "payments"]);

  if (requestedView && availableViews.has(requestedView)) {
    switchAdminView(requestedView, { updateRoute: false });
  } else {
    switchAdminView("orders", { updateRoute: false });
  }

  if (!requestedProductId) {
    return;
  }

  const product = adminProductsCache.find((entry) => entry.id === requestedProductId);

  if (product) {
    fillProductForm(product);
    return;
  }

  window.showToast?.("Product not found", "The selected product could not be opened from the dashboard link.");
}

function adminProductGalleryMarkup(product) {
  return window.storeUtils?.productVisualMarkup?.(product, "admin") || "";
}

function adminStockLabel(product) {
  return window.storeUtils?.escapeHtml?.(product.stockLabel || (Number(product.stock || 0) > 0 ? `${product.stock} in stock` : "Out of stock")) || "Out of stock";
}

function renderSpotlightProducts() {
  const container = document.getElementById("admin-spotlight-products-list");

  if (!container) {
    return;
  }

  if (!adminProductsCache.length) {
    container.innerHTML = `
      <article class="admin-list-card">
        <h3>No products available yet</h3>
        <p class="section-note">Add products first, then choose which ones should appear in the Spotlight section.</p>
      </article>
    `;
    return;
  }

  const spotlightProducts = getSpotlightProducts();
  const regularProducts = getRegularProducts();
  const sections = [
    {
      eyebrow: "Featured Now",
      title: `Live spotlight items (${spotlightProducts.length})`,
      note: "These products currently appear as your best, newest, or most attractive picks.",
      products: spotlightProducts,
      emptyMessage: "No products are featured yet. Add your strongest catalog items below."
    },
    {
      eyebrow: "Catalog Picks",
      title: "Available products to feature",
      note: "Promote items from here whenever you want to refresh your storefront spotlight.",
      products: regularProducts,
      emptyMessage: "Every current product is already featured in the Spotlight section."
    }
  ];

  container.innerHTML = sections.map((section) => `
    <article class="admin-list-card spotlight-section-card">
      <div class="spotlight-section-head">
        <div>
          <p class="eyebrow">${section.eyebrow}</p>
          <h3>${section.title}</h3>
        </div>
        <p class="section-note">${section.note}</p>
      </div>
      ${section.products.length ? `
        <div class="spotlight-product-grid">
          ${section.products.map((product, index) => `
            <article class="spotlight-product-card">
              <div class="admin-card-top">
                <div>
                  <h3>${window.storeUtils.escapeHtml(product.name)}</h3>
                  <p class="section-note">${window.storeUtils.escapeHtml(product.category)} | ${window.storeUtils.formatPrice(product.price)}</p>
                </div>
                <div class="cart-meta">
                  <span class="tag">${product.isSpotlight ? "Spotlight Live" : "Catalog"}</span>
                  <span class="tag">${adminStockLabel(product)}</span>
                </div>
              </div>
              ${adminProductGalleryMarkup(product)}
              <p>${window.storeUtils.escapeHtml(product.description)}</p>
              <p class="section-note">${window.storeUtils.escapeHtml((product.features || []).join(", ") || "No features listed")}</p>
              <div class="admin-actions">
                <button class="${product.isSpotlight ? "secondary-button" : "primary-button"}" type="button" data-admin-action="toggle-spotlight" data-product-id="${window.storeUtils.escapeHtml(product.id)}">
                  ${product.isSpotlight ? "Remove from Spotlight" : "Add to Spotlight"}
                </button>
                <button class="ghost-button" type="button" data-admin-action="edit-product" data-product-id="${window.storeUtils.escapeHtml(product.id)}">
                  Edit Product
                </button>
                <button class="ghost-button" type="button" data-admin-action="delete-product" data-product-id="${window.storeUtils.escapeHtml(product.id)}">
                  Delete
                </button>
              </div>
            </article>
          `).join("")}
        </div>
      ` : `
        <p class="section-note">${section.emptyMessage}</p>
      `}
    </article>
  `).join("");
}

function renderNewArrivalProducts() {
  const container = document.getElementById("admin-new-arrivals-list");

  if (!container) {
    return;
  }

  if (!adminProductsCache.length) {
    container.innerHTML = `
      <article class="admin-list-card">
        <h3>No products available yet</h3>
        <p class="section-note">Add products first, then choose which ones should appear as new arrivals.</p>
      </article>
    `;
    return;
  }

  const newArrivalProducts = getNewArrivalProducts();
  const regularProducts = getNonNewArrivalProducts();
  const sections = [
    {
      eyebrow: "Live New Arrivals",
      title: `Homepage new arrivals (${newArrivalProducts.length})`,
      note: "These products are currently marked as new arrivals for the customer dashboard.",
      products: newArrivalProducts,
      emptyMessage: "No products are marked as new arrivals yet."
    },
    {
      eyebrow: "Catalog Pool",
      title: "Available products to mark as new arrivals",
      note: "Use this list when you want to push a newly added or newly stocked product to the homepage.",
      products: regularProducts,
      emptyMessage: "Every current product is already marked as a new arrival."
    }
  ];

  container.innerHTML = sections.map((section) => `
    <article class="admin-list-card spotlight-section-card">
      <div class="spotlight-section-head">
        <div>
          <p class="eyebrow">${section.eyebrow}</p>
          <h3>${section.title}</h3>
        </div>
        <p class="section-note">${section.note}</p>
      </div>
      ${section.products.length ? `
        <div class="spotlight-product-grid">
          ${section.products.map((product, index) => `
            <article class="spotlight-product-card">
              <div class="admin-card-top">
                <div>
                  <h3>${window.storeUtils.escapeHtml(product.name)}</h3>
                  <p class="section-note">${window.storeUtils.escapeHtml(product.category)} | ${window.storeUtils.formatPrice(product.price)}</p>
                </div>
                <div class="cart-meta">
                  <span class="tag">${product.isNewArrival ? "New Arrival" : "Catalog"}</span>
                  <span class="tag">${adminStockLabel(product)}</span>
                </div>
              </div>
              ${adminProductGalleryMarkup(product)}
              <p>${window.storeUtils.escapeHtml(product.description)}</p>
              <p class="section-note">${window.storeUtils.escapeHtml((product.features || []).join(", ") || "No features listed")}</p>
              <div class="admin-actions">
                <button class="${product.isNewArrival ? "secondary-button" : "primary-button"}" type="button" data-admin-action="toggle-new-arrival" data-product-id="${window.storeUtils.escapeHtml(product.id)}">
                  ${product.isNewArrival ? "Remove New Arrival" : "Add New Arrival"}
                </button>
                <button class="ghost-button" type="button" data-admin-action="edit-product" data-product-id="${window.storeUtils.escapeHtml(product.id)}">
                  Edit Product
                </button>
              </div>
            </article>
          `).join("")}
        </div>
      ` : `
        <p class="section-note">${section.emptyMessage}</p>
      `}
    </article>
  `).join("");
}

function fillPaymentSettings(settings) {
  document.getElementById("payment-bank-name").value = settings.bankName || "";
  document.getElementById("payment-bank-account-name").value = settings.bankAccountName || "";
  document.getElementById("payment-bank-account-number").value = settings.bankAccountNumber || "";
  document.getElementById("payment-esewa-name").value = settings.esewaName || "";
  document.getElementById("payment-esewa-id").value = settings.esewaId || "";
  document.getElementById("payment-whatsapp-number").value = settings.whatsappNumber || "";
  document.getElementById("payment-bank-qr-file").value = "";
  selectedBankQrImage = settings.bankQrImage || "";
  updateSingleImagePreview("payment-bank-qr-preview-card", "payment-bank-qr-preview", selectedBankQrImage);
}

function adminPaymentSummaryMarkup(order) {
  const payment = order.paymentDetailsSnapshot || {};
  const submission = order.paymentSubmission || {};
  const methodLabel = payment.label || order.paymentMethod || "Not specified";

  if (order.paymentMethod === "bank_transfer") {
    return `
      <div class="admin-list-card">
        <p class="eyebrow">Payment</p>
        <p><strong>Method:</strong> ${window.storeUtils.escapeHtml(methodLabel)}</p>
        <p><strong>Bank:</strong> ${window.storeUtils.escapeHtml(payment.bankName || "Not added")}</p>
        <p><strong>Account No:</strong> ${window.storeUtils.escapeHtml(payment.bankAccountNumber || "Not added")}</p>
        <p><strong>Sender:</strong> ${window.storeUtils.escapeHtml(submission.payerName || "Not submitted")}</p>
        <p><strong>Reference:</strong> ${window.storeUtils.escapeHtml(submission.referenceNumber || "Not submitted")}</p>
        <p><strong>Paid At:</strong> ${window.storeUtils.escapeHtml(submission.paidAt || "Not submitted")}</p>
        ${submission.proofImage ? `<img class="payment-qr-image" src="${window.storeUtils.escapeHtml(submission.proofImage)}" alt="Customer payment proof">` : "<p class=\"section-note\">Customer has not uploaded payment proof yet.</p>"}
        ${submission.verifiedAt ? `<p class="section-note">Verified on ${new Date(submission.verifiedAt).toLocaleString()}</p>` : ""}
      </div>
    `;
  }

  if (order.paymentMethod === "esewa") {
    return `
      <div class="admin-list-card">
        <p class="eyebrow">Payment</p>
        <p><strong>Method:</strong> ${window.storeUtils.escapeHtml(methodLabel)}</p>
        <p><strong>eSewa ID:</strong> ${window.storeUtils.escapeHtml(payment.esewaId || "Not added")}</p>
        <p><strong>Sender:</strong> ${window.storeUtils.escapeHtml(submission.payerName || "Not submitted")}</p>
        <p><strong>Reference:</strong> ${window.storeUtils.escapeHtml(submission.referenceNumber || "Not submitted")}</p>
        <p><strong>Paid At:</strong> ${window.storeUtils.escapeHtml(submission.paidAt || "Not submitted")}</p>
        ${submission.proofImage ? `<img class="payment-qr-image" src="${window.storeUtils.escapeHtml(submission.proofImage)}" alt="Customer payment proof">` : "<p class=\"section-note\">Customer has not uploaded payment proof yet.</p>"}
        ${submission.verifiedAt ? `<p class="section-note">Verified on ${new Date(submission.verifiedAt).toLocaleString()}</p>` : ""}
      </div>
    `;
  }

  return `
    <div class="admin-list-card">
      <p class="eyebrow">Payment</p>
      <p><strong>Method:</strong> ${window.storeUtils.escapeHtml(methodLabel)}</p>
    </div>
  `;
}

function adminDeliverySummaryMarkup(order) {
  const address = order.shippingAddress || {};
  const addressParts = [
    address.addressLine1,
    address.addressLine2,
    address.landmark ? `Landmark: ${address.landmark}` : "",
    address.city,
    address.district,
    address.province,
    address.country,
    address.postalCode
  ].filter(Boolean);

  return `
    <div class="admin-list-card">
      <p class="eyebrow">Delivery Details</p>
      <p><strong>Receiver:</strong> ${window.storeUtils.escapeHtml(address.fullName || order.customer?.name || "Not added")}</p>
      <p><strong>Phone:</strong> ${window.storeUtils.escapeHtml(address.phoneNumber || "Not added")}</p>
      <p><strong>Address:</strong> ${window.storeUtils.escapeHtml(addressParts.join(", ") || "Not added")}</p>
    </div>
  `;
}

function adminOrderMessageMarkup(order, options = {}) {
  const { deliveredView = false } = options;

  return `
    <div class="admin-list-card">
      <p class="eyebrow">${deliveredView ? "Delivery Update" : "Order Update"}</p>
      <p>${window.storeUtils.escapeHtml(order.adminMessage || (deliveredView ? "No delivery note added yet." : "No admin message yet."))}</p>
      <p class="section-note">Last updated ${new Date(order.updatedAt || order.createdAt).toLocaleString()}</p>
    </div>
  `;
}

async function loadAdminProducts() {
  const container = document.getElementById("admin-products-list");

  if (!container) {
    return [];
  }

  container.innerHTML = "<p class=\"section-note\">Loading products...</p>";

  try {
    const products = await window.authStore.apiRequest("/admin/products");
    adminProductsCache = Array.isArray(products)
      ? products.map((product, index) => window.storeUtils?.enhanceProduct?.(product, index) || product)
      : [];
    updateDashboardMetrics();
    renderSpotlightProducts();
    renderNewArrivalProducts();

    if (!adminProductsCache.length) {
      container.innerHTML = `
        <article class="admin-list-card">
          <h3>No products yet</h3>
          <p class="section-note">Create the first product using the form on the left.</p>
        </article>
      `;
      return [];
    }

    container.innerHTML = adminProductsCache
      .map((product, index) => `
        <article class="admin-list-card">
          <div class="admin-card-top">
            <div>
              <h3>${window.storeUtils.escapeHtml(product.name)}</h3>
              <p class="section-note">${window.storeUtils.escapeHtml(product.category)} | ${window.storeUtils.formatPrice(product.price)}</p>
            </div>
            <div class="cart-meta">
              ${product.isSpotlight ? '<span class="tag">Spotlight</span>' : ""}
              ${product.isNewArrival ? '<span class="tag">New Arrival</span>' : ""}
              <span class="tag">${adminStockLabel(product)}</span>
            </div>
          </div>
          ${adminProductGalleryMarkup(product)}
          <p>${window.storeUtils.escapeHtml(product.description)}</p>
          <p class="section-note">${window.storeUtils.escapeHtml((product.features || []).join(", ") || "No features listed")}</p>
          <div class="admin-actions">
            <button class="${product.isNewArrival ? "secondary-button" : "primary-button"}" type="button" data-admin-action="toggle-new-arrival" data-product-id="${window.storeUtils.escapeHtml(product.id)}">
              ${product.isNewArrival ? "Remove New Arrival" : "Add New Arrival"}
            </button>
            <button class="${product.isSpotlight ? "secondary-button" : "primary-button"}" type="button" data-admin-action="toggle-spotlight" data-product-id="${window.storeUtils.escapeHtml(product.id)}">
              ${product.isSpotlight ? "Remove Spotlight" : "Add to Spotlight"}
            </button>
            <button class="secondary-button" type="button" data-admin-action="edit-product" data-product-id="${window.storeUtils.escapeHtml(product.id)}">Edit</button>
            <button class="secondary-button" type="button" data-admin-action="stock-product" data-product-id="${window.storeUtils.escapeHtml(product.id)}">Update Stock</button>
            <button class="ghost-button" type="button" data-admin-action="delete-product" data-product-id="${window.storeUtils.escapeHtml(product.id)}">Delete</button>
          </div>
        </article>
      `)
      .join("");

    return adminProductsCache;
  } catch (error) {
    adminProductsCache = [];
    updateDashboardMetrics();
    renderSpotlightProducts();
    renderNewArrivalProducts();
    container.innerHTML = `<p class="form-message is-error">${window.storeUtils.escapeHtml(error.message)}</p>`;
    return [];
  }
}

function renderAdminOrderList(container, orders, options = {}) {
  const { deliveredView = false } = options;

  if (!container) {
    return;
  }

  if (!orders.length) {
    container.innerHTML = deliveredView
      ? `
        <article class="admin-list-card">
          <h3>No delivered orders yet</h3>
          <p class="section-note">Orders marked as delivered will appear here.</p>
        </article>
      `
      : `
        <article class="admin-list-card">
          <h3>No active orders right now</h3>
          <p class="section-note">New customer orders will appear here once checkout happens.</p>
        </article>
      `;
    return [];
  }

  container.innerHTML = orders
    .map((order) => `
      <article class="admin-list-card" data-admin-order-card="${window.storeUtils.escapeHtml(order.id)}">
        <div class="admin-card-top">
          <div>
            <h3>Order ${window.storeUtils.escapeHtml(order.id)}</h3>
            <p class="section-note">${window.storeUtils.escapeHtml(order.customer?.name || "Customer")} | ${window.storeUtils.escapeHtml(order.customer?.email || "No email")} | ${window.storeUtils.formatPrice(order.totalAmount || order.total)}</p>
            <p class="section-note">User ID: ${window.storeUtils.escapeHtml(order.userId || "Unknown")}</p>
          </div>
          <span class="tag">${window.storeUtils.escapeHtml(order.status)}</span>
        </div>
        <p class="section-note">Products: ${order.items.map((item) => `${window.storeUtils.escapeHtml(item.name)} x${item.quantity}`).join(", ")}</p>
        ${adminDeliverySummaryMarkup(order)}
        ${adminPaymentSummaryMarkup(order)}
        ${adminOrderMessageMarkup(order, { deliveredView })}
        ${deliveredView ? "" : `
          <div class="admin-form-grid">
            <label>
              Status
              <select data-order-status>
                ${["pending", "payment_submitted", "paid", "payment_failed", "processing", "shipped", "delivered", "cancelled"].map((status) => `
                  <option value="${status}" ${status === order.status ? "selected" : ""}>${status}</option>
                `).join("")}
              </select>
            </label>
            <label>
              Admin Message
              <input type="text" data-order-message value="${window.storeUtils.escapeHtml(order.adminMessage || "")}" placeholder="Your order is being processed">
            </label>
          </div>
          <div class="admin-actions">
            <button class="primary-button" type="button" data-admin-action="update-order" data-order-id="${window.storeUtils.escapeHtml(order.id)}">Update Order</button>
          </div>
        `}
      </article>
    `)
    .join("");
}

function renderAdminPaymentVerification() {
  const queueContainer = document.getElementById("admin-payment-verification-list");
  const historyContainer = document.getElementById("admin-payment-history-list");
  const queueOrders = getPaymentQueueOrders(adminOrdersCache);
  const historyOrders = getPaymentHistoryOrders(adminOrdersCache);

  if (queueContainer) {
    queueContainer.innerHTML = queueOrders.length
      ? queueOrders.map((order) => `
        <article class="admin-list-card" data-admin-payment-card="${window.storeUtils.escapeHtml(order.id)}">
          <div class="admin-card-top">
            <div>
              <h3>Order ${window.storeUtils.escapeHtml(order.id)}</h3>
              <p class="section-note">${window.storeUtils.escapeHtml(order.customer?.name || "Customer")} | ${window.storeUtils.escapeHtml(order.customer?.email || "No email")} | ${window.storeUtils.formatPrice(order.totalAmount || order.total)}</p>
            </div>
            <span class="tag">${window.storeUtils.escapeHtml(order.status)}</span>
          </div>
          <p class="section-note">Products: ${order.items.map((item) => `${window.storeUtils.escapeHtml(item.name)} x${item.quantity}`).join(", ")}</p>
          ${adminPaymentSummaryMarkup(order)}
          ${adminDeliverySummaryMarkup(order)}
          ${adminOrderMessageMarkup(order)}
          <div class="admin-form-grid">
            <label>
              Payment Status
              <select data-payment-status-input>
                ${PAYMENT_REVIEW_STATUSES.map((status) => `
                  <option value="${status}" ${status === order.status ? "selected" : ""}>${status}</option>
                `).join("")}
              </select>
            </label>
            <label>
              Customer Update
              <input type="text" data-payment-message-input value="${window.storeUtils.escapeHtml(order.adminMessage || "")}" placeholder="Payment received and verified.">
            </label>
          </div>
          <div class="admin-actions">
            <button class="primary-button" type="button" data-admin-action="verify-payment" data-order-id="${window.storeUtils.escapeHtml(order.id)}">Mark Successful</button>
            <button class="secondary-button" type="button" data-admin-action="fail-payment" data-order-id="${window.storeUtils.escapeHtml(order.id)}">Mark Failed</button>
            <button class="ghost-button" type="button" data-admin-action="save-payment-review" data-order-id="${window.storeUtils.escapeHtml(order.id)}">Save Update</button>
          </div>
        </article>
      `).join("")
      : `
        <article class="admin-list-card">
          <h3>No payments waiting</h3>
          <p class="section-note">New bank transfer and eSewa submissions will appear here for review.</p>
        </article>
      `;
  }

  if (historyContainer) {
    historyContainer.innerHTML = historyOrders.length
      ? historyOrders.map((order) => `
        <article class="admin-list-card">
          <div class="admin-card-top">
            <div>
              <h3>Order ${window.storeUtils.escapeHtml(order.id)}</h3>
              <p class="section-note">${window.storeUtils.escapeHtml(order.customer?.name || "Customer")} | ${window.storeUtils.escapeHtml(order.customer?.email || "No email")} | ${window.storeUtils.formatPrice(order.totalAmount || order.total)}</p>
            </div>
            <span class="tag">${window.storeUtils.escapeHtml(order.status)}</span>
          </div>
          <p class="section-note">Products: ${order.items.map((item) => `${window.storeUtils.escapeHtml(item.name)} x${item.quantity}`).join(", ")}</p>
          ${adminPaymentSummaryMarkup(order)}
          ${adminOrderMessageMarkup(order, { deliveredView: order.status === "delivered" })}
        </article>
      `).join("")
      : `
        <article class="admin-list-card">
          <h3>No payment history yet</h3>
          <p class="section-note">Verified and resolved online payments will collect here.</p>
        </article>
      `;
  }
}

async function loadAdminOrders() {
  const activeContainer = document.getElementById("admin-orders-list");
  const deliveredContainer = document.getElementById("admin-delivered-orders-list");

  if (!activeContainer && !deliveredContainer) {
    return [];
  }

  if (activeContainer) {
    activeContainer.innerHTML = "<p class=\"section-note\">Loading orders...</p>";
  }

  if (deliveredContainer) {
    deliveredContainer.innerHTML = "<p class=\"section-note\">Loading delivered orders...</p>";
  }

  try {
    const orders = await window.authStore.apiRequest("/admin/orders");
    adminOrdersCache = Array.isArray(orders) ? orders : [];
    updateDashboardMetrics();

    renderAdminOrderList(activeContainer, getOpenOrders(adminOrdersCache));
    renderAdminOrderList(deliveredContainer, getDeliveredOrders(adminOrdersCache), { deliveredView: true });
    renderAdminPaymentVerification();

    return adminOrdersCache;
  } catch (error) {
    adminOrdersCache = [];
    updateDashboardMetrics();
    if (activeContainer) {
      activeContainer.innerHTML = `<p class="form-message is-error">${window.storeUtils.escapeHtml(error.message)}</p>`;
    }
    if (deliveredContainer) {
      deliveredContainer.innerHTML = `<p class="form-message is-error">${window.storeUtils.escapeHtml(error.message)}</p>`;
    }
    renderAdminPaymentVerification();
    return [];
  }
}

async function loadPaymentSettings() {
  try {
    const settings = await window.authStore.apiRequest("/admin/payment-settings");
    fillPaymentSettings(settings);
    return settings;
  } catch (error) {
    setMessage("payment-settings-message", error.message, "error");
    return null;
  }
}

async function submitProductForm(event) {
  event.preventDefault();

  const productId = document.getElementById("product-id").value;
  const payload = getProductPayload();
  const isEditing = Boolean(productId);

  try {
    setMessage("product-form-message", isEditing ? "Saving product changes..." : "Creating product...", "info");

    await window.authStore.apiRequest(isEditing ? `/admin/products/${productId}` : "/admin/products", {
      method: isEditing ? "PUT" : "POST",
      body: JSON.stringify(payload)
    });

    setMessage("product-form-message", isEditing ? "Product updated successfully." : "Product added successfully.", "success");
    resetProductForm();
    await loadAdminProducts();
    await window.productStore.loadProducts({ force: true });
  } catch (error) {
    setMessage("product-form-message", error.message, "error");
  }
}

async function submitPaymentSettingsForm(event) {
  event.preventDefault();

  try {
    setMessage("payment-settings-message", "Saving payment settings...", "info");
    await window.authStore.apiRequest("/admin/payment-settings", {
      method: "PUT",
      body: JSON.stringify(getPaymentPayload())
    });
    setMessage("payment-settings-message", "Payment settings saved successfully.", "success");
  } catch (error) {
    setMessage("payment-settings-message", error.message, "error");
  }
}

async function saveOrderUpdate(orderId, status, adminMessage, options = {}) {
  const {
    successTitle = "Order updated",
    successMessage = "Status and message saved."
  } = options;

  await window.authStore.apiRequest(`/admin/orders/${orderId}`, {
    method: "PUT",
    body: JSON.stringify({ status, adminMessage })
  });

  await loadAdminOrders();
  window.showToast?.(successTitle, successMessage);
}

async function handleDashboardClick(event) {
  const actionButton = event.target.closest("[data-admin-action]");

  if (!actionButton) {
    return;
  }

  const action = actionButton.dataset.adminAction;

  if (action === "edit-product") {
    const product = adminProductsCache.find((entry) => entry.id === actionButton.dataset.productId);
    if (product) {
      fillProductForm(product);
    }
    return;
  }

  if (action === "remove-product-image") {
    const imageIndex = Number(actionButton.dataset.removeProductImage || -1);

    if (imageIndex < 0) {
      return;
    }

    selectedProductImages = selectedProductImages.filter((_, index) => index !== imageIndex);
    updateProductImagePreview(selectedProductImages);
    return;
  }

  if (action === "toggle-spotlight") {
    const product = adminProductsCache.find((entry) => entry.id === actionButton.dataset.productId);

    if (!product) {
      window.showToast?.("Product not found", "Refresh the dashboard and try again.");
      return;
    }

    try {
      await window.authStore.apiRequest(`/admin/products/${product.id}`, {
        method: "PUT",
        body: JSON.stringify({ isSpotlight: !product.isSpotlight })
      });
      await loadAdminProducts();
      await window.productStore.loadProducts({ force: true });
      window.showToast?.(
        product.isSpotlight ? "Spotlight updated" : "Added to spotlight",
        product.isSpotlight
          ? "The product was removed from the Spotlight list."
          : "The product now appears in the Spotlight list."
      );
    } catch (error) {
      window.showToast?.("Spotlight update failed", error.message);
    }
    return;
  }

  if (action === "toggle-new-arrival") {
    const product = adminProductsCache.find((entry) => entry.id === actionButton.dataset.productId);

    if (!product) {
      window.showToast?.("Product not found", "Refresh the dashboard and try again.");
      return;
    }

    try {
      await window.authStore.apiRequest(`/admin/products/${product.id}`, {
        method: "PUT",
        body: JSON.stringify({ isNewArrival: !product.isNewArrival })
      });
      await loadAdminProducts();
      await window.productStore.loadProducts({ force: true });
      window.showToast?.(
        product.isNewArrival ? "New arrival updated" : "Added to new arrivals",
        product.isNewArrival
          ? "The product was removed from the customer dashboard new arrivals."
          : "The product now appears in the customer dashboard new arrivals."
      );
    } catch (error) {
      window.showToast?.("New arrival update failed", error.message);
    }
    return;
  }

  if (action === "delete-product") {
    if (!window.confirm("Delete this product?")) {
      return;
    }

    try {
      await window.authStore.apiRequest(`/admin/products/${actionButton.dataset.productId}`, {
        method: "DELETE"
      });
      await loadAdminProducts();
      await window.productStore.loadProducts({ force: true });
      window.showToast?.("Product deleted", "The product was removed.");
    } catch (error) {
      window.showToast?.("Delete failed", error.message);
    }
    return;
  }

  if (action === "stock-product") {
    const stock = window.prompt("Enter stock quantity or type 'out':");
    if (stock === null) {
      return;
    }

    const normalizedStock = String(stock).trim().toLowerCase();
    const nextStock = ["out", "out of stock", "sold out"].includes(normalizedStock)
      ? 0
      : Number(stock);

    try {
      await window.authStore.apiRequest(`/admin/products/${actionButton.dataset.productId}/stock`, {
        method: "PATCH",
        body: JSON.stringify({ stock: nextStock })
      });
      await loadAdminProducts();
      await window.productStore.loadProducts({ force: true });
      window.showToast?.("Stock updated", nextStock === 0 ? "Product marked out of stock." : "Product quantity was updated.");
    } catch (error) {
      window.showToast?.("Stock update failed", error.message);
    }
    return;
  }

  if (action === "update-order") {
    const orderId = actionButton.dataset.orderId;
    const orderCard = actionButton.closest("[data-admin-order-card]");
    const status = orderCard?.querySelector("[data-order-status]")?.value;
    const adminMessage = orderCard?.querySelector("[data-order-message]")?.value || "";

    try {
      await saveOrderUpdate(orderId, status, adminMessage);
    } catch (error) {
      window.showToast?.("Order update failed", error.message);
    }
    return;
  }

  if (action === "verify-payment" || action === "fail-payment" || action === "save-payment-review") {
    const orderId = actionButton.dataset.orderId;
    const paymentCard = actionButton.closest("[data-admin-payment-card]");
    const selectedStatus = paymentCard?.querySelector("[data-payment-status-input]")?.value || "payment_submitted";
    const messageInput = paymentCard?.querySelector("[data-payment-message-input]");
    const fallbackMessage = action === "verify-payment"
      ? "Payment successful. Your order is now verified."
      : action === "fail-payment"
        ? "Payment verification failed. Please recheck the payment details or upload proof again."
        : "";
    const status = action === "verify-payment"
      ? "paid"
      : action === "fail-payment"
        ? "payment_failed"
        : selectedStatus;
    const adminMessage = (messageInput?.value || "").trim() || fallbackMessage;

    try {
      await saveOrderUpdate(orderId, status, adminMessage, {
        successTitle: action === "verify-payment" ? "Payment verified" : action === "fail-payment" ? "Payment marked failed" : "Payment update saved",
        successMessage: action === "verify-payment"
          ? "The customer was updated that payment was successful."
          : action === "fail-payment"
            ? "The customer was updated that payment verification failed."
            : "Payment status and message were saved."
      });
    } catch (error) {
      window.showToast?.("Payment update failed", error.message);
    }
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  if (!window.authStore?.requireAdminAuth({ redirect: "admin-dashboard.html" })) {
    return;
  }

  const productForm = document.getElementById("product-form");
  const paymentForm = document.getElementById("payment-settings-form");
  const cancelEditButton = document.getElementById("cancel-product-edit");
  const refreshProductsButton = document.getElementById("refresh-products-button");
  const refreshOrdersButton = document.getElementById("refresh-orders-button");
  const refreshDeliveredOrdersButton = document.getElementById("refresh-delivered-orders-button");
  const refreshNewArrivalsButton = document.getElementById("refresh-new-arrivals-button");
  const refreshSpotlightProductsButton = document.getElementById("refresh-spotlight-products-button");
  const refreshPaymentVerificationButton = document.getElementById("refresh-payment-verification-button");
  const refreshPaymentSettingsButton = document.getElementById("refresh-payment-settings-button");
  const productImageFileInput = document.getElementById("product-image-file");
  const paymentBankQrFileInput = document.getElementById("payment-bank-qr-file");

  if (!productForm || !paymentForm) {
    return;
  }

  populateProductCategoryOptions("");

  await window.productStore.loadProducts({ force: true }).catch(() => []);
  await Promise.all([
    loadAdminProducts(),
    loadAdminOrders(),
    loadPaymentSettings()
  ]);
  applyDashboardRouteState();

  productForm.addEventListener("submit", submitProductForm);
  paymentForm.addEventListener("submit", submitPaymentSettingsForm);
  cancelEditButton?.addEventListener("click", resetProductForm);
  refreshProductsButton?.addEventListener("click", loadAdminProducts);
  refreshOrdersButton?.addEventListener("click", loadAdminOrders);
  refreshDeliveredOrdersButton?.addEventListener("click", loadAdminOrders);
  refreshNewArrivalsButton?.addEventListener("click", loadAdminProducts);
  refreshSpotlightProductsButton?.addEventListener("click", loadAdminProducts);
  refreshPaymentVerificationButton?.addEventListener("click", loadAdminOrders);
  refreshPaymentSettingsButton?.addEventListener("click", loadPaymentSettings);
  document.querySelectorAll("[data-admin-view-button]").forEach((button) => {
    button.addEventListener("click", () => {
      switchAdminView(button.dataset.adminViewButton);
    });
  });
  productImageFileInput?.addEventListener("change", async () => {
    try {
      await handleProductImageSelection("product-image-file", (images) => {
        selectedProductImages = mergeProductImages(selectedProductImages, images);
        updateProductImagePreview(selectedProductImages);
      });
    } catch (error) {
      setMessage("product-form-message", error.message, "error");
    }
  });
  paymentBankQrFileInput?.addEventListener("change", async () => {
    try {
      await handleImageSelection("payment-bank-qr-file", (image) => {
        selectedBankQrImage = image;
      }, "payment-bank-qr-preview-card", "payment-bank-qr-preview");
    } catch (error) {
      setMessage("payment-settings-message", error.message, "error");
    }
  });
  if (!new URLSearchParams(window.location.search).get("view")) {
    switchAdminView("orders");
  }
  document.addEventListener("click", handleDashboardClick);
});
