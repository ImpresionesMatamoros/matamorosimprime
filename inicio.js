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

const detailsField = document.querySelector("#details");
const detailsHelp = document.querySelector("#details-help");
const defaultDetailsPlaceholder = detailsField.placeholder;
const invitationHelp = "Indica el tipo de evento, la fecha, el modelo y los colores. Para invitaciones impresas, anota cuántas piezas necesitas. Para digitales, indica cuántos diseños distintos quieres.";
const favorHelp = "Indica la fecha del evento, los colores y el nombre o tema. Si quieres combinar varios artículos, anota cuántos necesitas de cada uno.";
const printedInvitationHelp = "En Cantidad cuenta cada invitación una sola vez. En Detalles indica una o dos caras y qué va en cada una. Ejemplo para dos caras: Frente con nombres. Reverso con texto pendiente. Incluye la fecha del evento, cuándo las necesitas, si quieres sobres y la medida si la sabes.";
const detailsByProduct = new Map([
  ["Números de mesa de acrílico personalizados", "En Cantidad pon el total de piezas. Por ejemplo, para las mesas 1, 2, 5 y 8 pide 4 piezas. En Detalles escribe la lista exacta, si se leerán por uno o ambos lados, las medidas, el acabado, si llevan logotipo y cuándo las necesitas."],
  ["Invitaciones personalizadas", invitationHelp],
  ["Recuerdos y artículos para fiestas", favorHelp],
  ["Manteles con logotipo para mesas de bazar", "En Cantidad escribe cuántos manteles necesitas. En Detalles indica largo × ancho × alto de cada mesa, tipo de mantel, zona visible para el logo y si necesitas acceso por detrás. Adjunta la foto en el chat de WhatsApp."],
  ["Horarios y logotipos de vinil para vitrinas en Matamoros", "En Cantidad indica el total de piezas. En Detalles separa horario y logotipo. Anota ancho × alto y ubicación de cada uno, lado de lectura y si hay vinil anterior. Adjunta la foto en el chat de WhatsApp."],
  ["Bolsas personalizadas", "En Cantidad indica cuántas bolsas necesitas. En Detalles escribe el uso, las medidas en cm y si tienes diseño. Si no sabes la medida, describe el contenido y sus dimensiones."],
  ["Volantes", "En Cantidad escribe el total de volantes. En Detalles indica ancho y alto con unidad y cómo los usarás. Ejemplo: 10 × 15 cm para repartir en mano. Si aún no sabes la medida, describe el uso y pide una recomendación."],
  ["Pósters", "En Cantidad escribe el total de pósters. En Detalles separa las cantidades por medida e indica orientación y lugar de uso. Para 3 pósters, por ejemplo: 2 de 50 × 70 cm y 1 de 35 × 50 cm, todos verticales para vitrina."],
  ["Carteles en tabloide 11 × 17 en Matamoros", "En Cantidad escribe cuántos carteles quieres. En Detalles indica el tamaño del archivo original, la distancia de lectura y si necesitas color al borde. Por WhatsApp puedes adjuntar tu PDF en el chat."],
  ["Etiquetas de papel y calcomanías de vinil", "Pon en Cantidad el tiraje que quieres comparar para cada material. En Detalles incluye medida, envase y si estará en contacto con humedad. Indica cuántas piezas necesitas por diseño."],
  ["Playeras personalizadas", "En Cantidad pon el total. En Detalles desglosa las tallas, tela y color, ubicación de cada diseño, si tienes arte o una referencia y la fecha. Ej.: 20 playeras negras: 4 S, 8 M, 6 L y 2 XL; logo al pecho y número atrás."],
  ["Serigrafía", "En Cantidad pon el total de prendas. En Detalles separa los grupos por ubicación del diseño, color y talla. Ej.: 24 playeras negras: 16 solo al frente (8 M y 8 L) y 8 al frente y espalda (4 M y 4 L)."],
  ["Bordado", "Indica en Detalles si tú llevas las prendas, cuántas son de cada tipo, talla, color y ubicación. Ej.: 10 piezas propias: 6 polos negros (3 M y 3 L), logo al pecho izquierdo; 4 gorras negras, logo al frente."],
  ["Polos con logo para uniformes en Matamoros", "En Detalles indica tallas, color, lado del pecho, ancho aproximado del logo y qué letras deben leerse. Ej.: 12 polos azul marino, logo de 7 cm al pecho izquierdo; nombre legible, considerar impresión. Si tienes el original, pregunta cómo compartirlo."],
  ["Playeras personalizadas para grupos escolares", "En Cantidad pon el total. En Detalles separa tallas infantiles y de adulto, color, fecha y cuántas llevarían nombres. Ej.: 18: 10 infantiles M, 4 adultos M y 4 adultos L; 10 con nombres distintos. Acuerda después cómo compartir la lista."],
  ["Polos personalizados", "En Cantidad pon el total. En Detalles desglosa las tallas, color, ubicación del logo y preferencia de bordado o impresión. Ej.: 6 polos negros, 2 M y 4 L, logo en el pecho; quisiera cotizar bordado."],
  ["Gafetes", "Indica si ya tienes cordones, tipo y medida del broche, y medida del gafete por separado. Ej.: 20 gafetes para expositores, medida del gafete por definir, broche propio con abertura de 10 mm; confirmar compatibilidad. Si tienes fotos, avisa y pregunta cómo compartirlas."],
  ["Manteles personalizados", "En Cantidad pon el total. En Detalles separa cada medida de mesa (largo × ancho × alto), tipo de mantel, logo y acceso. Ej.: 3 manteles: 2 elásticos para mesas de 183 × 76 × 74 cm, logo al frente; 1 rectangular para mesa de 244 × 76 × 74 cm, logo al frente y acceso posterior."],
  ["Boletos para eventos", "En Cantidad pon el total de boletos. En Detalles separa cada tipo, tiraje, folio inicial y si el talón repite el número. Ej.: 100 boletos: 80 generales desde 0001 y 20 preferentes desde 0101; talones con folio igual."],
  ["Calcomanías de vinil", "En Cantidad pon las piezas. En Detalles indica corte y medida final: círculo de 5 cm de diámetro para bolsas o logotipo al contorno de 7 × 4 cm para cajas. Consulta acabado y precio."],
  ["Banners retráctiles para exposiciones", "Si ya tienes la base, indica que necesitas solo la gráfica, modelo si lo conoces y ancho × alto de la impresión anterior. Ej.: 1 gráfica de 85 × 200 cm para base propia. Si tienes fotos del mecanismo o etiqueta, avisa y pregunta cómo compartirlas."],
  ["Transfers DTF", "En Cantidad pon el total de transfers. En Detalles indica si tú harás la aplicación y anota medida final y copias de cada gráfico. Ej.: 12 logos de pecho de 8 × 5 cm y 6 gráficos de espalda de 24 × 18 cm; total 18 transfers."],
  ["DTF Gang Sheets", "En Detalles indica si tienes una hoja armada (ej.: 3 copias de la misma hoja) o diseños sueltos (12 gráficos A de 8 × 5 cm y 3 B de 20 × 16 cm). Si aún no sabes cuántas hojas necesitas, usa el enlace de consulta para enviar medidas y copias en el chat."],
]);

