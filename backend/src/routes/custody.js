import { Router } from "express";
import * as blockchain from "../blockchain.js";
import { parseContractError } from "../errors.js";
import { IDENTITIES, CONTRACT_ADDRESS } from "../config.js";

const router = Router();

/**
 * Diagnostic logger for live state tracking
 */
async function logLiveState(contextName, identityName, evidenceId) {
  try {
    const net = await blockchain.getNetworkInfo();
    const ev = await blockchain.getEvidence(evidenceId);
    console.log(`\n================== [DIAGNOSTIC LOG: ${contextName}] ==================`);
    console.log(`CONTRACT ADDRESS:            ${net.contractAddress}`);
    console.log(`NETWORK:                     Chain ID ${net.chainId} (Block #${net.blockNumber})`);
    console.log(`EVIDENCE ID:                 ${evidenceId}`);
    console.log(`STATE FROM CHAIN:            ${ev.state} (Index: ${ev.stateIndex})`);
    console.log(`CURRENT CUSTODIAN FROM CHAIN: ${ev.currentCustodian}`);
    console.log(`PENDING TRANSFER ID:         ${ev.pendingTransferId}`);
    console.log(`ACTIVE IDENTITY:             ${identityName}`);
    console.log(`=======================================================================\n`);
    return ev;
  } catch (err) {
    console.error(`[DIAGNOSTIC LOG FAILED]`, err);
    return null;
  }
}

/**
 * GET /api/custody/transfer/:id
 * Get pending or historical transfer details.
 */
router.get("/transfer/:id", async (req, res) => {
  try {
    const transfer = await blockchain.getTransfer(Number(req.params.id));
    res.json({ success: true, transfer });
  } catch (error) {
    const parsed = parseContractError(error);
    res.status(404).json({ success: false, error: parsed.message, errorName: parsed.errorName });
  }
});

/**
 * POST /api/custody/assign
 * Assign initial custody (transitions REGISTERED → IN_CUSTODY).
 * Body: { identity, evidenceId }
 */
router.post("/assign", async (req, res) => {
  try {
    const { identity, evidenceId } = req.body;
    if (!identity || !evidenceId) {
      return res.status(400).json({ error: "Missing identity or evidenceId" });
    }
    const { tx, receipt } = await blockchain.assignInitialCustody(identity, evidenceId);
    const evidence = await logLiveState("assignInitialCustody", identity, evidenceId);
    res.json({
      success: true,
      evidence,
      transaction: {
        hash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      },
    });
  } catch (error) {
    const parsed = parseContractError(error);
    res.status(400).json({ success: false, error: parsed.message, errorName: parsed.errorName, rule: parsed.rule });
  }
});

/**
 * POST /api/custody/transfer/request
 * Request a custody transfer (IN_CUSTODY or RECEIVED → TRANSFER_REQUESTED).
 * Body: { identity, evidenceId, recipientName }
 */
router.post("/transfer/request", async (req, res) => {
  try {
    const { identity, evidenceId, recipientName } = req.body;
    if (!identity || !evidenceId || !recipientName) {
      return res.status(400).json({ error: "Missing identity, evidenceId, or recipientName" });
    }
    const recipient = IDENTITIES.find(i => i.name === recipientName);
    if (!recipient) {
      return res.status(400).json({ error: `Unknown recipient: ${recipientName}` });
    }
    const { tx, receipt } = await blockchain.requestTransfer(identity, evidenceId, recipient.address);
    const evidence = await logLiveState("requestTransfer", identity, evidenceId);
    res.json({
      success: true,
      evidence,
      transaction: {
        hash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      },
    });
  } catch (error) {
    const parsed = parseContractError(error);
    res.status(400).json({ success: false, error: parsed.message, errorName: parsed.errorName, rule: parsed.rule });
  }
});

/**
 * POST /api/custody/transfer/accept
 * Accept a pending transfer (transitions TRANSFER_REQUESTED → RECEIVED).
 * Body: { identity, transferId }
 */
router.post("/transfer/accept", async (req, res) => {
  try {
    const { identity, transferId } = req.body;
    if (!identity || transferId === undefined) {
      return res.status(400).json({ error: "Missing identity or transferId" });
    }
    const { tx, receipt } = await blockchain.acceptTransfer(identity, Number(transferId));
    // Get the transfer to find the evidence ID, then query live on-chain evidence
    const transfer = await blockchain.getTransfer(Number(transferId));
    const evidence = await logLiveState("acceptTransfer", identity, transfer.evidenceId);

    res.json({
      success: true,
      evidence,
      transfer,
      transaction: {
        hash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      },
    });
  } catch (error) {
    const parsed = parseContractError(error);
    res.status(400).json({ success: false, error: parsed.message, errorName: parsed.errorName, rule: parsed.rule });
  }
});

/**
 * POST /api/custody/analysis/begin
 * Begin analysis (transitions RECEIVED → UNDER_ANALYSIS).
 * Body: { identity, evidenceId }
 */
router.post("/analysis/begin", async (req, res) => {
  try {
    const { identity, evidenceId } = req.body;
    if (!identity || !evidenceId) {
      return res.status(400).json({ error: "Missing identity or evidenceId" });
    }
    const { tx, receipt } = await blockchain.beginAnalysis(identity, evidenceId);
    const evidence = await logLiveState("beginAnalysis", identity, evidenceId);
    res.json({
      success: true,
      evidence,
      transaction: {
        hash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      },
    });
  } catch (error) {
    const parsed = parseContractError(error);
    res.status(400).json({ success: false, error: parsed.message, errorName: parsed.errorName, rule: parsed.rule });
  }
});

/**
 * POST /api/custody/analysis/complete
 * Complete analysis (transitions UNDER_ANALYSIS → ANALYSIS_COMPLETE).
 * Body: { identity, evidenceId }
 */
router.post("/analysis/complete", async (req, res) => {
  try {
    const { identity, evidenceId } = req.body;
    if (!identity || !evidenceId) {
      return res.status(400).json({ error: "Missing identity or evidenceId" });
    }
    const { tx, receipt } = await blockchain.completeAnalysis(identity, evidenceId);
    const evidence = await logLiveState("completeAnalysis", identity, evidenceId);
    res.json({
      success: true,
      evidence,
      transaction: {
        hash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      },
    });
  } catch (error) {
    const parsed = parseContractError(error);
    res.status(400).json({ success: false, error: parsed.message, errorName: parsed.errorName, rule: parsed.rule });
  }
});

/**
 * POST /api/custody/archive
 * Archive evidence (transitions ANALYSIS_COMPLETE → ARCHIVED).
 * Body: { identity, evidenceId }
 */
router.post("/archive", async (req, res) => {
  try {
    const { identity, evidenceId } = req.body;
    if (!identity || !evidenceId) {
      return res.status(400).json({ error: "Missing identity or evidenceId" });
    }
    const { tx, receipt } = await blockchain.archiveEvidence(identity, evidenceId);
    const evidence = await logLiveState("archiveEvidence", identity, evidenceId);
    res.json({
      success: true,
      evidence,
      transaction: {
        hash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      },
    });
  } catch (error) {
    const parsed = parseContractError(error);
    res.status(400).json({ success: false, error: parsed.message, errorName: parsed.errorName, rule: parsed.rule });
  }
});

export default router;
