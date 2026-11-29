const searchForm = document.querySelector("#buscar");
const searchInput = document.querySelector("#buscar-producto");
const catalog = document.querySelector("#productos");
const catalogStatus = document.querySelector("#catalog-status");
const cards = [...document.querySelectorAll(".mx-product")];
const filters = [...document.querySelectorAll("[data-filter]")];

let category = "todos";

function searchable(text) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function updateCatalog() {
  const query = searchable(searchInput.value.trim()).split(/\s+/);
  const count = cards.reduce((matches, card) => {
    const matchesCategory =
      category === "todos" || category === card.dataset.group;
    const matchesSearch = query.every((word) =>
      searchable(card.textContent).includes(word),
    );
    card.hidden = !matchesCategory || !matchesSearch;
    return matches + Number(!card.hidden);
  }, 0);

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
const form = document.querySelector("#quote");
const quoteStatus = document.querySelector("#status");

form.addEventListener("input", () => { quoteStatus.textContent = ""; });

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
    "Hola, Matamoros Imprime. Quisiera pedir una cotización.",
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
      quoteStatus.textContent = "Recibimos tu solicitud. Te responderemos por correo.";
    } catch {
      quoteStatus.textContent = "No se pudo enviar. Intenta de nuevo o continúa por WhatsApp.";
    } finally {
      button.disabled = false;
    }
    return;
  }
  quoteStatus.textContent = "Revisa y envía el mensaje en WhatsApp.";
  location.href = "https://wa.me/19565612970?text=" + body;
});

document.addEventListener("click", (event) => {
  if (!event.target.closest("[data-catalog-all]")) return;
  category = "todos";
  searchInput.value = "";
  updateCatalog();
});

const requestedProduct = new URLSearchParams(location.search)
  .get("producto")
  ?.trim()
  .replace(/\s+/g, " ");
if (requestedProduct && requestedProduct.length <= 100) {
  const existing = [...product.options].find(
    (option) => searchable(option.value) === searchable(requestedProduct),
  );
  if (existing) {
    product.value = existing.value;
  } else {
    product.add(new Option(requestedProduct, requestedProduct, false, true));
  }
  if (location.hash === "#cotizar") {
    window.addEventListener(
      "load",
      () => document.querySelector("#cotizar").scrollIntoView(),
      { once: true },
    );
  }
}
