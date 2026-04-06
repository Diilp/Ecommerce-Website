function getAuthCopy(mode, role) {
  if (mode === "register" && role === "admin") {
    return {
      eyebrow: "Admin Setup",
      title: "Create the seller account",
      description: "Send a one-time code to the admin email, verify it, and create the single seller account for this store.",
      submitLabel: "Verify OTP & Create Admin",
      switchLabel: "Back to Sign In"
    };
  }

  if (mode === "register") {
    return {
      eyebrow: "Create Account",
      title: "Start your customer profile",
      description: "Create your customer account, verify your email once with an OTP, and use your password for future sign-ins.",
      submitLabel: "Verify OTP & Create Account",
      switchLabel: "Back to Sign In"
    };
  }

  if (role === "admin") {
    return {
      eyebrow: "Admin Sign In",
      title: "Seller access",
      description: "Sign in as the store admin to manage the seller side of the shop.",
      submitLabel: "Sign In as Admin",
      switchLabel: "Create Account"
    };
  }

  return {
    eyebrow: "Sign In",
    title: "Welcome back",
    description: "Sign in with your email and password to continue shopping your favorite electronics.",
    submitLabel: "Sign In",
    switchLabel: "Create Account"
  };
}

function setMessage(text, type = "info") {
  const message = document.getElementById("form-message");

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

function resetAdminOtpState(form, options = {}) {
  const otpField = document.getElementById("otp-field");
  const sendOtpButton = document.getElementById("send-otp-button");
  const otpInput = form?.querySelector('input[name="otp"]');
  const { clearMessage = false } = options;

  if (form) {
    delete form.dataset.adminOtpSent;
    delete form.dataset.adminOtpEmail;
  }

  if (otpField) {
    otpField.classList.add("hidden");
  }

  if (otpInput) {
    otpInput.value = "";
  }

  if (sendOtpButton) {
    sendOtpButton.textContent = "Send OTP to Email";
    sendOtpButton.disabled = false;
  }

  if (clearMessage) {
    setMessage("");
  }
}

function resetCustomerRegistrationOtpState(form, options = {}) {
  const customerRegistrationOtpField = document.getElementById("customer-registration-otp-field");
  const customerRegistrationOtpInput = form?.querySelector('input[name="customerRegistrationOtp"]');
  const sendOtpButton = document.getElementById("send-customer-registration-otp-button");
  const { clearMessage = false } = options;

  if (form) {
    delete form.dataset.customerRegistrationOtpSent;
    delete form.dataset.customerRegistrationOtpEmail;
  }

  customerRegistrationOtpField?.classList.add("hidden");

  if (customerRegistrationOtpInput) {
    customerRegistrationOtpInput.value = "";
  }

  if (sendOtpButton) {
    sendOtpButton.textContent = "Send OTP to Email";
    sendOtpButton.disabled = false;
  }

  if (clearMessage) {
    setMessage("");
  }
}

function syncAuthPanels(mode = "") {
  const choicePanel = document.getElementById("auth-choice-panel");
  const flowPanel = document.getElementById("auth-flow-panel");
  const session = window.authStore?.getSession();
  const showFlow = !session && (mode === "login" || mode === "register");
  const showChoice = !session && !showFlow;

  choicePanel?.classList.toggle("hidden", !showChoice);
  flowPanel?.classList.toggle("hidden", !showFlow);
}

function showAuthChoice(form, options = {}) {
  const { clearMessage = false } = options;

  if (form) {
    delete form.dataset.mode;
  }

  syncAuthPanels("");

  if (clearMessage) {
    setMessage("");
  }
}

function setSelectedRole(role) {
  const normalizedRole = role === "admin" ? "admin" : "customer";
  const targetInput = document.querySelector(`input[name="role"][value="${normalizedRole}"]`);

  if (targetInput) {
    targetInput.checked = true;
  }
}

function updateAuthView(mode) {
  const form = document.getElementById("auth-form");
  const selectedRoleInput = form?.querySelector('input[name="role"]:checked');
  const nameField = document.getElementById("name-field");
  const adminOtpPanel = document.getElementById("admin-otp-panel");
  const otpField = document.getElementById("otp-field");
  const customerRegistrationOtpPanel = document.getElementById("customer-registration-otp-panel");
  const customerRegistrationOtpField = document.getElementById("customer-registration-otp-field");
  const submitButton = document.getElementById("submit-button");
  const switchButton = document.getElementById("switch-button");
  const eyebrow = document.getElementById("auth-eyebrow");
  const title = document.getElementById("auth-title");
  const description = document.getElementById("auth-description");
  const passwordInput = form?.querySelector('input[name="password"]');
  const sessionPanel = document.getElementById("auth-session-panel");
  const otpInput = form?.querySelector('input[name="otp"]');
  const customerRegistrationOtpInput = form?.querySelector('input[name="customerRegistrationOtp"]');

  if (!form || !selectedRoleInput || !submitButton || !switchButton || !eyebrow || !title || !description) {
    return;
  }

  const normalizedMode = mode === "register" ? "register" : "login";
  const role = selectedRoleInput.value || "customer";
  const copy = getAuthCopy(normalizedMode, role);
  const isRegister = normalizedMode === "register";
  const isAdminRegistration = isRegister && role === "admin";
  const isCustomerRegistration = isRegister && role === "customer";
  const session = window.authStore?.getSession();

  form.dataset.mode = normalizedMode;
  syncAuthPanels(normalizedMode);

  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.authMode === normalizedMode);
  });

  if (sessionPanel) {
    sessionPanel.classList.toggle("hidden", !session);
  }

  eyebrow.textContent = copy.eyebrow;
  title.textContent = copy.title;
  description.textContent = copy.description;
  submitButton.textContent = copy.submitLabel;
  switchButton.textContent = copy.switchLabel;

  nameField.classList.toggle("hidden", !isRegister);
  adminOtpPanel?.classList.toggle("hidden", !isAdminRegistration);
  otpField?.classList.toggle("hidden", !isAdminRegistration || form.dataset.adminOtpSent !== "true");
  customerRegistrationOtpPanel?.classList.toggle("hidden", !isCustomerRegistration);
  customerRegistrationOtpField?.classList.toggle("hidden", !isCustomerRegistration || form.dataset.customerRegistrationOtpSent !== "true");

  passwordInput?.setAttribute("autocomplete", isRegister ? "new-password" : "current-password");

  if (!isAdminRegistration) {
    resetAdminOtpState(form);
  } else if (otpInput && form.dataset.adminOtpSent === "true") {
    otpInput.placeholder = "Enter the 6-digit code from your email";
  }

  if (!isCustomerRegistration) {
    resetCustomerRegistrationOtpState(form);
  } else if (customerRegistrationOtpInput && form.dataset.customerRegistrationOtpSent === "true") {
    customerRegistrationOtpInput.placeholder = "Enter the 6-digit code from your email";
  }

  setMessage("");
}

