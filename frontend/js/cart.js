const CART_STORAGE_KEY = "electroshop-cart";
const BUY_NOW_STORAGE_KEY = "electroshop-buy-now";
const PAYMENT_SETTINGS_API_URL = `${window.electroshopConfig?.apiBaseUrl || "http://localhost:5000/api"}/payment-settings`;
const DELIVERY_CHARGE = 20;
const CASH_ON_DELIVERY_CHARGE = 20;

let cartProductsCache = [];
let cartLineItemsCache = [];
let cartSubtotalCache = 0;
let paymentSettingsCache = {
  bankName: "",
  bankAccountName: "",
  bankAccountNumber: "",
  bankQrImage: "",
  esewaId: "",
  esewaName: "",
  whatsappNumber: ""
};
let checkoutOtpState = {
  sent: false,
  email: ""
};
let selectedPaymentProofImage = "";

function isCartAllowed() {
  const session = window.authStore?.getSession();
  return session?.user?.role === "customer";
}

function normalizeCart(rawCart) {
  if (!Array.isArray(rawCart)) {
    return [];
  }

  const merged = new Map();

  rawCart.forEach((entry) => {
    let id;
    let quantity;

    if (typeof entry === "number" || typeof entry === "string") {
      id = String(entry);
      quantity = 1;
    } else if (entry && typeof entry === "object") {
      id = String(entry.id || "").trim();
      quantity = Number(entry.quantity);
    }

    if (!id || !Number.isFinite(quantity) || quantity < 1) {
      return;
    }

    const currentQuantity = merged.get(id) || 0;
    merged.set(id, currentQuantity + Math.floor(quantity));
  });

  return Array.from(merged.entries()).map(([id, quantity]) => ({ id, quantity }));
}

function readCart() {
  if (!isCartAllowed()) {
    localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }

  try {
    const stored = JSON.parse(localStorage.getItem(CART_STORAGE_KEY));
    return normalizeCart(stored);
  } catch (error) {
    return [];
  }
}

function readBuyNowCart() {
  if (!isCartAllowed()) {
    sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
    return [];
  }

  try {
    const stored = JSON.parse(sessionStorage.getItem(BUY_NOW_STORAGE_KEY));
    return normalizeCart(stored);
  } catch (error) {
    return [];
  }
}

function writeCart(cart) {
  if (!isCartAllowed()) {
    localStorage.removeItem(CART_STORAGE_KEY);
    updateCartCount();
    return;
  }

  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  updateCartCount();
}

function writeBuyNowCart(cart) {
  if (!isCartAllowed()) {
    sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
    return;
  }

  sessionStorage.setItem(BUY_NOW_STORAGE_KEY, JSON.stringify(cart));
}

function clearCart(options = {}) {
  const { silent = false } = options;
  writeCart([]);

  if (!silent) {
    resetCheckoutOtpState();
  }
}

function clearBuyNow() {
  sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
}

function getCartItemCount(cart = readCart()) {
  return cart.reduce((total, item) => total + item.quantity, 0);
}

function isBuyNowMode() {
  return new URLSearchParams(window.location.search).get("mode") === "buy-now";
}

function readActiveCart() {
  return isBuyNowMode() ? readBuyNowCart() : readCart();
}

function writeActiveCart(cart) {
  if (isBuyNowMode()) {
    writeBuyNowCart(cart);
    return;
  }

  writeCart(cart);
}

function updateCartCount() {
  const count = isCartAllowed() ? getCartItemCount() : 0;
  document.querySelectorAll("[data-cart-count]").forEach((element) => {
    element.textContent = count;
  });
}

function showToast(title, message) {
  let stack = document.querySelector(".toast-stack");

  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    document.body.appendChild(stack);
  }

  const toast = document.createElement("div");
  const heading = document.createElement("strong");
  const copy = document.createElement("span");

  toast.className = "toast";
  heading.textContent = title;
  copy.textContent = message;
  toast.append(heading, copy);
  stack.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
    if (!stack.children.length) {
      stack.remove();
    }
  }, 2600);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve("");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the selected payment proof image."));
    reader.readAsDataURL(file);
  });
}

