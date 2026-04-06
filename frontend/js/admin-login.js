function setAdminLoginMessage(text, type = "info") {
  const message = document.getElementById("admin-login-message");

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

async function submitAdminLogin(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const submitButton = document.getElementById("admin-login-submit");
  const payload = {
    email: String(form.email.value || "").trim(),
    password: String(form.password.value || ""),
    role: "admin"
  };

  try {
    submitButton.disabled = true;
    setAdminLoginMessage("Signing you in...", "info");

    const response = await window.authStore.apiRequest("/users/login", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    window.authStore.setSession(response, { remember: true });
    setAdminLoginMessage("Admin access granted. Redirecting...", "success");

    window.setTimeout(() => {
      window.location.href = window.authStore.buildAppUrl("admin-dashboard.html");
    }, 600);
  } catch (error) {
    setAdminLoginMessage(error.message, "error");
  } finally {
    submitButton.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (window.authStore?.isAdmin()) {
    window.location.href = window.authStore.buildAppUrl("admin-dashboard.html");
    return;
  }

  const form = document.getElementById("admin-login-form");

  if (!form) {
    return;
  }

  initializePasswordToggles();
  form.addEventListener("submit", submitAdminLogin);
});
