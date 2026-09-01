import { ethers } from "ethers";
import { CONTRACT_ABI, CONTRACT_ADDRESS, RPC_URL, IDENTITIES, EVIDENCE_STATES } from "./config.js";

let provider = null;

/**
 * Initialize the blockchain service — connects to the local Hardhat node.
 */
export function initBlockchain() {
  provider = new ethers.JsonRpcProvider(RPC_URL);

  console.log(`  Blockchain connected: ${RPC_URL}`);
  console.log(`  Contract: ${CONTRACT_ADDRESS}`);
  console.log(`  Identities loaded: ${IDENTITIES.length}`);
}

/** Get a fresh wallet for a specific identity. */
export function getWallet(identityName) {
  const identity = IDENTITIES.find(i => i.name === identityName);
  if (!identity || !identity.privateKey) throw new Error(`Unknown identity: ${identityName}`);
  return new ethers.Wallet(identity.privateKey, provider);
}

/** Get a fresh contract instance bound to a specific identity's wallet. */
export function getContract(identityName) {
  const wallet = getWallet(identityName);
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, wallet);
}

/** Get the ethers provider. */
export function getProvider() {
  return provider;
}

/** Get fresh on-chain nonce directly via JSON-RPC to avoid nonce collision */
async function getFreshNonce(identityName) {
  const identity = IDENTITIES.find(i => i.name === identityName);
  if (!identity || !identity.address) throw new Error(`Unknown identity address: ${identityName}`);
  const countHex = await provider.send("eth_getTransactionCount", [identity.address, "pending"]);
  return Number(countHex);
}

// ──────────────────────────────────────────────
// Evidence Operations
// ──────────────────────────────────────────────

export async function registerEvidence(identityName, evidenceId, caseId, evidenceHash, evidenceType, initialCustodianAddress) {
  const contract = getContract(identityName);
  const nonce = await getFreshNonce(identityName);
  const tx = await contract.registerEvidence(evidenceId, caseId, evidenceHash, evidenceType, initialCustodianAddress, { nonce });
  const receipt = await tx.wait();
  return { tx, receipt };
}

export async function assignInitialCustody(identityName, evidenceId) {
  const contract = getContract(identityName);
  const nonce = await getFreshNonce(identityName);
  const tx = await contract.assignInitialCustody(evidenceId, { nonce });
  const receipt = await tx.wait();
  return { tx, receipt };
}

export async function requestTransfer(identityName, evidenceId, recipientAddress) {
  const contract = getContract(identityName);
  const nonce = await getFreshNonce(identityName);
  const tx = await contract.requestTransfer(evidenceId, recipientAddress, { nonce });
  const receipt = await tx.wait();
  return { tx, receipt };
}

export async function acceptTransfer(identityName, transferId) {
  const contract = getContract(identityName);
  const nonce = await getFreshNonce(identityName);
  const tx = await contract.acceptTransfer(transferId, { nonce });
  const receipt = await tx.wait();
  return { tx, receipt };
}

export async function cancelTransfer(identityName, transferId) {
  const contract = getContract(identityName);
  const nonce = await getFreshNonce(identityName);
  const tx = await contract.cancelTransfer(transferId, { nonce });
  const receipt = await tx.wait();
  return { tx, receipt };
}

export async function beginAnalysis(identityName, evidenceId) {
  const contract = getContract(identityName);
  const nonce = await getFreshNonce(identityName);
  const tx = await contract.beginAnalysis(evidenceId, { nonce });
  const receipt = await tx.wait();
  return { tx, receipt };
}

export async function completeAnalysis(identityName, evidenceId) {
  const contract = getContract(identityName);
  const nonce = await getFreshNonce(identityName);
  const tx = await contract.completeAnalysis(evidenceId, { nonce });
  const receipt = await tx.wait();
  return { tx, receipt };
}

export async function archiveEvidence(identityName, evidenceId) {
  const contract = getContract(identityName);
  const nonce = await getFreshNonce(identityName);
  const tx = await contract.archiveEvidence(evidenceId, { nonce });
  const receipt = await tx.wait();
  return { tx, receipt };
}

// ──────────────────────────────────────────────
// Read Operations
// ──────────────────────────────────────────────

export async function getEvidence(evidenceId) {
  const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  const item = await contract.getEvidence(evidenceId);
  return formatEvidence(item);
}

export async function getTransfer(transferId) {
  const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  const transfer = await contract.getTransfer(transferId);
  return formatTransfer(transfer);
}

export async function verifyIntegrity(evidenceId, suppliedHash) {
  const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  return await contract.verifyIntegrity(evidenceId, suppliedHash);
}

export async function getNetworkInfo() {
  const network = await provider.getNetwork();
  const blockNumber = await provider.getBlockNumber();
  return {
    chainId: Number(network.chainId),
    blockNumber,
    rpcUrl: RPC_URL,
    contractAddress: CONTRACT_ADDRESS,
  };
}

// ──────────────────────────────────────────────
// Event Log Queries (for custody timeline)
// ──────────────────────────────────────────────