function addToCart(id, quantity = 1) {
  if (!window.authStore?.isAuthenticated()) {
    showToast("Sign in required", "Please sign in as a customer before adding items to the cart.");
    window.authStore?.requireAuth({
      redirect: `${window.location.pathname.split("/").pop() || "index.html"}${window.location.search || ""}`
    });
    return false;
  }

  if (!isCartAllowed()) {
    showToast("Customer account needed", "Only customer accounts can use the shopping cart.");
    return false;
  }

  const normalizedId = String(id);
  const cart = readCart();
  const existingItem = cart.find((item) => item.id === normalizedId);

  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    cart.push({ id: normalizedId, quantity });
  }

  writeCart(cart);

  const productName = window.storeUtils?.getProductById(normalizedId)?.name || "Item";
  showToast("Added to cart", `${productName} is ready in your cart.`);
  return true;
}

function buyNow(id, quantity = 1) {
  if (!window.authStore?.isAuthenticated()) {
    showToast("Sign in required", "Please sign in as a customer before buying now.");
    window.authStore?.requireAuth({
      redirect: `${window.location.pathname.split("/").pop() || "index.html"}${window.location.search || ""}`
    });
    return false;
  }

  if (!isCartAllowed()) {
    showToast("Customer account needed", "Only customer accounts can place product orders.");
    return false;
  }

  const normalizedId = String(id);
  const normalizedQuantity = Math.max(1, Math.floor(Number(quantity) || 1));
  writeBuyNowCart([{ id: normalizedId, quantity: normalizedQuantity }]);

  const productName = window.storeUtils?.getProductById(normalizedId)?.name || "Item";
  showToast("Buy now", `${productName} is ready for checkout.`);
  window.location.href = window.authStore?.buildAppUrl("cart.html?mode=buy-now") || "cart.html?mode=buy-now";
  return true;
}

function removeFromCart(id) {
  const normalizedId = String(id);
  const nextCart = readActiveCart().filter((item) => item.id !== normalizedId);
  writeActiveCart(nextCart);
  renderCartPage();
}

function changeCartQuantity(id, amount) {
  const normalizedId = String(id);
  const cart = readActiveCart();
  const target = cart.find((item) => item.id === normalizedId);

  if (!target) {
    return;
  }

  target.quantity += amount;

  if (target.quantity <= 0) {
    removeFromCart(normalizedId);
    return;
  }

  writeActiveCart(cart);
  renderCartPage();
}

function getSelectedPaymentMethod() {
  return document.querySelector('input[name="checkout-payment-method"]:checked')?.value || "cash_on_delivery";
}

function calculateCheckoutTotals(subtotal, paymentMethod) {
  const shippingCost = DELIVERY_CHARGE;
  const codCharge = paymentMethod === "cash_on_delivery" ? CASH_ON_DELIVERY_CHARGE : 0;

  return {
    shippingCost,
    codCharge,
    totalAmount: subtotal + shippingCost + codCharge
  };
}

function setCheckoutMessage(text, type = "info") {
  const message = document.getElementById("checkout-message");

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
}

function syncPaymentProofPreview() {
  const previewCard = document.getElementById("checkout-payment-proof-preview-card");
  const previewImage = document.getElementById("checkout-payment-proof-preview");

  if (!previewCard || !previewImage) {
    return;
  }

  previewCard.classList.toggle("hidden", !selectedPaymentProofImage);
  previewImage.src = selectedPaymentProofImage || "";
}

function resetPaymentProofState(options = {}) {
  const { clearImage = true, clearFields = false } = options;
  const proofFileInput = document.getElementById("checkout-payment-proof-file");

  if (clearImage) {
    selectedPaymentProofImage = "";
  }

  if (proofFileInput) {
    proofFileInput.value = "";
  }

  if (clearFields) {
    const payerNameInput = document.getElementById("checkout-payment-payer-name");
    const referenceInput = document.getElementById("checkout-payment-reference");
    const paidAtInput = document.getElementById("checkout-payment-paid-at");

    if (payerNameInput) {
      payerNameInput.value = "";
    }

    if (referenceInput) {
      referenceInput.value = "";
    }

    if (paidAtInput) {
      paidAtInput.value = "";
    }
  }

  syncPaymentProofPreview();
}

