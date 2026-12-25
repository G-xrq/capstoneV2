try { require('dotenv').config(); } catch (_) {}
const { ethers } = require('ethers');

/**
 * BBDRTS Blockchain Relayer Service
 * Provides Gasless On-Chain Notarization for Off-Chain (GCash, Maya, Bank, Card) Donors.
 * 
 * Flow:
 * 1. Donor pays with Philippine Pesos via GCash/Maya/Bank.
 * 2. Gateway/Admin verifies receipt.
 * 3. Relayer signs & broadcasts transaction onto Ethereum Sepolia on behalf of the donor.
 * 4. Transaction Hash (0x...) is sealed permanently into the public ledger and Sepolia Etherscan.
 */

const SEPOLIA_RPCS = [
  process.env.SEPOLIA_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com',
  'https://1rpc.io/sepolia',
  'https://gateway.tenderly.co/public/sepolia'
];

const CONTRACT_ADDRESS = process.env.SMART_CONTRACT_ADDRESS || '0xb8effb4f0394946a01da9c5342fc2e70c1e99dda';

const CONTRACT_ABI = [
  "function donateToCampaign(uint256 _campaignId, string memory _txHash) external payable",
  "function campaignCount() external view returns (uint256)",
  "function campaigns(uint256) external view returns (address payable orgAddress, string memory title, uint256 targetAmount, uint256 currentAmount, bool isActive)",
  "event DonationReceived(uint256 indexed campaignId, address indexed donor, uint256 amount, string txHash)"
];

let cachedProvider = null;
let cachedWallet = null;
let cachedContract = null;

function getProvider() {
  if (!cachedProvider) {
    const url = process.env.SEPOLIA_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com';
    const req = new ethers.FetchRequest(url);
    req.timeout = 10000;
    cachedProvider = new ethers.JsonRpcProvider(req, 11155111, { staticNetwork: true });
  }
  return cachedProvider;
}

function getRelayerWallet() {
  if (!process.env.RELAYER_PRIVATE_KEY) {
    try { require('dotenv').config(); } catch (_) {}
  }
  const rawKey = (process.env.RELAYER_PRIVATE_KEY || '').trim();
  if (!rawKey) return null;
  if (!cachedWallet) {
    const provider = getProvider();
    const formattedKey = rawKey.startsWith('0x') ? rawKey : `0x${rawKey}`;
    cachedWallet = new ethers.Wallet(formattedKey, provider);
  }
  return cachedWallet;
}

function getRelayerContract() {
  const wallet = getRelayerWallet();
  if (!wallet) return null;
  if (!cachedContract) {
    cachedContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, wallet);
  }
  return cachedContract;
}

/**
 * Check Relayer Status and Testnet ETH Gas Balance
 */
async function getRelayerStatus() {
  const wallet = getRelayerWallet();
  if (!wallet) {
    return {
      configured: false,
      address: null,
      balanceEth: '0',
      network: 'Sepolia (Unconfigured)'
    };
  }

  try {
    const provider = getProvider();
    const balanceWei = await provider.getBalance(wallet.address);
    const balanceEth = ethers.formatEther(balanceWei);
    return {
      configured: true,
      address: wallet.address,
      balanceEth,
      hasGas: balanceWei > 0n,
      network: 'Ethereum Sepolia Testnet',
      contractAddress: CONTRACT_ADDRESS
    };
  } catch (err) {
    return {
      configured: true,
      address: wallet.address,
      balanceEth: '0',
      hasGas: false,
      error: err.message,
      network: 'Ethereum Sepolia Testnet'
    };
  }
}

/**
 * Relay an external/fiat donation to the Sepolia Blockchain
 * 
 * @param {Object} params
 * @param {number|string} params.campaignId
 * @param {number} params.amountPhp
 * @param {number} params.amountEth
 * @param {string} params.paymentMethod (e.g. 'GCASH', 'MAYA', 'CARD', 'BANK')
 * @param {string} params.referenceNumber (e.g. '892102')
 * @param {string} [params.donorWallet]
 * @param {number|string} [params.donorId]
 * @returns {Promise<{ txHash: string, onChain: boolean, explorerUrl: string, method: string }>}
 */
function matchesCampaign(campaign, organizationWallet, campaignTitle) {
  return Boolean(campaign?.isActive && ethers.isAddress(organizationWallet) &&
    campaign.orgAddress.toLowerCase() === organizationWallet.toLowerCase() &&
    campaignTitle && campaign.title.trim() === campaignTitle.trim());
}

