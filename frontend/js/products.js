const PRODUCT_API_BASE_URL = `${window.electroshopConfig?.apiBaseUrl || "http://localhost:5000/api"}/products`;
const NEW_ARRIVALS_CATEGORY = "New Arrivals";
const STORE_CATEGORIES = Object.freeze([
  "Home",
  "Office",
  "Phones",
  "Computing",
  "Audio",
  "TV & Entertainment",
  "Wearables",
  "Accessories"
]);

const CATEGORY_ALIASES = Object.freeze({
  Home: ["home", "smart home", "kitchen", "appliance", "appliances"],
  Office: ["office", "workspace", "work", "business"],
  Phones: ["phone", "phones", "mobile", "mobiles", "smartphone", "smartphones"],
  Computing: ["computing", "computer", "computers", "laptop", "laptops", "desktop", "desktops", "tablet", "tablets"],
  Audio: ["audio", "speaker", "speakers", "headphone", "headphones", "earbud", "earbuds", "sound"],
  "TV & Entertainment": ["tv", "television", "televisions", "entertainment", "home theater", "oled tv", "display"],
  Wearables: ["wearable", "wearables", "smartwatch", "smartwatches", "fitness band", "fitness tracker"],
  Accessories: ["accessory", "accessories", "charger", "chargers", "cable", "cables", "adapter", "adapters", "power bank", "case", "cases"]
});

const productThemes = [
  { gradient: "linear-gradient(145deg, #1d70ff 0%, #183c8c 45%, #08111f 100%)", accent: "#8ac3ff" },
  { gradient: "linear-gradient(145deg, #2f86ff 0%, #15437d 48%, #08111f 100%)", accent: "#b5d9ff" },
  { gradient: "linear-gradient(145deg, #0f766e 0%, #123f5d 52%, #08111f 100%)", accent: "#7ce9d0" },
  { gradient: "linear-gradient(145deg, #5d68ff 0%, #28377b 52%, #08111f 100%)", accent: "#cfd6ff" },
  { gradient: "linear-gradient(145deg, #f08c27 0%, #7a4313 48%, #17111b 100%)", accent: "#ffd49a" },
  { gradient: "linear-gradient(145deg, #2858b2 0%, #162e5f 55%, #08111f 100%)", accent: "#ffbf47" }
];
const assetProductImages = Object.freeze([
  { path: "assets/images/JBL bluetooth.jpg", keywords: ["jbl", "bluetooth", "speaker", "soundbar", "audio"] },
  { path: "assets/images/JBL TUNE 770nc.jpg", keywords: ["headphone", "headphones", "jbl tune", "wireless headphone", "audio"] },
  { path: "assets/images/Headphone.jpg", keywords: ["headphone", "headset", "audio"] },
  { path: "assets/images/Jbl Earbud.jpg", keywords: ["earbud", "earbuds", "jbl earbud", "buds"] },
  { path: "assets/images/Earbud.jpg", keywords: ["earbud", "earbuds", "buds", "audio"] },
  { path: "assets/images/Wireless earphone.png", keywords: ["wireless earphone", "earphone", "neckband", "audio"] },
  { path: "assets/images/type c earphone.png", keywords: ["type c", "wired earphone", "earphone", "usb c"] },
  { path: "assets/images/earphone.jpg", keywords: ["earphone", "wired", "audio"] },
  { path: "assets/images/party speaker.jpg", keywords: ["party speaker", "speaker", "sound"] },
  { path: "assets/images/speaker.jpg", keywords: ["speaker", "sound", "audio"] },
  { path: "assets/images/souundcore.jpg", keywords: ["soundcore", "speaker", "audio"] },
  { path: "assets/images/Kemei trimmer.jpg", keywords: ["kemei", "trimmer", "grooming"] },
  { path: "assets/images/trimmer.jpg", keywords: ["trimmer", "clipper", "grooming"] }
]);

let productCache = [];
let productsPromise = null;
const productGalleryTimers = new WeakMap();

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

function formatPrice(value) {
  return new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    currencyDisplay: "code",
    maximumFractionDigits: 0
  }).format(value);
}

function buildProductTheme(index) {
  return productThemes[index % productThemes.length];
}

function buildTagline(product) {
  if (Array.isArray(product.features) && product.features.length) {
    return product.features[0];
  }

  return product.description || "Thoughtfully selected electronics for everyday performance.";
}

