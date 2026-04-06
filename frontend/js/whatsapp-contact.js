const WHATSAPP_CONTACT_API_URL = `${window.electroshopConfig?.apiBaseUrl || "http://localhost:5000/api"}/payment-settings`;

function escapeWhatsAppHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[character];
  });
}

function normalizeWhatsAppNumber(rawValue) {
  const digits = String(rawValue || "").replace(/[^\d]/g, "");
  return digits.length >= 8 ? digits : "";
}

function buildWhatsAppUrl(phoneNumber) {
  const normalizedNumber = normalizeWhatsAppNumber(phoneNumber);

  if (!normalizedNumber) {
    return "";
  }

  const message = encodeURIComponent("Hello ElectroShop, I would like to ask about a product.");
  return `https://wa.me/${normalizedNumber}?text=${message}`;
}

async function loadWhatsAppContact() {
  const existingButton = document.querySelector("[data-whatsapp-contact]");

  if (existingButton) {
    existingButton.remove();
  }

  try {
    const response = await fetch(WHATSAPP_CONTACT_API_URL);
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload?.error || payload?.message || "Unable to load WhatsApp contact.");
    }

    const whatsappUrl = buildWhatsAppUrl(payload?.whatsappNumber);

    if (!whatsappUrl) {
      return;
    }

    const link = document.createElement("a");
    link.href = whatsappUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "whatsapp-contact-button";
    link.setAttribute("data-whatsapp-contact", "true");
    link.setAttribute("aria-label", "Chat with ElectroShop on WhatsApp");
    link.innerHTML = `
      <span class="whatsapp-contact-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M20.52 3.48A11.86 11.86 0 0 0 12.09 0C5.5 0 .13 5.36.12 11.95c0 2.1.55 4.15 1.58 5.96L0 24l6.27-1.64a11.84 11.84 0 0 0 5.81 1.49h.01c6.58 0 11.95-5.36 11.96-11.95a11.87 11.87 0 0 0-3.53-8.42Zm-8.43 18.34h-.01a9.87 9.87 0 0 1-5.02-1.37l-.36-.21-3.72.98 1-3.63-.24-.38a9.88 9.88 0 0 1-1.51-5.24C2.23 6.53 6.66 2.1 12.1 2.1a9.86 9.86 0 0 1 6.98 2.89 9.79 9.79 0 0 1 2.9 6.97c0 5.43-4.43 9.86-9.89 9.86Zm5.41-7.38c-.29-.15-1.74-.86-2.01-.96-.27-.1-.47-.15-.67.15-.19.29-.77.96-.94 1.16-.17.19-.34.22-.63.08-.29-.15-1.23-.45-2.34-1.44-.86-.77-1.44-1.72-1.61-2.01-.17-.29-.02-.45.13-.59.13-.13.29-.34.44-.51.15-.17.19-.29.29-.49.1-.19.05-.36-.02-.51-.07-.15-.67-1.61-.92-2.21-.24-.57-.48-.49-.67-.5h-.57c-.19 0-.51.07-.77.36-.27.29-1.01.99-1.01 2.41s1.03 2.79 1.18 2.99c.15.19 2.03 3.1 4.92 4.35.69.3 1.23.47 1.66.61.7.22 1.33.19 1.83.12.56-.08 1.74-.71 1.98-1.4.24-.69.24-1.28.17-1.4-.08-.12-.27-.19-.56-.34Z"></path>
        </svg>
      </span>
      <span class="whatsapp-contact-copy">
        <strong>WhatsApp</strong>
        <span>${escapeWhatsAppHtml(payload.whatsappNumber)}</span>
      </span>
    `;

    document.body.appendChild(link);
  } catch (error) {
    console.error(error);
  }
}

document.addEventListener("DOMContentLoaded", loadWhatsAppContact);