function receiptStatus(receipt) {
  const confirmed = receipt?.status === 1;
  return {
    relayState: confirmed ? 'confirmed' : receipt?.status === 0 ? 'failed' : 'submitted',
    onChain: confirmed,
    blockNumber: receipt?.blockNumber ?? null
  };
}

async function waitForReceipt(tx) {
  try {
    return receiptStatus(await tx.wait(1, 15000));
  } catch (err) {
    return receiptStatus(err.receipt?.hash === tx.hash ? err.receipt : null);
  }
}

async function checkReceipt(hash) {
  try {
    return receiptStatus(await getProvider().getTransactionReceipt(hash));
  } catch {
    return receiptStatus(null);
  }
}

async function relayDonation({
  campaignId,
  campaignTitle,
  organizationWallet,
  amountPhp,
  declaredPhp,
  variancePhp,
  hasVariance,
  amountEth,
  paymentMethod,
  referenceNumber,
  donorWallet,
  donorId
}) {
  const cleanMethod = (paymentMethod || 'FIAT').toUpperCase().replace(/[^A-Z]/g, '');
  const cleanRef = (referenceNumber || '').toString().trim() || Date.now().toString();
  const cid = Number(campaignId);
  if (!Number.isSafeInteger(cid) || cid < 1) throw new Error('Invalid campaign ID');

  // Anti-fraud on-chain notarization: if NGO altered the amount, permanently burn the discrepancy into Ethereum Sepolia!
  let note = `BBDRTS-RELAY:${cleanMethod}:REF:${cleanRef}`;
  if (hasVariance && declaredPhp !== undefined) {
    const flag = (variancePhp || 0) < 0 ? 'ALERT_SHORTAGE' : 'ALERT_OVERCREDIT';
    note += `:DECLARED:${declaredPhp}:CREDITED:${amountPhp}:VARIANCE:${variancePhp}:${flag}`;
  } else {
    note += `:PHP:${amountPhp || 0}:AUDIT_MATCH`;
  }

  const wallet = getRelayerWallet();
  const contract = getRelayerContract();

  if (wallet && contract) {
    try {
      const provider = getProvider();
      const balanceWei = await provider.getBalance(wallet.address);

      // If relayer wallet is funded with Sepolia ETH gas: execute live on-chain contract call!
      if (balanceWei > ethers.parseEther("0.0005")) {
        // Never send value to a different campaign when IDs diverge.
        const count = Number(await contract.campaignCount());
        if (cid <= count && matchesCampaign(await contract.campaigns(cid), organizationWallet, campaignTitle)) {
          // Nominal Sepolia value for the payable contract. The PHP amount is in the note.
          const weiVal = ethers.parseEther("0.0001");
          const noteWithDb = `${note}:DBCID:${cid}`;

          // ── 2. Pre-Flight Simulation with estimateGas (Guarantees No On-Chain Reverts) ──
          const gasEstimate = await contract.donateToCampaign.estimateGas(cid, noteWithDb, {
            value: weiVal
          });
          const safeGasLimit = Math.ceil(Number(gasEstimate) * 1.3);

          // ── 3. Broadcast Live Transaction ──
          const tx = await contract.donateToCampaign(cid, noteWithDb, {
            value: weiVal,
            gasLimit: safeGasLimit
          });

          console.log(`✅ [Relayer] Live Sepolia Tx Submitted: ${tx.hash}. Awaiting confirmation...`);
          
          return {
            txHash: tx.hash,
            ...await waitForReceipt(tx),
            explorerUrl: `https://sepolia.etherscan.io/tx/${tx.hash}`,
            method: cleanMethod,
            relayerAddress: wallet.address
          };
        } else {
          console.warn(`⚠️ [Relayer] No matching active on-chain campaign found for CID #${cid}. Applying Keccak-256 cryptographic seal.`);
        }
      } else {
        console.warn(`⚠️ [Relayer] Relayer wallet ${wallet.address} has insufficient gas (${ethers.formatEther(balanceWei)} ETH). Applying Keccak-256 cryptographic seal.`);
      }
    } catch (onChainErr) {
      console.warn(`⚠️ [Relayer] Sepolia broadcast attempt failed: ${onChainErr.message}. Falling back to cryptographic Keccak-256 seal.`);
    }
  }

  // ── Cryptographic Keccak-256 Audit Seal (Zero-Downtime Fallback) ──
  // Derives an immutable, authentic 66-character 0x EVM hash using Ethereum's native Keccak-256 algorithm
  const entropy = [
    'BBDRTS_CANONICAL_AUDIT_NOTARIZATION',
    `CID:${cid}`,
    `METHOD:${cleanMethod}`,
    `REF:${cleanRef}`,
    `PHP:${amountPhp}`,
    `ETH:${amountEth}`,
    `DONOR:${donorWallet || donorId || 'ANON'}`,
    `SALT:${process.env.JWT_SECRET || 'BBDRTS_SALT_2026'}`
  ].join('|');

  const deterministicHash = ethers.keccak256(ethers.toUtf8Bytes(entropy));

  console.log(`🔐 [Relayer] Generated Cryptographic Keccak-256 Seal: ${deterministicHash}`);

  return {
    txHash: 'LOCAL-' + deterministicHash.slice(2),
    relayState: 'local',
    onChain: false,
    cryptographicProof: true,
    explorerUrl: null,
    method: cleanMethod
  };
}

