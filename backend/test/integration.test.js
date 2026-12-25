const test = require('node:test');
const assert = require('node:assert/strict');

// Always run in an isolated process. dotenv must never select a developer's credentials.
Object.assign(process.env, {
  NODE_ENV: 'test', DB_DRIVER: 'sqlite', SQLITE_PATH: ':memory:', DB_HOST: '',
  RELAYER_PRIVATE_KEY: '', GEMINI_API_KEY: '', SMTP_PASS: '', EMAIL_RELAY_SECRET: '',
  XENDIT_SECRET_KEY: '', XENDIT_WEBHOOK_TOKEN: 'local-test-only', RESEND_API_KEY: '',
  JWT_SECRET: 'ephemeral-test-only'
});
const db = require('../database');
const app = require('../server');
const ledger = require('../services/paymentLedger');
const relay = require('../services/blockchainRelayer');
const wallet = '0x' + '1'.repeat(40);
let server, base;
test.before(async () => {
  await db.ready;
  assert.equal(db.getActiveDriver(), 'sqlite');
  await db.query("INSERT INTO CAMPAIGN (Campaign_ID, Campaign_Title, Target_Amount, Target_Amount_Php) VALUES (41, 'Rain', 1, 170000)");
  await db.query("INSERT INTO DONOR (Donor_ID, Username, Password, Wallet_Address) VALUES (42, 'fixture', 'unused', ?)", [wallet]);
  server = app.listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => server?.close());
const post = (path, body, headers = {}) => fetch(base + path, {
  method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body)
});

async function intent(code) {
  const [ins] = await db.query(
    `INSERT INTO PAYMENT_INTENT
      (Tracking_Code, Mode, Campaign_ID, Donor_ID, Amount_Php, Amount_Eth, Status, Gateway_Session_ID)
     VALUES (?, 'GATEWAY', 41, 42, 170, 0.001, 'PENDING_PAYMENT', ?)`, [code, code]);
  const [[row]] = await db.query('SELECT * FROM PAYMENT_INTENT WHERE Intent_ID = ?', [ins.insertId]);
  return row;
}

test('startup, database, campaign, stats and barangay services', async () => {
  for (const path of ['health', 'campaigns', 'public-stats', 'geo/barangays?city=Maasin']) {
    const r = await fetch(base + '/api/' + path);
    assert.equal(r.status, 200, path);
    await r.json();
  }
  await db.query('SELECT Tx_Hash FROM MANUAL_DONATION LIMIT 1');
});

test('direct donation intent creation and status lookup', async () => {
  const r = await post('/api/donations/intent', { campaign_id: 41, amount_php: 170, payment_method: 'GCash' });
  const body = await r.json();
  assert.equal(r.status, 200, body.error);
  assert.equal(body.status, 'PENDING_PROOF');
  const lookup = await fetch(base + '/api/payments/intent/' + body.intentId);
  const payment = await lookup.json();
  assert.equal(payment.Amount_Php, 170);
  assert.equal(payment.Status, 'PENDING_PROOF');
});

test('campaign identity and receipt outcomes', () => {
  const camp = { isActive: true, orgAddress: wallet, title: 'Rain' };
  assert.equal(relay.matchesCampaign(camp, wallet, 'Rain'), true);
  assert.equal(relay.matchesCampaign(camp, wallet, 'Flood'), false);
  assert.equal(relay.matchesCampaign(camp, '0x' + '2'.repeat(40), 'Rain'), false);
  assert.equal(relay.matchesCampaign({ ...camp, isActive: false }, wallet, 'Rain'), false);
  assert.equal(relay.receiptStatus(null).onChain, false);
  assert.equal(relay.receiptStatus({ status: 0 }).relayState, 'failed');
  assert.equal(relay.receiptStatus({ status: 1, blockNumber: 8 }).onChain, true);
});

test('duplicate and concurrent webhook deliveries credit one donation', async () => {
  const row = await intent('test-retry');
  const send = () => post('/api/webhooks/xendit', { id: row.Gateway_Session_ID, status: 'PAID' },
    { 'x-callback-token': 'local-test-only' });
  const deliveries = await Promise.all([send(), send()]);
  assert.ok(deliveries.some(r => r.status === 200));
  const response = await send();
  const payment = await response.json();
  assert.equal(payment.alreadyCompleted, true);
  assert.equal(payment.relayState, 'local');
  assert.match(payment.txHash, /^LOCAL-[0-9a-f]{64}$/);
  const [[count]] = await db.query('SELECT COUNT(*) AS n FROM DONATION_TRANSACTION WHERE Tx_Hash = ?', [payment.txHash]);
  assert.equal(count.n, 1);
  for (const id of ['42', 'id_42', wallet]) {
    const r = await fetch(base + '/api/donors/' + id + '/transactions');
    const rows = await r.json();
    assert.equal(rows[0].txHash, payment.txHash, id);
  }
});

test('interrupted settlement resumes from a checkpoint without resubmitting', async () => {
  const row = await intent('test-resume');
  await db.query("UPDATE PAYMENT_INTENT SET Status = 'SETTLING' WHERE Intent_ID = ?", [row.Intent_ID]);
  const pending = await ledger.settle(row);
  assert.equal(pending.settled, false);
  assert.equal(pending.alreadyCompleted, false);
  await ledger.saveAudit({ txHash: 'LOCAL-fixture', relayState: 'local' }, 41, row.Intent_ID);
  const r = await fetch(base + '/api/payments/intent/' + row.Intent_ID);
  const result = await r.json();
  assert.equal(result.Status, 'COMPLETED');
  assert.equal(result.Tx_Hash, 'LOCAL-fixture');
});

test('canceled payments are never reported as complete', async () => {
  const row = await intent('test-cancel');
  await db.query("UPDATE PAYMENT_INTENT SET Status = 'CANCELLED' WHERE Intent_ID = ?", [row.Intent_ID]);
  assert.equal((await ledger.settle(row)).settled, false);
});
