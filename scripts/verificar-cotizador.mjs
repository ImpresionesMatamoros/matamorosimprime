import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const script = read("inicio.js");
const home = read("index.html");
const cases = [
  ["productos/volantes", "Volantes", "10 × 15 cm"],
  ["pedidos/manteles-para-mesas-de-bazar", "Manteles con logotipo para mesas de bazar", "zona visible"],
  ["pedidos/rotular-horarios-en-vitrinas-matamoros", "Horarios y logotipos de vinil para vitrinas en Matamoros", "separa horario"],
  ["productos/bolsas-personalizadas", "Bolsas personalizadas", "describe el contenido"],
  ["productos/posters", "Pósters", "50 × 70 cm"],
  ["pedidos/carteles-tabloide-11x17-matamoros", "Carteles en tabloide 11 × 17 en Matamoros", "color al borde"],
  ["productos/playeras-personalizadas", "Playeras personalizadas", "20 playeras negras: 4 S, 8 M, 6 L y 2 XL"],
  ["pedidos/donde-imprimir-camisetas-en-matamoros", "Playeras personalizadas", "20 playeras negras: 4 S, 8 M, 6 L y 2 XL"],
  ["productos/serigrafia", "Serigrafía", "16 solo al frente"],
  ["productos/bordado", "Bordado", "6 polos negros"],
  ["pedidos/polos-con-logo-matamoros", "Polos con logo para uniformes en Matamoros", "logo de 7 cm"],
  ["pedidos/playeras-para-grupos-escolares", "Playeras personalizadas para grupos escolares", "10 infantiles M, 4 adultos M y 4 adultos L"],
  ["productos/polos-personalizados", "Polos personalizados", "2 M y 4 L"],
  ["productos/gafetes", "Gafetes", "abertura de 10 mm"],
  ["productos/manteles-personalizados", "Manteles personalizados", "2 elásticos para mesas de 183 × 76 × 74 cm"],
  ["productos/boletos-para-eventos", "Boletos para eventos", "80 generales desde 0001 y 20 preferentes desde 0101"],
  ["productos/calcomanias-de-vinil", "Calcomanías de vinil", "círculo de 5 cm de diámetro"],
  ["pedidos/banners-retractiles-para-expos", "Banners retráctiles para exposiciones", "85 × 200 cm"],
  ["productos/transferencia-dtf", "Transfers DTF", "total 18 transfers"],
  ["productos/dtf-gang-sheets", "DTF Gang Sheets", "Si aún no sabes cuántas hojas necesitas"],
];

const decode = (s) => s.replaceAll("&amp;", "&");
const placeholder = home.match(/<textarea\s+id="details"[\s\S]*?placeholder="([^"]+)"/)[1];
assert.match(home, /<textarea\s+id="details"[\s\S]*?aria-describedby="details-help"/);
assert.match(home, /<p id="details-help" hidden><\/p>/);
assert.match(home, /id="quantity"\s+type="number"\s+min="1"\s+step="1"\s+required/);
assert.match(home, /id="details"\s+rows="3"\s+maxlength="1500"/);
assert.equal((home.match(/type="submit">Continuar en WhatsApp<\/button>/g) ?? []).length, 1);
assert.equal((home.match(/id="email-quote" type="submit"/g) ?? []).length, 1);

class FakeElement {
  constructor(props = {}) {
    Object.assign(this, { dataset: {}, value: "", textContent: "", hidden: false }, props);
    this.listeners = new Map();
  }
  addEventListener(type, fn) { this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]); }
  trigger(type) { for (const fn of this.listeners.get(type) ?? []) fn({ target: this }); }
  setAttribute() {}
}
class Option {
  constructor(text, value, _defaultSelected = false, selected = false) {
    Object.assign(this, { textContent: text, value, selected, dataset: {} });
  }
}
class Select extends FakeElement {
  constructor(options) { super(); this.options = options; }
  get selectedOptions() { return this.options.filter(o => o.value === this.value); }
  querySelector() { return this.options.find(o => o.dataset.analyticsId === "otro-proyecto"); }
  add(option, before) {
    const i = before ? this.options.indexOf(before) : -1;
    if (i >= 0) this.options.splice(i, 0, option); else this.options.push(option);
    if (option.selected) this.value = option.value;
  }
}
const tags = [...home.matchAll(/<option\b([^>]*)>([^<]*)<\/option>/g)];
const catalogLabels = [...home.matchAll(/<a\b([^>]*\bdata-group="[^"]+"[^>]*)>([\s\S]*?)<\/a>/g)]
  .map(([, attrs, body]) => decode((attrs.match(/data-quote="([^"]+)"/)?.[1]
    ?? body.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1]
    ?? body.replace(/<[^>]+>/g, "")).trim()));
