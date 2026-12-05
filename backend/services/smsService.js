/**
 * BBDRTS Real Cellular SMS Dispatch Service (Multi-Provider)
 * Cloud No-App Providers (Free Trial / Prepaid):
 *   1. MoceanAPI (https://moceanapi.com)   -> MOCEAN_API_TOKEN (or MOCEAN_API_KEY + MOCEAN_API_SECRET)
 *   2. SMS.to    (https://sms.to)          -> SMSTO_API_KEY
 *   3. Semaphore (https://semaphore.co)    -> SEMAPHORE_API_KEY
 *   4. PhilSMS   (https://app.philsms.com) -> PHILSMS_API_TOKEN
 * Android SIM Gateway (Optional):
 *   5. TextBee   (https://textbee.dev)     -> TEXTBEE_API_KEY (+ optional TEXTBEE_DEVICE_ID)
 */

function normalizePhilippineMobile(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  let local = '';

  if (digits.length === 11 && digits.startsWith('09')) {
    local = digits;
  } else if (digits.length === 12 && digits.startsWith('639')) {
    local = '0' + digits.slice(2);
  } else if (digits.length === 10 && digits.startsWith('9')) {
    local = '0' + digits;
  } else {
    return null;
  }

  return {
    local, // e.g. 09929824615
    e164: '+63' + local.slice(1), // e.g. +639929824615
    intlDigits: '63' + local.slice(1), // e.g. 639929824615
    display: `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}` // e.g. 0992 982 4615
  };
}

function getConfiguredSmsProvider() {
  if (
    (process.env.MOCEAN_API_TOKEN && process.env.MOCEAN_API_TOKEN.trim()) ||
    (process.env.MOCEAN_API_KEY && process.env.MOCEAN_API_KEY.trim() && process.env.MOCEAN_API_SECRET && process.env.MOCEAN_API_SECRET.trim())
  ) {
    return 'mocean';
  }
  if (process.env.SMSTO_API_KEY && process.env.SMSTO_API_KEY.trim()) {
    return 'smsto';
  }
  if (process.env.TEXTBEE_API_KEY && process.env.TEXTBEE_API_KEY.trim()) {
    return 'textbee';
  }
  if (process.env.SEMAPHORE_API_KEY && process.env.SEMAPHORE_API_KEY.trim()) {
    return 'semaphore';
  }
  if (process.env.PHILSMS_API_TOKEN && process.env.PHILSMS_API_TOKEN.trim()) {
    return 'philsms';
  }
  return null;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      data = null;
    }
    return { res, data };
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaMocean({ normalized, message }) {
  const token = (process.env.MOCEAN_API_TOKEN || '').trim();
  const apiKey = (process.env.MOCEAN_API_KEY || '').trim();
  const apiSecret = (process.env.MOCEAN_API_SECRET || '').trim();
  const sender = (process.env.MOCEAN_FROM || 'BBDRTS').trim().slice(0, 11);

  const params = new URLSearchParams({
    'mocean-from': sender,
    'mocean-to': normalized.intlDigits, // 639XXXXXXXXX (no +)
    'mocean-text': message,
    'mocean-resp-format': 'json'
  });

  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded',
    Accept: 'application/json'
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    params.set('mocean-api-key', apiKey);
    params.set('mocean-api-secret', apiSecret);
  }

  const { res, data } = await fetchJsonWithTimeout(
    'https://rest.moceanapi.com/rest/2/sms',
    {
      method: 'POST',
      headers,
      body: params.toString()
    },
    15000
  );

  const firstMsg = Array.isArray(data?.messages) ? data.messages[0] : null;
  const msgStatus = firstMsg?.status !== undefined ? Number(firstMsg.status) : (data?.status !== undefined ? Number(data.status) : -1);

  if (res.ok && msgStatus === 0) {
    const batchId = firstMsg?.msgid || null;
    console.log(`✅ [MOCEAN SMS SENT] Dispatched OTP SMS to ${normalized.intlDigits}${batchId ? ` (msgid: ${batchId})` : ''}`);
    return {
      ok: true,
      provider: 'MoceanAPI Cloud SMS',
      batchId,
      normalized
    };
  }

  const upstreamMsg =
    firstMsg?.err_msg ||
    data?.err_msg ||
    data?.message ||
    `MoceanAPI returned HTTP ${res.status} (status ${msgStatus})`;
  console.warn(`⚠️ [MOCEAN SMS FAILED] ${upstreamMsg}`);
  return {
    ok: false,
    provider: 'MoceanAPI Cloud SMS',
    error: `MoceanAPI could not deliver the SMS (${upstreamMsg}). Check your API token and remaining trial/credit balance.`
  };
}