function populateSessionPanel() {
  const session = window.authStore?.getSession();
  const sessionPanel = document.getElementById("auth-session-panel");
  const sessionName = document.getElementById("session-name");
  const sessionDetails = document.getElementById("session-details");
  const adminDashboardLink = document.getElementById("admin-dashboard-link");

  if (!sessionPanel || !sessionName || !sessionDetails) {
    return;
  }

  if (!session) {
    sessionPanel.classList.add("hidden");
    return;
  }

  sessionPanel.classList.remove("hidden");
  sessionName.textContent = session.user.name;
  sessionDetails.textContent = `${session.user.email} | ${session.user.role}`;
  adminDashboardLink?.classList.toggle("hidden", session.user.role !== "admin");
}

function accountPaymentSummaryMarkup(order) {
  const payment = order.paymentDetailsSnapshot || {};
  const submission = order.paymentSubmission || {};
  const methodLabel = payment.label || order.paymentMethod || "Not specified";
  const paymentStatusNote = order.status === "payment_failed"
    ? "<p class=\"section-note\">Payment verification failed. Check the latest seller message for the next step.</p>"
    : submission.verifiedAt
      ? `<p class="section-note">Verified on ${new Date(submission.verifiedAt).toLocaleString()}</p>`
      : "<p class=\"section-note\">Waiting for seller verification.</p>";

  if (order.paymentMethod === "bank_transfer") {
    return `
      <div class="admin-list-card">
        <p class="eyebrow">Payment</p>
        <p><strong>Method:</strong> ${window.storeUtils?.escapeHtml(methodLabel) || methodLabel}</p>
        <p><strong>Bank:</strong> ${window.storeUtils?.escapeHtml(payment.bankName || "Not added") || "Not added"}</p>
        <p><strong>Account No:</strong> ${window.storeUtils?.escapeHtml(payment.bankAccountNumber || "Not added") || "Not added"}</p>
        <p><strong>Reference:</strong> ${window.storeUtils?.escapeHtml(submission.referenceNumber || "Not submitted") || "Not submitted"}</p>
        ${paymentStatusNote}
      </div>
    `;
  }

  if (order.paymentMethod === "esewa") {
    return `
      <div class="admin-list-card">
        <p class="eyebrow">Payment</p>
        <p><strong>Method:</strong> ${window.storeUtils?.escapeHtml(methodLabel) || methodLabel}</p>
        <p><strong>eSewa ID:</strong> ${window.storeUtils?.escapeHtml(payment.esewaId || "Not added") || "Not added"}</p>
        <p><strong>Reference:</strong> ${window.storeUtils?.escapeHtml(submission.referenceNumber || "Not submitted") || "Not submitted"}</p>
        ${paymentStatusNote}
      </div>
    `;
  }

  return `
    <div class="admin-list-card">
      <p class="eyebrow">Payment</p>
      <p><strong>Method:</strong> ${window.storeUtils?.escapeHtml(methodLabel) || methodLabel}</p>
    </div>
  `;
}

