const recipient = 'impresionesmatamoros@gmail.com';
const sender = 'solicitudes@cotizaciones.matamorosimprime.com';
const origins = new Set(['https://matamorosimprime.com', 'https://www.matamorosimprime.com']);

function reply(status, data = {}) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/cotizacion') return fetch(request);
    if (request.method !== 'POST') return reply(405);
    if (!origins.has(request.headers.get('Origin'))) return reply(403);
    if (!request.headers.get('Content-Type')?.startsWith('application/json')) return reply(415);

    const { success } = await env.QUOTE_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
    if (!success) return reply(429);

    const reader = request.body?.getReader();
    if (!reader) return reply(400);
    const decoder = new TextDecoder();
    let body = '';
    let bytes = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 10000) {
        await reader.cancel();
        return reply(413);
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();

    let input;
    try {
      input = JSON.parse(body);
    } catch {
      return reply(400);
    }
    const product = typeof input?.product === 'string' ? input.product.trim() : '';
    const email = typeof input?.email === 'string' ? input.email.trim() : '';
    const details = typeof input?.details === 'string' ? input.details.trim() : '';
    if (!product || product.length > 100 || /[\r\n]/.test(product) ||
      !Number.isSafeInteger(input.quantity) || input.quantity < 1 ||
      email.length > 254 || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email) ||
      details.length > 1500 || input.website) return reply(400);

    try {
      const result = await env.QUOTES.send({
        from: sender,
        to: recipient,
        replyTo: email,
        subject: 'Solicitud de cotización de Matamoros Imprime',
        text: [
          'Producto: ' + product,
          'Cantidad: ' + input.quantity,
          'Correo del cliente: ' + email,
          'Detalles: ' + (details || 'Sin detalles adicionales'),
        ].join('\n'),
      });
      return reply(200, { sent: true, messageId: result.messageId });
    } catch (error) {
      console.error('Quote email failed', error?.code || error?.name);
      return reply(503);
    }
  },
};