assert.ok(catalogLabels.length > 10, "Hay productos del catálogo dinámico");
function runPage(url) {
  const opts = tags.map(([, attrs, name]) => {
    const option = new Option(decode(name), attrs.match(/\bvalue="([^"]*)"/)?.[1] ?? decode(name));
    option.dataset.analyticsId = attrs.match(/data-analytics-id="([^"]*)"/)?.[1];
    return option;
  });
  const product = new Select(opts);
  const details = new FakeElement({ placeholder });
  const quantity = new FakeElement();
  const help = new FakeElement({ hidden: true });
  const form = new FakeElement();
  const card = label => new FakeElement({ dataset: { quote: label }, querySelector: () => null });
  const catalog = new FakeElement({
    querySelector: () => new FakeElement(),
    querySelectorAll: () => catalogLabels.map(card),
  });
  const links = [...home.matchAll(/data-product="([^"]+)"/g)].map(m => new FakeElement({ dataset: { product: decode(m[1]) } }));
  const nodes = {
    "#buscar": new FakeElement(), "#buscar-producto": new FakeElement(), "#productos": catalog,
    "#catalog-status": new FakeElement(), "#catalog-caption": new FakeElement(), "#product": product,
    "#quote": form, "#status": new FakeElement(), "#details": details, "#details-help": help,
    "#quantity": quantity,
  };
  runInNewContext(script, {
    document: {
      querySelector: selector => nodes[selector],
      querySelectorAll: selector => selector === "[data-product]" ? links : [],
      addEventListener() {},
    },
    location: new URL(url, "https://matamorosimprime.com"),
    window: { addEventListener() {} },
    URLSearchParams, Option,
    fetch: () => { throw new Error("La prueba no envía solicitudes"); },
  });
  return { product, details, quantity, help, links };
}

for (const [path, value, example] of cases) {
  const html = read(path + "/index.html");
  const links = [...html.matchAll(/href="([^"]+)"\s*>\s*(?:Cotizar (?:este producto|por correo)|Preparar solicitud por correo)\s*<\/a/gi)];
  assert.ok(links.length, "CTA local ausente: " + path);
  const url = decode(links[0][1]);
  assert.equal(new URL(url, "https://matamorosimprime.com").searchParams.get("producto"), value, path);
  const { product, details, quantity, help } = runPage(url);
  assert.equal(product.value, value, path);
  assert.equal(help.hidden, false, path);
  assert.ok(help.textContent.includes(example), path);
  assert.equal(details.value, "");
  assert.equal(quantity.value, "");
}
for (const [name, example] of [
  ["Invitación · Cumpleaños de etiqueta", /Reverso con texto pendiente/],
  ["Invitación · Boda en blanco y negro", /Reverso con texto pendiente/],
  ["Invitaciones personalizadas", /digitales/],
  ["Números de mesa de acrílico personalizados", /1, 2, 5 y 8 pide 4 piezas/],
]) {
  const { product, help } = runPage("/?producto=" + encodeURIComponent(name) + "#cotizar");
  assert.equal(product.value, name);
  assert.equal(help.hidden, false);
  assert.match(help.textContent, example);
}
const state = runPage("/?producto=Polos%20personalizados#cotizar");
state.details.value = "Mis datos";
state.quantity.value = "4";
state.product.value = "Bordado";
state.product.trigger("change");
assert.match(state.help.textContent, /6 polos negros/);
state.product.value = "Lonas";
state.product.trigger("change");
assert.equal(state.help.hidden, true);
assert.equal(state.help.textContent, "");
assert.equal(state.details.placeholder, placeholder);
assert.doesNotMatch(placeholder, /120 × 80|exterior/);
assert.match(runPage("/?producto=P%C3%B3sters#cotizar").help.textContent, /2 de 50 × 70 cm y 1 de 35 × 50 cm/);
assert.equal(state.details.value, "Mis datos");
assert.equal(state.quantity.value, "4");
const direct = state.links.find(link => link.dataset.product === "Otro proyecto");
assert.ok(direct);
state.product.value = "Bordado";
state.product.trigger("change");
direct.trigger("click");
assert.equal(state.product.value, "Otro proyecto");
assert.equal(state.help.hidden, true);
console.log(`Cotizador verificado: ${cases.length} CTA, preselección/ayuda, cambio de producto, conservación de campos y fallback sin enviar.`);
