import { Router } from "express";
import * as blockchain from "../blockchain.js";
import { parseContractError } from "../errors.js";
import { IDENTITIES, CONTRACT_ADDRESS } from "../config.js";
import { requireSession } from "../session.js";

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
router.post("/assign", requireSession, async (req, res) => {
  try {
    const identity = req.sessionIdentity;
    const { evidenceId } = req.body;
    if (!evidenceId) {
      return res.status(400).json({ error: "Missing evidenceId" });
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
 * Body: { evidenceId, recipientName }
 */
router.post("/transfer/request", requireSession, async (req, res) => {
  try {
    const identity = req.sessionIdentity;
    const { evidenceId, recipientName } = req.body;
    if (!evidenceId || !recipientName) {
      return res.status(400).json({ error: "Missing evidenceId or recipientName" });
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
 * Body: { transferId }
 */
router.post("/transfer/accept", requireSession, async (req, res) => {
  try {
    const identity = req.sessionIdentity;
    const { transferId } = req.body;
    if (transferId === undefined) {
      return res.status(400).json({ error: "Missing transferId" });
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
 * POST /api/custody/transfer/cancel
 * Cancel a pending transfer (TRANSFER_REQUESTED → prior IN_CUSTODY or RECEIVED).
 * Only the current custodian may cancel. Body: { transferId }
 */
router.post("/transfer/cancel", requireSession, async (req, res) => {
  try {
    const identity = req.sessionIdentity;
    const { transferId } = req.body;
    if (transferId === undefined) {
      return res.status(400).json({ error: "Missing transferId" });
    }
    const { tx, receipt } = await blockchain.cancelTransfer(identity, Number(transferId));
    const transfer = await blockchain.getTransfer(Number(transferId));
    const evidence = await logLiveState("cancelTransfer", identity, transfer.evidenceId);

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
 * Body: { evidenceId }
 */
router.post("/analysis/begin", requireSession, async (req, res) => {
  try {
    const identity = req.sessionIdentity;
    const { evidenceId } = req.body;
    if (!evidenceId) {
      return res.status(400).json({ error: "Missing evidenceId" });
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
 * Body: { evidenceId }
 */
router.post("/analysis/complete", requireSession, async (req, res) => {
  try {
    const identity = req.sessionIdentity;
    const { evidenceId } = req.body;
    if (!evidenceId) {
      return res.status(400).json({ error: "Missing evidenceId" });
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
 * Body: { evidenceId }
 */
router.post("/archive", requireSession, async (req, res) => {
  try {
    const identity = req.sessionIdentity;
    const { evidenceId } = req.body;
    if (!evidenceId) {
      return res.status(400).json({ error: "Missing evidenceId" });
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