function syncOtpPanel() {
  const otpPanel = document.getElementById("checkout-otp-panel");
  const otpHint = document.getElementById("checkout-otp-hint");
  const placeOrderButton = document.getElementById("place-order-button");

  if (!otpPanel || !otpHint || !placeOrderButton) {
    return;
  }

  otpPanel.classList.toggle("hidden", !checkoutOtpState.sent);
  placeOrderButton.disabled = !checkoutOtpState.sent;

  if (!checkoutOtpState.sent) {
    otpHint.textContent = "Send the OTP to your registered email, then enter it here to complete checkout.";
    return;
  }

  otpHint.textContent = `OTP sent to ${checkoutOtpState.email}. Enter the code from your email to place the order.`;
}

function resetCheckoutOtpState(options = {}) {
  const { clearMessage = true, clearInput = true } = options;
  const otpInput = document.getElementById("checkout-otp");

  checkoutOtpState = {
    sent: false,
    email: ""
  };

  if (clearInput && otpInput) {
    otpInput.value = "";
  }

  if (clearMessage) {
    setCheckoutMessage("");
  }

  syncOtpPanel();
}

function readCheckoutPayload() {
  const session = window.authStore?.getSession();
  const fullName = document.getElementById("checkout-full-name")?.value.trim() || session?.user?.name || "";
  const phoneNumber = document.getElementById("checkout-phone-number")?.value.trim() || "";
  const addressLine1 = document.getElementById("checkout-address-line1")?.value.trim() || "";
  const addressLine2 = document.getElementById("checkout-address-line2")?.value.trim() || "";
  const landmark = document.getElementById("checkout-landmark")?.value.trim() || "";
  const city = document.getElementById("checkout-city")?.value.trim() || "";
  const district = document.getElementById("checkout-district")?.value.trim() || "";
  const province = document.getElementById("checkout-province")?.value.trim() || "";
  const country = document.getElementById("checkout-country")?.value.trim() || "Nepal";
  const postalCode = document.getElementById("checkout-postal-code")?.value.trim() || "";
  const paymentMethod = getSelectedPaymentMethod();
  const payerName = document.getElementById("checkout-payment-payer-name")?.value.trim() || "";
  const referenceNumber = document.getElementById("checkout-payment-reference")?.value.trim() || "";
  const paidAt = document.getElementById("checkout-payment-paid-at")?.value.trim() || "";

  if (!fullName) {
    throw new Error("Enter the receiver full name before continuing.");
  }

  if (!phoneNumber) {
    throw new Error("Enter a contact phone number for delivery.");
  }

  if (!addressLine1) {
    throw new Error("Enter the main delivery address.");
  }

  if (!landmark) {
    throw new Error("Add a landmark so the delivery location is easy to find.");
  }

  if (!city || !district || !province) {
    throw new Error("Fill in city, district, and province before continuing.");
  }

  if (paymentMethod !== "cash_on_delivery") {
    if (!payerName) {
      throw new Error("Enter the sender or payer name used for the online payment.");
    }

    if (!referenceNumber) {
      throw new Error("Enter the online payment reference, transaction ID, or voucher number.");
    }

    if (!paidAt) {
      throw new Error("Select when you completed the online payment.");
    }

    if (!selectedPaymentProofImage) {
      throw new Error("Upload the payment proof screenshot or receipt image before continuing.");
    }
  }

  return {
    paymentMethod,
    paymentSubmission: paymentMethod === "cash_on_delivery"
      ? {
        payerName: "",
        referenceNumber: "",
        paidAt: "",
        proofImage: ""
      }
      : {
        payerName,
        referenceNumber,
        paidAt,
        proofImage: selectedPaymentProofImage
      },
    shippingAddress: {
      fullName,
      phoneNumber,
      addressLine1,
      addressLine2,
      landmark,
      city,
      district,
      province,
      country,
      postalCode
    }
  };
}

async function loadPaymentSettings() {
  try {
    const response = await fetch(PAYMENT_SETTINGS_API_URL);
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload?.error || payload?.message || "Unable to load payment settings.");
    }

    return payload;
  } catch (error) {
    return {
      bankName: "",
      bankAccountName: "",
      bankAccountNumber: "",
      bankQrImage: "",
      esewaId: "",
      esewaName: "",
      whatsappNumber: ""
    };
  }
}

