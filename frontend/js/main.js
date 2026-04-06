const HERO_SLIDE_LIMIT = 6;
const PRODUCTS_PER_SLIDE = 4;
const MAX_HOME_ROWS = 6;
const MAX_ROW_PRODUCTS = 12;
const HERO_AUTOPLAY_MS = 5200;

function chunkItems(items, size) {
  const chunks = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
}

function uniqueProducts(products) {
  const seen = new Set();

  return products.filter((product) => {
    if (seen.has(product.id)) {
      return false;
    }

    seen.add(product.id);
    return true;
  });
}

function shortenText(text, maxLength = 110) {
  const normalized = String(text || "").replace(/\s+/g, " ").trim();

  if (!normalized) {
    return "Fresh electronics picked for fast browsing and easier shopping.";
  }

  if (normalized.length <= maxLength) {
    return normalized;
  }

  return `${normalized.slice(0, maxLength - 3).trimEnd()}...`;
}

function getProductInitials(name) {
  return String(name || "ES")
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function sortProducts(products) {
  return products
    .slice()
    .sort((left, right) => {
      const scoreDifference = Number(Boolean(right.isNewArrival)) - Number(Boolean(left.isNewArrival))
        || Number(Boolean(right.isSpotlight)) - Number(Boolean(left.isSpotlight))
        || Number(right.stock || 0) - Number(left.stock || 0);

      if (scoreDifference) {
        return scoreDifference;
      }

      return String(left.name || "").localeCompare(String(right.name || ""));
    });
}

function buildHeroProducts(products) {
  return uniqueProducts([
    ...sortProducts(products.filter((product) => product.isNewArrival)),
    ...sortProducts(products.filter((product) => product.isSpotlight)),
    ...sortProducts(products)
  ]).slice(0, HERO_SLIDE_LIMIT);
}

function buildCompactProductCard(product) {
  return window.storeUtils.productCardMarkup(product).replace(
    'class="product-card"',
    'class="product-card compact-card"'
  );
}

function heroMediaMarkup(product) {
  const escapedName = window.storeUtils.escapeHtml(product.name);

  if (product.image) {
    return `<img class="hero-product-image" src="${window.storeUtils.escapeHtml(product.image)}" alt="${escapedName}">`;
  }

  return `<span class="hero-product-code">${window.storeUtils.escapeHtml(getProductInitials(product.name))}</span>`;
}

function buildHeroSlideMarkup(product, isActive) {
  return `
    <article class="hero-product-slide ${isActive ? "is-active" : ""}">
      <div class="hero-product-shell" style="--product-gradient: ${window.storeUtils.escapeHtml(product.gradient)}; --product-accent: ${window.storeUtils.escapeHtml(product.accent)};">
        <span class="visual-chip">${window.storeUtils.escapeHtml(product.badge)}</span>
        <div class="hero-product-art">
          ${heroMediaMarkup(product)}
        </div>
        <div class="hero-product-info">
          <div>
            <p>${window.storeUtils.escapeHtml(product.category)}</p>
            <strong>${window.storeUtils.escapeHtml(product.name)}</strong>
          </div>
          <span>${window.storeUtils.formatPrice(product.price)}</span>
        </div>
      </div>
    </article>
  `;
}

function buildHeroPointMarkup(label) {
  return `<span class="hero-point">${window.storeUtils.escapeHtml(label)}</span>`;
}

function buildHeroMiniCardMarkup(product, index, isActive) {
  return `
    <button class="hero-mini-card ${isActive ? "is-active" : ""}" type="button" data-hero-index="${index}">
      <span>${window.storeUtils.escapeHtml(product.badge)}</span>
      <strong>${window.storeUtils.escapeHtml(product.name)}</strong>
      <small>${window.storeUtils.escapeHtml(product.category)}</small>
    </button>
  `;
}

function buildDotMarkup(index, isActive, attributeName) {
  return `
    <button
      class="carousel-dot ${isActive ? "is-active" : ""}"
      type="button"
      ${attributeName}="${index}"
      aria-label="Go to slide ${index + 1}"
    ></button>
  `;
}

function buildCarouselSection(section, index) {
  const carouselId = `${section.id}-${index}`;
  const pages = chunkItems(section.products.slice(0, MAX_ROW_PRODUCTS), PRODUCTS_PER_SLIDE);
  const pageCount = pages.length;

  return `
    <section class="product-carousel" data-carousel="${carouselId}" data-page="0" data-page-count="${pageCount}">
      <div class="carousel-section-head">
        <div>
          <p class="eyebrow">${window.storeUtils.escapeHtml(section.eyebrow)}</p>
          <h3>${window.storeUtils.escapeHtml(section.title)}</h3>
        </div>
        <div class="carousel-controls">
          <span class="carousel-meta">${window.storeUtils.escapeHtml(section.meta)}</span>
          <button class="carousel-nav" type="button" data-carousel-nav="prev" ${pageCount <= 1 ? "disabled" : ""} aria-label="Previous products">&larr;</button>
          <div class="carousel-dots">
            ${pages.map((_, pageIndex) => buildDotMarkup(pageIndex, pageIndex === 0, "data-carousel-dot")).join("")}
          </div>
          <button class="carousel-nav" type="button" data-carousel-nav="next" ${pageCount <= 1 ? "disabled" : ""} aria-label="Next products">&rarr;</button>
        </div>
      </div>

      <div class="carousel-viewport">
        <div class="carousel-track">
          ${pages.map((page) => `
            <div class="carousel-page">
              ${page.map(buildCompactProductCard).join("")}
            </div>
          `).join("")}
        </div>
      </div>
    </section>
  `;
}

function initializeHeroStage() {
  const stage = document.querySelector("[data-stage]");

  if (!stage) {
    return;
  }

  function resetStage() {
    stage.style.setProperty("--rotate-x", "0deg");
    stage.style.setProperty("--rotate-y", "0deg");
  }

  stage.addEventListener("pointermove", (event) => {
    const bounds = stage.getBoundingClientRect();
    const offsetX = event.clientX - bounds.left;
    const offsetY = event.clientY - bounds.top;
    const rotateY = ((offsetX / bounds.width) - 0.5) * 10;
    const rotateX = (0.5 - (offsetY / bounds.height)) * 10;

    stage.style.setProperty("--rotate-x", `${rotateX}deg`);
    stage.style.setProperty("--rotate-y", `${rotateY}deg`);
  });

  stage.addEventListener("pointerleave", resetStage);
}

async function initializeHomePage() {
  const showcase = document.getElementById("product-showcase");
  const filters = document.getElementById("category-filters");
  const count = document.getElementById("catalog-count");
  const searchInput = document.getElementById("product-search");
  const heroShell = document.querySelector(".hero-shell");
  const heroEyebrow = document.getElementById("hero-eyebrow");
  const heroTitle = document.getElementById("hero-title");
  const heroText = document.getElementById("hero-text");
  const heroPrimaryLink = document.getElementById("hero-primary-link");
  const heroSecondaryLink = document.getElementById("hero-secondary-link");
  const heroPoints = document.getElementById("hero-points");
  const heroStageTrack = document.getElementById("hero-stage-track");
  const heroStageBadge = document.getElementById("hero-stage-badge");
  const heroStageName = document.getElementById("hero-stage-name");
  const heroStagePrice = document.getElementById("hero-stage-price");
  const heroStageChip = document.getElementById("hero-stage-chip");
  const heroMiniGrid = document.getElementById("hero-mini-grid");
  const heroDots = document.getElementById("hero-dots");

  if (!showcase || !filters || !count || !searchInput || !heroShell || !window.storeUtils || !window.productStore) {
    return;
  }

  const newArrivalsCategory = window.storeUtils.getNewArrivalsCategoryLabel?.() || "New Arrivals";
  const addToCartHandler = window.addToCart || (typeof addToCart === "function" ? addToCart : null);

  let products = [];
  let categories = [];
  let searchQuery = "";
  let activeCategory = "All";
  let heroProducts = [];
  let activeHeroIndex = 0;
  let heroTimer = 0;

  function matchesSearch(product, query) {
    const normalizedQuery = String(query || "").trim().toLowerCase();

    if (!normalizedQuery) {
      return true;
    }

    const haystack = [
      product.name,
      product.category,
      product.description,
      ...(product.features || [])
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  }

  function getFilteredProducts() {
    return products
      .filter((product) => {
        if (activeCategory === "All") {
          return true;
        }

        if (activeCategory === newArrivalsCategory) {
          return Boolean(product.isNewArrival);
        }

        return product.category === activeCategory;
      })
      .filter((product) => matchesSearch(product, searchQuery));
  }

  function setHeroSlide(nextIndex) {
    if (!heroProducts.length) {
      return;
    }

    activeHeroIndex = ((nextIndex % heroProducts.length) + heroProducts.length) % heroProducts.length;
    const activeProduct = heroProducts[activeHeroIndex];
    const heroLabels = [
      activeProduct.badge,
      activeProduct.category,
      activeProduct.stockLabel
    ];
    const featureLabels = (activeProduct.features || []).filter(Boolean).slice(0, 3);

    heroEyebrow.textContent = `${activeProduct.badge} | ${activeProduct.category}`;
    heroTitle.textContent = activeProduct.name;
    heroText.textContent = shortenText(activeProduct.description || activeProduct.tagline, 120);
    heroPrimaryLink.href = `product.html?id=${encodeURIComponent(activeProduct.id)}`;
    heroPrimaryLink.textContent = "View product";
    heroSecondaryLink.href = "#featured";
    heroSecondaryLink.textContent = "Browse rows";
    heroPoints.innerHTML = (featureLabels.length ? featureLabels : heroLabels).map(buildHeroPointMarkup).join("");
    heroStageTrack.innerHTML = heroProducts
      .map((product, index) => buildHeroSlideMarkup(product, index === activeHeroIndex))
      .join("");
    heroStageBadge.textContent = activeProduct.badge;
    heroStageName.textContent = activeProduct.name;
    heroStagePrice.textContent = window.storeUtils.formatPrice(activeProduct.price);
    heroStageChip.textContent = activeProduct.features[0] || activeProduct.stockLabel;
    heroMiniGrid.innerHTML = heroProducts
      .map((product, index) => buildHeroMiniCardMarkup(product, index, index === activeHeroIndex))
      .join("");
    heroDots.innerHTML = heroProducts
      .map((_, index) => buildDotMarkup(index, index === activeHeroIndex, "data-hero-dot"))
      .join("");
  }

  function restartHeroAutoplay() {
    window.clearInterval(heroTimer);

    if (heroProducts.length <= 1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    heroTimer = window.setInterval(() => {
      setHeroSlide(activeHeroIndex + 1);
    }, HERO_AUTOPLAY_MS);
  }

  function renderFilters() {
    filters.innerHTML = categories
      .map((category) => {
        const activeClass = category === activeCategory ? "filter-chip is-active" : "filter-chip";
        return `<button class="${activeClass}" type="button" data-category="${window.storeUtils.escapeHtml(category)}">${window.storeUtils.escapeHtml(category)}</button>`;
      })
      .join("");
  }

  function buildSections(filteredProducts) {
    const hasActiveFilter = activeCategory !== "All" || Boolean(searchQuery);

    if (hasActiveFilter) {
      return [{
        id: "results",
        eyebrow: searchQuery ? "Search Results" : activeCategory,
        title: searchQuery ? `Matches for "${searchQuery}"` : `${activeCategory} picks`,
        meta: `${filteredProducts.length} item${filteredProducts.length === 1 ? "" : "s"}`,
        products: sortProducts(filteredProducts)
      }];
    }

    const sections = [];
    const newArrivals = sortProducts(products.filter((product) => product.isNewArrival));
    const spotlight = sortProducts(products.filter((product) => product.isSpotlight));

    if (newArrivals.length) {
      sections.push({
        id: "new-arrivals",
        eyebrow: "New Arrivals",
        title: "Just landed in store",
        meta: `${newArrivals.length} fresh pick${newArrivals.length === 1 ? "" : "s"}`,
        products: newArrivals
      });
    }

    if (spotlight.length) {
      sections.push({
        id: "spotlight",
        eyebrow: "Spotlight",
        title: "Highlighted products",
        meta: `${spotlight.length} featured item${spotlight.length === 1 ? "" : "s"}`,
        products: spotlight
      });
    }

    const storeCategories = window.storeUtils.getStoreCategories?.() || [];

    storeCategories.forEach((category) => {
      if (sections.length >= MAX_HOME_ROWS) {
        return;
      }

      const categoryProducts = sortProducts(products.filter((product) => product.category === category));

      if (!categoryProducts.length) {
        return;
      }

      sections.push({
        id: category.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        eyebrow: category,
        title: `${category} best sellers`,
        meta: `${categoryProducts.length} product${categoryProducts.length === 1 ? "" : "s"}`,
        products: categoryProducts
      });
    });

    if (!sections.length && products.length) {
      sections.push({
        id: "catalog",
        eyebrow: "Catalog",
        title: "Store collection",
        meta: `${products.length} total products`,
        products: sortProducts(products)
      });
    }

    return sections.slice(0, MAX_HOME_ROWS);
  }

  function updateCarousel(carousel, requestedPage) {
    if (!carousel) {
      return;
    }

    const pageCount = Number(carousel.dataset.pageCount || 0);

    if (!pageCount) {
      return;
    }

    const nextPage = ((requestedPage % pageCount) + pageCount) % pageCount;
    const track = carousel.querySelector(".carousel-track");

    if (track) {
      track.style.transform = `translateX(-${nextPage * 100}%)`;
    }

    carousel.dataset.page = String(nextPage);

    carousel.querySelectorAll("[data-carousel-dot]").forEach((dot, index) => {
      dot.classList.toggle("is-active", index === nextPage);
    });
  }

  function renderShowcase() {
    const filteredProducts = getFilteredProducts();
    window.storeUtils?.clearProductGalleryAutoplay?.(showcase);

    if (!filteredProducts.length) {
      const label = searchQuery ? `No results for "${searchQuery}"` : "Nothing to show";
      const guidance = activeCategory === newArrivalsCategory
        ? "Mark some products as new arrivals from the admin dashboard to fill this row."
        : "Try a different keyword or switch to another category.";

      showcase.innerHTML = `
        <section class="empty-state">
          <p class="eyebrow">${window.storeUtils.escapeHtml(label)}</p>
          <h2>No products matched your current search.</h2>
          <p>${window.storeUtils.escapeHtml(guidance)}</p>
        </section>
      `;
      count.textContent = "0 products in view";
      return;
    }

    const sections = buildSections(filteredProducts);

    showcase.innerHTML = sections.map(buildCarouselSection).join("");
    showcase.querySelectorAll("[data-carousel]").forEach((carousel) => updateCarousel(carousel, 0));
    window.storeUtils?.activateProductGalleries?.(showcase, { autoplay: true });

    count.textContent = activeCategory !== "All" || searchQuery
      ? `${filteredProducts.length} product${filteredProducts.length === 1 ? "" : "s"} matched`
      : `${heroProducts.length} hero slides | ${sections.length} product rows`;
  }

  function renderHero() {
    heroProducts = buildHeroProducts(products);

    if (!heroProducts.length) {
      window.clearInterval(heroTimer);
      heroEyebrow.textContent = "Catalog";
      heroTitle.textContent = "ElectroShop";
      heroText.textContent = "Add products from the admin dashboard to populate the homepage sliders.";
      heroPoints.innerHTML = [
        "Compact cards",
        "Fast browsing",
        "Cleaner layout"
      ].map(buildHeroPointMarkup).join("");
      heroStageTrack.innerHTML = "";
      heroMiniGrid.innerHTML = "";
      heroDots.innerHTML = "";
      heroStageBadge.textContent = "Featured";
      heroStageName.textContent = "Waiting for products";
      heroStagePrice.textContent = "NPR 0";
      heroStageChip.textContent = "Add products";
      return;
    }

    activeHeroIndex = Math.min(activeHeroIndex, heroProducts.length - 1);
    setHeroSlide(activeHeroIndex);
    restartHeroAutoplay();
  }

  async function loadAndRender(force = false) {
    products = await window.productStore.loadProducts({ force });
    categories = ["All", ...window.storeUtils.getCatalogCategories(products)];

    if (!categories.includes(activeCategory)) {
      activeCategory = "All";
    }

    renderFilters();
    renderHero();
    renderShowcase();
  }

  try {
    await loadAndRender();
  } catch (error) {
    showcase.innerHTML = `
      <section class="empty-state">
        <p class="eyebrow">Catalog Unavailable</p>
        <h2>We could not load the product catalog.</h2>
        <p>${window.storeUtils.escapeHtml(error.message || "Please try again in a moment.")}</p>
      </section>
    `;
    count.textContent = "Unable to load products";
    return;
  }

  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");

    if (!button) {
      return;
    }

    activeCategory = button.dataset.category;
    renderFilters();
    renderShowcase();
  });

  searchInput.addEventListener("input", (event) => {
    searchQuery = event.target.value.trim();
    renderShowcase();
  });

  heroShell.addEventListener("click", (event) => {
    const heroNavButton = event.target.closest("[data-hero-nav]");

    if (heroNavButton) {
      setHeroSlide(activeHeroIndex + (heroNavButton.dataset.heroNav === "next" ? 1 : -1));
      restartHeroAutoplay();
      return;
    }

    const heroIndexButton = event.target.closest("[data-hero-index]");

    if (heroIndexButton) {
      setHeroSlide(Number(heroIndexButton.dataset.heroIndex || 0));
      restartHeroAutoplay();
      return;
    }

    const heroDotButton = event.target.closest("[data-hero-dot]");

    if (!heroDotButton) {
      return;
    }

    setHeroSlide(Number(heroDotButton.dataset.heroDot || 0));
    restartHeroAutoplay();
  });

  showcase.addEventListener("click", async (event) => {
    const carouselButton = event.target.closest("[data-carousel-nav]");

    if (carouselButton) {
      const carousel = carouselButton.closest("[data-carousel]");

      if (!carousel) {
        return;
      }

      const currentPage = Number(carousel.dataset.page || 0);
      updateCarousel(carousel, currentPage + (carouselButton.dataset.carouselNav === "next" ? 1 : -1));
      return;
    }

    const carouselDot = event.target.closest("[data-carousel-dot]");

    if (carouselDot) {
      updateCarousel(carouselDot.closest("[data-carousel]"), Number(carouselDot.dataset.carouselDot || 0));
      return;
    }

    const spotlightButton = event.target.closest("[data-admin-spotlight-toggle]");

    if (spotlightButton) {
      try {
        await window.productStore.toggleProductSpotlight(spotlightButton.dataset.adminSpotlightToggle);
        products = window.productStore.getProducts();
        renderHero();
        renderShowcase();
        window.showToast?.("Spotlight updated", "The product spotlight status was saved.");
      } catch (error) {
        window.showToast?.("Spotlight update failed", error.message);
      }
      return;
    }

    const buyNowButton = event.target.closest("[data-buy-now]");

    if (buyNowButton) {
      window.buyNow?.(buyNowButton.dataset.buyNow);
      return;
    }

    const addButton = event.target.closest("[data-add-to-cart]");

    if (!addButton || !addToCartHandler) {
      return;
    }

    const added = addToCartHandler(addButton.dataset.addToCart);

    if (!added) {
      return;
    }

    addButton.textContent = "Added";
    window.setTimeout(() => {
      addButton.textContent = "Add to Cart";
    }, 1000);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      window.clearInterval(heroTimer);
      return;
    }

    restartHeroAutoplay();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initializeHomePage();
  initializeHeroStage();
  updateCartCount();
});
