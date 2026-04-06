const AUTH_LOCAL_STORAGE_KEY = "electroshop-auth";
const AUTH_SESSION_STORAGE_KEY = "electroshop-auth-session";
const API_BASE_URL = window.electroshopConfig?.apiBaseUrl || "http://localhost:5000/api";

function getFrontendBaseUrl() {
  const authScript = Array.from(document.scripts || []).find((script) => {
    try {
      const scriptUrl = new URL(script.src, window.location.href);
      return /\/js\/auth\.js$/i.test(scriptUrl.pathname);
    } catch (error) {
      return false;
    }
  });

  if (authScript?.src) {
    return new URL("../", new URL(authScript.src, window.location.href));
  }

  const frontendMarker = "/frontend/";
  const pathname = window.location.pathname;
  const markerIndex = pathname.toLowerCase().lastIndexOf(frontendMarker);

  if (markerIndex >= 0) {
    return new URL(pathname.slice(0, markerIndex + frontendMarker.length), window.location.origin);
  }

  return new URL("./", window.location.href);
}

function buildAppUrl(relativePath = "") {
  const normalizedPath = String(relativePath || "").replace(/^\/+/, "");
  return new URL(normalizedPath, getFrontendBaseUrl()).toString();
}

function getCurrentFrontendPath() {
  const baseUrl = getFrontendBaseUrl();
  const currentUrl = new URL(window.location.href);

  if (currentUrl.href.startsWith(baseUrl.href)) {
    return currentUrl.href.slice(baseUrl.href.length) || "index.html";
  }

  return currentUrl.pathname.split("/").pop() || "index.html";
}

function dispatchAuthChange() {
  document.dispatchEvent(new CustomEvent("electroshop:auth-changed", {
    detail: {
      session: getSession()
    }
  }));
}

function parseStoredSession(rawValue) {
  if (!rawValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawValue);

    if (!parsed || typeof parsed !== "object" || !parsed.token || !parsed.user) {
      return null;
    }

    return parsed;
  } catch (error) {
    return null;
  }
}

function getSession() {
  return parseStoredSession(sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY))
    || parseStoredSession(localStorage.getItem(AUTH_LOCAL_STORAGE_KEY));
}

function setSession(session, options = {}) {
  const { remember = false } = options;
  const serialized = JSON.stringify(session);

  localStorage.removeItem(AUTH_LOCAL_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);

  if (remember) {
    localStorage.setItem(AUTH_LOCAL_STORAGE_KEY, serialized);
  } else {
    sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, serialized);
  }

  syncAuthUI();
  dispatchAuthChange();
}

function clearSession() {
  localStorage.removeItem(AUTH_LOCAL_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  window.cartStore?.clearCart({ silent: true });
  window.cartStore?.clearBuyNow?.();
  syncAuthUI();
  dispatchAuthChange();
}

function isAuthenticated() {
  return Boolean(getSession()?.token);
}

function isAdmin() {
  return getSession()?.user?.role === "admin";
}

function getAuthHeaders() {
  const session = getSession();

  if (!session?.token) {
    return {};
  }

  return {
    Authorization: `Bearer ${session.token}`
  };
}

async function apiRequest(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
        ...(options.headers || {})
      }
    });
  } catch (error) {
    throw new Error(`Backend server is not reachable at ${API_BASE_URL}. Start the backend or update the frontend API base URL.`);
  }

  let payload = null;

  try {
    payload = await response.json();
  } catch (error) {
    payload = null;
  }

  if (!response.ok) {
    const message = payload?.error || payload?.message || "Request failed.";
    throw new Error(message);
  }

  return payload;
}

function getRedirectTarget() {
  const params = new URLSearchParams(window.location.search);
  const requestedRedirect = params.get("redirect");

  if (!requestedRedirect || requestedRedirect.startsWith("http")) {
    return buildAppUrl("index.html");
  }

  return buildAppUrl(requestedRedirect);
}