let accountOrdersCache = [];

function isAccountHistoryOrder(order) {
  return ["delivered", "cancelled", "payment_failed"].includes(order.status);
}

function accountOrderCardMarkup(order) {
  return `
    <article class="order-card">
      <div class="order-card-top">
        <div>
          <h4>Order ${window.storeUtils?.escapeHtml(order.id) || order.id}</h4>
          <p class="section-note">${new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <span class="tag">${window.storeUtils?.escapeHtml(order.status) || order.status}</span>
      </div>
      <p class="section-note">${order.items.length} item(s) | ${(window.storeUtils?.formatPrice(order.totalAmount || order.total)) || order.totalAmount || order.total}</p>
      ${accountPaymentSummaryMarkup(order)}
      <div class="admin-list-card">
        <p class="eyebrow">Admin Message</p>
        <p>${window.storeUtils?.escapeHtml(order.adminMessage || "No admin message yet.") || "No admin message yet."}</p>
      </div>
      <div class="order-actions">
        <button class="secondary-button" type="button" data-download-account-order-pdf="${window.storeUtils?.escapeHtml(order.id) || order.id}">Download PDF Bill</button>
      </div>
    </article>
  `;
}

function accountOrderSectionMarkup(title, note, orders, emptyTitle, emptyNote) {
  return `
    <section class="order-history-section">
      <div class="admin-panel-header">
        <div>
          <p class="eyebrow">${window.storeUtils?.escapeHtml(title) || title}</p>
          <h3>${window.storeUtils?.escapeHtml(note) || note}</h3>
        </div>
      </div>
      <div class="order-history">
        ${orders.length ? orders.map(accountOrderCardMarkup).join("") : `
          <article class="order-card">
            <h4>${window.storeUtils?.escapeHtml(emptyTitle) || emptyTitle}</h4>
            <p class="section-note">${window.storeUtils?.escapeHtml(emptyNote) || emptyNote}</p>
          </article>
        `}
      </div>
    </section>
  `;
}

