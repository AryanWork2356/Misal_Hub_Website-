/**
 * Petpooja end to end against the REAL built website (run `npm run build` first):  npm run test:petpooja
 * Razorpay and Petpooja are local fakes; the Sheet is the real Code.gs + Petpooja.gs on an in-memory spreadsheet.
 * Everything stays on this machine: test names, test numbers, made-up keys.
 */
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAppsScript } from './stubs/appsScript.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEY_SECRET = 'rzp_fake_secret', WEBHOOK = 'whsec_fake', SCRIPT = 'script-secret-fake', CRON = 'cron-fake';
const P = { rzp: 4020, sheet: 4021, pos: 4022, on: 3210, off: 3211 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${!cond && extra !== '' ? '  -> ' + JSON.stringify(extra).slice(0, 400) : ''}`); };
const until = async (cond, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (cond()) return true; await sleep(60); } return !!cond(); };
const body = (req) => new Promise((r) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => r(b)); });
const reply = (res, status, data) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(typeof data === 'string' ? data : JSON.stringify(data)); };
const listen = (handler, port) => new Promise((res) => { const s = http.createServer(handler).listen(port, '127.0.0.1', () => res(s)); });

/* ---------- fake Razorpay ---------- */
const payments = new Map();
let nextOrder = 0;
const rzp = await listen(async (req, res) => {
  const text = await body(req);
  if (Buffer.from(String(req.headers.authorization || '').replace('Basic ', ''), 'base64').toString() !== `rzp_test_fake:${KEY_SECRET}`) return reply(res, 401, {});
  if (req.method === 'POST' && req.url === '/v1/orders') { const b = JSON.parse(text); return reply(res, 200, { id: `order_FAKE${++nextOrder}`, amount: b.amount, currency: b.currency, receipt: b.receipt }); }
  const p = payments.get(req.url.replace('/v1/payments/', ''));
  return p ? reply(res, 200, p) : reply(res, 404, {});
}, P.rzp);

/* ---------- the Sheet ---------- */
const sheet = loadAppsScript({ secret: SCRIPT, props: { PETPOOJA: 'YES' } });
let sheetDown = false;
const sheetServer = await listen(async (req, res) => {
  const text = await body(req);
  if (sheetDown) return reply(res, 500, '<html>error</html>');
  if (req.method === 'GET') return reply(res, 200, sheet.get(Object.fromEntries(new URL(req.url, 'http://x').searchParams)));
  return reply(res, 200, sheet.context.doPost({ postData: { contents: text } }).text);
}, P.sheet);

/* ---------- fake Petpooja ---------- */
const received = [];
let mode = 'ok', posServer = null;
const startPos = async () => {
  posServer = await listen(async (req, res) => {
    const b = JSON.parse((await body(req)) || '{}');
    received.push(b);
    if (mode === 'slow') return;                                                            // never answers
    if (mode === '500') return reply(res, 502, '<html>bad gateway</html>');
    if (mode === '429') return reply(res, 429, '');
    if (mode === 'refuse') return reply(res, 400, { success: '0', message: 'There were some error in order item details.', errorCode: 'SO_106', validation_errors: { name: ['Please enter item name.'] } });
    const id = b.orderinfo.OrderInfo.Order.details.orderID;
    return reply(res, 200, { success: '1', message: 'Your order is saved.', restID: 'REST-FAKE', clientOrderID: id, orderID: String(100 + received.length) });
  }, P.pos);
};
const stopPos = () => new Promise((r) => { posServer.closeAllConnections(); posServer.close(r); });
await startPos();
const sentFor = (ref) => received.filter((r) => r.orderinfo.OrderInfo.Order.details.orderID === ref);

/* ---------- two real website servers ---------- */
const MAP = { discountBasis: 'line', gst: null, discounts: {}, items: { 'misal-pav': { regular: { id: '1001', name: 'Misal Pav' }, jain: { id: '2001', name: 'Misal Pav Jain' } }, 'misal-thali': { regular: { id: '1002', name: 'Misal Thali' } } } };
const BASE_ENV = { RAZORPAY_KEY_ID: 'rzp_test_fake', RAZORPAY_KEY_SECRET: KEY_SECRET, RAZORPAY_WEBHOOK_SECRET: WEBHOOK, RAZORPAY_API_BASE: `http://127.0.0.1:${P.rzp}`, APPS_SCRIPT_URL: `http://127.0.0.1:${P.sheet}/exec`, APPS_SCRIPT_SECRET: SCRIPT, ORDERS_IGNORE_HOURS: '1', GOOGLE_MAPS_API_KEY: '' };
const NO_POS = Object.fromEntries(Object.keys(process.env).filter((k) => k.startsWith('PETPOOJA')).map((k) => [k, '']));
const ON_ENV = { PETPOOJA_ENABLED: '1', PETPOOJA_APP_KEY: 'fake-key', PETPOOJA_APP_SECRET: 'fake-app-secret', PETPOOJA_ACCESS_TOKEN: 'fake-token', PETPOOJA_REST_ID: 'REST-FAKE', PETPOOJA_SAVE_ORDER_URL: `http://127.0.0.1:${P.pos}/save_order`, PETPOOJA_CALLBACK_BASE: `http://127.0.0.1:${P.on}`, PETPOOJA_CALLBACK_SECRET: 'callback-fake', PETPOOJA_CRON_SECRET: CRON, PETPOOJA_RZP_WEBHOOK_SECRET: '', PETPOOJA_RETRY_UNKNOWN: '', PETPOOJA_TIMEOUT_MS: '1200', PETPOOJA_MAP_JSON: JSON.stringify(MAP) };
const logs = [];
const start = (port, env) => {
  const p = spawn(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'start', '-p', String(port)], { cwd: root, env: { ...process.env, ...NO_POS, ...BASE_ENV, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', (d) => logs.push(String(d))); p.stderr.on('data', (d) => logs.push(String(d)));
  return p;
};
const servers = [start(P.on, ON_ENV), start(P.off, {})];

let ip = 0;
const call = async (port, url, data, headers = {}) => {
  const r = await fetch(`http://127.0.0.1:${port}${url}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.0.${Math.floor(++ip / 250)}.${ip % 250}`, ...headers }, body: typeof data === 'string' ? data : JSON.stringify(data) });
  return { status: r.status, json: await r.json().catch(() => ({})), response: r };
};
const webhook = (event, payload, { port = P.on, url = '/api/petpooja/razorpay', secret = WEBHOOK } = {}) => {
  const raw = JSON.stringify({ event, payload });
  return call(port, url, raw, { 'x-razorpay-signature': createHmac('sha256', secret).update(raw).digest('hex') });
};
const captured = (o) => webhook('payment.captured', { payment: { entity: { id: o.payId, order_id: o.rzpId } } });
const row = (o) => sheet.table('Petpooja').find((r) => r['Razorpay order id'] === o.rzpId);
const orderRow = (o) => sheet.table('Orders').find((r) => r['Order ref'] === o.ref);
const mails = (re) => sheet.mails.filter((m) => re.test(m.subject || '')).length;
const retry = (secret = CRON) => call(P.on, '/api/petpooja/retry', {}, { authorization: `Bearer ${secret}` });
const makeDue = (o) => sheet.set('Petpooja', row(o)._row, 'Next try at', sheet.ago(1));

try {
  for (const port of [P.on, P.off]) {
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { try { await fetch(`http://127.0.0.1:${port}/api/status`); up = true; } catch { await sleep(500); } }
    if (!up) throw new Error(`server ${port} did not start (run npm run build first)`);
  }
  const signIn = async (port) => {
    const email = `pos-test-${port}@example.com`;
    const st = await call(port, '/api/auth/email/start', { email });
    const mail = sheet.mails.filter((m) => m.to === email).pop();
    const code = /\b(\d{6})\b/.exec(`${mail?.subject} ${mail?.body ?? ''} ${mail?.htmlBody ?? ''}`)?.[1];
    const v = await call(port, '/api/auth/email/verify', { email, code, challenge: st.json.challenge });
    let cookie = v.response.headers.getSetCookie().map((c) => c.split(';')[0]).find((c) => c.startsWith('mh_session=')) ?? '';
    if (v.json.needsProfile) { const p = await call(port, '/api/auth/profile', { name: 'Test Person', phone: '9820145678' }, { cookie }); cookie = p.response.headers.getSetCookie().map((c) => c.split(';')[0]).find((c) => c.startsWith('mh_session=')) ?? cookie; }
    return cookie;
  };
  const cookies = { [P.on]: await signIn(P.on), [P.off]: await signIn(P.off) };
  let n = 0;
  /** an order made through the real, unchanged checkout, plus the payment our fake Razorpay will report */
  const newOrder = async (items = [{ id: 'misal-pav', mode: 'regular', qty: 2 }], port = P.on) => {
    const r = await call(port, '/api/checkout/create', { items, type: 'Pickup', customer: { name: 'Test Person', phone: '9820145678' }, notes: 'test order' }, { cookie: cookies[port] });
    if (!r.json.ok) throw new Error('checkout failed: ' + JSON.stringify(r.json));
    const o = { ref: r.json.ref, rzpId: r.json.razorpay.orderId, amount: r.json.razorpay.amount, payId: `pay_FAKE${++n}` };
    payments.set(o.payId, { id: o.payId, order_id: o.rzpId, amount: o.amount, amount_refunded: 0, status: 'captured', currency: 'INR' });
    return o;
  };

  console.log('\n--- switched off (the default) ---');
  const off = await newOrder(undefined, P.off);
  const sig = createHmac('sha256', KEY_SECRET).update(`${off.rzpId}|${off.payId}`).digest('hex');
  const verified = await call(P.off, '/api/checkout/verify', { razorpay_order_id: off.rzpId, razorpay_payment_id: off.payId, razorpay_signature: sig, ref: off.ref });
  ok('normal checkout and payment still work', verified.json.ok && orderRow(off)?.Status === 'Paid', verified.json);
  ok('Petpooja webhook answers 404', (await webhook('payment.captured', { payment: { entity: { id: off.payId, order_id: off.rzpId } } }, { port: P.off })).status === 404);
  ok('callback and retry addresses answer 404', (await call(P.off, '/api/petpooja/callback/abc', { restID: 'REST-FAKE', orderID: off.ref, status: '1' })).status === 404 && (await call(P.off, '/api/petpooja/retry', {}, { authorization: `Bearer ${CRON}` })).status === 404);
  ok('nothing reached Petpooja', received.length === 0, received.length);

  console.log('\n--- successful payment ---');
  const a = await newOrder([{ id: 'misal-pav', mode: 'regular', qty: 2 }, { id: 'misal-pav', mode: 'jain', qty: 1 }, { id: 'misal-thali', mode: 'regular', qty: 1 }]);
  ok('order starts as PENDING', row(a)?.['Payment status'] === 'PENDING', row(a));
  const w = await captured(a);
  ok('payment webhook accepted', w.status === 200 && w.json.ok, w.json);
  ok('order reaches Petpooja', await until(() => row(a)?.['POS status'] === 'SENT'), row(a));
  const info = sentFor(a.ref)[0]?.orderinfo.OrderInfo;
  ok('one Save Order with our reference and the paid total', sentFor(a.ref).length === 1 && Number(info.Order.details.total) * 100 === a.amount, info?.Order.details);
  ok('items carry Petpooja ids and quantities', JSON.stringify(info?.OrderItem.details.map((i) => [i.id, i.quantity, i.price])) === JSON.stringify([['1001', '2', '90'], ['2001', '1', '115'], ['1002', '1', '170']]), info?.OrderItem.details);
  ok('pickup, online payment, Razorpay id in the note', info?.Order.details.order_type === 'P' && info?.Order.details.payment_type === 'ONLINE' && info.Order.details.description.includes(a.payId));
  ok('Sheet shows PAID, Paid and the Petpooja order id', row(a)['Payment status'] === 'PAID' && orderRow(a).Status === 'Paid' && !!row(a)['Petpooja order id'], row(a));

  console.log('\n--- duplicates ---');
  const b = await newOrder();
  const bSig = createHmac('sha256', KEY_SECRET).update(`${b.rzpId}|${b.payId}`).digest('hex');
  const old = { payment: { entity: { id: b.payId, order_id: b.rzpId } } };
  await Promise.all([
    captured(b), captured(b), captured(b), webhook('order.paid', old), webhook('order.paid', old),
    webhook('payment.captured', old, { url: '/api/razorpay/webhook' }),
    call(P.on, '/api/checkout/verify', { razorpay_order_id: b.rzpId, razorpay_payment_id: b.payId, razorpay_signature: bSig, ref: b.ref }),
  ]);
  await until(() => row(b)?.['POS status'] === 'SENT'); await captured(b); await retry(); await sleep(500);
  ok('five webhooks, the old webhook, browser verify and a retry make one POS order', sentFor(b.ref).length === 1, sentFor(b.ref).length);

  console.log('\n--- status callbacks ---');
  const cbUrl = new URL(info.Order.details.callback_url).pathname;
  const cb = (data, url = cbUrl) => call(P.on, url, { restID: 'REST-FAKE', orderID: a.ref, status: '1', cancel_reason: '', minimum_prep_time: 20, minimum_delivery_time: '', rider_name: '', rider_phone_number: '', is_modified: 'No', ...data });
  ok('wrong secret address is refused', (await cb({}, cbUrl.replace(/.$/, (c) => (c === '0' ? '1' : '0')))).status === 401);
  ok('another order cannot use this address', (await cb({ orderID: b.ref })).status === 401);
  ok('wrong restaurant is refused', (await cb({ restID: 'SOMEONE-ELSE' })).status === 401);
  ok('accepted -> Preparing with the kitchen time', (await cb({})).json.success === '1' && orderRow(a).Progress === 'Preparing' && orderRow(a)['ETA (min)'] === 20, orderRow(a));
  await cb({ status: '5' });
  ok('food ready -> Ready for pickup', orderRow(a).Progress === 'Ready for pickup', orderRow(a));
  await cb({ status: '1' });
  ok('a late "accepted" does not move it back', orderRow(a).Progress === 'Ready for pickup');
  await cb({ status: '10' });
  ok('delivered', orderRow(a).Progress === 'Delivered');
  const bUrl = new URL(sentFor(b.ref)[0].orderinfo.OrderInfo.Order.details.callback_url).pathname;
  await cb({ orderID: b.ref, status: '-1', cancel_reason: 'Item over' }, bUrl);
  ok('rejected -> Cancelled with reason and a refund warning', orderRow(b).Progress === 'Cancelled' && /Item over/.test(orderRow(b)['Message to customer']) && mails(/REFUND NEEDED/) === 1, orderRow(b));
  payments.get(b.payId).amount_refunded = b.amount;
  await webhook('refund.processed', { refund: { entity: { id: 'rfnd_1', payment_id: b.payId } } });
  ok('refund -> REFUNDED', row(b)['Payment status'] === 'REFUNDED', row(b));

  console.log('\n--- payments that must not reach the POS ---');
  const c = await newOrder();
  await webhook('payment.failed', { payment: { entity: { id: c.payId, order_id: c.rzpId, error_description: 'Card declined' } } });
  await sleep(400);
  ok('failed payment -> FAILED, nothing sent', row(c)['Payment status'] === 'FAILED' && sentFor(c.ref).length === 0, row(c));
  await captured(c);
  ok('a later successful attempt sends it once', await until(() => row(c)['POS status'] === 'SENT') && sentFor(c.ref).length === 1);
  const d = await newOrder();
  payments.get(d.payId).amount = 100;
  await captured(d); await retry(); await sleep(500);
  ok('wrong amount: not marked paid, nothing sent, warning', row(d)['Payment status'] === 'PENDING' && sentFor(d.ref).length === 0 && mails(/does not match/) === 1, row(d));
  const e = await newOrder();
  ok('forged signature is refused', (await webhook('payment.captured', { payment: { entity: { id: e.payId, order_id: e.rzpId } } }, { secret: 'wrong' })).status === 400);
  payments.get(e.payId).status = 'authorized';
  await captured(e); await sleep(300);
  ok('a message saying "captured" is not enough if Razorpay disagrees', row(e)['Payment status'] === 'PENDING' && sentFor(e.ref).length === 0);
  payments.delete(e.payId);
  ok('if Razorpay cannot be asked, ask for redelivery', (await captured(e)).status === 503);

  console.log('\n--- outages ---');
  const f = await newOrder();
  sheetDown = true;
  ok('Sheet down: webhook asks Razorpay to try again', (await captured(f)).status === 503);
  sheetDown = false;
  await captured(f);
  ok('and the next delivery goes through', await until(() => row(f)['POS status'] === 'SENT'));
  await stopPos();
  const g = await newOrder();
  await captured(g);
  ok('Petpooja down: kept for retry', await until(() => row(g)['POS status'] === 'RETRY'), row(g));
  ok('retry address needs its secret', (await retry('guess')).status === 401);
  await startPos();
  await retry();
  ok('not resent before the waiting time', sentFor(g.ref).length === 0);
  makeDue(g); await retry();
  ok('retry sends it once Petpooja is back', row(g)['POS status'] === 'SENT' && sentFor(g.ref).length === 1, row(g));
  mode = '429';
  const h = await newOrder(); await captured(h);
  ok('"slow down" answer: retried later', await until(() => row(h)['POS status'] === 'RETRY'), row(h));
  mode = 'ok'; makeDue(h); await retry();
  ok('and then accepted', row(h)['POS status'] === 'SENT');

  console.log('\n--- refusals and unknown results ---');
  mode = 'refuse';
  const i = await newOrder(); await captured(i);
  ok('refused by Petpooja: FAILED with the reason, staff warned', await until(() => row(i)['POS status'] === 'FAILED') && /SO_106/.test(row(i)['Last problem']) && mails(new RegExp(`${i.ref} did NOT`)) === 1, row(i));
  mode = 'slow';
  const j = await newOrder(); await captured(j);
  ok('no answer in time: CHECK POS', await until(() => row(j)['POS status'] === 'CHECK POS'), row(j));
  mode = '500';
  const k = await newOrder(); await captured(k);
  ok('server error: CHECK POS', await until(() => row(k)['POS status'] === 'CHECK POS'), row(k));
  mode = 'ok';
  await captured(j); await retry(); await retry(); await sleep(500);
  ok('refused and unknown orders are never resent on their own', [i, j, k].every((o) => sentFor(o.ref).length === 1));
  const l = await newOrder([{ id: 'chaas', mode: 'regular', qty: 1 }]); await captured(l);
  ok('unmapped dish: nothing sent, staff warned', await until(() => row(l)['POS status'] === 'FAILED') && /Not mapped/.test(row(l)['Last problem']) && sentFor(l.ref).length === 0, row(l));

  console.log('\n--- many at once ---');
  const many = [];
  for (let x = 0; x < 20; x++) many.push(await newOrder());
  const before = received.length;
  await Promise.all(many.flatMap((o) => [captured(o), captured(o)]));
  await until(() => many.every((o) => row(o)['POS status'] === 'SENT'), 20000);
  ok('20 orders paid together: all sent, none twice', received.length - before === 20 && many.every((o) => sentFor(o.ref).length === 1 && row(o)['POS status'] === 'SENT'), { sent: received.length - before });

  const all = logs.join('');
  ok('keys never appear in the server log', !/fake-app-secret|fake-token|callback-fake/.test(all));
} catch (e) {
  fail++; console.log('STOPPED:', e.stack || e.message);
  console.log(logs.join('').slice(-3000));
} finally {
  servers.forEach((s) => s.kill());
  for (const s of [rzp, sheetServer, posServer]) { s.closeAllConnections?.(); s.close(); }
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