function buildPaymentMethodListMarkup(settings) {
  const hasBankInfo = settings.bankName || settings.bankAccountName || settings.bankAccountNumber || settings.bankQrImage;
  const hasEsewaInfo = settings.esewaId || settings.esewaName;
  const bankTransferAvailable = Boolean(settings.bankName && settings.bankAccountName && settings.bankAccountNumber);
  const esewaAvailable = Boolean(settings.esewaName && settings.esewaId);

  return `
    <div class="payment-method-list">
      <label class="payment-method-option">
        <input type="radio" name="checkout-payment-method" value="cash_on_delivery" checked>
        <span class="payment-method-card">
          <strong>Cash on Delivery</strong>
          <small>Pay when your order arrives. Includes an extra NPR 20 COD handling fee.</small>
        </span>
      </label>
      <label class="payment-method-option">
        <input type="radio" name="checkout-payment-method" value="bank_transfer" ${bankTransferAvailable ? "" : "disabled"}>
        <span class="payment-method-card">
          <strong>Bank Transfer</strong>
          <small>${bankTransferAvailable ? "Use the seller bank details below and complete payment online." : hasBankInfo ? "Complete seller bank details are required before bank transfer can be used." : "Seller has not added bank details yet."}</small>
        </span>
      </label>
      <label class="payment-method-option">
        <input type="radio" name="checkout-payment-method" value="esewa" ${esewaAvailable ? "" : "disabled"}>
        <span class="payment-method-card">
          <strong>eSewa</strong>
          <small>${esewaAvailable ? "Use the seller eSewa details below and complete payment online." : hasEsewaInfo ? "Complete seller eSewa details are required before this method can be used." : "Seller has not added eSewa details yet."}</small>
        </span>
      </label>
    </div>
  `;
}

function buildSelectedPaymentMethodMarkup(settings, paymentMethod) {
  if (paymentMethod === "cash_on_delivery") {
    return `
      <article class="admin-list-card">
        <p class="eyebrow">Cash on Delivery</p>
        <p>Pay when the order reaches you. Your total includes the NPR 20 cash handling fee.</p>
      </article>
    `;
  }

  const heading = paymentMethod === "bank_transfer" ? "Bank Transfer Details" : "eSewa Payment Details";
  const proofTitle = paymentMethod === "bank_transfer" ? "Bank Transfer Confirmation" : "eSewa Payment Confirmation";
  const detailsMarkup = paymentMethod === "bank_transfer"
    ? `
      <article class="admin-list-card">
        <p class="eyebrow">${heading}</p>
        <p><strong>Bank:</strong> ${window.storeUtils.escapeHtml(settings.bankName || "Not added yet")}</p>
        <p><strong>Account Name:</strong> ${window.storeUtils.escapeHtml(settings.bankAccountName || "Not added yet")}</p>
        <p><strong>Account No:</strong> ${window.storeUtils.escapeHtml(settings.bankAccountNumber || "Not added yet")}</p>
        ${settings.bankQrImage ? `<img class="payment-qr-image" src="${window.storeUtils.escapeHtml(settings.bankQrImage)}" alt="Bank QR">` : "<p class=\"section-note\">Bank QR scanner image not added yet.</p>"}
      </article>
    `
    : `
      <article class="admin-list-card">
        <p class="eyebrow">${heading}</p>
        <p><strong>eSewa Name:</strong> ${window.storeUtils.escapeHtml(settings.esewaName || "Not added yet")}</p>
        <p><strong>eSewa ID:</strong> ${window.storeUtils.escapeHtml(settings.esewaId || "Not added yet")}</p>
        <p class="section-note">Complete the payment in your eSewa app, then upload the receipt below.</p>
      </article>
    `;

  return `
    <div class="payment-info-grid">
      ${detailsMarkup}
      <article class="admin-list-card">
        <p class="eyebrow">${proofTitle}</p>
        <div class="checkout-form">
          <label>
            Sender / Payer Name
            <input id="checkout-payment-payer-name" data-payment-proof-field type="text" placeholder="Name used while paying">
          </label>
          <label>
            Transaction / Reference Number
            <input id="checkout-payment-reference" data-payment-proof-field type="text" placeholder="e.g. TXN123456 or voucher ID">
          </label>
          <label>
            Payment Date & Time
            <input id="checkout-payment-paid-at" data-payment-proof-field type="datetime-local">
          </label>
          <label>
            Upload Payment Proof
            <input id="checkout-payment-proof-file" type="file" accept="image/*">
          </label>
          <div class="image-preview-card hidden" id="checkout-payment-proof-preview-card">
            <img id="checkout-payment-proof-preview" class="image-preview" alt="Payment proof preview">
          </div>
          <p class="section-note">We will review this proof and verify the payment from the admin dashboard before shipping.</p>
        </div>
      </article>
    </div>
  `;
}

