function paymentSummaryMarkup(order) {
  const payment = order.paymentDetailsSnapshot || {};
  const submission = order.paymentSubmission || {};
  const methodLabel = payment.label || order.paymentMethod || "Not specified";
  const paymentStatusNote = order.status === "payment_failed"
    ? "<p class=\"section-note\">Payment verification failed. Check the latest seller message for the next step.</p>"
    : submission.verifiedAt
      ? `<p class="section-note">Payment verified on ${new Date(submission.verifiedAt).toLocaleString()}</p>`
      : "<p class=\"section-note\">Payment is waiting for seller verification.</p>";

  let details = "<p class=\"section-note\">No payment details snapshot available.</p>";

  if (order.paymentMethod === "bank_transfer") {
    details = `
      <p><strong>Method:</strong> ${window.storeUtils.escapeHtml(methodLabel)}</p>
      <p><strong>Bank:</strong> ${window.storeUtils.escapeHtml(payment.bankName || "Not added")}</p>
      <p><strong>Account Name:</strong> ${window.storeUtils.escapeHtml(payment.bankAccountName || "Not added")}</p>
      <p><strong>Account No:</strong> ${window.storeUtils.escapeHtml(payment.bankAccountNumber || "Not added")}</p>
      <p><strong>Your Reference:</strong> ${window.storeUtils.escapeHtml(submission.referenceNumber || "Not submitted")}</p>
      <p><strong>Paid At:</strong> ${window.storeUtils.escapeHtml(submission.paidAt || "Not submitted")}</p>
      ${submission.proofImage ? `<img class="payment-qr-image" src="${window.storeUtils.escapeHtml(submission.proofImage)}" alt="Uploaded payment proof">` : ""}
      ${paymentStatusNote}
    `;
  } else if (order.paymentMethod === "esewa") {
    details = `
      <p><strong>Method:</strong> ${window.storeUtils.escapeHtml(methodLabel)}</p>
      <p><strong>eSewa Name:</strong> ${window.storeUtils.escapeHtml(payment.esewaName || "Not added")}</p>
      <p><strong>eSewa ID:</strong> ${window.storeUtils.escapeHtml(payment.esewaId || "Not added")}</p>
      <p><strong>Your Reference:</strong> ${window.storeUtils.escapeHtml(submission.referenceNumber || "Not submitted")}</p>
      <p><strong>Paid At:</strong> ${window.storeUtils.escapeHtml(submission.paidAt || "Not submitted")}</p>
      ${submission.proofImage ? `<img class="payment-qr-image" src="${window.storeUtils.escapeHtml(submission.proofImage)}" alt="Uploaded payment proof">` : ""}
      ${paymentStatusNote}
    `;
  } else {
    details = `<p><strong>Method:</strong> ${window.storeUtils.escapeHtml(methodLabel)}</p>`;
  }

  return `
    <div class="admin-list-card">
      <p class="eyebrow">Payment Summary</p>
      ${details}
    </div>
  `;
}

let userOrdersCache = [];

function isHistoryOrder(order) {
  return ["delivered", "cancelled", "payment_failed"].includes(order.status);
}

function userOrderCardMarkup(order) {
  return `
    <article class="order-card">
      <div class="order-card-top">
        <div>
          <h4>Order ${window.storeUtils.escapeHtml(order.id)}</h4>
          <p class="section-note">${new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <span class="tag">${window.storeUtils.escapeHtml(order.status)}</span>
      </div>
      <p class="section-note">${order.items.map((item) => `${window.storeUtils.escapeHtml(item.name)} x${item.quantity}`).join(", ")}</p>
      <p class="section-note">Total: ${window.storeUtils.formatPrice(order.totalAmount || order.total)}</p>
      ${paymentSummaryMarkup(order)}
      <div class="admin-list-card">
        <p class="eyebrow">Admin Message</p>
        <p>${window.storeUtils.escapeHtml(order.adminMessage || "No message from the seller yet.")}</p>
      </div>
      <div class="order-actions">
        <button class="secondary-button" type="button" data-download-order-pdf="${window.storeUtils.escapeHtml(order.id)}">Download PDF Bill</button>
      </div>
    </article>
  `;
}

function userOrderSectionMarkup(title, note, orders, emptyTitle, emptyNote) {
  return `
    <section class="order-history-section">
      <div class="admin-panel-header">
        <div>
          <p class="eyebrow">${window.storeUtils.escapeHtml(title)}</p>
          <h3>${window.storeUtils.escapeHtml(note)}</h3>
        </div>
      </div>
      <div class="order-history">
        ${orders.length ? orders.map(userOrderCardMarkup).join("") : `
          <article class="order-card">
            <h4>${window.storeUtils.escapeHtml(emptyTitle)}</h4>
            <p class="section-note">${window.storeUtils.escapeHtml(emptyNote)}</p>
          </article>
        `}
      </div>
    </section>
  `;
}

function bindOrderPdfButtons(container) {
  const session = window.authStore?.getSession();

  container.querySelectorAll("[data-download-order-pdf]").forEach((button) => {
    button.addEventListener("click", () => {
      const orderId = button.getAttribute("data-download-order-pdf");
      const selectedOrder = userOrdersCache.find((order) => String(order.id) === String(orderId));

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

async function loadUserOrders() {
  const container = document.getElementById("user-orders-list");

  if (!container) {
    return;
  }

  if (!window.authStore?.requireAuth({ redirect: "user/orders.html" })) {
    return;
  }

  const session = window.authStore.getSession();

  if (session.user.role !== "customer") {
    container.innerHTML = `
      <article class="order-card">
        <h4>Customer account required</h4>
        <p class="section-note">Order history is available for buyer accounts only.</p>
      </article>
    `;
    return;
  }

  container.innerHTML = "<p class=\"section-note\">Loading your orders...</p>";

  try {
    const orders = await window.authStore.apiRequest("/orders/my");
    userOrdersCache = Array.isArray(orders) ? orders : [];

    if (!userOrdersCache.length) {
      container.innerHTML = `
        <article class="order-card">
          <h4>No orders yet</h4>
          <p class="section-note">Go to the store, add products to your cart, and place your first order.</p>
        </article>
      `;
      return;
    }

    const activeOrders = userOrdersCache.filter((order) => !isHistoryOrder(order));
    const historyOrders = userOrdersCache.filter(isHistoryOrder);

    container.innerHTML = `
      <div class="order-history-sections">
        ${userOrderSectionMarkup("Open Orders", "Orders being processed now", activeOrders, "No active orders", "New checkouts and shipping updates will appear here first.")}
        ${userOrderSectionMarkup("Order History", "Delivered and resolved orders", historyOrders, "No order history yet", "Delivered, cancelled, and payment-failed orders will appear here.")}
      </div>
    `;
    bindOrderPdfButtons(container);
  } catch (error) {
    userOrdersCache = [];
    container.innerHTML = `<p class="form-message is-error">${window.storeUtils.escapeHtml(error.message)}</p>`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadUserOrders();
  document.getElementById("refresh-user-orders-button")?.addEventListener("click", loadUserOrders);
});
