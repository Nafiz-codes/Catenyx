import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, "..", ".env") });

// Load the compiled contract ABI from Hardhat artifacts
const artifactPath = resolve(__dirname, "..", "..", "artifacts", "contracts", "CatenyxEvidenceCustody.sol", "CatenyxEvidenceCustody.json");
const artifact = JSON.parse(readFileSync(artifactPath, "utf-8"));

export const CONTRACT_ABI = artifact.abi;

export const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:8545";
export const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || "";
export const PORT = process.env.PORT || 3001;

export const CORS_ORIGINS = (process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// Demo identity accounts (Hardhat deterministic keys — local dev only)
export const IDENTITIES = [
  {
    name: "Investigator",
    role: "INVESTIGATOR",
    roleIndex: 0,
    privateKey: process.env.INVESTIGATOR_PRIVATE_KEY,
    address: process.env.INVESTIGATOR_ADDRESS,
  },
  {
    name: "Forensic Laboratory",
    role: "FORENSIC_LAB",
    roleIndex: 1,
    privateKey: process.env.LAB_PRIVATE_KEY,
    address: process.env.LAB_ADDRESS,
  },
  {
    name: "Forensic Analyst",
    role: "FORENSIC_ANALYST",
    roleIndex: 2,
    privateKey: process.env.ANALYST_PRIVATE_KEY,
    address: process.env.ANALYST_ADDRESS,
  },
  {
    name: "Auditor",
    role: "AUDITOR",
    roleIndex: 3,
    privateKey: process.env.AUDITOR_PRIVATE_KEY,
    address: process.env.AUDITOR_ADDRESS,
  },
  {
    name: "Unauthorized Actor",
    role: "NONE",
    roleIndex: -1,
    privateKey: process.env.UNAUTHORIZED_PRIVATE_KEY,
    address: process.env.UNAUTHORIZED_ADDRESS,
  },
];

// Evidence state enum mapping (mirrors Solidity)
export const EVIDENCE_STATES = [
  "REGISTERED",
  "IN_CUSTODY",
  "TRANSFER_REQUESTED",
  "RECEIVED",
  "UNDER_ANALYSIS",
  "ANALYSIS_COMPLETE",
  "ARCHIVED",
];

export const EVIDENCE_STORE_PATH = resolve(__dirname, "..", "evidence-store");