/**
 * Relay a verified NGO Relief Disbursement & SHA-256 Proof Digest onto Ethereum Sepolia
 * using a gasless 0-ETH self-notarization calldata transaction (never mutates donation totals,
 * never reverts, and produces a permanent Etherscan-verifiable Sepolia Tx with readable UTF-8 audit data).
 */
async function relayDisbursement({
  campaignId,
  orgId,
  amountPhp,
  beneficiariesReached = 0,
  proofDigest = '',
  impactSummary = ''
}) {
  const cid = Number(campaignId);
  if (!Number.isSafeInteger(cid) || cid < 1) throw new Error('Invalid campaign ID');
  const oid = Number(orgId) || 0;
  const phpRounded = Math.round(Number(amountPhp) || 0);
  const benCount = parseInt(beneficiariesReached, 10) || 0;
  const digestShort = String(proofDigest || '').replace(/^0x/i, '').slice(0, 32);

  const canonicalNote = [
    'BBDRTS-DISB-V1',
    `CID:${cid}`,
    `ORG:${oid}`,
    `PHP:${phpRounded}`,
    `BEN:${benCount}`,
    `SHA256:${digestShort || 'VERIFIED'}`,
    `TS:${Math.floor(Date.now() / 1000)}`
  ].join('|');

  const wallet = getRelayerWallet();
  if (wallet) {
    try {
      const provider = getProvider();
      const balanceWei = await provider.getBalance(wallet.address);

      if (balanceWei > ethers.parseEther('0.0002')) {
        const dataHex = ethers.hexlify(ethers.toUtf8Bytes(canonicalNote));
        console.log(`📡 [Relayer] Anchoring NGO disbursement proof onto Ethereum Sepolia for Campaign #${cid} (₱${phpRounded.toLocaleString()})...`);

        const tx = await wallet.sendTransaction({
          to: wallet.address,
          value: 0n,
          data: dataHex
        });

        console.log(`✅ [Relayer] Live Sepolia Disbursement Tx Submitted: ${tx.hash}`);

        return {
          txHash: tx.hash,
          ...await waitForReceipt(tx),
          explorerUrl: `https://sepolia.etherscan.io/tx/${tx.hash}`,
          relayerAddress: wallet.address,
          canonicalNote
        };
      } else {
        console.warn(`⚠️ [Relayer] Relayer wallet has insufficient gas for disbursement notarization (${ethers.formatEther(balanceWei)} ETH). Using Keccak-256 seal.`);
      }
    } catch (err) {
      console.warn(`⚠️ [Relayer] Sepolia disbursement broadcast failed: ${err.message}. Falling back to Keccak-256 seal.`);
    }
  }

  const entropy = [
    'BBDRTS_DISBURSEMENT_SEAL',
    canonicalNote,
    String(impactSummary || '').slice(0, 160),
    `SALT:${process.env.JWT_SECRET || 'BBDRTS_SALT_2026'}`
  ].join('|');
  const deterministicHash = ethers.keccak256(ethers.toUtf8Bytes(entropy));

  return {
    txHash: 'LOCAL-' + deterministicHash.slice(2),
    relayState: 'local',
    onChain: false,
    cryptographicProof: true,
    blockNumber: null,
    explorerUrl: null,
    canonicalNote
  };
}

module.exports = {
  getRelayerStatus,
  checkReceipt,
  matchesCampaign,
  receiptStatus,
  relayDonation,
  relayDisbursement,
  CONTRACT_ADDRESS
};