function updateSelectedPaymentMethodUI() {
  const selectedPaymentDetails = document.getElementById("selected-payment-details");

  if (!selectedPaymentDetails) {
    return;
  }

  selectedPaymentDetails.innerHTML = buildSelectedPaymentMethodMarkup(paymentSettingsCache, getSelectedPaymentMethod());
  syncPaymentProofPreview();
}

function updateCheckoutSummaryTotals() {
  const paymentMethod = getSelectedPaymentMethod();
  const { shippingCost, codCharge, totalAmount } = calculateCheckoutTotals(cartSubtotalCache, paymentMethod);
  const shippingElement = document.getElementById("summary-shipping-charge");
  const codElement = document.getElementById("summary-cod-charge");
  const totalElement = document.getElementById("summary-total-amount");

  if (shippingElement) {
    shippingElement.textContent = window.storeUtils.formatPrice(shippingCost);
  }

  if (codElement) {
    codElement.textContent = codCharge > 0 ? window.storeUtils.formatPrice(codCharge) : "NPR 0";
  }

  if (totalElement) {
    totalElement.textContent = window.storeUtils.formatPrice(totalAmount);
  }
}

function buildCheckoutMarkup(itemCount, fullName, email) {
  const totals = calculateCheckoutTotals(cartSubtotalCache, "cash_on_delivery");

  return `
    <p class="eyebrow">Order Summary</p>
    <h3>Ready for checkout</h3>
    <div class="summary-lines">
      <div class="summary-line">
        <span>Items</span>
        <span>${itemCount}</span>
      </div>
      <div class="summary-line">
        <span>Subtotal</span>
        <span>${window.storeUtils.formatPrice(cartSubtotalCache)}</span>
      </div>
      <div class="summary-line">
        <span>Delivery Charge</span>
        <span id="summary-shipping-charge">${window.storeUtils.formatPrice(totals.shippingCost)}</span>
      </div>
      <div class="summary-line">
        <span>Cash on Delivery Fee</span>
        <span id="summary-cod-charge">${window.storeUtils.formatPrice(totals.codCharge)}</span>
      </div>
      <div class="summary-line total">
        <span>Total</span>
        <span id="summary-total-amount">${window.storeUtils.formatPrice(totals.totalAmount)}</span>
      </div>
    </div>
    <div class="cart-meta">
      <span class="tag">Currency: NPR</span>
      <span class="tag">Delivery: NPR 20</span>
      <span class="tag">Payment: Online / COD</span>
    </div>
    <div class="checkout-form">
      <label>
        Full Name
        <input id="checkout-full-name" data-checkout-field type="text" value="${window.storeUtils.escapeHtml(fullName)}" placeholder="Receiver full name">
      </label>
      <label>
        Phone Number
        <input id="checkout-phone-number" data-checkout-field type="tel" placeholder="98XXXXXXXX">
      </label>
      <label>
        Address Line 1
        <input id="checkout-address-line1" data-checkout-field type="text" placeholder="House number, street, area">
      </label>
      <label>
        Address Line 2
        <input id="checkout-address-line2" data-checkout-field type="text" placeholder="Apartment, floor, or optional extra detail">
      </label>
      <label>
        Landmark
        <input id="checkout-landmark" data-checkout-field type="text" placeholder="Near temple, school, chowk, etc.">
      </label>
      <div class="checkout-grid">
        <label>
          City / Municipality
          <input id="checkout-city" data-checkout-field type="text" placeholder="Kathmandu">
        </label>
        <label>
          District
          <input id="checkout-district" data-checkout-field type="text" placeholder="Kathmandu">
        </label>
      </div>
      <div class="checkout-grid">
        <label>
          Province
          <input id="checkout-province" data-checkout-field type="text" placeholder="Bagmati Province">
        </label>
        <label>
          Country
          <input id="checkout-country" data-checkout-field type="text" value="Nepal" placeholder="Nepal">
        </label>
      </div>
      <label>
        Postal Code
        <input id="checkout-postal-code" data-checkout-field type="text" placeholder="44600">
      </label>
    </div>
    <div class="payment-settings-panel">
      <p class="eyebrow">Payment Options</p>
      ${buildPaymentMethodListMarkup(paymentSettingsCache)}
      <div id="selected-payment-details"></div>
    </div>
    <div class="payment-settings-panel">
      <p class="eyebrow">Order Confirmation</p>
      <p class="section-note">We will send the checkout OTP to your registered email: ${window.storeUtils.escapeHtml(email || "your account email")}.</p>
      <p class="form-message hidden" id="checkout-message" role="status" aria-live="polite"></p>
      <div class="summary-actions">
        <button class="secondary-button full-width" type="button" data-cart-action="request-order-otp">Send OTP to Confirm Order</button>
      </div>
      <div class="checkout-otp-panel hidden" id="checkout-otp-panel">
        <label>
          Order OTP
          <input id="checkout-otp" type="text" inputmode="numeric" maxlength="6" placeholder="Enter the 6-digit OTP">
        </label>
        <p class="section-note" id="checkout-otp-hint">Send the OTP to your registered email, then enter it here to complete checkout.</p>
      </div>
      <div class="summary-actions">
        <button class="primary-button full-width" type="button" id="place-order-button" data-cart-action="checkout" disabled>Verify OTP & Place Order</button>
        <a class="secondary-button full-width" href="index.html">Continue Shopping</a>
      </div>
    </div>
  `;
}