export async function getEvidenceTimeline(evidenceId) {
  const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  const events = [];

  const registeredFilter = contract.filters.EvidenceRegistered(evidenceId);
  const stateFilter = contract.filters.StateTransition(evidenceId);
  const transferReqFilter = contract.filters.TransferRequested(null, evidenceId);
  const transferAccFilter = contract.filters.TransferAccepted(null, evidenceId);
  const transferCanFilter = contract.filters.TransferCancelled(null, evidenceId);
  const analysisStartFilter = contract.filters.AnalysisStarted(evidenceId);
  const analysisCompleteFilter = contract.filters.AnalysisCompleted(evidenceId);
  const archivedFilter = contract.filters.EvidenceArchived(evidenceId);

  const [registered, stateTransitions, transferRequests, transferAccepts, transferCancels, analysisStarts, analysisCompletes, archived] =
    await Promise.all([
      contract.queryFilter(registeredFilter),
      contract.queryFilter(stateFilter),
      contract.queryFilter(transferReqFilter),
      contract.queryFilter(transferAccFilter),
      contract.queryFilter(transferCanFilter),
      contract.queryFilter(analysisStartFilter),
      contract.queryFilter(analysisCompleteFilter),
      contract.queryFilter(archivedFilter),
    ]);

  for (const e of registered) {
    events.push({
      type: "EvidenceRegistered",
      evidenceId: e.args[0],
      caseId: e.args[1],
      evidenceHash: e.args[2],
      evidenceType: e.args[3],
      initialCustodian: e.args[4],
      timestamp: Number(e.args[5]),
      blockNumber: e.blockNumber,
      txHash: e.transactionHash,
    });
  }

  for (const e of stateTransitions) {
    events.push({
      type: "StateTransition",
      evidenceId: e.args[0],
      fromState: EVIDENCE_STATES[Number(e.args[1])],
      toState: EVIDENCE_STATES[Number(e.args[2])],
      actor: e.args[3],
      timestamp: Number(e.args[4]),
      blockNumber: e.blockNumber,
      txHash: e.transactionHash,
    });
  }

  for (const e of transferRequests) {
    events.push({
      type: "TransferRequested",
      transferId: Number(e.args[0]),
      evidenceId: e.args[1],
      sender: e.args[2],
      recipient: e.args[3],
      timestamp: Number(e.args[4]),
      blockNumber: e.blockNumber,
      txHash: e.transactionHash,
    });
  }

  for (const e of transferAccepts) {
    events.push({
      type: "TransferAccepted",
      transferId: Number(e.args[0]),
      evidenceId: e.args[1],
      recipient: e.args[2],
      timestamp: Number(e.args[3]),
      blockNumber: e.blockNumber,
      txHash: e.transactionHash,
    });
  }

  for (const e of transferCancels) {
    events.push({
      type: "TransferCancelled",
      transferId: Number(e.args[0]),
      evidenceId: e.args[1],
      actor: e.args[2],
      timestamp: Number(e.args[3]),
      blockNumber: e.blockNumber,
      txHash: e.transactionHash,
    });
  }

  for (const e of analysisStarts) {
    events.push({
      type: "AnalysisStarted",
      evidenceId: e.args[0],
      analyst: e.args[1],
      timestamp: Number(e.args[2]),
      blockNumber: e.blockNumber,
      txHash: e.transactionHash,
    });
  }

  for (const e of analysisCompletes) {
    events.push({
      type: "AnalysisCompleted",
      evidenceId: e.args[0],
      analyst: e.args[1],
      timestamp: Number(e.args[2]),
      blockNumber: e.blockNumber,
      txHash: e.transactionHash,
    });
  }

  for (const e of archived) {
    events.push({
      type: "EvidenceArchived",
      evidenceId: e.args[0],
      custodian: e.args[1],
      timestamp: Number(e.args[2]),
      blockNumber: e.blockNumber,
      txHash: e.transactionHash,
    });
  }

  events.sort((a, b) => a.blockNumber - b.blockNumber || a.timestamp - b.timestamp);
  return events;
}

function formatEvidence(item) {
  return {
    id: item.id,
    caseId: item.caseId,
    evidenceHash: item.evidenceHash,
    evidenceType: item.evidenceType,
    state: EVIDENCE_STATES[Number(item.state)],
    stateIndex: Number(item.state),
    currentCustodian: item.currentCustodian,
    registeredAt: Number(item.registeredAt),
    exists: item.exists,
    pendingTransferId: Number(item.pendingTransferId),
  };
}

function formatTransfer(transfer) {
  return {
    id: Number(transfer.id),
    evidenceId: transfer.evidenceId,
    sender: transfer.sender,
    recipient: transfer.recipient,
    requestedAt: Number(transfer.requestedAt),
    acceptedAt: Number(transfer.acceptedAt),
    accepted: transfer.accepted,
    cancelled: transfer.cancelled,
  };
}

/** Get all evidence items by scanning registration events. */
export async function getAllEvidence() {
  const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  const filter = contract.filters.EvidenceRegistered();
  const events = await contract.queryFilter(filter);
  const items = [];
  for (const e of events) {
    try {
      const item = await contract.getEvidence(e.args[0]);
      items.push(formatEvidence(item));
    } catch (_) { /* skip if removed */ }
  }
  return items;
}

/** Get the next transfer ID from the contract. */
export async function getNextTransferId() {
  const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  return Number(await contract.nextTransferId());
}
