function resolveConfiguredValue(key) {
  const runtimeConfig = window.__ELECTROSHOP_CONFIG__ || {};
  const metaElement = document.querySelector(`meta[name="electroshop-${key}"]`);

  if (typeof runtimeConfig[key] === "string" && runtimeConfig[key].trim()) {
    return runtimeConfig[key].trim();
  }

  if (metaElement?.content?.trim()) {
    return metaElement.content.trim();
  }

  return "";
}

function resolveApiBaseUrl() {
  const configuredValue = resolveConfiguredValue("api-base-url");

  if (configuredValue) {
    return configuredValue.replace(/\/+$/, "");
  }

  if (window.location.protocol === "file:") {
    return "http://localhost:5000/api";
  }

  const isLocalHostname = ["localhost", "127.0.0.1"].includes(window.location.hostname);

  if (isLocalHostname && window.location.port !== "5000") {
    return "http://localhost:5000/api";
  }

  return `${window.location.origin}/api`;
}

window.electroshopConfig = Object.freeze({
  apiBaseUrl: resolveApiBaseUrl()
});