function updateDetailsHelp() {
  const help = detailsByProduct.get(product.value);
  const sheetConsult = document.querySelector("#sheet-consult");
  if (sheetConsult) sheetConsult.hidden = product.value !== "DTF Gang Sheets";
  detailsField.placeholder = help ? "Describe las especificaciones de tu pedido" : defaultDetailsPlaceholder;
  // El desplegable de producto puede conservarse si el HTML todavía no trae la ayuda.
  if (!detailsHelp) return;
  detailsHelp.textContent = help ?? "";
  detailsHelp.hidden = !help;
}

product.addEventListener("change", updateDetailsHelp);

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
    updateDetailsHelp();
    quoteStatus.textContent = "";
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const quantityField = document.querySelector("#quantity");
  // WhatsApp ignores the optional email. Validate every field the message uses.
  if (event.submitter?.id !== "email-quote" &&
      ![product, quantityField, detailsField].every(field => field.reportValidity())) return;
  const quantity = quantityField.value;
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
    if (email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      quoteStatus.textContent = "Revisa tu correo. Escribe una dirección completa, por ejemplo nombre@ejemplo.com.";
      email.focus();
      return;
    }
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
    const favors = cards.find(card => card.dataset.analyticsId === "recuerdos-para-fiestas");
    if (/^invitacion(es)?\b/.test(searchable(requestedProduct))) {
      const printed = ["Invitación · Cumpleaños de etiqueta", "Invitación · Boda en blanco y negro"].includes(requestedProduct);
      detailsByProduct.set(requestedProduct, printed ? printedInvitationHelp : invitationHelp);
      option.dataset.analyticsId = "invitaciones";
    } else if (favors?.dataset.keywords?.split(" | ").includes(requestedProduct)) {
      detailsByProduct.set(requestedProduct, favorHelp);
      option.dataset.analyticsId = "recuerdos-para-fiestas";
    }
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

updateDetailsHelp();
