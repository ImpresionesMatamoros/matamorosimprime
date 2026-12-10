import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStripeSandbox } from './stripe-sandbox.mjs';

const approved = { reference: 'Q123', revision: 2, amountCentavos: 25000, description: 'Lona personalizada' };
const sandboxKey = ['rk', 'test', 'placeholder'].join('_');
const accountMexico = { country: 'MX' };

function sandbox(replies) {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ path: new URL(url).pathname, query: new URL(url).searchParams, ...options });
    return Response.json(replies.shift());
  };
  return { client: createStripeSandbox({ apiKey: sandboxKey, fetchImpl }), calls };
}

test('rejects live credentials and blocks a US sandbox before creating a payment', async () => {
  assert.throws(() => createStripeSandbox({ apiKey: ['sk', 'live', 'placeholder'].join('_') }), /sandbox key/);
  const { client, calls } = sandbox([{ country: 'US' }]);
  await assert.rejects(client.createCheckout(approved), /Mexican Stripe account/);
  assert.deepEqual(calls.map(call => call.path), ['/v1/account']);
});

test('creates checkout in MXN for the approved amount with a fixed retry key', async () => {
  const checkout = { id: 'cs_test_sample', url: 'https://checkout.stripe.com/c/pay/test', livemode: false, currency: 'mxn', amount_total: 25000 };
  const { client, calls } = sandbox([accountMexico, checkout, accountMexico, checkout]);
  assert.equal((await client.createCheckout(approved)).id, checkout.id);
  await client.createCheckout(approved);
  const [, first, , retry] = calls;
  assert.equal(first.body.get('line_items[0][price_data][unit_amount]'), '25000');
  assert.equal(first.body.get('line_items[0][price_data][currency]'), 'mxn');
  assert.equal(first.body.get('adaptive_pricing[enabled]'), 'false');
  assert.equal(first.headers['Idempotency-Key'], retry.headers['Idempotency-Key']);
  assert.equal(first.body.toString(), retry.body.toString());
});

test('adds the invoice item only to the expected draft, without sending it', async () => {
  const { client, calls } = sandbox([accountMexico, { id: 'in_draft', status: 'draft', livemode: false }, { livemode: false }]);
  assert.equal((await client.createDraftInvoice(approved, 'cus_example')).status, 'draft');
  assert.deepEqual(calls.map(call => call.path), ['/v1/account', '/v1/invoices', '/v1/invoiceitems']);
  assert.equal(calls[1].body.get('auto_advance'), 'false');
  assert.equal(calls[2].body.get('invoice'), 'in_draft');
  assert.equal(calls[2].body.get('amount'), '25000');
});

test('reads all active Tax registrations without enabling collection', async () => {
  const { client, calls } = sandbox([accountMexico, { status: 'active' },
    { data: [{ id: 'taxreg_a', country: 'US', status: 'active' }], has_more: true },
    { data: [{ id: 'taxreg_b', country: 'MX', status: 'active' }], has_more: false }]);
  assert.deepEqual(await client.getTaxReadiness(), { settingsActive: true, hasActiveMexicoRegistration: true });
  assert.equal(calls[3].query.get('starting_after'), 'taxreg_a');
  assert(calls.every(call => call.method === 'GET'));
});