function bindAccountOrderPdfButtons(container) {
  const session = window.authStore?.getSession();

  container.querySelectorAll("[data-download-account-order-pdf]").forEach((button) => {
    button.addEventListener("click", () => {
      const orderId = button.getAttribute("data-download-account-order-pdf");
      const selectedOrder = accountOrdersCache.find((order) => String(order.id) === String(orderId));

      if (!selectedOrder) {
        window.showToast?.("Orders", "We could not find that order for download.");
        return;
      }

      try {
        if (!window.orderPdf?.downloadOrderPdf) {
          throw new Error("PDF download is not ready yet. Refresh the page and try again.");
        }

        window.orderPdf.downloadOrderPdf(selectedOrder, {
          customer: selectedOrder.customer || session?.user
        });
      } catch (error) {
        window.showToast?.("Orders", error.message || "Unable to download the PDF bill.");
      }
    });
  });
}

async function loadAccountOrders() {
  const session = window.authStore?.getSession();
  const ordersPanel = document.getElementById("account-orders-panel");
  const ordersList = document.getElementById("account-orders-list");

  if (!ordersPanel || !ordersList) {
    return;
  }

  if (!session || session.user.role !== "customer") {
    ordersPanel.classList.add("hidden");
    ordersList.innerHTML = "";
    return;
  }

  ordersPanel.classList.remove("hidden");
  ordersList.innerHTML = "<p class=\"section-note\">Loading your orders...</p>";

  try {
    const orders = await window.authStore.apiRequest("/orders/my");
    accountOrdersCache = Array.isArray(orders) ? orders : [];

    if (!accountOrdersCache.length) {
      ordersList.innerHTML = `
        <article class="order-card">
          <h4>No orders yet</h4>
          <p class="section-note">Place your first order from the cart and your updates will appear here.</p>
          <div class="order-actions">
            <a class="primary-button" href="index.html">Buy Now</a>
          </div>
        </article>
      `;
      return;
    }

    const activeOrders = accountOrdersCache.filter((order) => !isAccountHistoryOrder(order));
    const historyOrders = accountOrdersCache.filter(isAccountHistoryOrder);

    ordersList.innerHTML = `
      <div class="order-history-sections">
        ${accountOrderSectionMarkup("Open Orders", "Orders being processed now", activeOrders, "No active orders", "Your active checkout and shipping updates will appear here.")}
        ${accountOrderSectionMarkup("Order History", "Delivered and resolved orders", historyOrders, "No order history yet", "Delivered, cancelled, and payment-failed orders will appear here.")}
      </div>
    `;
    bindAccountOrderPdfButtons(ordersList);
  } catch (error) {
    accountOrdersCache = [];
    ordersList.innerHTML = `<p class="form-message is-error">${error.message}</p>`;
  }
}

async function submitAuthForm(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const formData = new FormData(form);
  const mode = form.dataset.mode || "login";
  const role = String(formData.get("role") || "customer");
  const rememberMe = formData.get("rememberMe") === "on";
  const payload = {
    email: String(formData.get("email") || "").trim(),
    password: String(formData.get("password") || "")
  };

  if (mode === "register") {
    payload.name = String(formData.get("name") || "").trim();
  } else {
    payload.role = role;
  }

  let endpoint = "/users/login";
  let requestPayload = payload;

  if (mode === "register" && role === "admin") {
    endpoint = "/users/register/admin/verify-otp";
    requestPayload.otp = String(formData.get("otp") || "").trim();

    if (!requestPayload.otp) {
      setMessage("Send the OTP to your admin email, then enter the code here.", "error");
      form.querySelector('input[name="otp"]')?.focus();
      return;
    }
  } else if (mode === "register") {
    endpoint = "/users/register";
    requestPayload.otp = String(formData.get("customerRegistrationOtp") || "").trim();

    if (form.dataset.customerRegistrationOtpSent !== "true") {
      setMessage("Send the OTP to your email first, then enter the code to create your account.", "error");
      form.querySelector('input[name="email"]')?.focus();
      return;
    }

    if (!requestPayload.otp) {
      setMessage("Enter the email verification OTP before creating the account.", "error");
      form.querySelector('input[name="customerRegistrationOtp"]')?.focus();
      return;
    }
  }

  const submitButton = document.getElementById("submit-button");

  try {
    submitButton.disabled = true;
    setMessage("Working on your request...", "info");

    const response = await window.authStore.apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify(requestPayload)
    });

    window.authStore.setSession(response, { remember: rememberMe });
    resetCustomerRegistrationOtpState(form);
    populateSessionPanel();
    updateAuthView("login");

    const destination = response.user.role === "admin"
      ? window.authStore.buildAppUrl("admin-dashboard.html")
      : window.authStore.getRedirectTarget();
    const successTitle = mode === "register" ? "Account ready" : "Signed in";
    const successMessage = `You are now signed in as ${response.user.role}. Redirecting now.`;

    setMessage(successMessage, "success");
    window.showToast?.(successTitle, successMessage);
    await loadAccountOrders();

    window.setTimeout(() => {
      window.location.href = destination;
    }, 800);
  } catch (error) {
    setMessage(error.message, "error");
    window.showToast?.("Authentication", error.message);
  } finally {
    submitButton.disabled = false;
  }
}

