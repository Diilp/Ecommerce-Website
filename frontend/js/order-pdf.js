(function () {
  const PAGE_WIDTH = 595;
  const PAGE_HEIGHT = 842;
  const PAGE_MARGIN_X = 48;
  const PAGE_MARGIN_TOP = 794;
  const PAGE_MARGIN_BOTTOM = 52;

  function safeText(value) {
    return String(value ?? "")
      .replace(/\r?\n/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function escapePdfText(value) {
    return safeText(value)
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");
  }

  function sanitizeFileName(value) {
    return safeText(value || "invoice").replace(/[^a-z0-9_-]+/gi, "-");
  }

  function formatPrice(value) {
    if (window.storeUtils?.formatPrice) {
      return window.storeUtils.formatPrice(Number(value || 0));
    }

    return `NPR ${Number(value || 0).toLocaleString("en-NP")}`;
  }

  function wrapText(text, maxChars = 78) {
    const normalized = safeText(text);

    if (!normalized) {
      return [""];
    }

    const words = normalized.split(" ");
    const lines = [];
    let currentLine = "";

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;

      if (candidate.length <= maxChars) {
        currentLine = candidate;
        continue;
      }

      if (currentLine) {
        lines.push(currentLine);
      }

      if (word.length <= maxChars) {
        currentLine = word;
        continue;
      }

      let remainder = word;

      while (remainder.length > maxChars) {
        lines.push(remainder.slice(0, maxChars));
        remainder = remainder.slice(maxChars);
      }

      currentLine = remainder;
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    return lines;
  }

  function pushLine(lines, text, size = 11, gap = 16) {
    lines.push({ text: safeText(text), size, gap });
  }

  function pushWrapped(lines, text, size = 11, gap = 16, maxChars = 78) {
    wrapText(text, maxChars).forEach((line) => {
      lines.push({ text: line, size, gap });
    });
  }

  function pushSection(lines, title) {
    pushLine(lines, "", 11, 8);
    pushLine(lines, title.toUpperCase(), 12, 18);
  }

  function buildPaymentLines(paymentMethod, paymentDetailsSnapshot) {
    const payment = paymentDetailsSnapshot || {};
    const label = payment.label || paymentMethod || "Not specified";
    const lines = [`Method: ${label}`];

    if (paymentMethod === "bank_transfer") {
      lines.push(`Bank: ${payment.bankName || "Not added"}`);
      lines.push(`Account Name: ${payment.bankAccountName || "Not added"}`);
      lines.push(`Account Number: ${payment.bankAccountNumber || "Not added"}`);
    } else if (paymentMethod === "esewa") {
      lines.push(`eSewa Name: ${payment.esewaName || "Not added"}`);
      lines.push(`eSewa ID: ${payment.esewaId || "Not added"}`);
    }

    return lines;
  }

  function buildAddressLine(address) {
    const parts = [
      address?.fullName,
      address?.phoneNumber,
      address?.addressLine1,
      address?.addressLine2,
      address?.landmark ? `Landmark: ${address.landmark}` : "",
      address?.city,
      address?.district,
      address?.province,
      address?.country,
      address?.postalCode
    ].filter(Boolean);

    return parts.join(", ");
  }

  function buildInvoiceLines(order, options = {}) {
    const customer = order.customer || options.customer || window.authStore?.getSession()?.user || {};
    const items = Array.isArray(order.items) ? order.items : [];
    const shippingAddress = order.shippingAddress || {};
    const lines = [];
    const createdAt = order.createdAt ? new Date(order.createdAt).toLocaleString("en-NP") : "Not available";
    const generatedAt = new Date().toLocaleString("en-NP");

    pushLine(lines, "ElectroShop Invoice", 20, 24);
    pushLine(lines, `Generated on ${generatedAt}`, 10, 16);

    pushSection(lines, "Order Details");
    pushWrapped(lines, `Invoice Number: ${order.id || "Not available"}`);
    pushWrapped(lines, `Order Date: ${createdAt}`);
    pushWrapped(lines, `Status: ${order.status || "pending"}`);

    pushSection(lines, "Customer");
    pushWrapped(lines, `Name: ${customer.name || shippingAddress.fullName || "Customer"}`);
    pushWrapped(lines, `Email: ${customer.email || "Not available"}`);
    pushWrapped(lines, `Shipping Address: ${buildAddressLine(shippingAddress) || "Not provided"}`);

    pushSection(lines, "Items");

    if (!items.length) {
      pushWrapped(lines, "No items found on this order.");
    } else {
      items.forEach((item, index) => {
        const quantity = Number(item.quantity || 0);
        const unitPrice = Number(item.price || 0);
        const lineTotal = quantity * unitPrice;

        pushWrapped(lines, `${index + 1}. ${item.name || "Product"}`, 11, 16, 72);
        pushWrapped(lines, `Qty: ${quantity} x ${formatPrice(unitPrice)} = ${formatPrice(lineTotal)}`, 10, 14);
      });
    }

    pushSection(lines, "Payment");
    buildPaymentLines(order.paymentMethod, order.paymentDetailsSnapshot).forEach((line) => {
      pushWrapped(lines, line);
    });

    pushSection(lines, "Totals");
    pushWrapped(lines, `Subtotal: ${formatPrice(order.subtotal || 0)}`);
    pushWrapped(lines, `Shipping: ${formatPrice(order.shippingCost || 0)}`);
    pushWrapped(lines, `Cash on Delivery Fee: ${formatPrice(order.codCharge || 0)}`);
    pushWrapped(lines, `Grand Total: ${formatPrice(order.totalAmount || order.total || 0)}`, 12, 18);

    pushSection(lines, "Seller Update");
    pushWrapped(lines, order.adminMessage || "No admin message from the seller yet.", 11, 16, 72);

    pushLine(lines, "", 11, 12);
    pushWrapped(lines, "Thank you for shopping with ElectroShop.", 11, 16);

    return lines;
  }

  function buildPdfStream(pages) {
    const objects = [];
    const totalObjects = 3 + (pages.length * 2);

    objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";

    const kids = [];
    for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
      const pageObjectNumber = 4 + (pageIndex * 2);
      kids.push(`${pageObjectNumber} 0 R`);
    }

    objects[2] = `<< /Type /Pages /Count ${pages.length} /Kids [${kids.join(" ")}] >>`;
    objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>";

    pages.forEach((pageContent, pageIndex) => {
      const pageObjectNumber = 4 + (pageIndex * 2);
      const contentObjectNumber = pageObjectNumber + 1;

      objects[pageObjectNumber] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectNumber} 0 R >>`;
      objects[contentObjectNumber] = `<< /Length ${pageContent.length} >>\nstream\n${pageContent}\nendstream`;
    });

    let pdf = "%PDF-1.4\n";
    const offsets = [0];

    for (let objectNumber = 1; objectNumber <= totalObjects; objectNumber += 1) {
      offsets[objectNumber] = pdf.length;
      pdf += `${objectNumber} 0 obj\n${objects[objectNumber]}\nendobj\n`;
    }

    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${totalObjects + 1}\n`;
    pdf += "0000000000 65535 f \n";

    for (let objectNumber = 1; objectNumber <= totalObjects; objectNumber += 1) {
      pdf += `${String(offsets[objectNumber]).padStart(10, "0")} 00000 n \n`;
    }

    pdf += `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

    return pdf;
  }

  function buildPdf(order, options = {}) {
    const invoiceLines = buildInvoiceLines(order, options);
    const pages = [];
    let pageLines = [];
    let y = PAGE_MARGIN_TOP;

    invoiceLines.forEach((line) => {
      const gap = Number(line.gap || 16);

      if (y - gap < PAGE_MARGIN_BOTTOM) {
        pages.push(pageLines.join("\n"));
        pageLines = [];
        y = PAGE_MARGIN_TOP;
      }

      if (line.text) {
        pageLines.push(`BT /F1 ${line.size || 11} Tf ${PAGE_MARGIN_X} ${y} Td (${escapePdfText(line.text)}) Tj ET`);
      }

      y -= gap;
    });

    if (!pages.length || pageLines.length) {
      pages.push(pageLines.join("\n"));
    }

    return buildPdfStream(pages);
  }

  function downloadOrderPdf(order, options = {}) {
    if (!order || !order.id) {
      throw new Error("Order details are not available for PDF download.");
    }

    const pdf = buildPdf(order, options);
    const blob = new Blob([pdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `${sanitizeFileName(`ElectroShop-Invoice-${order.id}`)}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  window.orderPdf = {
    downloadOrderPdf
  };
}());
