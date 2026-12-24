const apiOrigin = 'https://api.stripe.com';
const siteOrigin = 'https://matamorosimprime.com';
const apiVersion = '2026-11-18.endive';

// Server-side only. Amounts and revisions come from an approved quote.
export function createStripeSandbox({
  apiKey,
  fetchImpl = fetch,
} = {}) {
  if (typeof apiKey !== 'string' || !/^(sk|rk)_test_[A-Za-z0-9]+$/.test(apiKey)) {
    throw new Error('A server-side Stripe sandbox key is required.');
  }

  async function request(path, { params, idempotencyKey } = {}) {
    const headers = {
      Authorization: 'Bearer ' + apiKey,
      'Stripe-Version': apiVersion,
    };
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
    if (params) headers['Content-Type'] = 'application/x-www-form-urlencoded';

    const response = await fetchImpl(apiOrigin + path, {
      method: params ? 'POST' : 'GET',
      headers,
      body: params ? new URLSearchParams(params) : undefined,
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      throw new Error('Stripe sandbox request failed (HTTP ' + response.status + ').');
    }
    const result = await response.json();
    if (result.livemode === true) throw new Error('Unexpected live Stripe object.');
    return result;
  }

  async function assertMexicoAccount() {
    const account = await request('/v1/account');
    if (account.country !== 'MX') throw new Error('The sandbox must belong to a Mexican Stripe account.');
  }

  return {
    async createCheckout(order) {
      const reference = orderReference(order);
      await assertMexicoAccount();
      const session = await request('/v1/checkout/sessions', {
        idempotencyKey: 'mx:checkout:' + reference,
        params: {
          mode: 'payment',
          client_reference_id: reference,
          'metadata[order_reference]': reference,
          'payment_intent_data[metadata][order_reference]': reference,
          'adaptive_pricing[enabled]': 'false',
          'automatic_tax[enabled]': 'false',
          integration_identifier: 'matamoros_sandbox_kvjdxnpr',
          'line_items[0][price_data][currency]': 'mxn',
          'line_items[0][price_data][unit_amount]': String(order.amountCentavos),
          'line_items[0][price_data][product_data][name]': order.description,
          'line_items[0][quantity]': '1',
          success_url: siteOrigin + '/',
          cancel_url: siteOrigin + '/',
        },
      });
      const link = new URL(session.url);
      if (session.livemode !== false || session.currency !== 'mxn' ||
          session.amount_total !== order.amountCentavos ||
          link.origin !== 'https://checkout.stripe.com') {
        throw new Error('Stripe returned an unexpected sandbox checkout.');
      }
      return { id: session.id, url: link.href };
    },

    async createDraftInvoice(order, customerId) {
      const reference = orderReference(order);
      if (typeof customerId !== 'string' || !/^cus_[A-Za-z0-9]+$/.test(customerId)) {
        throw new Error('A sandbox Stripe Customer ID is required.');
      }
      await assertMexicoAccount();
      const invoice = await request('/v1/invoices', {
        idempotencyKey: 'mx:invoice:' + reference,
        params: {
          customer: customerId,
          currency: 'mxn',
          auto_advance: 'false',
          collection_method: 'send_invoice',
          days_until_due: '14',
          pending_invoice_items_behavior: 'exclude',
          'automatic_tax[enabled]': 'false',
          'metadata[order_reference]': reference,
        },
      });
      if (invoice.livemode !== false || invoice.status !== 'draft' ||
          !/^in_[A-Za-z0-9]+$/.test(invoice.id)) {
        throw new Error('Stripe did not return a draft sandbox invoice.');
      }
      await request('/v1/invoiceitems', {
        idempotencyKey: 'mx:invoice-item:' + reference,
        params: {
          customer: customerId,
          invoice: invoice.id,
          amount: String(order.amountCentavos),
          currency: 'mxn',
          description: order.description,
        },
      });
      return { id: invoice.id, status: invoice.status };
    },

    async getTaxReadiness() {
      await assertMexicoAccount();
      const settings = await request('/v1/tax/settings');
      const query = new URLSearchParams({ status: 'active', limit: '100' });
      let hasActiveMexicoRegistration = false;
      for (;;) {
        const page = await request('/v1/tax/registrations?' + query);
        hasActiveMexicoRegistration = page.data.some(registration =>
          registration.country === 'MX' && registration.status === 'active');
        if (hasActiveMexicoRegistration || !page.has_more) break;
        const lastId = page.data.at(-1)?.id;
        if (!lastId || query.get('starting_after') === lastId) {
          throw new Error('Stripe Tax returned an invalid registration page.');
        }
        query.set('starting_after', lastId);
      }
      return { settingsActive: settings.status === 'active', hasActiveMexicoRegistration };
    },
  };
}

function orderReference(order) {
  if (typeof order?.reference !== 'string' || !/^[A-Za-z0-9_-]{1,90}$/.test(order.reference) ||
      !Number.isSafeInteger(order.revision) || order.revision < 1 ||
      !Number.isSafeInteger(order.amountCentavos) || order.amountCentavos < 1000 ||
      typeof order.description !== 'string' || !order.description.trim() ||
      order.description.length > 150) {
    throw new Error('An approved quote revision, description and MXN amount are required.');
  }
  return order.reference + ':v' + order.revision;
}