async function sendCustomerRegistrationOtp() {
  const form = document.getElementById("auth-form");
  const submitButton = document.getElementById("submit-button");
  const sendOtpButton = document.getElementById("send-customer-registration-otp-button");
  const otpField = document.getElementById("customer-registration-otp-field");
  const otpInput = form?.querySelector('input[name="customerRegistrationOtp"]');
  const emailInput = form?.querySelector('input[name="email"]');
  const roleInput = form?.querySelector('input[name="role"]:checked');
  const mode = form?.dataset.mode || "login";
  const email = String(emailInput?.value || "").trim().toLowerCase();

  if (!form || !sendOtpButton || !otpField || !emailInput || !roleInput) {
    return;
  }

  if (mode !== "register" || roleInput.value !== "customer") {
    setMessage("Switch to customer account creation first to request an OTP.", "error");
    return;
  }

  if (!email) {
    setMessage("Enter the customer email first, then send the OTP.", "error");
    emailInput.focus();
    return;
  }

  try {
    submitButton.disabled = true;
    sendOtpButton.disabled = true;
    setMessage("Sending the verification code to your email...", "info");

    const response = await window.authStore.apiRequest("/users/register/customer/request-otp", {
      method: "POST",
      body: JSON.stringify({ email })
    });

    form.dataset.customerRegistrationOtpSent = "true";
    form.dataset.customerRegistrationOtpEmail = response.email;
    updateAuthView("register");
    otpField.classList.remove("hidden");
    sendOtpButton.textContent = "Resend OTP";

    const registrationMessage = `OTP sent to ${response.email}. Enter the code below to finish creating your account.`;

    setMessage(registrationMessage, "success");
    window.showToast?.("Customer Verification", "OTP sent to your email.");
    otpInput?.focus();
  } catch (error) {
    resetCustomerRegistrationOtpState(form, { clearMessage: false });
    setMessage(error.message, "error");
    window.showToast?.("Customer Verification", error.message);
  } finally {
    submitButton.disabled = false;
    sendOtpButton.disabled = false;
  }
}

async function sendAdminOtp() {
  const form = document.getElementById("auth-form");
  const sendOtpButton = document.getElementById("send-otp-button");
  const otpField = document.getElementById("otp-field");
  const otpInput = form?.querySelector('input[name="otp"]');
  const emailInput = form?.querySelector('input[name="email"]');
  const roleInput = form?.querySelector('input[name="role"]:checked');
  const mode = form?.dataset.mode || "login";
  const email = String(emailInput?.value || "").trim().toLowerCase();

  if (!form || !sendOtpButton || !otpField || !emailInput || !roleInput) {
    return;
  }

  if (mode !== "register" || roleInput.value !== "admin") {
    setMessage("Switch to admin account creation first to request an OTP.", "error");
    return;
  }

  if (!email) {
    setMessage("Enter the admin email first, then send the OTP.", "error");
    emailInput.focus();
    return;
  }

  try {
    sendOtpButton.disabled = true;
    setMessage("Sending the verification code to your email...", "info");

    const response = await window.authStore.apiRequest("/users/register/admin/request-otp", {
      method: "POST",
      body: JSON.stringify({ email })
    });

    form.dataset.adminOtpSent = "true";
    form.dataset.adminOtpEmail = response.email;
    otpField.classList.remove("hidden");
    sendOtpButton.textContent = "Resend OTP";

    setMessage(`OTP sent to ${response.email}. Check your email and enter the code below.`, "success");
    window.showToast?.("Admin Verification", "OTP sent to your email.");
    otpInput?.focus();
  } catch (error) {
    setMessage(error.message, "error");
    window.showToast?.("Admin Verification", error.message);
  } finally {
    sendOtpButton.disabled = false;
  }
}

