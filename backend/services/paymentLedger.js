const db = require('../database');
const relayer = require('./blockchainRelayer');

// Keep a durable checkpoint between the external broadcast and ledger writes.
// A retry with a checkpoint never submits a second transaction.
async function saveAudit(result, campaignId, intentId = null) {
  await db.query(
    `INSERT INTO RELAY_AUDIT (Reference_ID, Campaign_ID, Intent_ID, Relay_State, Block_Number)
     VALUES (?, ?, ?, ?, ?)`,
    [result.txHash, campaignId, intentId, result.relayState, result.blockNumber ?? null]
  );
  return result;
}

async function recordDonation(input, intentId = null) {
  const [rows] = await db.query(
    `SELECT c.Campaign_Title, o.Wallet_Address FROM CAMPAIGN c
     LEFT JOIN ORGANIZATION o ON o.Org_ID = c.Org_ID WHERE c.Campaign_ID = ?`,
    [input.campaignId]
  );
  if (!rows.length) throw new Error('Campaign not found.');
  const result = await relayer.relayDonation({
    ...input,
    campaignTitle: rows[0].Campaign_Title,
    organizationWallet: rows[0].Wallet_Address
  });
  return saveAudit(result, input.campaignId, intentId);
}

async function refreshSubmitted() {
  const [rows] = await db.query(
    "SELECT Reference_ID FROM RELAY_AUDIT WHERE Relay_State = 'submitted' ORDER BY Checked_At, Reference_ID LIMIT 10"
  );
  for (const { Reference_ID: hash } of rows) {
    const result = await relayer.checkReceipt(hash);
    await db.query(
      `UPDATE RELAY_AUDIT SET Relay_State = ?, Block_Number = ?, Checked_At = CURRENT_TIMESTAMP
       WHERE Reference_ID = ? AND Relay_State = 'submitted'`,
      [result.relayState, result.blockNumber, hash]
    );
  }
}

function status(row, audit) {
  const completed = row.Status === 'COMPLETED' && !!row.Tx_Hash;
  return {
    settled: completed, alreadyCompleted: completed, status: row.Status,
    intentId: row.Intent_ID, trackingCode: row.Tracking_Code, txHash: row.Tx_Hash || null,
    relayState: audit?.Relay_State || null
  };
}

async function settle(row, externalRef) {
  if (!row || row.Mode !== 'GATEWAY') throw new Error('Invalid gateway intent.');
  const id = row.Intent_ID;
  const [claim] = await db.query(
    `UPDATE PAYMENT_INTENT SET Status = 'SETTLING'
     WHERE Intent_ID = ? AND Mode = 'GATEWAY' AND Status = 'PENDING_PAYMENT'`, [id]
  );
  let audit;
  if (claim.affectedRows) {
    const result = await recordDonation({
      campaignId: row.Campaign_ID,
      amountPhp: Number(row.Amount_Php),
      amountEth: Number(row.Amount_Eth),
      paymentMethod: row.Payment_Method,
      referenceNumber: externalRef || row.Gateway_Session_ID || row.Tracking_Code,
      donorId: row.Donor_ID,
    }, id);
    audit = { Reference_ID: result.txHash, Relay_State: result.relayState };
  } else {
    const [[fresh]] = await db.query('SELECT * FROM PAYMENT_INTENT WHERE Intent_ID = ?', [id]);
    if (!fresh) throw new Error('Unknown intent.');
    const [[checkpoint]] = await db.query('SELECT * FROM RELAY_AUDIT WHERE Intent_ID = ?', [id]);
    // An interrupted broadcast without a checkpoint requires manual reconciliation.
    // Never guess success or resubmit when the first transaction may still land.
    if (fresh.Status !== 'SETTLING' || !checkpoint) return status(fresh, checkpoint);
    row = fresh;
    audit = checkpoint;
  }

  const hash = audit.Reference_ID;
  try {
    await db.query(
      `INSERT INTO DONATION_TRANSACTION
        (Donor_ID, Org_ID, Campaign_ID, Tx_Hash, Amount, Is_Anonymous, Wallet_Address, Payment_Method)
       VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`,
      [row.Donor_ID, row.Org_ID, row.Campaign_ID, hash, row.Amount_Eth, row.Is_Anonymous, row.Payment_Method]
    );
  } catch (err) {
    if (!['ER_DUP_ENTRY', 'SQLITE_CONSTRAINT'].includes(err.code)) throw err;
    const [[existing]] = await db.query(
      'SELECT Transaction_ID FROM DONATION_TRANSACTION WHERE Tx_Hash = ? AND Campaign_ID = ? AND Amount = ?',
      [hash, row.Campaign_ID, row.Amount_Eth]
    );
    if (!existing) throw err;
  }
  const [done] = await db.query(
    `UPDATE PAYMENT_INTENT SET Status = 'COMPLETED', Tx_Hash = ?, Completed_At = CURRENT_TIMESTAMP
     WHERE Intent_ID = ? AND Status = 'SETTLING'`, [hash, id]
  );
  if (!done.affectedRows) {
    const [[fresh]] = await db.query('SELECT * FROM PAYMENT_INTENT WHERE Intent_ID = ?', [id]);
    return status(fresh, audit);
  }
  return { ...status({ ...row, Status: 'COMPLETED', Tx_Hash: hash }, audit), alreadyCompleted: false };
}

module.exports = { recordDonation, saveAudit, settle, refreshSubmitted };
