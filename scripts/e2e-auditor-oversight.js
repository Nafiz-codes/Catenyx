const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

const ROLES = { INVESTIGATOR: 0, FORENSIC_LAB: 1, FORENSIC_ANALYST: 2, AUDITOR: 3 };

function loadDeployedAddress() {
  const env = fs.readFileSync(path.join(__dirname, "..", ".env.deployed"), "utf8");
  const line = env.split(/\r?\n/).find((l) => l.startsWith("CONTRACT_ADDRESS="));
  if (!line) throw new Error("CONTRACT_ADDRESS missing from .env.deployed");
  return line.split("=")[1].trim();
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function expectCustomError(promise, name) {
  try {
    await promise;
    throw new Error(`expected ${name} but transaction succeeded`);
  } catch (err) {
    if (String(err.message).startsWith("expected ")) throw err;
    const blob = `${err.shortMessage || ""} ${err.message || ""} ${err.data || ""}`;
    assert(blob.includes(name) || blob.includes("execution reverted"), `expected ${name}, got: ${blob}`);
  }
}

async function main() {
  const address = loadDeployedAddress();
  const [, investigator, lab, analyst, auditor] = await ethers.getSigners();
  const custody = await ethers.getContractAt("CatenyxEvidenceCustody", address);

  const evidenceId = ethers.id(`auditor-e2e-${Date.now()}`);
  const evidenceHash = ethers.sha256(ethers.toUtf8Bytes("auditor-oversight-e2e"));

  await (await custody.connect(investigator).registerEvidence(evidenceId, "CASE-AUD-E2E", evidenceHash, "Disk image", investigator.address)).wait();
  await (await custody.connect(investigator).assignInitialCustody(evidenceId)).wait();
  await (await custody.connect(investigator).requestTransfer(evidenceId, lab.address)).wait();
  const t1 = (await custody.getEvidence(evidenceId)).pendingTransferId;
  await (await custody.connect(lab).acceptTransfer(t1)).wait();
  await (await custody.connect(lab).requestTransfer(evidenceId, analyst.address)).wait();
  const t2 = (await custody.getEvidence(evidenceId)).pendingTransferId;
  await (await custody.connect(analyst).acceptTransfer(t2)).wait();
  await (await custody.connect(analyst).beginAnalysis(evidenceId)).wait();
  await (await custody.connect(analyst).completeAnalysis(evidenceId)).wait();
  await (await custody.connect(analyst).archiveEvidence(evidenceId)).wait();
  console.log("lifecycle: Investigator → Lab → Analyst → archive");

  const item = await custody.connect(auditor).getEvidence(evidenceId);
  assert(item.state === 6n, `expected ARCHIVED, got ${item.state}`);
  assert(item.caseId === "CASE-AUD-E2E", "case id mismatch");
  assert(item.evidenceType === "Disk image", "type mismatch");
  assert(item.evidenceHash === evidenceHash, "hash mismatch");
  assert(item.currentCustodian === analyst.address, "custodian should be Analyst");
  assert(item.registeredAt > 0n, "missing registration timestamp");
  assert(await custody.connect(auditor).verifyIntegrity(evidenceId, evidenceHash) === true, "integrity should match");
  assert(await custody.connect(auditor).isCustodyParticipant(auditor.address) === false, "Auditor must not be a custody participant");

  const requested = await custody.connect(auditor).queryFilter(custody.filters.TransferRequested(null, evidenceId));
  const accepted = await custody.connect(auditor).queryFilter(custody.filters.TransferAccepted(null, evidenceId));
  const transitions = await custody.connect(auditor).queryFilter(custody.filters.StateTransition(evidenceId));
  assert(requested.length === 2, `expected 2 TransferRequested, got ${requested.length}`);
  assert(accepted.length === 2, `expected 2 TransferAccepted, got ${accepted.length}`);
  assert(transitions.length >= 7, `expected full state history, got ${transitions.length}`);
  console.log(`Auditor inspected metadata + ${transitions.length} state events, ${requested.length} transfer requests`);

  await expectCustomError(
    custody.connect(auditor).registerEvidence(ethers.id("aud-fail"), "CASE", evidenceHash, "File", investigator.address),
    "Unauthorized"
  );
  console.log("Auditor registerEvidence → Unauthorized");

  await expectCustomError(custody.connect(auditor).setParticipantRole(auditor.address, ROLES.INVESTIGATOR, true), "Unauthorized");
  console.log("Auditor setParticipantRole → Unauthorized");

  await expectCustomError(custody.connect(auditor).transferAdministrator(auditor.address), "Unauthorized");
  console.log("Auditor transferAdministrator → Unauthorized");

  await expectCustomError(custody.connect(auditor).archiveEvidence(evidenceId), "InvalidState");
  console.log("Auditor archiveEvidence on ARCHIVED → InvalidState (still rejected)");

  console.log("E2E PASS: Auditor read-only oversight");
}

main().catch((err) => {
  console.error("E2E FAIL:", err.shortMessage || err.message || err);
  process.exit(1);
});
