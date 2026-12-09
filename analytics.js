(() => {
  if (!['matamorosimprime.com', 'www.matamorosimprime.com'].includes(location.hostname)) return;
  const measurementId = 'G-T91XHMQMN5';
  const url = new URL(location.pathname, location.origin);
  const approvedCampaigns = new Map([
    ['facebook', 'organic_social'],
    ['instagram', 'organic_social'],
    ['google', 'organic'],
    ['whatsapp', 'messaging'],
  ]);
  const incoming = new URLSearchParams(window.location.search);
  const source = incoming.get('utm_source');
  const medium = incoming.get('utm_medium');
  const campaign = incoming.get('utm_campaign');
  if (source && medium && approvedCampaigns.get(source) === medium && campaign === 'website_profile') {
    url.search = new URLSearchParams({ utm_source: source, utm_medium: medium, utm_campaign: campaign }).toString();
  }
  window.dataLayer = window.dataLayer || [];
  function tag() {
    window.dataLayer.push(arguments);
  }

  tag('js', new Date());
  tag('config', measurementId, { page_location: url.href, allow_google_signals: false });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  document.head.append(script);

  const pathProduct = location.pathname.match(/^\/(?:productos|pedidos)\/([a-z0-9-]+)\/?$/)?.[1];
  window.trackStorefront = (event, context) => {
    tag('event', event, {
      page_location: url.href,
      product_id: pathProduct,
      ...context,
    });
  };

  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link || !/^https:\/\/wa\.me\//.test(link.href)) return;
    window.trackStorefront('whatsapp_click', {
      cta_location: link.classList.contains('mx-header-quote') ? 'header' : link.dataset.contactLocation || 'page',
    });
  });
})();
