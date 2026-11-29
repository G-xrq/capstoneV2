/**
 * Canonical Beneficiary Impact & Partial-Funding Pro-Rata Calculator.
 *
 * Ensures transparency when a relief campaign closes below its funding goal
 * (e.g., ₱1M raised against a ₱5M / 1,000-family target) by distinguishing
 * verified disbursed beneficiaries, pro-rated funded capacity, and original target scope.
 */

const UNIT_PATTERN = /~?(\d[\d,]*)\s*(?:displaced\s+|affected\s+|underserved\s+|local\s+|vulnerable\s+|critical\s+|evacuated\s+|stranded\s+)?(families|family|households|household|individuals|people|persons|patients|children|residents|beneficiaries|students|evacuees)/i;

function normalizeUnit(unit, count) {
  const u = String(unit || 'beneficiaries').toLowerCase();
  const singular = count === 1;
  if (u === 'family' || u === 'families') return singular ? 'family' : 'families';
  if (u === 'household' || u === 'households') return singular ? 'household' : 'households';
  if (u === 'individual' || u === 'individuals') return singular ? 'individual' : 'individuals';
  if (u === 'person' || u === 'persons' || u === 'people') return singular ? 'person' : 'people';
  if (u === 'patient' || u === 'patients') return singular ? 'patient' : 'patients';
  if (u === 'child' || u === 'children') return singular ? 'child' : 'children';
  if (u === 'resident' || u === 'residents') return singular ? 'resident' : 'residents';
  if (u === 'student' || u === 'students') return singular ? 'student' : 'students';
  if (u === 'evacuee' || u === 'evacuees') return singular ? 'evacuee' : 'evacuees';
  return singular ? 'beneficiary' : 'beneficiaries';
}

export function parsePlannedBeneficiaries(rawText) {
  const s = String(rawText || '').trim();
  if (!s) return { plannedCount: 0, unitLabel: 'families' };

  const unitMatch = s.match(UNIT_PATTERN);
  if (unitMatch) {
    const count = parseInt(unitMatch[1].replace(/,/g, ''), 10) || 0;
    if (count > 0 && count < 10000000) {
      return { plannedCount: count, unitLabel: normalizeUnit(unitMatch[2], count) };
    }
  }

  const pureNum = s.match(/^~?(\d[\d,]*)$/);
  if (pureNum) {
    const count = parseInt(pureNum[1].replace(/,/g, ''), 10) || 0;
    if (count > 0 && count < 10000000) {
      return { plannedCount: count, unitLabel: normalizeUnit('beneficiaries', count) };
    }
  }

  return { plannedCount: 0, unitLabel: 'families' };
}

