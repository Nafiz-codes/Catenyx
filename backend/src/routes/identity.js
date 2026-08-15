import { Router } from "express";
import { IDENTITIES } from "../config.js";
import * as blockchain from "../blockchain.js";

const router = Router();

/**
 * GET /api/identities
 * List all demo identities with roles and addresses.
 */
router.get("/", (req, res) => {
  const identities = IDENTITIES.map(({ name, role, roleIndex, address }) => ({
    name,
    role,
    roleIndex,
    address,
  }));
  res.json({ success: true, identities });
});

/**
 * GET /api/network
 * Get blockchain network status.
 */
router.get("/network", async (req, res) => {
  try {
    const info = await blockchain.getNetworkInfo();
    res.json({ success: true, ...info });
  } catch (error) {
    res.status(500).json({ success: false, error: "Cannot connect to blockchain network", details: error.message });
  }
});

/**
 * GET /api/evidence-list
 * Get all registered evidence items.
 */
router.get("/evidence-list", async (req, res) => {
  try {
    const items = await blockchain.getAllEvidence();
    res.json({ success: true, evidence: items });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
