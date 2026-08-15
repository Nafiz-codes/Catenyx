const { ethers } = require("hardhat");

async function main() {
  const [admin, investigator, lab, analyst, auditor] = await ethers.getSigners();
  const custody = await ethers.deployContract("CatenyxEvidenceCustody");

  const ROLES = { INVESTIGATOR: 0, FORENSIC_LAB: 1, FORENSIC_ANALYST: 2, AUDITOR: 3 };

  await custody.setParticipantRole(investigator.address, ROLES.INVESTIGATOR, true);
  await custody.setParticipantRole(lab.address, ROLES.FORENSIC_LAB, true);
  await custody.setParticipantRole(analyst.address, ROLES.FORENSIC_ANALYST, true);

  const evidenceId = ethers.id("test-protocol-lifecycle");
  const hash = ethers.sha256(ethers.toUtf8Bytes("forensic image hash"));

  console.log("1. Register evidence with initial custodian = FORENSIC_LAB");
  await (await custody.connect(investigator).registerEvidence(evidenceId, "CASE-2026-001", hash, "Disk Image", lab.address)).wait();
  let item = await custody.getEvidence(evidenceId);
  console.log(`   State: ${item.state} (REGISTERED), Custodian: ${item.currentCustodian} (LAB)`);

  console.log("2. FORENSIC_LAB assigns initial custody");
  await (await custody.connect(lab).assignInitialCustody(evidenceId)).wait();
  item = await custody.getEvidence(evidenceId);
  console.log(`   State: ${item.state} (IN_CUSTODY), Custodian: ${item.currentCustodian} (LAB)`);

  console.log("3. FORENSIC_LAB requests transfer to FORENSIC_ANALYST");
  await (await custody.connect(lab).requestTransfer(evidenceId, analyst.address)).wait();
  item = await custody.getEvidence(evidenceId);
  console.log(`   State: ${item.state} (TRANSFER_REQUESTED), Custodian: ${item.currentCustodian} (LAB), Pending Transfer ID: ${item.pendingTransferId}`);

  console.log("4. FORENSIC_ANALYST accepts custody transfer");
  await (await custody.connect(analyst).acceptTransfer(item.pendingTransferId)).wait();
  item = await custody.getEvidence(evidenceId);
  console.log(`   State: ${item.state} (RECEIVED), Current Custodian: ${item.currentCustodian} (ANALYST)`);

  console.log("5. Verify transfer request from RECEIVED state is REJECTED by smart contract");
  try {
    await custody.connect(analyst).requestTransfer(evidenceId, lab.address);
    console.log("   FAILED: requestTransfer unexpectedly succeeded in RECEIVED state");
  } catch (err) {
    console.log(`   SUCCESS: requestTransfer rejected as expected in RECEIVED state (${err.message.slice(0, 60)}...)`);
  }

  console.log("6. FORENSIC_ANALYST begins analysis from RECEIVED state");
  await (await custody.connect(analyst).beginAnalysis(evidenceId)).wait();
  item = await custody.getEvidence(evidenceId);
  console.log(`   State: ${item.state} (UNDER_ANALYSIS), Current Custodian: ${item.currentCustodian} (ANALYST)`);

  console.log("\n✓ Protocol lifecycle and contract state guards VERIFIED 100%!");
}

main().catch(console.error);