function initializePasswordToggles() {
  document.querySelectorAll("[data-password-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const field = button.closest(".password-field");
      const input = field?.querySelector("input");

      if (!input) {
        return;
      }

      const isVisible = input.type === "text";
      input.type = isVisible ? "password" : "text";
      button.setAttribute("aria-label", isVisible ? "Show password" : "Hide password");
      button.setAttribute("aria-pressed", isVisible ? "false" : "true");
      button.classList.toggle("is-active", !isVisible);
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("auth-form");
  const startButtons = document.querySelectorAll("[data-auth-start]");
  const switchButton = document.getElementById("switch-button");
  const backButton = document.getElementById("auth-back-button");
  const roleInputs = document.querySelectorAll('input[name="role"]');
  const sendOtpButton = document.getElementById("send-otp-button");
  const sendCustomerRegistrationOtpButton = document.getElementById("send-customer-registration-otp-button");
  const refreshOrdersButton = document.getElementById("refresh-orders-button");
  const emailInput = form?.querySelector('input[name="email"]');
  const session = window.authStore?.getSession();

  if (!form || !switchButton || !roleInputs.length) {
    return;
  }

  startButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setSelectedRole(button.dataset.authStartRole);
      updateAuthView(button.dataset.authStart);
    });
  });

  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      updateAuthView(button.dataset.authMode);
    });
  });

  roleInputs.forEach((input) => {
    input.addEventListener("change", () => {
      resetAdminOtpState(form, { clearMessage: true });
      resetCustomerRegistrationOtpState(form, { clearMessage: true });
      updateAuthView(form.dataset.mode || "login");
    });
  });

  switchButton.addEventListener("click", () => {
    const nextMode = (form.dataset.mode || "login") === "login" ? "register" : "login";
    resetAdminOtpState(form, { clearMessage: true });
    resetCustomerRegistrationOtpState(form, { clearMessage: true });
    updateAuthView(nextMode);
  });

  backButton?.addEventListener("click", () => {
    resetAdminOtpState(form, { clearMessage: true });
    resetCustomerRegistrationOtpState(form, { clearMessage: true });
    showAuthChoice(form, { clearMessage: true });
  });

  sendOtpButton?.addEventListener("click", sendAdminOtp);
  sendCustomerRegistrationOtpButton?.addEventListener("click", sendCustomerRegistrationOtp);
  refreshOrdersButton?.addEventListener("click", loadAccountOrders);

  emailInput?.addEventListener("input", () => {
    const trackedEmail = String(form.dataset.adminOtpEmail || "");
    const currentEmail = String(emailInput.value || "").trim().toLowerCase();

    if (trackedEmail && trackedEmail !== currentEmail) {
      resetAdminOtpState(form, { clearMessage: true });
      updateAuthView(form.dataset.mode || "login");
    }

    const trackedCustomerEmail = String(form.dataset.customerRegistrationOtpEmail || "");

    if (trackedCustomerEmail && trackedCustomerEmail !== currentEmail) {
      resetCustomerRegistrationOtpState(form, { clearMessage: true });
      updateAuthView(form.dataset.mode || "login");
    }
  });

  form.addEventListener("submit", submitAuthForm);

  initializePasswordToggles();
  populateSessionPanel();
  syncAuthPanels("");
  loadAccountOrders();
});