async function renderCartPage() {
  const itemsContainer = document.getElementById("cart-items");
  const summaryContainer = document.getElementById("cart-summary");
  const emptyState = document.getElementById("empty-cart");

  if (!itemsContainer || !summaryContainer || !emptyState || !window.storeUtils || !window.productStore) {
    return;
  }

  if (!window.authStore?.isAuthenticated()) {
    cartSubtotalCache = 0;
    clearCart({ silent: true });
    clearBuyNow();
    itemsContainer.innerHTML = "";
    summaryContainer.innerHTML = "";
    summaryContainer.classList.add("hidden");
    emptyState.classList.remove("hidden");
    emptyState.innerHTML = `
      <p class="eyebrow">Sign In Required</p>
      <h2>Your cart is available after customer sign-in.</h2>
      <p>Please sign in first. We do not keep products in the cart when no user is logged in.</p>
      <div class="hero-actions">
        <a class="primary-button" href="login.html?redirect=cart.html">Sign In to Continue</a>
      </div>
    `;
    return;
  }

  if (!isCartAllowed()) {
    cartSubtotalCache = 0;
    clearCart({ silent: true });
    clearBuyNow();
    itemsContainer.innerHTML = "";
    summaryContainer.innerHTML = "";
    summaryContainer.classList.add("hidden");
    emptyState.classList.remove("hidden");
    emptyState.innerHTML = `
      <p class="eyebrow">Customer Account Needed</p>
      <h2>The cart is only available for buyer accounts.</h2>
      <p>Sign in with a customer account to add products and place orders.</p>
    `;
    return;
  }

  let products = [];

  try {
    products = await window.productStore.loadProducts();
  } catch (error) {
    itemsContainer.innerHTML = `
      <section class="empty-state">
        <p class="eyebrow">Cart Unavailable</p>
        <h2>We could not load the current product catalog.</h2>
        <p>${window.storeUtils.escapeHtml(error.message || "Please try again later.")}</p>
      </section>
    `;
    summaryContainer.innerHTML = "";
    summaryContainer.classList.add("hidden");
    emptyState.classList.add("hidden");
    return;
  }

  const cart = readActiveCart();
  cartProductsCache = products;
  cartLineItemsCache = cart
    .map((item) => {
      const product = products.find((entry) => entry.id === item.id);
      if (!product) {
        return null;
      }

      return {
        item,
        product,
        total: product.price * item.quantity
      };
    })
    .filter(Boolean);

  if (!cartLineItemsCache.length) {
    cartSubtotalCache = 0;
    summaryContainer.innerHTML = "";
    itemsContainer.innerHTML = "";
    summaryContainer.classList.add("hidden");
    emptyState.classList.remove("hidden");
    emptyState.innerHTML = `
      <p class="eyebrow">Cart Empty</p>
      <h2>${isBuyNowMode() ? "Your instant checkout item is empty." : "Your cart is waiting for your next electronics pick."}</h2>
      <p>${isBuyNowMode() ? "Choose a product and use Buy Now to jump straight to checkout." : "Browse phones, laptops, TVs, wearables, and audio gear to start building your order."}</p>
      <div class="hero-actions">
        <a class="primary-button" href="index.html">Continue Shopping</a>
      </div>
    `;
    return;
  }

  cartSubtotalCache = cartLineItemsCache.reduce((sum, lineItem) => sum + lineItem.total, 0);
  summaryContainer.classList.remove("hidden");
  emptyState.classList.add("hidden");

  itemsContainer.innerHTML = cartLineItemsCache
    .map(({ item, product, total }) => `
      <article class="cart-item ${isBuyNowMode() ? "cart-item-checkout" : ""}">
        ${window.storeUtils.productVisualMarkup(product, isBuyNowMode() ? "checkout" : "cart")}
        <div class="cart-copy">
          <div>
            <div class="cart-topline">
              <span class="tag">${window.storeUtils.escapeHtml(product.category)}</span>
              <span class="price">${window.storeUtils.formatPrice(total)}</span>
            </div>
            <h3>${window.storeUtils.escapeHtml(product.name)}</h3>
            <p>${window.storeUtils.escapeHtml(product.description)}</p>
          </div>

          <div class="cart-meta">
            <span class="tag">${window.storeUtils.formatPrice(product.price)} each</span>
            <span class="tag">${window.storeUtils.escapeHtml(product.stockLabel)}</span>
          </div>

          <div class="detail-actions">
            <div class="quantity-control">
              <button class="quantity-button" type="button" data-cart-action="decrease" data-product-id="${window.storeUtils.escapeHtml(product.id)}">-</button>
              <span class="quantity-value">${item.quantity}</span>
              <button class="quantity-button" type="button" data-cart-action="increase" data-product-id="${window.storeUtils.escapeHtml(product.id)}">+</button>
            </div>
            <a class="ghost-button" href="product.html?id=${encodeURIComponent(product.id)}">View Product</a>
            <button class="secondary-button" type="button" data-cart-action="remove" data-product-id="${window.storeUtils.escapeHtml(product.id)}">Remove</button>
          </div>
        </div>
      </article>
    `)
    .join("");

  paymentSettingsCache = await loadPaymentSettings();
  selectedPaymentProofImage = "";
  resetCheckoutOtpState();

  const itemCount = cartLineItemsCache.reduce((sum, lineItem) => sum + lineItem.item.quantity, 0);
  const session = window.authStore?.getSession();
  const fullName = session?.user?.name || "";
  const email = session?.user?.email || "";

  summaryContainer.innerHTML = buildCheckoutMarkup(itemCount, fullName, email);
  updateCheckoutSummaryTotals();
  updateSelectedPaymentMethodUI();
  syncOtpPanel();
}

