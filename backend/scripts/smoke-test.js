const baseUrl = (process.env.SMOKE_TEST_BASE_URL || "http://localhost:5000").replace(/\/+$/, "");

function buildUrl(path) {
  return `${baseUrl}${path}`;
}

async function requestJson(path, options = {}) {
  const response = await fetch(buildUrl(path), options);
  const text = await response.text();
  let payload = null;

  try {
    payload = text ? JSON.parse(text) : null;
  } catch (error) {
    payload = text;
  }

  if (!response.ok) {
    const message = payload?.error || payload?.message || response.statusText;
    throw new Error(`${options.method || "GET"} ${path} failed: ${message}`);
  }

  return payload;
}

async function runCheck(label, action) {
  process.stdout.write(`- ${label}... `);

  try {
    const result = await action();
    console.log("ok");
    return result;
  } catch (error) {
    console.log("failed");
    throw error;
  }
}

async function loginWithPassword({ email, password, role }) {
  return requestJson("/api/users/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password, role })
  });
}

async function fetchAuthorized(path, token) {
  return requestJson(path, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

async function main() {
  console.log(`Running ElectroShop smoke test against ${baseUrl}`);

  const health = await runCheck("health endpoint", () => requestJson("/health"));
  await runCheck("product catalog", () => requestJson("/api/products"));
  await runCheck("public payment settings", () => requestJson("/api/payment-settings"));

  const customerEmail = process.env.SMOKE_TEST_CUSTOMER_EMAIL;
  const customerPassword = process.env.SMOKE_TEST_CUSTOMER_PASSWORD;

  if (customerEmail && customerPassword) {
    const customerAuth = await runCheck("customer login", () => loginWithPassword({
      email: customerEmail,
      password: customerPassword,
      role: "customer"
    }));

    await runCheck("customer profile", () => fetchAuthorized("/api/users/profile/me", customerAuth.token));
    await runCheck("customer orders", () => fetchAuthorized("/api/orders/my", customerAuth.token));
  } else {
    console.log("- customer login checks skipped (set SMOKE_TEST_CUSTOMER_EMAIL and SMOKE_TEST_CUSTOMER_PASSWORD to enable)");
  }

  const adminEmail = process.env.SMOKE_TEST_ADMIN_EMAIL;
  const adminPassword = process.env.SMOKE_TEST_ADMIN_PASSWORD;

  if (adminEmail && adminPassword) {
    const adminAuth = await runCheck("admin login", () => loginWithPassword({
      email: adminEmail,
      password: adminPassword,
      role: "admin"
    }));

    await runCheck("admin products", () => fetchAuthorized("/api/admin/products", adminAuth.token));
    await runCheck("admin orders", () => fetchAuthorized("/api/admin/orders", adminAuth.token));
  } else {
    console.log("- admin login checks skipped (set SMOKE_TEST_ADMIN_EMAIL and SMOKE_TEST_ADMIN_PASSWORD to enable)");
  }

  console.log(`Smoke test passed in ${health?.mode || "unknown"} mode.`);
}

main().catch((error) => {
  console.error(`Smoke test failed: ${error.message}`);
  process.exit(1);
});
