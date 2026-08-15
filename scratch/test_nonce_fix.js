import { ethers } from "ethers";
import { CONTRACT_ABI, CONTRACT_ADDRESS, RPC_URL, IDENTITIES } from "../backend/src/config.js";

async function getFreshNonce(provider, address) {
  const countHex = await provider.send("eth_getTransactionCount", [address, "latest"]);
  return Number(countHex);
}

async function main() {
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const investigator = IDENTITIES.find(i => i.name === "Investigator");
  const lab = IDENTITIES.find(i => i.name === "Forensic Laboratory");
  const analyst = IDENTITIES.find(i => i.name === "Forensic Analyst");

  const wInvestigator = new ethers.Wallet(investigator.privateKey, provider);
  const wLab = new ethers.Wallet(lab.privateKey, provider);
  const wAnalyst = new ethers.Wallet(analyst.privateKey, provider);

  const cInvestigator = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, wInvestigator);
  const cLab = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, wLab);
  const cAnalyst = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, wAnalyst);

  const evidenceId = ethers.id("live-test-correct-" + Date.now());
  const hash = ethers.sha256(ethers.toUtf8Bytes("test hash"));

  console.log("1. Registering evidence with initialCustodian = FORENSIC_LAB...");
  let n = await getFreshNonce(provider, wInvestigator.address);
  let tx = await cInvestigator.registerEvidence(evidenceId, "CASE-001", hash, "Disk Image", lab.address, { nonce: n });
  let rec = await tx.wait();
  console.log("   Register tx block:", rec.blockNumber);

  console.log("2. FORENSIC_LAB calls assignInitialCustody()...");
  n = await getFreshNonce(provider, wLab.address);
  tx = await cLab.assignInitialCustody(evidenceId, { nonce: n });
  rec = await tx.wait();
  console.log("   Assign tx block:", rec.blockNumber);

  const readContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  let ev = await readContract.getEvidence(evidenceId);
  console.log("   After Assign state:", ev.state.toString(), "(IN_CUSTODY), Custodian:", ev.currentCustodian, "(LAB)");

  console.log("3. FORENSIC_LAB requests transfer to FORENSIC_ANALYST...");
  n = await getFreshNonce(provider, wLab.address);
  tx = await cLab.requestTransfer(evidenceId, analyst.address, { nonce: n });
  rec = await tx.wait();
  console.log("   Request tx block:", rec.blockNumber);

  ev = await readContract.getEvidence(evidenceId);
  console.log("   After Request state:", ev.state.toString(), "(TRANSFER_REQUESTED), Pending Transfer ID:", ev.pendingTransferId.toString());

  console.log("4. FORENSIC_ANALYST accepts transfer...");
  n = await getFreshNonce(provider, wAnalyst.address);
  tx = await cAnalyst.acceptTransfer(ev.pendingTransferId, { nonce: n });
  rec = await tx.wait();
  console.log("   Accept tx block:", rec.blockNumber);

  ev = await readContract.getEvidence(evidenceId);
  console.log("   After Accept state:", ev.state.toString(), "(RECEIVED), Custodian:", ev.currentCustodian, "(ANALYST)");

  console.log("5. FORENSIC_ANALYST calls beginAnalysis()...");
  n = await getFreshNonce(provider, wAnalyst.address);
  tx = await cAnalyst.beginAnalysis(evidenceId, { nonce: n });
  rec = await tx.wait();
  console.log("   Begin Analysis tx block:", rec.blockNumber);

  ev = await readContract.getEvidence(evidenceId);
  console.log("\n=== FINAL CONTRACT EVIDENCE STATE ===");
  console.log("State:            ", ev.state.toString(), "(UNDER_ANALYSIS)");
  console.log("Current Custodian:", ev.currentCustodian, "(ANALYST)");
  console.log("Pending Transfer: ", ev.pendingTransferId.toString(), "(0)");

  console.log("\n✓ COMPLETE LIFECYCLE SUCCEEDED ON-CHAIN!");
}

main().catch(console.error);
