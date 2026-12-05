/**
 * BBDRTS Real Cellular SMS Dispatch Service
 * Primary: TextBee (https://textbee.dev) — Free Android SIM Gateway (uses your own PH SIM)
 * Optional Cloud Fallbacks: Semaphore PH (semaphore.co), PhilSMS (philsms.com)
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
    display: `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}` // e.g. 0992 982 4615
  };
}

function getConfiguredSmsProvider() {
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

  // Primary modern TextBee v1 endpoint (supports explicit deviceId or auto-selects active device)
  let { res, data } = await fetchJsonWithTimeout(
    'https://api.textbee.dev/api/v1/gateway/send-sms',
    {
      method: 'POST',
      headers,
      body: JSON.stringify(basePayload)
    },
    15000
  );

  // Fallback to device-scoped TextBee v1 endpoint if explicit deviceId is set and primary returned 404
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

  if (res.ok && (data?.data?.success !== false && data?.success !== false)) {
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
    recipient: normalized.e164.replace(/^\+/, ''), // 639XXXXXXXXX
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
        'Real SMS gateway is not configured on the backend yet. Add TEXTBEE_API_KEY (and optional TEXTBEE_DEVICE_ID) in backend/.env, restart the backend, and keep the TextBee Android app online.'
    };
  }

  try {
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
        ? 'SMS gateway timed out after 15 seconds. Make sure your Android gateway phone has internet access.'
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
