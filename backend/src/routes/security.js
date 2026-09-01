import { Router } from "express";
import { createHash } from "crypto";
import * as blockchain from "../blockchain.js";
import { parseContractError } from "../errors.js";
import { IDENTITIES } from "../config.js";
import { requireSession } from "../session.js";

const router = Router();

/**
 * POST /api/security/unauthorized-transfer
 * Attack: Non-custodian attempts to request a transfer.
 * Uses the "Unauthorized Actor" identity to call requestTransfer.
 * Body: { evidenceId }
 */
router.post("/unauthorized-transfer", requireSession, async (req, res) => {
  try {
    const { evidenceId } = req.body;
    if (!evidenceId) return res.status(400).json({ error: "Missing evidenceId" });

    // Find a valid recipient for the call (e.g., Forensic Lab)
    const labIdentity = IDENTITIES.find(i => i.name === "Forensic Laboratory");

    // Attempt transfer from the Unauthorized Actor
    await blockchain.requestTransfer("Unauthorized Actor", evidenceId, labIdentity.address);

    // Should NOT reach here
    res.json({ success: true, rejected: false, message: "Transfer unexpectedly succeeded" });
  } catch (error) {
    const parsed = parseContractError(error);
    res.json({
      success: true,
      rejected: true,
      attack: "Unauthorized Transfer",
      description: "An unauthorized actor attempted to initiate a custody transfer without being the current custodian.",
      errorName: parsed.errorName,
      message: parsed.message,
      rule: parsed.rule,
    });
  }
});

/**
 * POST /api/security/wrong-recipient
 * Attack: Wrong participant attempts to accept a pending transfer.
 * Always signed as Unauthorized Actor (client cannot choose Investigator).
 * Body: { transferId }
 */
router.post("/wrong-recipient", requireSession, async (req, res) => {
  try {
    const { transferId } = req.body;
    if (!transferId) return res.status(400).json({ error: "Missing transferId" });

    const attackerIdentity = "Unauthorized Actor";

    await blockchain.acceptTransfer(attackerIdentity, Number(transferId));

    res.json({ success: true, rejected: false, message: "Acceptance unexpectedly succeeded" });
  } catch (error) {
    const parsed = parseContractError(error);
    res.json({
      success: true,
      rejected: true,
      attack: "Wrong Recipient",
      description: "A participant who was not the designated recipient attempted to accept a pending custody transfer.",
      errorName: parsed.errorName,
      message: parsed.message,
      rule: parsed.rule,
    });
  }
});

/**
 * POST /api/security/invalid-transition
 * Attack: Attempt an invalid lifecycle transition.
 * Always signed as Forensic Analyst (client cannot choose the signer).
 * Body: { evidenceId, action }
 */
router.post("/invalid-transition", requireSession, async (req, res) => {
  try {
    const { evidenceId, action } = req.body;
    if (!evidenceId) return res.status(400).json({ error: "Missing evidenceId" });

    const attackIdentity = "Forensic Analyst";
    const attackAction = action || "completeAnalysis";

    // Attempt the invalid action
    switch (attackAction) {
      case "completeAnalysis":
        await blockchain.completeAnalysis(attackIdentity, evidenceId);
        break;
      case "beginAnalysis":
        await blockchain.beginAnalysis(attackIdentity, evidenceId);
        break;
      case "archiveEvidence":
        await blockchain.archiveEvidence(attackIdentity, evidenceId);
        break;
      case "assignInitialCustody":
        await blockchain.assignInitialCustody(attackIdentity, evidenceId);
        break;
      default:
        return res.status(400).json({ error: `Unknown action: ${attackAction}` });
    }

    res.json({ success: true, rejected: false, message: "Operation unexpectedly succeeded" });
  } catch (error) {
    const parsed = parseContractError(error);
    res.json({
      success: true,
      rejected: true,
      attack: "Invalid State Transition",
      description: `Attempted to execute "${req.body.action || "completeAnalysis"}" when the evidence lifecycle does not permit this operation in its current state.`,
      errorName: parsed.errorName,
      message: parsed.message,
      rule: parsed.rule,
    });
  }
});

/**
 * POST /api/security/tampered-evidence
 * Attack: Verify evidence with a different hash to simulate tampering.
 * Body: { evidenceId }
 */
router.post("/tampered-evidence", requireSession, async (req, res) => {
  try {
    const { evidenceId } = req.body;
    if (!evidenceId) return res.status(400).json({ error: "Missing evidenceId" });

    // Get the original evidence
    const evidence = await blockchain.getEvidence(evidenceId);

    // Create a tampered hash (hash of different content)
    const tamperedContent = "TAMPERED_EVIDENCE_CONTENT_" + Date.now();
    const tamperedSha256 = createHash("sha256").update(tamperedContent).digest("hex");
    const tamperedHash = "0x" + tamperedSha256;

    // Verify with the tampered hash
    const match = await blockchain.verifyIntegrity(evidenceId, tamperedHash);

    res.json({
      success: true,
      rejected: !match,
      attack: "Tampered Evidence",
      description: "Evidence was modified after registration. The SHA-256 fingerprint no longer matches the originally registered hash.",
      match,
      registeredHash: evidence.evidenceHash,
      tamperedHash,
      status: match ? "INTEGRITY_VERIFIED" : "INTEGRITY_VIOLATION",
      message: match
        ? "Hash unexpectedly matched"
        : "Integrity verification failed — the evidence has been tampered with.",
      rule: "Evidence integrity is protected by SHA-256 fingerprinting at registration. Any modification produces a different hash. (Security Model §5)",
    });
  } catch (error) {
    const parsed = parseContractError(error);
    res.status(400).json({ success: false, error: parsed.message, errorName: parsed.errorName });
  }
});

export default router;
