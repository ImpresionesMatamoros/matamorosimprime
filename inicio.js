const searchForm = document.querySelector("#buscar");
const searchInput = document.querySelector("#buscar-producto");
const catalog = document.querySelector("#productos");
const catalogStatus = document.querySelector("#catalog-status");
const moreProducts = catalog.querySelector(".mx-more-products");
const caption = document.querySelector("#catalog-caption");
const cards = [...catalog.querySelectorAll("[data-group]")];
const filters = [...document.querySelectorAll("[data-filter]")];

let category = "todos";

function searchable(text) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function updateCatalog() {
  const term = searchable(searchInput.value.trim());
  const query = term.split(/\s+/);
  const count = cards.reduce((matches, card) => {
    const matchesCategory =
      category === "todos" || category === card.dataset.group;
    const keywords = searchable(
      [card.textContent, card.dataset.quote, card.dataset.keywords].join(" "),
    );
    const matchesSearch = query.every((word) => keywords.includes(word));
    card.hidden = !matchesCategory || !matchesSearch;
    return matches + Number(!card.hidden);
  }, 0);

  caption.hidden = !catalog.querySelector(".mx-product:not([hidden])");
  moreProducts.hidden = !moreProducts.querySelector("a:not([hidden])");
  const filtered = Boolean(term) || category !== "todos";
  moreProducts.open = filtered;
  moreProducts.querySelector("summary").textContent = filtered
    ? "Fichas de producto"
    : "Ver más productos";

  for (const filter of filters) {
    filter.setAttribute(
      "aria-pressed",
      String(filter.dataset.filter === category),
    );
  }

  catalogStatus.textContent =
    count === 0
      ? "No encontramos productos. Prueba con otra búsqueda o selecciona Todos."
      : count === cards.length
        ? ""
        : count +
          (count === 1 ? " producto encontrado." : " productos encontrados.");
}

function openCatalog() {
  catalog.scrollIntoView();
  catalog.focus({ preventScroll: true });
}

catalog.setAttribute("tabindex", "-1");
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  category = "todos";
  updateCatalog();
  openCatalog();
});
searchInput.addEventListener("input", () => {
  if (searchInput.value === "") updateCatalog();
});

for (const filter of filters) {
  filter.addEventListener("click", () => {
    category = filter.dataset.filter;
    searchInput.value = "";
    updateCatalog();
  });
}

for (const link of document.querySelectorAll('a[href="#productos"]')) {
  link.addEventListener("click", () => {
    category = link.dataset.category ?? "todos";
    searchInput.value = "";
    updateCatalog();
  });
}

const product = document.querySelector("#product");
// Los nombres del catálogo deben coincidir con los enlaces de cotización de las fichas.
const otherProject = product.querySelector('[data-analytics-id="otro-proyecto"]');
const existingLabels = new Set([...product.options].map(option => option.value));
for (const card of cards) {
  const label = card.dataset.quote || card.querySelector("h3")?.textContent.trim() || card.textContent.trim();
  if (!existingLabels.has(label)) {
    const option = new Option(label, label);
    if (card.dataset.analyticsId) option.dataset.analyticsId = card.dataset.analyticsId;
    product.add(option, otherProject);
    existingLabels.add(label);
  }
}

const form = document.querySelector("#quote");
const quoteStatus = document.querySelector("#status");

function quoteAnalytics() {
  return {
    cta_location: 'quote_form',
    product_id: product.selectedOptions[0]?.dataset.analyticsId,
  };
}

form.addEventListener("input", () => {
  quoteStatus.textContent = "";
  if (form.dataset.started) return;
  form.dataset.started = "true";
  window.trackStorefront?.("quote_start", quoteAnalytics());
});

for (const link of document.querySelectorAll("[data-product]")) {
  link.addEventListener("click", () => {
    product.value = link.dataset.product;
    quoteStatus.textContent = "";
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const quantity = document.querySelector("#quantity").value;
  const details = document.querySelector("#details").value.trim();
  const lines = [
    "Hola, Matamoros Imprime. Vengo de la página y quisiera una cotización.",
    "Producto: " + product.value,
    "Cantidad: " + quantity,
  ];
  if (details) lines.push("Detalles: " + details);
  const body = encodeURIComponent(lines.join("\n"));
  if (event.submitter?.id === "email-quote") {
    const email = document.querySelector("#quote-email");
    if (!email.value.trim()) {
      quoteStatus.textContent = "Escribe tu correo para que podamos responderte.";
      email.focus();
      return;
    }
    const button = event.submitter;
    if (button.disabled) return;
    button.disabled = true;
    quoteStatus.textContent = "Enviando solicitud…";
    try {
      const response = await fetch("/api/cotizacion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: product.value,
          quantity: Number(quantity),
          details,
          email: email.value.trim(),
          website: document.querySelector("#quote-website").value,
        }),
      });
      if (!response.ok || !(await response.json()).sent) throw new Error("delivery");
      window.trackStorefront?.("generate_lead", quoteAnalytics());
      quoteStatus.textContent = "Recibimos tu solicitud. Te responderemos por correo.";
    } catch {
      quoteStatus.textContent = "No se pudo enviar. Intenta de nuevo o continúa por WhatsApp.";
    } finally {
      button.disabled = false;
    }
    return;
  }
  quoteStatus.textContent = "Revisa y envía el mensaje en WhatsApp.";
  window.trackStorefront?.("whatsapp_click", quoteAnalytics());
  location.href = "https://wa.me/19565612970?text=" + body;
});

document.addEventListener("click", (event) => {
  if (!event.target.closest("[data-catalog-all]")) return;
  category = "todos";
  searchInput.value = "";
  updateCatalog();
});

const quoteParams = new URLSearchParams(location.search);
const productId = quoteParams.get("producto_id");
const requestedProduct = quoteParams.get("producto")
  ?.trim()
  .replace(/\s+/g, " ");
if (requestedProduct && requestedProduct.length <= 100) {
  const existing = [...product.options].find(
    (option) => searchable(option.value) === searchable(requestedProduct),
  );
  if (existing) {
    product.value = existing.value;
  } else {
    const option = new Option(requestedProduct, requestedProduct, false, true);
    if (["lonas", "bolsas-personalizadas", "carteles-tabloide-11x17"].includes(productId)) {
      option.dataset.analyticsId = productId;
    }
    product.add(option);
  }
  if (location.hash === "#cotizar") {
    window.addEventListener(
      "load",
      () => document.querySelector("#cotizar").scrollIntoView(),
      { once: true },
    );
  }
}