function buildAssetFallbackImages(product, index = 0) {
  const haystack = [
    product?.name,
    product?.category,
    product?.description,
    ...(Array.isArray(product?.features) ? product.features : [])
  ]
    .join(" ")
    .toLowerCase();

  const keywordMatches = assetProductImages
    .filter((asset) => asset.keywords.some((keyword) => haystack.includes(keyword)))
    .map((asset) => asset.path);

  if (keywordMatches.length) {
    return keywordMatches.slice(0, 3);
  }

  const rotatedAssets = [
    ...assetProductImages.slice(index % assetProductImages.length),
    ...assetProductImages.slice(0, index % assetProductImages.length)
  ];

  return rotatedAssets.map((asset) => asset.path).slice(0, 3);
}

function resolveProductImages(product, index = 0) {
  const sourceImages = Array.isArray(product?.uploadedImages)
    ? product.uploadedImages
    : product?.images;
  const explicitImages = Array.isArray(sourceImages)
    ? sourceImages
      .map((image) => String(image || "").trim())
      .filter(Boolean)
      .slice(0, 3)
    : [];
  const explicitImage = String(product?.image || "").trim();
  const resolvedImages = explicitImages.length ? explicitImages : (explicitImage ? [explicitImage] : []);

  if (resolvedImages.length) {
    return resolvedImages.slice(0, 3);
  }

  return buildAssetFallbackImages(product, index).slice(0, 3);
}

function resolveProductImage(product, index = 0) {
  return resolveProductImages(product, index)[0] || "";
}

function normalizeCategoryLabel(rawCategory) {
  const normalizedValue = String(rawCategory || "").trim().toLowerCase();

  if (!normalizedValue) {
    return "Other";
  }

  const exactMatch = STORE_CATEGORIES.find((category) => category.toLowerCase() === normalizedValue);

  if (exactMatch) {
    return exactMatch;
  }

  const aliasMatch = Object.entries(CATEGORY_ALIASES).find(([, aliases]) => {
    return aliases.some((alias) => normalizedValue === alias || normalizedValue.includes(alias));
  });

  return aliasMatch?.[0] || "Other";
}

function getCatalogCategories(products = productCache) {
  const availableCategories = new Set(products.map((product) => normalizeCategoryLabel(product.category)));
  const preferredCategories = [];

  if (products.some((product) => product.isNewArrival)) {
    preferredCategories.push(NEW_ARRIVALS_CATEGORY);
  }

  preferredCategories.push(...STORE_CATEGORIES);

  if (availableCategories.has("Other")) {
    preferredCategories.push("Other");
  }

  return preferredCategories;
}

function normalizeProduct(product, index) {
  const theme = buildProductTheme(index);
  const stock = Number(product.stock || 0);
  const category = normalizeCategoryLabel(product.category);
  const uploadedImages = Array.isArray(product?.images)
    ? product.images.map((image) => String(image || "").trim()).filter(Boolean).slice(0, 3)
    : (String(product?.image || "").trim() ? [String(product.image).trim()] : []);
  const images = resolveProductImages({ ...product, uploadedImages }, index);

  return {
    id: String(product.id),
    name: product.name,
    category,
    price: Number(product.price || 0),
    description: product.description || "",
    image: images[0] || "",
    images,
    uploadedImages,
    features: Array.isArray(product.features) ? product.features : [],
    stock,
    isSpotlight: Boolean(product.isSpotlight),
    isNewArrival: Boolean(product.isNewArrival),
    stockLabel: stock > 0 ? `${stock} in stock` : "Out of stock",
    badge: product.isNewArrival ? "New Arrival" : (product.isSpotlight ? "Spotlight" : (product.category || "Featured")),
    tagline: buildTagline(product),
    gradient: theme.gradient,
    accent: theme.accent,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt
  };
}

async function loadProducts(options = {}) {
  const { force = false } = options;

  if (!force && productsPromise) {
    return productsPromise;
  }

  productsPromise = fetch(PRODUCT_API_BASE_URL)
    .then(async (response) => {
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error || payload?.message || "Unable to load products.");
      }

      productCache = Array.isArray(payload)
        ? payload.map((product, index) => normalizeProduct(product, index))
        : [];

      window.products = productCache;
      return productCache;
    })
    .catch((error) => {
      console.error(error);
      productCache = [];
      window.products = productCache;
      throw error;
    });

  return productsPromise;
}

function getProducts() {
  return productCache.slice();
}

function getProductById(id) {
  return productCache.find((product) => product.id === String(id));
}

