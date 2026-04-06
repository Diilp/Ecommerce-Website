async function renderProductPage() {
  const detailContainer = document.getElementById("product-detail");
  const relatedContainer = document.getElementById("related-products");

  if (!detailContainer || !window.storeUtils || !window.productStore) {
    return;
  }

  let products = [];

  try {
    products = await window.productStore.loadProducts();
  } catch (error) {
    detailContainer.innerHTML = `
      <section class="empty-state">
        <p class="eyebrow">Product Unavailable</p>
        <h2>We could not load product details.</h2>
        <p>${window.storeUtils.escapeHtml(error.message || "Please try again later.")}</p>
      </section>
    `;
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const activeProductId = params.get("id");
  const spotlightProducts = products.filter((item) => item.isSpotlight);
  const product = window.storeUtils.getProductById(activeProductId) || spotlightProducts[0] || products[0];
  window.storeUtils?.clearProductGalleryAutoplay?.(detailContainer);
  window.storeUtils?.clearProductGalleryAutoplay?.(relatedContainer || detailContainer);

  if (!product) {
    detailContainer.innerHTML = `
      <section class="empty-state">
        <p class="eyebrow">Product Missing</p>
        <h2>We could not find that device.</h2>
        <p>Return to the collection and explore more electronics from the store.</p>
        <div class="hero-actions">
          <a class="primary-button" href="index.html">Back to Store</a>
        </div>
      </section>
    `;
    return;
  }

  detailContainer.innerHTML = `
    <article class="product-detail-card">
      ${window.storeUtils.productVisualMarkup(product, "detail")}
      <div class="detail-copy">
        <div>
          <p class="eyebrow">${window.storeUtils.escapeHtml(product.category)}</p>
          <div class="detail-price-row">
            <h2>${window.storeUtils.escapeHtml(product.name)}</h2>
            <span class="detail-price">${window.storeUtils.formatPrice(product.price)}</span>
          </div>
        </div>

        <p class="detail-description">${window.storeUtils.escapeHtml(product.description)}</p>

        <div class="detail-meta">
          <span>${window.storeUtils.escapeHtml(product.stockLabel)}</span>
          <span>${window.storeUtils.escapeHtml(product.badge)}</span>
          <span>${window.storeUtils.escapeHtml(product.features[0] || "Store favorite")}</span>
        </div>

        <div class="detail-features">
          ${(product.features.length ? product.features : ["Reliable performance", "Modern design", "Backed by ElectroShop"]).map((feature) => `<div class="feature-pill">${window.storeUtils.escapeHtml(feature)}</div>`).join("")}
        </div>

        ${window.storeUtils.productDetailControlsMarkup(product)}
      </div>
    </article>
  `;
  window.storeUtils?.activateProductGalleries?.(detailContainer, { autoplay: true });

  if (relatedContainer) {
    const relatedProducts = products
      .filter((item) => item.id !== product.id)
      .sort((left, right) =>
        Number(right.isNewArrival) - Number(left.isNewArrival)
        || Number(right.isSpotlight) - Number(left.isSpotlight)
        || String(left.name || "").localeCompare(String(right.name || ""))
      );

    relatedContainer.innerHTML = relatedProducts
      .map(window.storeUtils.productCardMarkup)
      .join("");
    window.storeUtils?.activateProductGalleries?.(relatedContainer, { autoplay: true });

    relatedContainer.onclick = (event) => {
      const buyNowButton = event.target.closest("[data-buy-now]");
      if (buyNowButton) {
        window.buyNow?.(buyNowButton.dataset.buyNow);
        return;
      }

      const button = event.target.closest("[data-add-to-cart]");
      if (!button) {
        return;
      }

      addToCart(button.dataset.addToCart);
    };
  }
}

function updateDetailQuantity(step) {
  const quantityElement = document.getElementById("detail-quantity");
  if (!quantityElement) {
    return;
  }

  const nextQuantity = Math.max(1, Number(quantityElement.textContent) + step);
  quantityElement.textContent = nextQuantity;
}

document.addEventListener("click", (event) => {
  const spotlightButton = event.target.closest("[data-admin-spotlight-toggle]");
  if (spotlightButton) {
    window.productStore.toggleProductSpotlight(spotlightButton.dataset.adminSpotlightToggle)
      .then(() => {
        window.showToast?.("Spotlight updated", "The product spotlight status was saved.");
        renderProductPage();
      })
      .catch((error) => {
        window.showToast?.("Spotlight update failed", error.message);
      });
    return;
  }

  const quantityButton = event.target.closest("[data-detail-qty]");
  if (quantityButton) {
    updateDetailQuantity(Number(quantityButton.dataset.detailQty));
    return;
  }

  const addButton = event.target.closest("[data-detail-add]");
  if (addButton) {
    const quantityElement = document.getElementById("detail-quantity");
    const quantity = quantityElement ? Number(quantityElement.textContent) : 1;
    const added = addToCart(addButton.dataset.detailAdd, quantity);
    if (!added) {
      return;
    }

    return;
  }

  const buyNowButton = event.target.closest("[data-detail-buy]");
  if (!buyNowButton) {
    return;
  }

  const quantityElement = document.getElementById("detail-quantity");
  const quantity = quantityElement ? Number(quantityElement.textContent) : 1;
  window.buyNow?.(buyNowButton.dataset.detailBuy, quantity);
});

document.addEventListener("DOMContentLoaded", () => {
  renderProductPage();
  updateCartCount();
});