async function sendViaSmsTo({ normalized, message }) {
  const apiKey = process.env.SMSTO_API_KEY.trim();
  const senderId = (process.env.SMSTO_SENDER_ID || 'BBDRTS').trim().slice(0, 11);

  const { res, data } = await fetchJsonWithTimeout(
    'https://api.sms.to/sms/send',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        to: normalized.e164, // +639XXXXXXXXX
        message,
        sender_id: senderId
      })
    },
    15000
  );

  if (res.ok && data?.success !== false) {
    const batchId = data?.data?.message_id || data?.message_id || null;
    console.log(`✅ [SMS.TO SENT] Dispatched OTP SMS to ${normalized.e164}${batchId ? ` (id: ${batchId})` : ''}`);
    return {
      ok: true,
      provider: 'SMS.to Cloud Gateway',
      batchId,
      normalized
    };
  }

  const upstreamMsg = data?.message || data?.error || `SMS.to returned HTTP ${res.status}`;
  console.warn(`⚠️ [SMS.TO FAILED] (${res.status}) ${upstreamMsg}`);
  return {
    ok: false,
    provider: 'SMS.to Cloud Gateway',
    error: `SMS.to could not deliver the SMS (${upstreamMsg}). Check your SMSTO_API_KEY and remaining balance.`
  };
}

async function sendViaTextBee({ normalized, message }) {
  const apiKey = process.env.TEXTBEE_API_KEY.trim();
  const deviceId = (process.env.TEXTBEE_DEVICE_ID || '').trim();
  const simSlotRaw = process.env.TEXTBEE_SIM_SLOT;
  const simSlotIndex =
    simSlotRaw !== undefined && simSlotRaw !== '' && !Number.isNaN(Number(simSlotRaw))
      ? Number(simSlotRaw)
      : undefined;

  const basePayload = {
    recipients: [normalized.e164],
    message
  };
  if (deviceId) basePayload.deviceId = deviceId;
  if (simSlotIndex !== undefined && simSlotIndex >= 0 && simSlotIndex <= 7) {
    basePayload.simSlotIndex = simSlotIndex;
  }

  const headers = {
    'x-api-key': apiKey,
    'Content-Type': 'application/json'
  };

  let { res, data } = await fetchJsonWithTimeout(
    'https://api.textbee.dev/api/v1/gateway/send-sms',
    {
      method: 'POST',
      headers,
      body: JSON.stringify(basePayload)
    },
    15000
  );

  if (res.status === 404 && deviceId) {
    const devicePayload = {
      recipients: [normalized.e164],
      message
    };
    if (simSlotIndex !== undefined && simSlotIndex >= 0 && simSlotIndex <= 7) {
      devicePayload.simSlotIndex = simSlotIndex;
    }
    ({ res, data } = await fetchJsonWithTimeout(
      `https://api.textbee.dev/api/v1/gateway/devices/${encodeURIComponent(deviceId)}/send-sms`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify(devicePayload)
      },
      15000
    ));
  }

  if (res.ok && data?.data?.success !== false && data?.success !== false) {
    const batchId = data?.data?.smsBatchId || data?.smsBatchId || data?.data?._id || null;
    console.log(`✅ [TEXTBEE SMS SENT] Dispatched OTP SMS to ${normalized.e164}${batchId ? ` (batch: ${batchId})` : ''}`);
    return {
      ok: true,
      provider: 'TextBee Android SIM Gateway',
      batchId,
      normalized
    };
  }

  const upstreamMsg =
    data?.message ||
    data?.error ||
    data?.data?.message ||
    `TextBee gateway returned HTTP ${res.status}`;
  console.warn(`⚠️ [TEXTBEE SMS FAILED] (${res.status}) ${upstreamMsg}`);
  return {
    ok: false,
    provider: 'TextBee Android SIM Gateway',
    error: `TextBee could not deliver the SMS (${upstreamMsg}). Make sure your Android gateway phone is online with TextBee enabled and has SMS load/promo.`
  };
}