async function requestOrderOtp() {
  if (!window.authStore?.isAuthenticated()) {
    showToast("Sign in required", "Sign in before requesting an order OTP.");
    window.authStore?.requireAuth({ redirect: "cart.html" });
    return;
  }

  const session = window.authStore.getSession();

  if (session.user.role !== "customer") {
    showToast("Customer account needed", "Place orders with a customer account.");
    return;
  }

  const cart = readActiveCart();

  if (!cart.length) {
    showToast("Cart empty", "Add a product before requesting an order OTP.");
    return;
  }

  try {
    const checkoutDetails = readCheckoutPayload();
    setCheckoutMessage("Sending the confirmation OTP to your registered email...", "info");

    const response = await window.authStore.apiRequest("/orders/request-otp", {
      method: "POST",
      body: JSON.stringify({
        ...checkoutDetails,
        items: cart.map((item) => ({
          productId: item.id,
          quantity: item.quantity
        }))
      })
    });

    checkoutOtpState = {
      sent: true,
      email: response.email
    };

    syncOtpPanel();
    updateCheckoutSummaryTotals();

    const message = `OTP sent to ${response.email}. Enter it below to place the order.`;

    setCheckoutMessage(message, "success");
    showToast("Order OTP", "Confirmation code sent.");
    document.getElementById("checkout-otp")?.focus();
  } catch (error) {
    resetCheckoutOtpState({ clearMessage: false });
    setCheckoutMessage(error.message, "error");
    showToast("Order OTP", error.message);
  }
}

