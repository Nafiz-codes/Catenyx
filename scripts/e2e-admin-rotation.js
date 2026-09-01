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
  const [adminA, investigator, lab, analyst, auditor, unauthorized, adminB] = await ethers.getSigners();
  const custody = await ethers.getContractAt("CatenyxEvidenceCustody", address);

  console.log(`contract ${address}`);
  assert((await custody.administrator()) === adminA.address, "deployer should be Admin A");
  console.log(`Admin A ${adminA.address} holds administrator`);

  const probe = ethers.Wallet.createRandom().address;
  await (await custody.connect(adminA).setParticipantRole(probe, ROLES.AUDITOR, true)).wait();
  assert(await custody.hasRole(probe, ROLES.AUDITOR), "Admin A should assign roles");
  console.log("Admin A can assign participant roles");

  await expectCustomError(custody.connect(unauthorized).transferAdministrator(unauthorized.address), "Unauthorized");
  await expectCustomError(custody.connect(adminA).transferAdministrator(ethers.ZeroAddress), "InvalidAdministrator");
  console.log("unauthorized self-appoint and zero-address rejected");

  const tx = await custody.connect(adminA).transferAdministrator(adminB.address);
  const receipt = await tx.wait();
  const parsed = receipt.logs.map((log) => {
    try { return custody.interface.parseLog(log); } catch { return null; }
  }).find((p) => p && p.name === "AdministratorTransferred");
  assert(parsed, "missing AdministratorTransferred");
  assert(parsed.args.previousAdministrator === adminA.address, "event previous mismatch");
  assert(parsed.args.newAdministrator === adminB.address, "event new mismatch");
  assert(parsed.args.timestamp > 0n, "event timestamp missing");
  assert((await custody.administrator()) === adminB.address, "administrator not rotated");
  console.log(`rotated Admin A → Admin B ${adminB.address}`);

  await expectCustomError(custody.connect(adminA).setParticipantRole(probe, ROLES.AUDITOR, false), "Unauthorized");
  await expectCustomError(custody.connect(adminA).transferAdministrator(adminA.address), "Unauthorized");
  console.log("Admin A can no longer assign/revoke roles or rotate");

  await (await custody.connect(adminB).setParticipantRole(probe, ROLES.AUDITOR, false)).wait();
  assert((await custody.hasRole(probe, ROLES.AUDITOR)) === false, "Admin B revoke failed");
  await (await custody.connect(adminB).setParticipantRole(probe, ROLES.AUDITOR, true)).wait();
  assert(await custody.hasRole(probe, ROLES.AUDITOR), "Admin B grant failed");
  console.log("Admin B can assign/revoke roles");

  const evidenceId = ethers.id(`admin-rot-e2e-${Date.now()}`);
  const evidenceHash = ethers.sha256(ethers.toUtf8Bytes("admin-rotation-e2e"));
  await (await custody.connect(investigator).registerEvidence(evidenceId, "CASE-ADMIN-ROT", evidenceHash, "Disk image", investigator.address)).wait();
  await (await custody.connect(investigator).assignInitialCustody(evidenceId)).wait();
  await (await custody.connect(investigator).requestTransfer(evidenceId, lab.address)).wait();
  const pending = (await custody.getEvidence(evidenceId)).pendingTransferId;
  await (await custody.connect(lab).acceptTransfer(pending)).wait();
  await (await custody.connect(lab).requestTransfer(evidenceId, analyst.address)).wait();
  const onward = (await custody.getEvidence(evidenceId)).pendingTransferId;
  await (await custody.connect(analyst).acceptTransfer(onward)).wait();
  await (await custody.connect(analyst).beginAnalysis(evidenceId)).wait();
  await (await custody.connect(analyst).completeAnalysis(evidenceId)).wait();
  await (await custody.connect(analyst).archiveEvidence(evidenceId)).wait();
  const item = await custody.getEvidence(evidenceId);
  assert(item.state === 6n, `expected ARCHIVED, got ${item.state}`);
  assert(item.currentCustodian === analyst.address, "final custodian should be Analyst");
  console.log("Investigator → Lab → Analyst → archive succeeded after rotation");

  await expectCustomError(custody.connect(unauthorized).setParticipantRole(unauthorized.address, ROLES.INVESTIGATOR, true), "Unauthorized");
  await expectCustomError(
    custody.connect(unauthorized).registerEvidence(ethers.id("unauth"), "CASE", evidenceHash, "File", investigator.address),
    "Unauthorized"
  );
  await expectCustomError(
    custody.connect(adminB).registerEvidence(ethers.id("admin-bypass"), "CASE", evidenceHash, "File", investigator.address),
    "Unauthorized"
  );
  void auditor;
  console.log("unauthorized actors still fail; new admin cannot bypass custody registration");
  console.log("E2E PASS: administrator rotation");
}

main().catch((err) => {
  console.error("E2E FAIL:", err.shortMessage || err.message || err);
  process.exit(1);
});