async function sendViaSemaphore({ normalized, message }) {
  const apiKey = process.env.SEMAPHORE_API_KEY.trim();
  const payload = {
    apikey: apiKey,
    number: normalized.local,
    message
  };
  if (process.env.SEMAPHORE_SENDER_NAME && process.env.SEMAPHORE_SENDER_NAME.trim()) {
    payload.sendername = process.env.SEMAPHORE_SENDER_NAME.trim();
  }

  const { res, data } = await fetchJsonWithTimeout(
    'https://api.semaphore.co/api/v4/messages',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    },
    15000
  );

  if (res.ok) {
    console.log(`✅ [SEMAPHORE SMS SENT] Dispatched OTP SMS to ${normalized.local}`);
    return {
      ok: true,
      provider: 'Semaphore PH Gateway',
      batchId: Array.isArray(data) ? data[0]?.message_id : data?.message_id || null,
      normalized
    };
  }

  const upstreamMsg = data?.message || data?.error || `HTTP ${res.status}`;
  return {
    ok: false,
    provider: 'Semaphore PH Gateway',
    error: `Semaphore SMS failed (${upstreamMsg}). Check your API key and credit balance.`
  };
}

async function sendViaPhilSms({ normalized, message }) {
  const token = process.env.PHILSMS_API_TOKEN.trim();
  const payload = {
    recipient: normalized.intlDigits, // 639XXXXXXXXX
    sender_id: (process.env.PHILSMS_SENDER_ID || 'PhilSMS').trim(),
    type: 'plain',
    message
  };

  const { res, data } = await fetchJsonWithTimeout(
    'https://app.philsms.com/api/v3/sms/send',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    },
    15000
  );

  if (res.ok && data?.status !== 'error') {
    console.log(`✅ [PHILSMS SENT] Dispatched OTP SMS to ${normalized.e164}`);
    return {
      ok: true,
      provider: 'PhilSMS Gateway',
      batchId: data?.data?.uid || null,
      normalized
    };
  }

  const upstreamMsg = data?.message || `HTTP ${res.status}`;
  return {
    ok: false,
    provider: 'PhilSMS Gateway',
    error: `PhilSMS failed (${upstreamMsg}). Check your API token and credit balance.`
  };
}

async function sendRealSms({ to, message }) {
  const normalized = normalizePhilippineMobile(to);
  if (!normalized) {
    return {
      ok: false,
      error: 'Please enter a valid 11-digit Philippine mobile number (e.g. 0992 982 4615).'
    };
  }

  const provider = getConfiguredSmsProvider();
  if (!provider) {
    return {
      ok: false,
      notConfigured: true,
      error:
        'Real SMS gateway is not configured yet. Add MOCEAN_API_TOKEN or SMSTO_API_KEY (or SEMAPHORE_API_KEY / PHILSMS_API_TOKEN) in Render Environment variables or backend/.env and restart.'
    };
  }

  try {
    if (provider === 'mocean') {
      return await sendViaMocean({ normalized, message });
    }
    if (provider === 'smsto') {
      return await sendViaSmsTo({ normalized, message });
    }
    if (provider === 'textbee') {
      return await sendViaTextBee({ normalized, message });
    }
    if (provider === 'semaphore') {
      return await sendViaSemaphore({ normalized, message });
    }
    if (provider === 'philsms') {
      return await sendViaPhilSms({ normalized, message });
    }
  } catch (err) {
    const isTimeout = err?.name === 'AbortError';
    return {
      ok: false,
      error: isTimeout
        ? 'SMS gateway timed out after 15 seconds. Please try again.'
        : `SMS gateway request failed: ${err.message}`
    };
  }

  return { ok: false, error: 'Unsupported SMS gateway provider.' };
}

module.exports = {
  normalizePhilippineMobile,
  getConfiguredSmsProvider,
  sendRealSms
};
