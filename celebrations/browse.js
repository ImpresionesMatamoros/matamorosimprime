(() => {
  const content = document.querySelector(".cel-content");
  if (!content) return;

  const status = content.querySelector("[role='status']");
  const filters = content.querySelector(".cel-filters");
  const find = content.querySelector(".cel-find");

  if (filters) {
    const models = [...content.querySelectorAll(".cel-grid article")];
    const buttons = filters.querySelectorAll("button");
    for (const button of buttons) {
      button.addEventListener("click", () => {
        const type = button.dataset.type;
        for (const item of buttons) {
          item.setAttribute("aria-pressed", String(item === button));
        }
        let count = 0;
        for (const model of models) {
          model.hidden = Boolean(type) && model.dataset.type !== type;
          if (!model.hidden) count++;
        }
        status.textContent = type
          ? count + (count === 1 ? " modelo" : " modelos")
          : "";
      });
    }
    filters.hidden = false;
  }

  const dialog = content.querySelector(".cel-dialog");
  if (dialog && typeof dialog.showModal === "function") {
    dialog.hidden = false;
    dialog.querySelector("button").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    for (const link of content.querySelectorAll(".cel-grid article > a:first-child")) {
      link.setAttribute("aria-haspopup", "dialog");
      link.addEventListener("click", event => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button) return;
        const model = link.closest("article");
        const image = dialog.querySelector("img");
        image.src = link.href;
        image.alt = link.querySelector("img").alt;
        dialog.querySelector("strong").textContent = model.querySelector("h3").textContent;
        dialog.querySelector("a").href = model.querySelector(".cel-link").href;
        dialog.showModal();
        event.preventDefault();
      });
    }
  }

  if (find) {
    const normalize = (value) => value.normalize("NFD").replace(/\p{M}/gu, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const groups = [...content.querySelectorAll(".cel-group")].map(group => ({
      group,
      label: normalize(group.querySelector("h2").textContent),
      products: [...group.querySelectorAll("article")].map(card => ({
        card,
        text: normalize([
          card.querySelector("h3").textContent,
          card.querySelector("p").textContent,
          card.dataset.keywords || "",
        ].join(" ")),
      })),
    }));

    const search = () => {
      const query = normalize(find.value);
      const words = query.split(" ").filter(Boolean);
      const matches = text => words.every(word => text.includes(word));
      const hasProduct = groups.some(({ products }) =>
        products.some(({ text }) => matches(text)),
      );
      let total = 0;
      for (const { group, label, products } of groups) {
        const wholeGroup = query === label || (!hasProduct && matches(label));
        let visible = 0;
        for (const { card, text } of products) {
          card.hidden = !wholeGroup && !matches(text);
          if (!card.hidden) visible++;
        }
        group.hidden = !visible;
        total += visible;
      }
      status.textContent = !words.length ? "" : !total
        ? "No encontramos ese artículo. Prueba con otra palabra o borra la búsqueda."
        : total + (total === 1 ? " artículo encontrado" : " artículos encontrados");
    };

    find.addEventListener("input", search);
    find.hidden = false;
    search();
  }
})();