function getNewArrivalProducts(products = productCache) {
  return products.filter((product) => product.isNewArrival);
}

function getCurrentSessionRole() {
  return window.authStore?.getSession?.()?.user?.role || "guest";
}

function isAdminSession() {
  return getCurrentSessionRole() === "admin";
}

function buildAdminProductUrl(productId) {
  const query = new URLSearchParams({
    view: "products",
    product: String(productId)
  });
  const relativePath = `admin-dashboard.html?${query.toString()}`;
  return window.authStore?.buildAppUrl?.(relativePath) || relativePath;
}

function getProductCode(name) {
  return String(name)
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function buildProductGalleryMarkup(product, variant = "card") {
  const images = resolveProductImages(product);
  const galleryId = `${String(product.id || product.name || "product").replace(/[^a-z0-9_-]/gi, "-")}-${variant}`;
  const showThumbs = ["detail", "checkout"].includes(variant) && images.length > 1;

  if (!images.length) {
    return `
      <div class="product-gallery product-gallery-empty">
        <span class="visual-code">${escapeHtml(getProductCode(product.name))}</span>
      </div>
    `;
  }

  return `
    <div class="product-gallery product-gallery-${escapeHtml(variant)}" data-product-gallery="${escapeHtml(galleryId)}" data-gallery-index="0" data-gallery-count="${images.length}">
      <div class="product-gallery-track">
        ${images.map((image, imageIndex) => `
          <div class="product-gallery-slide ${imageIndex === 0 ? "is-active" : ""}">
            <img class="product-gallery-image" src="${escapeHtml(image)}" alt="${escapeHtml(`${product.name} view ${imageIndex + 1}`)}">
          </div>
        `).join("")}
      </div>
      ${images.length > 1 ? `
        <div class="product-gallery-controls">
          <button class="product-gallery-nav" type="button" data-product-gallery-nav="prev" aria-label="Previous product image">&larr;</button>
          <div class="product-gallery-dots">
            ${images.map((_, imageIndex) => `
              <button
                class="product-gallery-dot ${imageIndex === 0 ? "is-active" : ""}"
                type="button"
                data-product-gallery-dot="${imageIndex}"
                aria-label="Go to image ${imageIndex + 1}"
              ></button>
            `).join("")}
          </div>
          <button class="product-gallery-nav" type="button" data-product-gallery-nav="next" aria-label="Next product image">&rarr;</button>
        </div>
      ` : ""}
      ${showThumbs ? `
        <div class="product-gallery-thumbs">
          ${images.map((image, imageIndex) => `
            <button
              class="product-gallery-thumb ${imageIndex === 0 ? "is-active" : ""}"
              type="button"
              data-product-gallery-thumb="${imageIndex}"
              aria-label="Open image ${imageIndex + 1}"
            >
              <img src="${escapeHtml(image)}" alt="${escapeHtml(`${product.name} thumbnail ${imageIndex + 1}`)}">
            </button>
          `).join("")}
        </div>
      ` : ""}
    </div>
  `;
}

function productVisualMarkup(product, variant = "card") {
  const gradient = product.gradient || buildProductTheme(Number(product.price || 0)).gradient;
  const accent = product.accent || buildProductTheme(Number(product.stock || 0)).accent;

  return `
    <div class="product-visual product-visual-${variant}" style="--product-gradient: ${escapeHtml(gradient)}; --product-accent: ${escapeHtml(accent)};">
      ${buildProductGalleryMarkup(product, variant)}
    </div>
  `;
}

function updateProductGallery(gallery, requestedIndex) {
  if (!gallery) {
    return;
  }

  const slideCount = Number(gallery.dataset.galleryCount || 0);

  if (slideCount <= 1) {
    return;
  }

  const nextIndex = ((requestedIndex % slideCount) + slideCount) % slideCount;
  const track = gallery.querySelector(".product-gallery-track");

  if (track) {
    track.style.transform = `translateX(-${nextIndex * 100}%)`;
  }

  gallery.dataset.galleryIndex = String(nextIndex);
  gallery.querySelectorAll("[data-product-gallery-dot]").forEach((dot, dotIndex) => {
    dot.classList.toggle("is-active", dotIndex === nextIndex);
  });
  gallery.querySelectorAll("[data-product-gallery-thumb]").forEach((thumb, thumbIndex) => {
    thumb.classList.toggle("is-active", thumbIndex === nextIndex);
  });
  gallery.querySelectorAll(".product-gallery-slide").forEach((slide, slideIndex) => {
    slide.classList.toggle("is-active", slideIndex === nextIndex);
  });
}

function clearProductGalleryAutoplay(root = document) {
  root.querySelectorAll?.("[data-product-gallery]")?.forEach((gallery) => {
    const timer = productGalleryTimers.get(gallery);

    if (timer) {
      window.clearInterval(timer);
      productGalleryTimers.delete(gallery);
    }
  });
}

function activateProductGalleries(root = document, options = {}) {
  const { autoplay = true } = options;

  root.querySelectorAll?.("[data-product-gallery]")?.forEach((gallery) => {
    const slideCount = Number(gallery.dataset.galleryCount || 0);

    if (slideCount <= 1) {
      return;
    }

    if (gallery.dataset.galleryBound !== "true") {
      gallery.dataset.galleryBound = "true";
      gallery.addEventListener("pointerenter", () => {
        const timer = productGalleryTimers.get(gallery);

        if (timer) {
          window.clearInterval(timer);
          productGalleryTimers.delete(gallery);
        }
      });

      gallery.addEventListener("pointerleave", () => {
        if (gallery.dataset.galleryAutoplay !== "true") {
          return;
        }

        const timer = productGalleryTimers.get(gallery);

        if (timer) {
          window.clearInterval(timer);
        }

        const nextTimer = window.setInterval(() => {
          updateProductGallery(gallery, Number(gallery.dataset.galleryIndex || 0) + 1);
        }, 2800);

        productGalleryTimers.set(gallery, nextTimer);
      });
    }

    gallery.dataset.galleryAutoplay = autoplay ? "true" : "false";

    const existingTimer = productGalleryTimers.get(gallery);

    if (existingTimer) {
      window.clearInterval(existingTimer);
      productGalleryTimers.delete(gallery);
    }

    if (!autoplay) {
      return;
    }

    const timer = window.setInterval(() => {
      updateProductGallery(gallery, Number(gallery.dataset.galleryIndex || 0) + 1);
    }, 2800);

    productGalleryTimers.set(gallery, timer);
  });
}

function customerCardActionsMarkup(product) {
  return `
    <div class="card-actions">
      <a class="ghost-button" href="product.html?id=${encodeURIComponent(product.id)}">Details</a>
      <button class="secondary-button" type="button" data-buy-now="${escapeHtml(product.id)}" ${product.stock <= 0 ? "disabled" : ""}>
        ${product.stock > 0 ? "Buy Now" : "Sold Out"}
      </button>
      <button class="primary-button" type="button" data-add-to-cart="${escapeHtml(product.id)}" ${product.stock <= 0 ? "disabled" : ""}>
        ${product.stock > 0 ? "Add to Cart" : "Sold Out"}
      </button>
    </div>
  `;
}

function adminCardActionsMarkup(product) {
  return `
    <div class="card-actions">
      <a class="ghost-button" href="product.html?id=${encodeURIComponent(product.id)}">Preview</a>
      <button class="secondary-button" type="button" data-admin-spotlight-toggle="${escapeHtml(product.id)}">
        ${product.isSpotlight ? "Remove Spotlight" : "Add to Spotlight"}
      </button>
      <a class="primary-button" href="${escapeHtml(buildAdminProductUrl(product.id))}">Manage Product</a>
    </div>
  `;
}

function productCardActionsMarkup(product) {
  return isAdminSession()
    ? adminCardActionsMarkup(product)
    : customerCardActionsMarkup(product);
}

function customerDetailControlsMarkup(product) {
  return `
    <div class="detail-controls">
      <div class="quantity-control">
        <button class="quantity-button" type="button" data-detail-qty="-1">-</button>
        <span class="quantity-value" id="detail-quantity">1</span>
        <button class="quantity-button" type="button" data-detail-qty="1">+</button>
      </div>

      <div class="detail-actions">
        <button class="primary-button" type="button" data-detail-buy="${product.id}" ${product.stock <= 0 ? "disabled" : ""}>
          ${product.stock > 0 ? "Buy Now" : "Sold Out"}
        </button>
        <button class="secondary-button" type="button" data-detail-add="${product.id}" ${product.stock <= 0 ? "disabled" : ""}>
          ${product.stock > 0 ? "Add to Cart" : "Sold Out"}
        </button>
        <a class="ghost-button" href="cart.html">Go to Cart</a>
      </div>
    </div>
  `;
}

function adminDetailControlsMarkup(product) {
  return `
    <div class="admin-mode-panel">
      <p class="eyebrow">Admin Mode</p>
      <p class="section-note">Customer checkout actions are hidden for admin accounts. Manage spotlight placement and product updates from here instead.</p>
      <div class="detail-actions">
        <button class="secondary-button" type="button" data-admin-spotlight-toggle="${escapeHtml(product.id)}">
          ${product.isSpotlight ? "Remove Spotlight" : "Add to Spotlight"}
        </button>
        <a class="primary-button" href="${escapeHtml(buildAdminProductUrl(product.id))}">Edit Product</a>
        <a class="ghost-button" href="admin-dashboard.html">Open Dashboard</a>
      </div>
    </div>
  `;
}

function productDetailControlsMarkup(product) {
  return isAdminSession()
    ? adminDetailControlsMarkup(product)
    : customerDetailControlsMarkup(product);
}

async function toggleProductSpotlight(productId) {
  if (!isAdminSession()) {
    throw new Error("Only admin accounts can change spotlight products.");
  }

  const product = getProductById(productId);

  if (!product) {
    throw new Error("Product not found.");
  }

  await window.authStore.apiRequest(`/admin/products/${product.id}`, {
    method: "PUT",
    body: JSON.stringify({ isSpotlight: !product.isSpotlight })
  });

  await loadProducts({ force: true });
  return getProductById(product.id);
}

function productCardMarkup(product) {
  const visualMarkup = productVisualMarkup(product);
  const interactiveVisual = isAdminSession()
    ? visualMarkup
    : `<div class="product-card-media" data-open-product="${escapeHtml(product.id)}">${visualMarkup}</div>`;

  return `
    <article class="product-card" data-product-id="${escapeHtml(product.id)}">
      ${interactiveVisual}
      <div class="product-copy">
        <div class="product-row">
          <span class="tag">${escapeHtml(product.category)}</span>
          <span class="rating">${escapeHtml(product.stockLabel)}</span>
        </div>
        <h3>${escapeHtml(product.name)}</h3>
        <p>${escapeHtml(product.tagline)}</p>
      </div>
      <div class="product-footer">
        <div class="product-row">
          <span class="price">${formatPrice(product.price)}</span>
          <span class="stock">${escapeHtml(product.features[1] || "Fast dispatch")}</span>
        </div>
        ${productCardActionsMarkup(product)}
      </div>
    </article>
  `;
}

window.products = productCache;
window.productStore = {
  getProductById,
  getProducts,
  getCatalogCategories,
  getNewArrivalProducts,
  loadProducts,
  toggleProductSpotlight
};
window.storeUtils = {
  escapeHtml,
  formatPrice,
  getProductById,
  getCatalogCategories,
  getNewArrivalProducts,
  getNewArrivalsCategoryLabel: () => NEW_ARRIVALS_CATEGORY,
  getStoreCategories: () => STORE_CATEGORIES.slice(),
  isAdminSession,
  enhanceProduct: normalizeProduct,
  resolveProductImage,
  resolveProductImages,
  activateProductGalleries,
  clearProductGalleryAutoplay,
  productCardMarkup,
  productDetailControlsMarkup,
  productVisualMarkup
};

document.addEventListener("click", (event) => {
  const galleryNav = event.target.closest("[data-product-gallery-nav]");

  if (galleryNav) {
    const gallery = galleryNav.closest("[data-product-gallery]");

    if (!gallery) {
      return;
    }

    const currentIndex = Number(gallery.dataset.galleryIndex || 0);
    updateProductGallery(gallery, currentIndex + (galleryNav.dataset.productGalleryNav === "next" ? 1 : -1));
    return;
  }

  const galleryDot = event.target.closest("[data-product-gallery-dot]");

  if (!galleryDot) {
    const galleryThumb = event.target.closest("[data-product-gallery-thumb]");

    if (galleryThumb) {
      updateProductGallery(galleryThumb.closest("[data-product-gallery]"), Number(galleryThumb.dataset.productGalleryThumb || 0));
      return;
    }

    const openProductCard = event.target.closest("[data-open-product]");

    if (!openProductCard) {
      return;
    }

    window.location.href = `product.html?id=${encodeURIComponent(openProductCard.dataset.openProduct)}`;
    return;
  }

  updateProductGallery(galleryDot.closest("[data-product-gallery]"), Number(galleryDot.dataset.productGalleryDot || 0));
});
