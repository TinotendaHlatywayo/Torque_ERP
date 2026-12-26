(function () {
  const dataNode = document.getElementById("home-data");
  if (!dataNode) {
    return;
  }

  const data = JSON.parse(dataNode.textContent || "{}");
  const products = Array.isArray(data.products) ? data.products : [];
  const frontendUrl = String(data.frontend_url || "").replace(/\/$/, "");
  const reservationMinutes = Number(data.reservation_minutes || 15);
  const cartStorageKey = "tms-storefront-cart-v1";
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  })[character]);
  const cartLines = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(cartStorageKey) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };
  const saveCart = (lines) => {
    localStorage.setItem(cartStorageKey, JSON.stringify(lines));
    updateCartCount();
    renderCart();
  };
  const updateCartCount = () => {
    const count = cartLines().reduce((total, line) => total + Number(line.quantity || 0), 0);
    $$(".home-cart-count").forEach((node) => { node.textContent = String(count); });
  };
  const imageFor = (product) => product.image_url || data.fallback_image || "";
  const skuFor = (product) => {
    const spec = Array.isArray(product.specs) ? product.specs.find((item) => String(item).startsWith("Ref ")) : null;
    return spec ? String(spec).slice(4) : product.slug;
  };
  const specList = (product) => Array.isArray(product.specs) ? product.specs.slice(0, 3) : [];
  const lowStock = (product) => product.low_stock && product.low_stock_quantity;
  const cardHtml = (product) => `
    <article class="home-product-card">
      <div class="home-product-image">
        <img src="${esc(imageFor(product))}" alt="${esc(product.image_alt || product.name)}" loading="lazy">
        ${lowStock(product) ? `<span class="home-low">Only ${esc(product.low_stock_quantity)} left</span>` : ""}
      </div>
      <div class="home-product-body">
        <p class="home-product-category">${esc(product.category_name || "Motor spare")}</p>
        <h3>${esc(product.name)}</h3>
        <p class="home-product-description">${esc(product.short_description)}</p>
        <ul class="home-card-specs">${specList(product).map((spec) => `<li>${esc(spec)}</li>`).join("")}</ul>
        <div class="home-product-footer">
          <strong>${esc(product.price)}</strong>
          ${product.can_reserve
            ? `<button type="button" class="home-card-add" data-add="${esc(product.slug)}">ADD TO CART</button>`
            : '<a class="home-card-ask" href="#contact">ASK YOUR BRANCH</a>'}
        </div>
        <button type="button" class="home-card-view" data-view="${esc(product.slug)}">VIEW DETAILS</button>
      </div>
    </article>`;

  let query = "";
  let category = "all";
  let sort = "name";
  let visibleCount = 8;

  const filteredProducts = () => {
    const needle = query.trim().toLowerCase();
    const list = products.filter((product) => {
      const matchesCategory = category === "all" || product.category_slug === category;
      const haystack = [product.name, product.category_name, product.short_description, ...specList(product)]
        .filter(Boolean).join(" ").toLowerCase();
      return matchesCategory && (!needle || haystack.includes(needle));
    });
    return list.sort((left, right) => {
      if (sort === "price_asc") return Number(left.price_value) - Number(right.price_value);
      if (sort === "price_desc") return Number(right.price_value) - Number(left.price_value);
      if (sort === "low_stock") return Number(right.low_stock) - Number(left.low_stock) || String(left.name).localeCompare(String(right.name));
      return String(left.name).localeCompare(String(right.name));
    });
  };

  const renderProducts = () => {
    const grid = $("#home-product-grid");
    if (!grid) return;
    const list = filteredProducts();
    grid.innerHTML = list.slice(0, visibleCount).map(cardHtml).join("");
    const count = $("#home-result-count");
    if (count) count.textContent = `${list.length} parts found`;
    const more = $("#home-show-more");
    if (more) more.hidden = visibleCount >= list.length;
  };

  const findProduct = (slug) => products.find((product) => product.slug === slug);

  const addToCart = (slug) => {
    const product = findProduct(slug);
    if (!product || !product.can_reserve) return;
    const lines = cartLines();
    const existing = lines.find((line) => line.productSlug === product.slug);
    const maxStock = product.low_stock ? Number(product.low_stock_quantity) : null;
    if (existing) {
      existing.quantity = Math.min(existing.quantity + 1, maxStock || 999);
      existing.priceValue = product.price_value;
      existing.maxStock = maxStock;
    } else {
      lines.push({
        productSlug: product.slug,
        name: product.name,
        sku: skuFor(product),
        priceValue: product.price_value,
        currencyCode: product.currency_code,
        imageUrl: imageFor(product),
        quantity: 1,
        maxStock,
      });
    }
    saveCart(lines);
    closeDialog();
    openCart();
  };

  const dialog = $("#home-product-dialog");
  const dialogBody = $("#home-dialog-body");
  const closeDialog = () => {
    if (dialog) dialog.hidden = true;
    document.body.style.overflow = "";
  };
  const openDialog = (slug) => {
    const product = findProduct(slug);
    if (!product || !dialog || !dialogBody) return;
    const related = products.filter((item) => item.category_slug === product.category_slug && item.slug !== product.slug).slice(0, 4);
    const holdUrl = frontendUrl ? `${frontendUrl}/reserve/${encodeURIComponent(product.slug)}` : "#contact";
    dialogBody.innerHTML = `
      <button type="button" class="home-dialog-close" data-close-dialog aria-label="Close product details">&times;</button>
      <div class="home-dialog-image"><img src="${esc(imageFor(product))}" alt="${esc(product.image_alt || product.name)}"></div>
      <div class="home-dialog-content">
        <p class="home-eyebrow">${esc(product.category_name || "Motor spare")}</p>
        <h2>${esc(product.name)}</h2>
        <div class="home-dialog-price-row"><strong>${esc(product.price)}</strong>${lowStock(product) ? `<span class="home-low">Only ${esc(product.low_stock_quantity)} left</span>` : ""}</div>
        <p class="home-dialog-description">${esc(product.short_description)}</p>
        <h3>Specifications</h3>
        <ul class="home-spec-list">${(product.specs || []).map((spec) => `<li>${esc(spec)}</li>`).join("") || "<li>SKU details available from your branch</li>"}</ul>
        <h3>Often fitted together</h3>
        ${related.length
          ? `<div class="home-related">${related.map((item) => `<button type="button" data-view="${esc(item.slug)}"><span>${esc(item.name)}</span><small>${esc(item.price)}</small></button>`).join("")}</div>`
          : '<p class="home-dialog-note">Ask your branch for compatible parts.</p>'}
        <div class="home-dialog-actions">
          ${product.can_reserve ? `<button type="button" class="home-cta" data-add="${esc(product.slug)}">ADD TO CART</button>` : ""}
          ${product.can_reserve ? `<a class="home-secondary" href="${esc(holdUrl)}">HOLD FOR ${reservationMinutes} MIN</a>` : '<span class="home-secondary">Stock hold unavailable</span>'}
        </div>
      </div>`;
    dialog.hidden = false;
    document.body.style.overflow = "hidden";
    const closeButton = $("[data-close-dialog]", dialog);
    if (closeButton) closeButton.focus();
  };

  const drawer = $("#home-cart-drawer");
  const closeCart = () => {
    if (drawer) drawer.hidden = true;
    document.body.style.overflow = "";
  };
  const openCart = () => {
    renderCart();
    if (drawer) drawer.hidden = false;
    document.body.style.overflow = "hidden";
    const closeButton = $("[data-close-cart]", drawer);
    if (closeButton) closeButton.focus();
  };
  const money = (minor, currency) => {
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "USD" }).format(Number(minor || 0) / 100);
    } catch {
      return `${currency || "USD"} ${(Number(minor || 0) / 100).toFixed(2)}`;
    }
  };
  const renderCart = () => {
    const body = $("#home-cart-body");
    const countNode = $("#home-cart-heading");
    if (!body) return;
    const lines = cartLines();
    if (countNode) countNode.textContent = `CART (${lines.reduce((total, line) => total + Number(line.quantity || 0), 0)})`;
    const currency = lines[0]?.currencyCode || "USD";
    const total = lines.reduce((sum, line) => sum + Number(line.priceValue || 0) * Number(line.quantity || 0), 0);
    body.innerHTML = lines.length === 0
      ? '<div class="home-empty-cart"><h3>Your cart is empty</h3><p>Find the part you need and add it here to reserve for collection.</p><a class="home-secondary" href="#results" data-close-cart>FIND A PART</a></div>'
      : `<ul class="home-cart-lines">${lines.map((line) => `
          <li>
            <div><strong>${esc(line.name)}</strong><small>${esc(line.sku)}</small><span>${esc(money(line.priceValue, line.currencyCode))}</span></div>
            <div class="home-qty">
              <button type="button" data-qty="${esc(line.productSlug)}" data-step="-1" aria-label="Decrease quantity of ${esc(line.name)}">-</button>
              <span>${esc(line.quantity)}</span>
              <button type="button" data-qty="${esc(line.productSlug)}" data-step="1" aria-label="Increase quantity of ${esc(line.name)}">+</button>
            </div>
            <button type="button" class="home-remove" data-remove="${esc(line.productSlug)}">Remove</button>
          </li>`).join("")}</ul>
        <div class="home-cart-summary">
          <div><span>Subtotal</span><strong>${esc(money(total, currency))}</strong></div>
          <p>Need a short stock hold instead? Open a part and choose Hold for ${reservationMinutes} minutes.</p>
          <p class="home-cart-error" data-cart-error role="alert"></p>
          <button type="button" class="home-cta home-cta-block" data-checkout>RESERVE FOR COLLECTION</button>
          <a class="home-secondary home-secondary-block" href="/cart">FULL CHECKOUT</a>
        </div>`;
  };

  const newIdempotencyKey = () => {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return `cart-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  };
  const csrfToken = () => {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);
    return match ? decodeURIComponent(match[1]) : "";
  };
  const checkout = async (button) => {
    const lines = cartLines();
    if (lines.length === 0) return;
    const errorNode = $("[data-cart-error]", drawer);
    if (errorNode) errorNode.textContent = "";
    button.disabled = true;
    button.textContent = "PLACING ORDER...";
    try {
      await fetch("/sanctum/csrf-cookie", { credentials: "same-origin" });
      const response = await fetch("/api/public/checkout", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-XSRF-TOKEN": csrfToken(),
          "Idempotency-Key": newIdempotencyKey(),
        },
        body: JSON.stringify({ lines: lines.map((line) => ({ product_slug: line.productSlug, quantity: String(line.quantity) })) }),
      });
      if (response.status === 401 && frontendUrl) {
        window.location.href = `${frontendUrl}/login?redirect=${encodeURIComponent(location.pathname)}`;
        return;
      }
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || "We could not place your order. Please try again.");
      saveCart([]);
      const body = $("#home-cart-body");
      if (body) body.innerHTML = `<div class="home-order-success"><h3>Order placed</h3><p>Your real order reference is ${esc(payload.order.sale_number)}.</p><p>We have reserved these items for collection at your branch.</p><a class="home-secondary" href="/account">VIEW MY ORDERS</a></div>`;
    } catch (error) {
      if (errorNode) errorNode.textContent = error instanceof Error ? error.message : "We could not place your order. Please try again.";
      button.disabled = false;
      button.textContent = "RESERVE FOR COLLECTION";
    }
  };

  document.addEventListener("click", (event) => {
    const add = event.target.closest("[data-add]");
    if (add) { addToCart(add.getAttribute("data-add")); return; }
    const view = event.target.closest("[data-view]");
    if (view) { openDialog(view.getAttribute("data-view")); return; }
    if (event.target.closest("[data-close-dialog]")) { closeDialog(); return; }
    if (event.target.closest("[data-close-cart]")) { closeCart(); return; }
    const qty = event.target.closest("[data-qty]");
    if (qty) {
      const lines = cartLines().map((line) => line.productSlug === qty.getAttribute("data-qty")
        ? { ...line, quantity: Math.max(1, Math.min(line.maxStock || 999, Number(line.quantity) + Number(qty.getAttribute("data-step")))) }
        : line);
      saveCart(lines);
      return;
    }
    const remove = event.target.closest("[data-remove]");
    if (remove) { saveCart(cartLines().filter((line) => line.productSlug !== remove.getAttribute("data-remove"))); return; }
    const checkoutButton = event.target.closest("[data-checkout]");
    if (checkoutButton) { checkout(checkoutButton); return; }
    const chip = event.target.closest("[data-category]");
    if (chip) {
      category = chip.getAttribute("data-category");
      visibleCount = 8;
      $$("[data-category]").forEach((node) => node.classList.toggle("is-active", node === chip));
      renderProducts();
      return;
    }
    const slideButton = event.target.closest("[data-slide-index]");
    if (slideButton) { showSlide(Number(slideButton.getAttribute("data-slide-index"))); return; }
    const menuToggle = event.target.closest("[data-menu-toggle]");
    if (menuToggle) {
      const open = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!open));
      const nav = $("#home-mobile-nav");
      if (nav) nav.classList.toggle("is-open", !open);
      return;
    }
    const themeToggle = event.target.closest("[data-theme-toggle]");
    if (themeToggle) {
      const homepage = $(".homepage");
      const dark = homepage.classList.toggle("dark");
      localStorage.setItem("theme", dark ? "dark" : "light");
      themeToggle.setAttribute("aria-pressed", String(dark));
      themeToggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      return;
    }
    if (event.target.closest("[data-cart-open]")) { openCart(); return; }
    if (dialog && event.target === dialog) closeDialog();
    if (drawer && event.target === drawer) closeCart();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { closeDialog(); closeCart(); }
    if (event.key !== "Tab") return;
    const active = dialog && !dialog.hidden ? dialog : (drawer && !drawer.hidden ? drawer : null);
    if (!active) return;
    const focusable = Array.from(active.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'));
    if (focusable.length === 0) return;
    if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable[focusable.length - 1].focus(); }
    if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) { event.preventDefault(); focusable[0].focus(); }
  });

  const searchInputs = $$("[data-product-search]");
  searchInputs.forEach((input) => input.addEventListener("input", () => { query = input.value; visibleCount = 8; renderProducts(); }));
  const sortSelect = $("[data-product-sort]");
  if (sortSelect) sortSelect.addEventListener("change", () => { sort = sortSelect.value; renderProducts(); });
  const showMore = $("#home-show-more");
  if (showMore) showMore.addEventListener("click", () => { visibleCount += 8; renderProducts(); });
  const heroSearch = $("#home-hero-search");
  if (heroSearch) heroSearch.addEventListener("submit", (event) => {
    event.preventDefault();
    const results = $("#results");
    if (results) results.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  const slides = $$(".home-hero-slide");
  let activeSlide = 0;
  const showSlide = (index) => {
    if (slides.length === 0) return;
    activeSlide = index % slides.length;
    slides.forEach((slide, position) => slide.classList.toggle("is-active", position === activeSlide));
    $$("[data-slide-index]").forEach((dot, position) => dot.classList.toggle("is-active", position === activeSlide));
  };
  if (slides.length > 1) window.setInterval(() => showSlide(activeSlide + 1), 4800);

  const savedTheme = localStorage.getItem("theme");
  if (savedTheme === "dark") {
    const homepage = $(".homepage");
    if (homepage) homepage.classList.add("dark");
    const toggle = $("[data-theme-toggle]");
    if (toggle) { toggle.setAttribute("aria-pressed", "true"); toggle.setAttribute("aria-label", "Switch to light mode"); }
  }

  renderProducts();
  updateCartCount();
  renderCart();
})();
