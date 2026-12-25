export function explorerLink(reference) {
  return /^0x[a-f0-9]{64}$/i.test(reference || '')
    ? `https://sepolia.etherscan.io/tx/${reference}`
    : undefined;
}

export function auditLabel(reference, state) {
  if (state === 'local' || reference?.startsWith('LOCAL-')) return 'Local audit record';
  if (state === 'confirmed') return 'Confirmed on Sepolia';
  if (state === 'submitted') return 'Awaiting Sepolia confirmation';
  if (state === 'failed') return 'Sepolia transaction failed';
  return 'Payment recorded';
}