function escapeHtml(value) {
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

function getSessionRoleLabel(session) {
  return session?.user?.role === "admin" ? "Admin" : "Customer";
}

function getInitialsFromName(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!parts.length) {
    return "";
  }

  return parts
    .slice(0, 3)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function getSessionDisplayLabel(session) {
  if (session?.user?.role === "admin") {
    return "Admin";
  }

  return "";
}

function getSessionDisplayInitials(session) {
  if (session?.user?.role === "admin") {
    return "A";
  }

  return getInitialsFromName(session?.user?.name) || "C";
}

function getSessionProfileHref(session) {
  return session?.user?.role === "admin"
    ? buildAppUrl("admin-dashboard.html")
    : buildAppUrl("login.html");
}

function renderAuthSlot() {
  const slots = document.querySelectorAll("[data-auth-slot]");
  const session = getSession();

  slots.forEach((slot) => {
    if (!session) {
      slot.innerHTML = `
        <a class="nav-pill" href="${escapeHtml(buildAppUrl("login.html"))}">
          Log In
        </a>
      `;
      return;
    }

    const roleLabel = getSessionRoleLabel(session);
    const displayLabel = getSessionDisplayLabel(session);
    const displayInitials = getSessionDisplayInitials(session);
    const labelMarkup = displayLabel
      ? `<span class="auth-user-label">${escapeHtml(displayLabel)}</span>`
      : "";

    slot.innerHTML = `
      <div class="auth-pill-group">
        <a class="nav-pill auth-user-pill" href="${escapeHtml(getSessionProfileHref(session))}" aria-label="${escapeHtml(roleLabel)} profile">
          <span class="auth-user-icon">${escapeHtml(displayInitials)}</span>
          ${labelMarkup}
        </a>
        <button class="theme-toggle auth-logout-button" type="button" data-logout-button>
          Log Out
        </button>
      </div>
    `;
  });
}

function syncNavLinks() {
  const session = getSession();

  document.querySelectorAll("[data-account-nav]").forEach((link) => {
    if (!session) {
      link.textContent = "Log In";
      link.setAttribute("href", buildAppUrl("login.html"));
      return;
    }

    if (session.user.role === "admin") {
      link.textContent = "Dashboard";
      link.setAttribute("href", buildAppUrl("admin-dashboard.html"));
      return;
    }

    link.textContent = "My Account";
    link.setAttribute("href", buildAppUrl("login.html"));
  });
}

function syncCartLinks() {
  const session = getSession();
  const showCart = session?.user?.role === "customer";

  document.querySelectorAll("[data-cart-nav]").forEach((link) => {
    link.classList.toggle("hidden", !showCart);
  });
}

function syncAuthUI() {
  renderAuthSlot();
  syncNavLinks();
  syncCartLinks();
}

function initializeAuthUI() {
  syncAuthUI();

  document.addEventListener("click", (event) => {
    const logoutButton = event.target.closest("[data-logout-button]");

    if (!logoutButton) {
      return;
    }

    clearSession();
    window.showToast?.("Signed out", "Your session has been cleared.");

    if (window.location.pathname.endsWith("login.html")) {
      window.location.reload();
    }
  });
}

function requireAuth(options = {}) {
  if (isAuthenticated()) {
    return true;
  }

  const redirect = encodeURIComponent(options.redirect || getCurrentFrontendPath());
  window.location.href = buildAppUrl(`login.html?redirect=${redirect}`);
  return false;
}

function requireAdminAuth(options = {}) {
  if (!isAuthenticated()) {
    const redirect = encodeURIComponent(options.redirect || "admin-dashboard.html");
    window.location.href = buildAppUrl(`admin-login.html?redirect=${redirect}`);
    return false;
  }

  if (!isAdmin()) {
    window.location.href = buildAppUrl("login.html");
    return false;
  }

  return true;
}

window.authStore = {
  apiRequest,
  clearSession,
  getRedirectTarget,
  buildAppUrl,
  getSession,
  isAdmin,
  isAuthenticated,
  requireAuth,
  requireAdminAuth,
  setSession,
  syncAuthUI
};

document.addEventListener("DOMContentLoaded", initializeAuthUI);