async function checkout() {
  if (!window.authStore?.isAuthenticated()) {
    showToast("Sign in required", "Sign in before continuing to checkout.");
    window.authStore?.requireAuth({ redirect: "cart.html" });
    return;
  }

  const session = window.authStore.getSession();

  if (session.user.role !== "customer") {
    showToast("Customer account needed", "Place orders with a customer account.");
    return;
  }

  const cart = readActiveCart();

  if (!cart.length) {
    showToast("Cart empty", "Add a product before placing an order.");
    return;
  }

  const otp = document.getElementById("checkout-otp")?.value.trim() || "";

  if (!checkoutOtpState.sent || !otp) {
    setCheckoutMessage("Send the order OTP first, then enter the code to confirm checkout.", "error");
    return;
  }

  try {
    const checkoutDetails = readCheckoutPayload();
    const orderPayload = {
      ...checkoutDetails,
      otp,
      items: cart.map((item) => ({
        productId: item.id,
        quantity: item.quantity
      }))
    };

    const order = await window.authStore.apiRequest("/orders", {
      method: "POST",
      body: JSON.stringify(orderPayload)
    });

    if (isBuyNowMode()) {
      clearBuyNow();
    } else {
      clearCart();
    }
    resetCheckoutOtpState();
    await renderCartPage();
    showToast("Order placed", `Order ${order.id} is now ${order.status}.`);
    window.location.href = window.authStore?.buildAppUrl("user/orders.html") || "user/orders.html";
  } catch (error) {
    setCheckoutMessage(error.message, "error");
    showToast("Checkout", error.message);
  }
}

document.addEventListener("click", (event) => {
  const actionElement = event.target.closest("[data-cart-action]");
  if (!actionElement) {
    return;
  }

  const action = actionElement.dataset.cartAction;
  const productId = actionElement.dataset.productId;

  if (action === "increase") {
    changeCartQuantity(productId, 1);
    return;
  }

  if (action === "decrease") {
    changeCartQuantity(productId, -1);
    return;
  }

  if (action === "remove") {
    removeFromCart(productId);
    return;
  }

  if (action === "request-order-otp") {
    requestOrderOtp();
    return;
  }

  if (action === "checkout") {
    checkout();
  }
});

document.addEventListener("input", (event) => {
  if (event.target.matches("[data-checkout-field], [data-payment-proof-field], #checkout-otp")) {
    if (event.target.id !== "checkout-otp") {
      resetCheckoutOtpState();
    }
  }
});

document.addEventListener("change", (event) => {
  if (event.target.matches('input[name="checkout-payment-method"]')) {
    updateCheckoutSummaryTotals();
    resetPaymentProofState({ clearImage: true, clearFields: true });
    updateSelectedPaymentMethodUI();
    resetCheckoutOtpState();
    return;
  }

  if (event.target.matches("#checkout-payment-proof-file")) {
    readFileAsDataUrl(event.target.files?.[0])
      .then((image) => {
        selectedPaymentProofImage = image;
        syncPaymentProofPreview();
        resetCheckoutOtpState();
      })
      .catch((error) => {
        selectedPaymentProofImage = "";
        syncPaymentProofPreview();
        setCheckoutMessage(error.message, "error");
      });
  }
});

document.addEventListener("DOMContentLoaded", () => {
  updateCartCount();
  renderCartPage();
});

document.addEventListener("electroshop:auth-changed", () => {
  if (!isCartAllowed()) {
    clearCart({ silent: true });
    clearBuyNow();
  }

  updateCartCount();

  if (document.getElementById("cart-items")) {
    renderCartPage();
  }
});

window.addToCart = addToCart;
window.buyNow = buyNow;
window.updateCartCount = updateCartCount;
window.showToast = showToast;
window.cartStore = {
  buyNow,
  clearCart,
  clearBuyNow,
  readCart,
  updateCartCount
};
