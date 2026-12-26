(function () {
  const dataNode = document.getElementById("home-data");
  if (!dataNode) {
    return;
  }

  const data = JSON.parse(dataNode.textContent || "{}");
  const products = Array.isArray(data.products) ? data.products : [];
  const categories = Array.isArray(data.categories) ? data.categories : [];
  const frontendUrl = String(data.frontend_url || "").replace(/\/$/, "");
  const reservationMinutes = Number(data.reservation_minutes || 15);
  const currency = String(data.currency || "USD");
  const fallbackImage = String(data.fallback_image || "/images/products/air-filter.jpg");
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  })[character]);
  const money = (minor) => new Intl.NumberFormat(undefined, { style: "currency", currency }).format(Number(minor || 0) / 100);
  const keyFor = (product) => {
    const label = `${product.name || ""} ${product.category_name || ""}`.toLowerCase();
    if (label.includes("brake") || label.includes("disc") || label.includes("pad")) return "disc";
    if (label.includes("oil")) return "oil";
    if (label.includes("air")) return "air";
    if (label.includes("shock") || label.includes("suspension")) return "shock";
    if (label.includes("spark") || label.includes("plug")) return "plug";
    if (label.includes("battery")) return "battery";
    if (label.includes("bush") || label.includes("arm")) return "bush";
    return "disc";
  };
  const imageFor = (product) => product.image_url || fallbackImage;
  const pairsFor = (product) => products
    .filter((item) => item.slug !== product.slug && item.category_slug === product.category_slug)
    .slice(0, 2)
    .map((item) => item.slug);
  const normalized = products.map((product) => ({
    id: product.slug,
    k: keyFor(product),
    name: product.name,
    cat: product.category_name || "Spares",
    categorySlug: product.category_slug || "",
    price: Number(product.price_value || 0),
    display: product.price,
    low: product.low_stock ? Number(product.low_stock_quantity) : 0,
    img: imageFor(product),
    specs: Array.isArray(product.specs) ? product.specs.slice(0, 3) : [],
    desc: product.short_description || "",
    pair: pairsFor(product),
    canReserve: Boolean(product.can_reserve),
    reservationUrl: product.reservation_url || `${frontendUrl}/reserve/${encodeURIComponent(product.slug)}`,
  }));
  const bySlug = (slug) => normalized.find((product) => product.id === slug);
  const categoryNames = categories.length
    ? categories.map((item) => item.name).filter(Boolean)
    : Array.from(new Set(normalized.map((product) => product.cat))).slice(0, 4);
  const heroSlides = normalized.slice(0, 6);
  const heroImages = Array.isArray(data.hero_images) && data.hero_images.length ? data.hero_images : heroSlides.map((product) => product.img);

  const LOGOS = {
    toyota: 'M12 3.848C5.223 3.848 0 7.298 0 12c0 4.702 5.224 8.152 12 8.152S24 16.702 24 12c0-4.702-5.223-8.152-12-8.152zm7.334 3.839c0 1.08-1.725 1.913-4.488 2.246-.26-2.58-1.005-4.279-1.963-4.913 2.948.184 6.45 1.227 6.45 2.667zM12 16.401c-.96 0-1.746-1.5-1.808-4.389.577.047 1.18.072 1.808.072.628 0 1.23-.025 1.807-.072-.061 2.89-.847 4.389-1.807 4.389zm0-6.308c-.59 0-1.155-.019-1.69-.054.261-1.728.92-3.15 1.69-3.15.77 0 1.428 1.422 1.689 3.15-.535.034-1.099.054-1.689.054z',
    nissan: 'M20.576 14.955l-.01.028c-1.247 3.643-4.685 6.086-8.561 6.086-3.876 0-7.32-2.448-8.562-6.09l-.01-.029H.71v.329l1.133.133c.7.08.847.39 1.038.78l.048.096c1.638 3.495 5.204 5.752 9.08 5.752 3.877 0 7.443-2.257 9.081-5.747l.048-.095c.19-.39.338-.7 1.038-.781l1.134-.134v-.328zM3.443 9.012c1.247-3.643 4.686-6.09 8.562-6.09 3.876 0 7.319 2.447 8.562 6.09l.01.028h2.728v-.328l-1.134-.133c-.7-.081-.847-.39-1.038-.781l-.047-.096C19.448 4.217 15.88 1.96 12.005 1.96c-3.881 0-7.443 2.257-9.081 5.752l-.048.095c-.19.39-.338.7-1.038.781l-1.133.133v.329h2.724z',
    mazda: 'M11.999 12.876c-.036 0-.105-.046-.222-.26a7.531 7.531 0 00-1.975-2.353A8.255 8.255 0 007.7 9.065a17.945 17.945 0 00-.345-.136c-1.012-.4-2.061-.813-3.035-1.377A8.982 8.982 0 014 7.362c.194-.34.42-.665.67-.962a6.055 6.055 0 011.253-1.131 7.126 7.126 0 011.618-.806c1.218-.434 2.677-.647 4.458-.649 1.783.002 3.241.215 4.459.65a7.097 7.097 0 011.619.805c.471.319.892.699 1.253 1.13.25.298.475.623.67.963-.103.064-.212.129-.32.192-.976.564-2.023.977-3.037 1.376l-.345.136a8.26 8.26 0 00-2.1 1.198 7.519 7.519 0 00-1.975 2.354c-.117.213-.187.259-.224.259m0 7.072c-1.544-.002-2.798-.129-3.83-.387-1.013-.252-1.855-.64-2.576-1.188a5.792 5.792 0 01-1.392-1.537 7.607 7.607 0 01-.81-1.768 10.298 10.298 0 01-.467-2.983c0-.674.047-1.313.135-1.901 1.106.596 2.153.895 3.08 1.16l.215.06c1.29.371 2.314.857 3.135 1.488.475.368.89.793 1.23 1.264.369.508.663 1.088.877 1.725.096.289.2.468.403.468.207 0 .308-.18.405-.468a6.124 6.124 0 012.107-2.988c.82-.632 1.845-1.118 3.135-1.489l.216-.06c.926-.265 1.973-.564 3.078-1.16.09.589.136 1.227.136 1.9 0 .458-.046 1.664-.465 2.984a7.626 7.626 0 01-.809 1.768 5.789 5.789 0 01-1.396 1.537c-.723.548-1.565.936-2.574 1.188-1.035.258-2.288.385-3.833.387m9.692-14.556c-1.909-2.05-4.99-2.99-9.692-2.995-4.7.005-7.781.944-9.69 2.994C.89 6.913 0 9.018 0 11.874c0 1.579.39 5.6 3.564 7.676 1.9 1.242 4.354 2.046 8.435 2.052 4.083-.006 6.536-.81 8.437-2.052C23.609 17.474 24 13.452 24 11.874c0-2.848-.897-4.968-2.31-6.483Z',
    honda: 'M23.902 6.87c-.33-3.218-2.47-3.895-4.354-4.204-.946-.16-2.63-.3-3.716-.34-.946-.06-3.168-.09-3.835-.09-.657 0-2.89.03-3.835.09-1.076.04-2.77.18-3.716.34C2.563 2.985.42 3.66.092 6.87c-.08.877-.1 2.023-.09 3.248.03 2.031.2 3.406.3 4.363.07.657.338 2.62.687 3.636.478 1.395.916 1.803 1.424 2.222.937.757 2.471.996 2.79 1.056 1.733.31 5.24.368 6.784.368 1.544 0 5.05-.05 6.784-.368.329-.06 1.863-.29 2.79-1.056.508-.419.946-.827 1.424-2.222.35-1.016.628-2.979.698-3.636.1-.957.279-2.332.299-4.363.04-1.225.01-2.371-.08-3.248m-5.202-8.39c-.548 2.462-.767 3.588-1.216 5.37-.428 1.715-.767 3.298-1.335 4.065-.587.777-1.365.947-1.893 1.006-.279.03-.478.04-1.066.05-.596 0-.796-.02-1.075-.05-.528-.06-1.315-.229-1.892-1.006-.578-.767-.907-2.35-1.335-4.064-.47-1.773-.678-2.91-1.236-5.37 0 0-.548.02-.797.04-.329.02-.588.05-.867.09.343 5.372.692 11.079 1.126 16.13a21.983 21.983 0 002.39.169c.33-1.266.748-3.02 1.207-3.767.378-.608.966-.677 1.295-.717.518-.07.956-.08 1.165-.08.2-.01.637 0 1.165.08.33.05.917.11 1.295.717.47.747.877 2.5 1.206 3.766 0 0 .358-.01 1.165-.05.41-.018.82-.058 1.226-.12.458-5.39.785-10.728 1.126-16.128-.28-.04-.538-.07-.867-.09-.23-.02-.787-.04-.787-.04z',
    ford: 'M12 8.236C5.872 8.236.905 9.93.905 12.002S5.872 15.767 12 15.767c6.127 0 11.094-1.693 11.094-3.765 0-2.073-4.967-3.766-11.094-3.766zm-5.698 6.24c-.656.005-1.233-.4-1.3-1.101a1.415 1.415 0 0 1 .294-1.02c.195-.254.525-.465.804-.517.09-.017.213-.006.264.054.079.093.056.194-.023.234-.213.109-.47.295-.597.55a.675.675 0 0 0 .034.696c.263.397.997.408 1.679-.225.169-.156.32-.304.473-.48.3-.344.4-.47.8-1.024.005-.006.006-.014.004-.018-.003-.007-.009-.01-.02-.01-.267.007-.5.087-.725.255-.065.048-.159.041-.2-.021-.046-.07-.013-.163.062-.215.363-.253.76-.298 1.166-.367 0 0 .028.002.051-.03.167-.213.292-.405.47-.621.178-.22.41-.42.586-.572.246-.212.404-.283.564-.37.043-.022-.005-.049-.018-.049-.896-.168-1.827-.386-2.717-.056-.616.23-.887.718-.757 1.045.093.231.397.27.683.13a1.55 1.55 0 0 0 .611-.544c.087-.134.27-.038.171.195-.26.611-.757 1.097-1.363 1.118-.516.016-.849-.363-.848-.831.002-.924 1.03-1.532 2.11-1.622 1.301-.108 2.533.239 3.825.395.989.12 1.938.123 2.932-.106.118-.025.2.05.193.168-.01.172-.143.337-.47.516-.373.204-.763.266-1.17.27-.984.008-1.901-.376-2.85-.582.002.041.012.091-.023.117-.525.388-1 .782-1.318 1.334-.011.013-.005.025.013.024.277-.015.525-.022.783-.042.045-.004.047-.015.043-.048a.64.64 0 0 1 .2-.558c.172-.153.387-.17.53-.06.16.126.147.353.058.523a.63.63 0 0 1-.382.31s-.03.006-.026.034c.006.043.2.151.217.18.017.027.008.07-.021.102a.123.123 0 0 1-.095.045c-.033 0-.053-.012-.096-.035a.92.92 0 0 1-.27-.217c-.024-.031-.037-.032-.099-.029-.279.017-.714.059-1.009.096-.071.008-.082.022-.096.047-.47.775-.972 1.61-1.523 2.17-.592.6-1.083.758-1.604.762zM12 7.5C5.34 7.5 0 9.497 0 12c0 2.488 5.383 4.5 12 4.5s12-2.02 12-4.5-5.383-4.5-12-4.5zm0 8.608C5.649 16.108.5 14.27.5 12.002.5 9.733 5.65 7.895 12 7.895s11.498 1.838 11.498 4.107c0 2.268-5.148 4.106-11.498 4.106z',
    volkswagen: 'M12 0C5.36 0 0 5.36 0 12S5.36 24 12 24 24 18.64 24 12 18.64 0 12 0M12 1.41C13.2 1.41 14.36 1.63 15.43 2L12.13 9.13C12.09 9.17 12.09 9.26 12 9.26S11.91 9.17 11.87 9.13L8.57 2C9.64 1.63 10.8 1.42 12 1.42M6.9 2.74L10.72 10.97C10.8 11.14 10.89 11.19 11 11.19H13C13.12 11.19 13.2 11.14 13.29 10.97L17.06 2.74C18.64 3.64 20 4.93 20.96 6.47L15.6 16.84C15.56 16.93 15.5 16.97 15.47 16.97C15.39 16.97 15.39 16.89 15.34 16.84L13.29 12.3C13.2 12.13 13.12 12.09 13 12.09H11C10.89 12.09 10.8 12.13 10.71 12.3L8.66 16.84C8.61 16.89 8.62 16.97 8.53 16.97C8.44 16.97 8.44 16.89 8.4 16.84L3 6.47C3.94 4.93 5.32 3.64 6.9 2.74M2.06 8.53L8.23 20.53C8.31 20.7 8.4 20.83 8.62 20.83C8.83 20.83 8.91 20.7 9 20.53L11.87 14.14C11.91 14.06 11.96 14 12 14C12.09 14 12.09 14.1 12.13 14.14L15.04 20.53C15.13 20.7 15.21 20.83 15.43 20.83C15.64 20.83 15.73 20.7 15.81 20.53L22 8.53C22.37 9.6 22.59 10.76 22.59 12C22.54 17.79 17.79 22.59 12 22.59C6.21 22.59 1.46 17.79 1.46 12C1.46 10.8 1.67 9.65 2.06 8.53Z',
    hyundai: 'M12 18.1622c-6.6275 0-12-2.7586-12-6.163 0-3.4028 5.3725-6.1614 12-6.1614 6.6278 0 12 2.7586 12 6.1614 0 3.4044-5.3722 6.163-12 6.163zM7.6023 7.17C3.701 7.9784.973 9.8302.973 11.9844c0 1.1929.8382 2.2932 2.248 3.1757.1174.0724.1941.0862.251.0826.1019-.006.1593-.0698.201-.146.028-.0485.0631-.1225.0972-.1968.4601-1.0834 2.0776-4.8333 4.2023-7.3758a1.1775 1.1775 0 0 0 .1048-.1461c.046-.084.0356-.1513.0006-.192-.0593-.0647-.2247-.065-.4756-.016zM9.742 8.8995c-1.1728 2.8492 1.0473 2.4961 1.6478 2.3637 1.0203-.2258 1.9944-.6128 2.7746-.925 2.2216-.8887 3.4012-1.7804 3.7925-2.123a1.9839 1.9839 0 0 0 .1076-.0988c.0557-.058.0976-.1192.0976-.2002 0-.0936-.081-.1687-.2374-.2231-.012-.0049-.0517-.021-.0641-.025-1.698-.5415-3.724-.8563-5.9016-.8563-.0168 0-.0586-.0022-.1169 0-.2608.0078-.5509.0664-.787.1888-.7777.4049-1.1163 1.4235-1.313 1.899zm10.5851.0037c-.0268.0487-.0612.1224-.0962.1974-.4599 1.0826-2.0774 4.831-4.2018 7.3733-.0515.063-.0796.1031-.1042.1467-.0492.0846-.0388.1535 0 .1935.0572.0641.2235.0654.474.0157 3.8998-.81 6.628-2.6606 6.628-4.8149 0-1.1925-.836-2.2928-2.2472-3.1745-.1161-.073-.1934-.0871-.25-.083-.1028.0067-.16.0699-.2026.1458z',
    mitsubishi: 'M8 22.38H0l4-6.92h8zm8 0h8l-4-6.92h-8zm0-13.84l-4-6.92-4 6.92 4 6.92Z',
  };
  const FITS = [
    ["Toyota", "toyota", "ffffff"], ["Nissan", "nissan", "ffffff"], ["Mazda", "mazda", "ffffff"],
    ["Honda", "honda", "ffffff"], ["Isuzu", "isuzu", "ffffff"], ["Ford", "ford", "ffffff"],
    ["Volkswagen", "volkswagen", "ffffff"], ["Hyundai", "hyundai", "ffffff"], ["Mitsubishi", "mitsubishi", "ffffff"],
  ];
  const logo = (name, slug, hex, height) => LOGOS[slug]
    ? `<svg class="bl" viewBox="0 0 24 24" height="${height}" width="${height}" role="img" aria-label="${esc(name)} logo" fill="currentColor" style="color:#${hex}"><path d="${LOGOS[slug]}"/></svg>`
    : `<span class="bw" role="img" aria-label="${esc(name)} logo" style="height:${height}px;color:#${hex}">${esc(name.toUpperCase())}</span>`;
  const brand = ([name, slug, hex]) => `<span class="mk">${logo(name, slug, hex, 34)}<b>${esc(name)}</b></span>`;

  const ART = (kind) => {
    const shapes = {
      disc: '<circle cx="200" cy="160" r="110" fill="#d9e2e2"/><circle cx="200" cy="160" r="82" fill="none" stroke="#9db0b0" stroke-width="10"/><circle cx="200" cy="160" r="32" fill="#7d9494"/>',
      oil: '<rect x="140" y="70" width="120" height="180" rx="16" fill="#e8f1f1"/><rect x="140" y="70" width="120" height="26" rx="10" fill="#0B918D"/><path d="M160 120h80M160 150h80M160 180h80" stroke="#b4c6c6" stroke-width="6"/>',
      air: '<rect x="80" y="100" width="240" height="130" rx="10" fill="#f3f6f6" stroke="#0B918D" stroke-width="10"/><path d="M110 112v106M140 112v106M170 112v106M200 112v106M230 112v106M260 112v106" stroke="#c4d2d2" stroke-width="6"/>',
      shock: '<rect x="192" y="40" width="16" height="70" rx="6" fill="#e8f1f1"/><rect x="176" y="110" width="48" height="130" rx="10" fill="#0B918D"/><circle cx="200" cy="262" r="16" fill="none" stroke="#e8f1f1" stroke-width="8"/>',
      plug: '<rect x="186" y="40" width="28" height="60" rx="8" fill="#e8f1f1"/><path d="M170 100h60l8 20h-76z" fill="#0B918D"/><rect x="176" y="120" width="48" height="20" fill="#b4c6c6"/><path d="M180 140h40v50h-40zM192 190v50h16v-50" fill="#e8f1f1"/>',
      battery: '<rect x="90" y="100" width="220" height="140" rx="14" fill="#0B918D"/><rect x="120" y="82" width="36" height="20" rx="4" fill="#e8f1f1"/><rect x="244" y="82" width="36" height="20" rx="4" fill="#e8f1f1"/><text x="200" y="190" text-anchor="middle" font-family="Arial" font-weight="800" font-size="48" fill="#fff">12V</text>',
      bush: '<circle cx="200" cy="160" r="88" fill="#26302f"/><circle cx="200" cy="160" r="52" fill="#0B918D"/><circle cx="200" cy="160" r="26" fill="#e8f1f1"/><circle cx="200" cy="160" r="9" fill="#071F20"/>',
    };
    return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 320"><rect width="400" height="320" fill="#0f5a5a"/>${shapes[kind] || shapes.disc}</svg>`);
  };
  function fb(image) {
    if (image.dataset.f) {
      return;
    }
    image.dataset.f = "1";
    image.src = ART(image.dataset.k || "disc");
    image.classList.add("ld");
  }
  window.fb = fb;

  let cat = "All";
  let cart = {};
  let saleReference = "";
  let stageIndex = 0;
  let stageTimer;
  const wish = new Set();

  const qty = () => Object.values(cart).reduce((sum, value) => sum + Number(value || 0), 0);
  const total = () => Object.entries(cart).reduce((sum, [slug, value]) => sum + (bySlug(slug)?.price || 0) * Number(value || 0), 0);
  const cartKey = () => {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `cart-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  };
  const csrfToken = () => {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);
    return match ? decodeURIComponent(match[1]) : "";
  };

  function toast(message, action) {
    const node = $("#toast");
    node.innerHTML = esc(message) + (action ? ` <button data-cart>${esc(action)}</button>` : "");
    node.hidden = false;
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => { node.hidden = true; }, 3200);
  }

  function fly(anchor) {
    const target = $(".cart");
    const host = $(".homepage");
    if (!anchor || !target || !host || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const from = anchor.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const icon = document.createElement("span");
    icon.className = "fly-cart";
    icon.setAttribute("aria-hidden", "true");
    const existing = anchor.querySelector("svg");
    if (existing) {
      icon.append(existing.cloneNode(true));
    } else {
      icon.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.4a2 2 0 0 0 2-1.5L20 8H6"/><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/></svg>';
    }
    icon.style.left = `${from.left + from.width / 2}px`;
    icon.style.top = `${from.top + from.height / 2}px`;
    host.append(icon);
    const dx = to.left + to.width / 2 - from.left - from.width / 2;
    const dy = to.top + to.height / 2 - from.top - from.height / 2;
    icon.animate([
      { transform: "translate(-50%, -50%) scale(1)", opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * .55}px), calc(-50% + ${dy * .25}px)) scale(1.08)`, opacity: 1, offset: .55 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.72)`, opacity: .9 },
    ], { duration: 850, easing: "cubic-bezier(.22,1,.36,1)" }).onfinish = () => {
      icon.remove();
      target.animate([{ transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 300 });
    };
  }

  function sync() {
    const count = qty();
    const badge = $("#count");
    badge.hidden = !count;
    badge.textContent = String(count);
    $("#total").textContent = money(total());
    if (count) {
      badge.animate([{ transform: "scale(1.6)" }, { transform: "none" }], { duration: 300 });
    }
    const mobileBar = $("#mbar");
    mobileBar.hidden = !count;
    mobileBar.innerHTML = `<span>${count} item${count > 1 ? "s" : ""} in cart</span><b>${esc(money(total()))} · View cart</b>`;
    if ($("#cartDlg").open) {
      drawer(saleReference);
    }
  }

  function add(slug, button) {
    const product = bySlug(slug);
    if (!product || !product.canReserve) {
      return;
    }
    const max = product.low ? product.low : null;
    cart[slug] = Math.min((cart[slug] || 0) + 1, max || 999);
    sync();
    if (button && !button.closest(".pair") && !button.closest(".sug")) {
      const icon = button.querySelector(".ti") || button;
      const original = button.innerHTML;
      button.disabled = true;
      if (icon && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const area = button.getBoundingClientRect();
        const inside = icon.getBoundingClientRect();
        button.classList.add("slide");
        icon.animate([{ transform: "none" }, { transform: `translateX(${area.right - inside.right - 20}px)` }], {
          duration: 420,
          easing: "cubic-bezier(.65,0,.35,1)",
          fill: "forwards",
        }).onfinish = finish;
      } else {
        finish();
      }
      function finish() {
        fly(icon);
        button.innerHTML = '<i class="sp"></i>Adding';
        window.setTimeout(() => {
          button.innerHTML = "Added ✓";
          button.classList.add("ok");
          window.setTimeout(() => {
            button.innerHTML = original;
            button.classList.remove("ok", "slide");
            button.disabled = false;
          }, 1400);
        }, 450);
      }
    } else if (!$("#dlg").open && !$("#cartDlg").open) {
      toast(`${product.name} added`, "View cart");
    }
  }

  function drawer(done) {
    const cartDialog = $("#cartDlg");
    const body = $("#cartBody");
    const alreadyOpen = cartDialog.open;
    const ids = Object.keys(cart);
    let html = `<header class="dh"><h3>Your cart</h3><button class="x2" data-close aria-label="Close cart">&times;</button></header>`;
    if (done) {
      html += `<div class="empty"><div class="tick">&#10003;</div><h3>Reserved for collection</h3><p>Show reference <b>${esc(done)}</b> at the branch counter. Pay when you collect.</p><button class="btn cta" data-close>Keep shopping</button></div>`;
    } else if (!ids.length) {
      html += `<div class="empty"><h3>Nothing here yet</h3><p>Add a part and it will wait for you here.</p><button class="btn cta" data-close>Browse parts</button></div>`;
    } else {
      html += `<ul class="lines">${ids.map((slug) => {
        const product = bySlug(slug);
        return `<li><div class="th"><img src="${esc(product.img)}" alt="${esc(product.name)}" data-k="${esc(product.k)}" onerror="fb(this)" onload="this.classList.add('ld')"></div><div><b>${esc(product.name)}</b><small>${esc(money(product.price))} each</small></div><div class="q"><button data-q="${esc(slug)}:-1" aria-label="Remove one from ${esc(product.name)}">&minus;</button><span>${cart[slug]}</span><button data-q="${esc(slug)}:1" aria-label="Add one ${esc(product.name)}">+</button></div></li>`;
      }).join("")}</ul>`;
      const suggestions = [...new Set(ids.flatMap((slug) => bySlug(slug)?.pair || []))]
        .filter((slug) => !cart[slug])
        .slice(0, 2)
        .map(bySlug)
        .filter(Boolean);
      if (suggestions.length) {
        html += `<div class="sug"><h4>Complete the job</h4>${suggestions.map((product) => `<div class="pair"><b>${esc(product.name)}</b><span>${esc(money(product.price))}</span><button class="btn ol" data-add="${esc(product.id)}">+ Add</button></div>`).join("")}</div>`;
      }
      html += `<footer class="df"><div class="sub"><span>Subtotal</span><b>${esc(money(total()))}</b></div><p class="note">Pay on collection at the branch. Nothing is charged online.</p><p class="cart-error" data-cart-error role="alert"></p><button class="btn cta" data-reserve style="width:100%;justify-content:center">Reserve for collection</button></footer>`;
    }
    body.innerHTML = html;
    if (!alreadyOpen) {
      cartDialog.showModal();
    }
  }

  async function reserve(button) {
    const lines = Object.entries(cart).map(([productSlug, quantity]) => ({ product_slug: productSlug, quantity: String(quantity) }));
    if (!lines.length) {
      return;
    }
    const errorNode = $("[data-cart-error]");
    if (errorNode) {
      errorNode.textContent = "";
    }
    button.disabled = true;
    button.textContent = "RESERVING...";
    try {
      await fetch("/sanctum/csrf-cookie", { credentials: "same-origin" });
      const response = await fetch("/api/public/checkout", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-XSRF-TOKEN": csrfToken(),
          "Idempotency-Key": cartKey(),
        },
        body: JSON.stringify({ lines }),
      });
      if (response.status === 401 && frontendUrl) {
        window.location.href = `${frontendUrl}/login?redirect=${encodeURIComponent(location.pathname)}`;
        return;
      }
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.message || "We could not place your order. Please try again.");
      }
      saleReference = payload.order.sale_number;
      cart = {};
      sync();
      drawer(saleReference);
    } catch (error) {
      if (errorNode) {
        errorNode.textContent = error instanceof Error ? error.message : "We could not place your order. Please try again.";
      }
      button.disabled = false;
      button.textContent = "Reserve for collection";
    }
  }

  function renderFilters() {
    const names = ["All", ...categoryNames];
    $("#filters").innerHTML = names.map((name) => `<button class="chip" data-f="${esc(name)}" ${name === cat ? 'style="background:var(--p);color:#fff;border-color:var(--p)"' : ""}>${esc(name)}</button>`).join("");
  }

  function renderTiles() {
    const icons = {
      t1: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v3m0 10v3M4 12h3m10 0h3"/></svg>',
      t2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="7" width="18" height="12" rx="3"/><path d="M7 7V4h10v3M7 13h3m4 0h3"/></svg>',
      t3: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h12v18H6zM9 7h6M9 11h6M9 15h6"/></svg>',
      t4: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 4h8v16H8zM10 8h4M10 12h4M10 16h4"/></svg>',
    };
    const tiles = ["t1", "t2", "t3", "t4"];
    const labels = [
      ["Pads, discs, shoes and hardware", "Start with brakes"],
      ["Batteries, plugs, bulbs, sensors", "Electrical"],
      ["Oil, air, fuel, cabin", "Filters"],
      ["Shocks, arms, bushes", "Suspension"],
    ];
    const names = categoryNames.length >= 4 ? categoryNames.slice(0, 4) : ["Brakes", "Electrical", "Filters", "Suspension"];
    $("#bento").innerHTML = tiles.map((tileClass, index) => {
      const name = names[index];
      const count = normalized.filter((product) => product.cat === name).length;
      const [small, fallback] = labels[index];
      return `<a href="#parts" class="tile ${tileClass}" data-cat="${esc(name)}" ${tileClass === "t1" ? `style="background-image:linear-gradient(rgba(11,145,141,.8),rgba(7,31,32,.94)),url('${esc(data.tile_image || fallbackImage)}')"` : ""}>${icons[tileClass]}<span class="ct">${count} part${count === 1 ? "" : "s"}</span><small>${esc(small)}</small><h3>${esc(name || fallback)}</h3></a>`;
    }).join("");
  }

  function render() {
    renderFilters();
    const needle = $("#q").value.trim().toLowerCase();
    const list = normalized.filter((product) => (cat === "All" || product.cat === cat) && (!needle || `${product.name} ${product.cat}`.toLowerCase().includes(needle)));
    const sort = $("#sort").value;
    if (sort === "a") list.sort((left, right) => left.price - right.price);
    if (sort === "d") list.sort((left, right) => right.price - left.price);
    $("#n").textContent = `${list.length} part${list.length === 1 ? "" : "s"}`;
    $("#grid").innerHTML = list.map((product, index) => `<article class="card" id="p${esc(product.id)}" style="animation-delay:${Math.min(index, 8) * 60}ms">
      <div class="pst" data-c="${esc(product.cat)}" data-info="${esc(product.id)}" tabindex="0" role="button" aria-label="View ${esc(product.name)} details">
        <img src="${esc(product.img)}" alt="${esc(product.name)}" loading="lazy" data-k="${esc(product.k)}" onerror="fb(this)" onload="this.classList.add('ld')">
        <button class="heart ${wish.has(product.id) ? "on" : ""}" data-heart="${esc(product.id)}" aria-pressed="${wish.has(product.id)}" aria-label="Save ${esc(product.name)}">&#9829;</button>
        ${product.low ? `<span class="st low">Only ${product.low} left</span>` : ""}
        <div class="spec">${product.specs.map((spec) => `<i>${esc(spec)}</i>`).join("")}</div>
      </div>
      <div class="cb">
        <small class="ck">${esc(product.cat)}</small>
        <h3>${esc(product.name)}</h3>
        <p class="cs">${esc(product.specs.join(" · "))}</p>
        <span class="price">${esc(product.display)}</span>
        <div class="ca">
          ${product.canReserve ? `<button class="btn cta" data-add="${esc(product.id)}"><span class="ti"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.4a2 2 0 0 0 2-1.5L20 8H6"/><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/></svg></span><span class="tx">Add to cart</span></button>` : `<a class="btn ol" href="#contact">Ask your branch</a>`}
          <button class="btn ol sq" data-info="${esc(product.id)}" aria-label="Details for ${esc(product.name)}" title="Details"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg></button>
        </div>
      </div>
    </article>`).join("");
  }

  function openInfo(slug) {
    const product = bySlug(slug);
    if (!product) {
      return;
    }
    const pairs = (product.pair || []).map(bySlug).filter(Boolean);
    $("#dlgBody").innerHTML = `<div class="dimg pst" data-c="${esc(product.cat)}"><img src="${esc(product.img)}" alt="${esc(product.name)}" data-k="${esc(product.k)}" onerror="fb(this)" onload="this.classList.add('ld')">${product.low ? `<span class="st low">Only ${product.low} left</span>` : ""}</div>
      <div class="dtxt">
        <small>${esc(product.cat)}</small><h3 id="dt">${esc(product.name)}</h3><p>${esc(product.desc)}</p>
        <div class="chips" style="margin:0 0 16px">${product.specs.map((spec) => `<span class="chip" style="cursor:default">${esc(spec)}</span>`).join("")}</div>
        <div class="fits"><small>Fits popular makes. Confirm with your registration at the counter.</small><div>${FITS.map((fit) => `<span class="fk">${logo(fit[0], fit[1], "566666", 22)}<span>${esc(fit[0])}</span></span>`).join("")}</div></div>
        <div class="buy"><span class="price" style="font-size:36px">${esc(product.display)}</span>
          ${product.canReserve ? `<button class="btn cta" data-add="${esc(product.id)}"><span class="ti"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.4a2 2 0 0 0 2-1.5L20 8H6"/><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/></svg></span><span class="tx">Add to cart</span></button>` : ""}
          ${product.low && product.canReserve ? `<a class="btn ol" href="${esc(product.reservationUrl)}">Hold for ${reservationMinutes} min</a>` : ""}
        </div>
        <p class="note">Pay on collection. Nothing is charged online.</p>
        ${pairs.length ? `<h4>Often fitted together</h4><div class="pairs">${pairs.map((item) => `<div class="pair"><b>${esc(item.name)}</b><span>${esc(item.display)}</span><button class="btn ol" data-add="${esc(item.id)}" aria-label="Add ${esc(item.name)}">+ Add</button></div>`).join("")}</div>` : ""}
      </div>`;
    $("#dlg").showModal();
  }

  function renderMarquee() {
    const group = `<div class="grp">${[...FITS, ...FITS, ...FITS].map(brand).join("")}</div>`;
    $("#mq").innerHTML = group + group.replace('<div class="grp">', '<div class="grp" aria-hidden="true">');
  }

  function renderStage() {
    $("#hs").innerHTML = heroSlides.map((product) => `<img src="${esc(product.img)}" alt="${esc(product.name)}" data-k="${esc(product.k)}" onerror="fb(this)" onload="this.classList.add('ld')">`).join("")
      + `<div class="pin b"><span class="live"></span>Genuine parts<b>Order online, collect nearby</b></div><div class="cap"><b></b><span></span></div><div class="dots">${heroSlides.map((_, index) => `<button aria-label="Show part ${index + 1}" data-hs="${index}"></button>`).join("")}</div>`;
    $("#bgshow").innerHTML = heroImages.map((url, index) => `<img src="${esc(url)}" alt="Motor spares collection display ${index + 1}" onload="this.classList.add('ld')">`).join("") + '<div class="bgov"></div>';
  }

  function showStage(index) {
    if (!heroSlides.length) {
      return;
    }
    stageIndex = (index + heroSlides.length) % heroSlides.length;
    $$("#hs img, #bgshow img").forEach((image, position) => image.classList.toggle("on", position % heroSlides.length === stageIndex));
    const product = heroSlides[stageIndex];
    $("#hs .cap b").textContent = product.name.replace(/ set$/i, "").replace(/, vented/i, "");
    $("#hs .cap span").textContent = product.display;
    $$("#hs .dots button").forEach((dot, position) => dot.classList.toggle("on", position === stageIndex));
  }
  function playStage() {
    window.clearInterval(stageTimer);
    stageTimer = window.setInterval(() => showStage(stageIndex + 1), 4200);
  }

  function pick(slug) {
    cat = "All";
    $("#q").value = "";
    $("#results").hidden = true;
    render();
    const card = document.getElementById(`p${slug}`);
    if (card) {
      card.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function searchSuggestions() {
    const input = $("#q");
    const results = $("#results");
    const value = input.value.trim().toLowerCase();
    if (value.length < 2) {
      results.hidden = true;
      results.innerHTML = "";
      return;
    }
    const hits = normalized.filter((product) => `${product.name} ${product.cat}`.toLowerCase().includes(value));
    results.hidden = false;
    results.innerHTML = hits.length
      ? hits.map((product) => `<button data-pick="${esc(product.id)}"><span>${esc(product.name)}<br><small>${esc(product.cat)}</small></span><b>${esc(product.display)}</b></button>`).join("")
      : `<p style="padding:14px">No match for “${esc(input.value)}”. Try “filter” or “brake”.</p>`;
  }

  const input = $("#q");
  const results = $("#results");
  input.addEventListener("input", searchSuggestions);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      $("#go").click();
    }
    if (event.key === "Escape") {
      results.hidden = true;
    }
    if (event.key === "ArrowDown") {
      const first = results.querySelector("button");
      if (first) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  results.addEventListener("click", (event) => {
    const button = event.target.closest("[data-pick]");
    if (button) {
      pick(button.getAttribute("data-pick"));
    }
  });
  results.addEventListener("keydown", (event) => {
    const buttons = $$("button", results);
    const current = buttons.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      (buttons[current + 1] || buttons[0])?.focus();
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      current > 0 ? buttons[current - 1].focus() : input.focus();
    }
  });
  $("#go").addEventListener("click", () => {
    const first = results.querySelector("[data-pick]");
    if (first) {
      first.click();
    } else {
      $("#parts").scrollIntoView({ behavior: "smooth", block: "start" });
      input.focus();
    }
  });
  $("#openSearch").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    input.focus();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
      event.preventDefault();
      $("#openSearch").click();
    }
  });

  document.addEventListener("click", (event) => {
    const filter = event.target.closest("[data-f]");
    if (filter) {
      cat = filter.getAttribute("data-f");
      render();
      return;
    }
    const categoryLink = event.target.closest("[data-cat]");
    if (categoryLink) {
      cat = categoryLink.getAttribute("data-cat");
      render();
      return;
    }
    const addButton = event.target.closest("[data-add]");
    if (addButton) {
      add(addButton.getAttribute("data-add"), addButton);
      return;
    }
    const holdLink = event.target.closest("[data-hold]");
    if (holdLink) {
      toast(`${bySlug(holdLink.getAttribute("data-hold"))?.name || "Part"} held for ${reservationMinutes} minutes`);
      return;
    }
    const info = event.target.closest("[data-info]");
    if (info) {
      openInfo(info.getAttribute("data-info"));
      return;
    }
    if (event.target.closest("[data-cart]")) {
      saleReference = "";
      drawer(saleReference);
      return;
    }
    const quantity = event.target.closest("[data-q]");
    if (quantity) {
      const [slug, step] = quantity.getAttribute("data-q").split(":");
      cart[slug] = (cart[slug] || 0) + Number(step);
      if (cart[slug] <= 0) {
        delete cart[slug];
      }
      sync();
      return;
    }
    const reserveButton = event.target.closest("[data-reserve]");
    if (reserveButton) {
      reserve(reserveButton);
      return;
    }
    const stageDot = event.target.closest("[data-hs]");
    if (stageDot) {
      showStage(Number(stageDot.getAttribute("data-hs")));
      playStage();
      return;
    }
    if (event.target.closest("[data-close]")) {
      const dialog = event.target.closest("dialog");
      if (dialog) {
        dialog.close();
      }
      return;
    }
    if (event.target.tagName === "DIALOG") {
      event.target.close();
    }
  });

  document.addEventListener("keydown", (event) => {
    const target = event.target.closest && event.target.closest(".pst[data-info]");
    if (target && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      openInfo(target.getAttribute("data-info"));
    }
  });
  document.addEventListener("click", (event) => {
    const heart = event.target.closest("[data-heart]");
    if (!heart) {
      return;
    }
    event.stopPropagation();
    const slug = heart.getAttribute("data-heart");
    const active = !wish.has(slug);
    active ? wish.add(slug) : wish.delete(slug);
    heart.classList.toggle("on", active);
    heart.setAttribute("aria-pressed", String(active));
    toast(active ? "Saved for later" : "Removed from saved");
  }, true);

  $("#grid").addEventListener("mousemove", (event) => {
    const image = event.target.closest(".pst");
    if (!image) {
      return;
    }
    const rect = image.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    image.style.setProperty("--x", `${x * 100}%`);
    image.style.setProperty("--y", `${y * 100}%`);
    image.style.transform = `rotateY(${(x - .5) * 8}deg) rotateX(${(.5 - y) * 8}deg)`;
  });
  $("#grid").addEventListener("mouseout", (event) => {
    const image = event.target.closest(".pst");
    if (image) {
      image.style.transform = "";
    }
  });
  $("#bento").addEventListener("mousemove", (event) => {
    const tile = event.target.closest(".tile");
    if (!tile) {
      return;
    }
    const rect = tile.getBoundingClientRect();
    tile.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    tile.style.setProperty("--my", `${event.clientY - rect.top}px`);
  });
  $(".stage").addEventListener("mousemove", (event) => {
    const stage = $(".stage");
    const rect = stage.getBoundingClientRect();
    stage.style.setProperty("--px", (event.clientX - rect.left) / rect.width - .5);
    stage.style.setProperty("--py", (event.clientY - rect.top) / rect.height - .5);
  });

  const themeButton = $("#theme");
  const homepage = $(".homepage");
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    homepage.dataset.theme = theme;
    themeButton.innerHTML = theme === "dark" ? "&#9728;" : "&#9790;";
    themeButton.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    try {
      localStorage.setItem("tms-theme", theme);
    } catch {}
  }
  let storedTheme = "";
  try {
    storedTheme = localStorage.getItem("tms-theme") || "";
  } catch {}
  setTheme(storedTheme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  themeButton.addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

  $$(".ai button").forEach((button) => button.addEventListener("click", () => {
    const open = button.getAttribute("aria-expanded") === "true";
    $$(".ai button").forEach((item) => item.setAttribute("aria-expanded", "false"));
    button.setAttribute("aria-expanded", String(!open));
  }));

  const bar = $("#bar");
  const up = $("#up");
  const topbar = $(".top");
  const steps = $("#steps");
  const fill = $("#fill");
  const onScroll = () => {
    const documentElement = document.documentElement;
    bar.style.transform = `scaleX(${scrollY / (documentElement.scrollHeight - innerHeight || 1)})`;
    up.classList.toggle("show", scrollY > 900);
    topbar.classList.toggle("solid", scrollY > 24);
    const rect = steps.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (innerHeight * .7 - rect.top) / (rect.height + innerHeight * .1)));
    fill.style.transform = `scaleY(${progress})`;
  };
  addEventListener("scroll", onScroll, { passive: true });
  up.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("in");
      observer.unobserve(entry.target);
    }
  }), { threshold: .15 });
  $$(".sh,.tile,.step,.band,.proc h2,.faq h2,.ai").forEach((element) => {
    element.classList.add("rvl");
    observer.observe(element);
  });
  $$(".sh h2,.proc h2,.band h2,.faq h2").forEach((heading) => {
    heading.innerHTML = heading.textContent.trim().split(" ").map((word, index) => `<span class="w" style="--i:${index}">${esc(word)}</span>`).join(" ");
  });

  renderMarquee();
  renderTiles();
  renderStage();
  showStage(0);
  playStage();
  $("#sort").addEventListener("change", render);
  render();
  sync();
  onScroll();
})();
