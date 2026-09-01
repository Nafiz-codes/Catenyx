import { Router } from "express";
import { createHash } from "crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { resolve } from "path";
import multer from "multer";
import { ethers } from "ethers";
import { EVIDENCE_STORE_PATH } from "../config.js";
import * as blockchain from "../blockchain.js";
import { parseContractError } from "../errors.js";
import { requireSession } from "../session.js";

const router = Router();

// Configure file upload — store to evidence-store/
mkdirSync(EVIDENCE_STORE_PATH, { recursive: true });
const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB limit

/**
 * POST /api/evidence/register
 * Register evidence: upload file → SHA-256 hash → on-chain registration.
 * Body (multipart): file, caseId, evidenceType, initialCustodian (identity name), evidenceLabel
 * Signer is the bound demo session, not a client identity field.
 */
router.post("/register", requireSession, upload.single("file"), async (req, res) => {
  try {
    const identity = req.sessionIdentity;
    const { caseId, evidenceType, initialCustodian, evidenceLabel } = req.body;

    if (!req.file) return res.status(400).json({ error: "No file provided" });
    if (!caseId || !evidenceType || !initialCustodian) {
      return res.status(400).json({ error: "Missing required fields: caseId, evidenceType, initialCustodian" });
    }

    // Step 1: SHA-256 hash
    const sha256Hash = createHash("sha256").update(req.file.buffer).digest("hex");
    const evidenceHashBytes32 = "0x" + sha256Hash;

    // Step 2: Generate evidence ID from label or auto-generate
    const label = evidenceLabel || `evidence-${Date.now()}`;
    const evidenceId = ethers.id(label); // keccak256

    // Step 3: Save file off-chain
    const filePath = resolve(EVIDENCE_STORE_PATH, `${label}_${req.file.originalname}`);
    writeFileSync(filePath, req.file.buffer);

    // Step 4: Find the initial custodian address
    const { IDENTITIES } = await import("../config.js");
    const custodianIdentity = IDENTITIES.find(i => i.name === initialCustodian);
    if (!custodianIdentity) {
      return res.status(400).json({ error: `Unknown initial custodian: ${initialCustodian}` });
    }

    // Step 5: Register on-chain
    const { tx, receipt } = await blockchain.registerEvidence(
      identity,
      evidenceId,
      caseId,
      evidenceHashBytes32,
      evidenceType,
      custodianIdentity.address
    );

    res.json({
      success: true,
      evidenceId,
      evidenceLabel: label,
      caseId,
      evidenceType,
      sha256: sha256Hash,
      evidenceHash: evidenceHashBytes32,
      initialCustodian: custodianIdentity.address,
      initialCustodianName: initialCustodian,
      transaction: {
        hash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      },
    });
  } catch (error) {
    const parsed = parseContractError(error);
    res.status(400).json({
      success: false,
      error: parsed.message,
      errorName: parsed.errorName,
      rule: parsed.rule,
    });
  }
});

/**
 * GET /api/evidence/:id
 * Get evidence record from the blockchain.
 */
router.get("/:id", async (req, res) => {
  try {
    const evidence = await blockchain.getEvidence(req.params.id);
    res.json({ success: true, evidence });
  } catch (error) {
    const parsed = parseContractError(error);
    res.status(404).json({ success: false, error: parsed.message, errorName: parsed.errorName });
  }
});

/**
 * GET /api/evidence/:id/timeline
 * Get the full custody timeline from event logs.
 */
router.get("/:id/timeline", async (req, res) => {
  try {
    const timeline = await blockchain.getEvidenceTimeline(req.params.id);
    res.json({ success: true, timeline });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/evidence/:id/verify
 * Re-upload file, hash it, compare with on-chain hash.
 */
router.post("/:id/verify", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file provided" });

    const sha256Hash = createHash("sha256").update(req.file.buffer).digest("hex");
    const suppliedHash = "0x" + sha256Hash;

    const match = await blockchain.verifyIntegrity(req.params.id, suppliedHash);

    const evidence = await blockchain.getEvidence(req.params.id);

    res.json({
      success: true,
      match,
      suppliedHash,
      registeredHash: evidence.evidenceHash,
      status: match ? "INTEGRITY_VERIFIED" : "INTEGRITY_VIOLATION",
    });
  } catch (error) {
    const parsed = parseContractError(error);
    res.status(400).json({ success: false, error: parsed.message, errorName: parsed.errorName });
  }
});

export default router;