export function computeBeneficiaryImpact({
  rawText = '',
  currentPhp = 0,
  targetPhp = 0,
  verifiedReached = 0,
  isClosed = false
}) {
  const cleanRaw = String(rawText || '').trim();
  const raised = Math.max(0, Number(currentPhp) || 0);
  const target = Math.max(0, Number(targetPhp) || 0);
  const verified = Math.max(0, parseInt(verifiedReached, 10) || 0);

  const { plannedCount, unitLabel } = parsePlannedBeneficiaries(cleanRaw);
  const fundingRatio = target > 0 ? raised / target : 0;
  const pctFunded = target > 0 ? Math.round(fundingRatio * 100) : 0;
  const isUnderfundedClosed = Boolean(isClosed && target > 0 && fundingRatio < 0.995);
  const scaledCount = plannedCount > 0 && target > 0
    ? (raised <= 0 ? 0 : Math.max(1, Math.round(plannedCount * fundingRatio)))
    : 0;

  const fmtPhp = (v) => `₱${Math.round(v).toLocaleString('en-US')}`;
  const fmtNum = (v) => Number(v).toLocaleString('en-US');

  // 1. Actual verified disbursement data always takes precedence
  if (verified > 0) {
    const verifiedUnit = normalizeUnit(unitLabel, verified);
    return {
      mode: 'verified',
      label: 'Verified impact',
      headline: `${fmtNum(verified)} ${verifiedUnit} reached`,
      subtext: plannedCount > 0
        ? `Verified via disbursement proof (of ${fmtNum(plannedCount)} ${normalizeUnit(unitLabel, plannedCount)} planned)`
        : 'Verified via on-chain disbursement proof',
      compactLabel: `${fmtNum(verified)} ${verifiedUnit} reached (verified)`,
      plannedCount,
      scaledCount,
      verifiedReached: verified,
      pctFunded,
      unitLabel: verifiedUnit,
      isUnderfundedClosed
    };
  }

  // 2. Closed / past due date & underfunded: show pro-rated funded capacity honestly
  if (isUnderfundedClosed) {
    if (plannedCount > 0) {
      const fundedUnit = normalizeUnit(unitLabel, scaledCount);
      const plannedUnit = normalizeUnit(unitLabel, plannedCount);
      const headline = raised <= 0
        ? `0 ${fundedUnit} funded`
        : `~${fmtNum(scaledCount)} ${fundedUnit} funded`;
      return {
        mode: 'adjusted',
        label: 'Adjusted impact',
        headline,
        subtext: `Pro-rated from ${fmtNum(plannedCount)} ${plannedUnit} target (${pctFunded}% of ${fmtPhp(target)} goal raised)`,
        compactLabel: `${headline} (of ${fmtNum(plannedCount)} target)`,
        plannedCount,
        scaledCount,
        verifiedReached: 0,
        pctFunded,
        unitLabel: fundedUnit,
        isUnderfundedClosed: true
      };
    }

    return {
      mode: 'adjusted',
      label: 'Adjusted impact',
      headline: cleanRaw || 'Displaced Families in Impact Zone',
      subtext: `Closed at ${pctFunded}% of ${fmtPhp(target)} goal — scope scales to ${fmtPhp(raised)} raised`,
      compactLabel: `${cleanRaw || 'Affected Families'} (${pctFunded}% funded)`,
      plannedCount: 0,
      scaledCount: 0,
      verifiedReached: 0,
      pctFunded,
      unitLabel,
      isUnderfundedClosed: true
    };
  }

  // 3. Active & partially funded: show original target plus live funded capacity
  if (!isClosed && plannedCount > 0 && raised > 0 && fundingRatio < 0.995) {
    const fundedUnit = normalizeUnit(unitLabel, scaledCount);
    return {
      mode: 'progress',
      label: 'Target impact',
      headline: cleanRaw,
      subtext: `~${fmtNum(scaledCount)} ${fundedUnit} funded so far (${pctFunded}% of goal)`,
      compactLabel: `${cleanRaw} (~${fmtNum(scaledCount)} funded)`,
      plannedCount,
      scaledCount,
      verifiedReached: 0,
      pctFunded,
      unitLabel,
      isUnderfundedClosed: false
    };
  }

  // 4. 100%+ funded, active with ₱0 raised, or descriptive non-numeric scope
  return {
    mode: 'target',
    label: 'Target impact',
    headline: cleanRaw || 'Displaced Families in Impact Zone',
    subtext: plannedCount > 0 && fundingRatio >= 0.995
      ? (fundingRatio > 1.01
          ? `100% funded (+${pctFunded - 100}% surplus capacity)`
          : '100% of target impact funded')
      : '',
    compactLabel: cleanRaw || 'Displaced Families in Impact Zone',
    plannedCount,
    scaledCount,
    verifiedReached: 0,
    pctFunded,
    unitLabel,
    isUnderfundedClosed: false
  };
}

export function estimateProRatedBeneficiaries(rawText, amountPhp, targetPhp) {
  const { plannedCount } = parsePlannedBeneficiaries(rawText);
  const amt = Number(amountPhp) || 0;
  const tgt = Number(targetPhp) || 0;
  if (plannedCount > 0 && amt > 0 && tgt > 0) {
    return Math.max(1, Math.round(plannedCount * (amt / tgt)));
  }
  return amt >= 5000 ? 100 : (amt > 0 ? 5 : 1);
}
