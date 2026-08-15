const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CatenyxEvidenceCustody", function () {
  const STATES = { REGISTERED: 0n, IN_CUSTODY: 1n, TRANSFER_REQUESTED: 2n, RECEIVED: 3n, UNDER_ANALYSIS: 4n, ANALYSIS_COMPLETE: 5n, ARCHIVED: 6n };
  const ROLES = { INVESTIGATOR: 0, FORENSIC_LAB: 1, FORENSIC_ANALYST: 2, AUDITOR: 3 };
  let custody, admin, investigator, lab, analyst, auditor, attacker;
  let evidenceId, evidenceHash;

  beforeEach(async function () {
    [admin, investigator, lab, analyst, auditor, attacker] = await ethers.getSigners();
    custody = await ethers.deployContract("CatenyxEvidenceCustody");
    await Promise.all([
      custody.setParticipantRole(investigator.address, ROLES.INVESTIGATOR, true),
      custody.setParticipantRole(lab.address, ROLES.FORENSIC_LAB, true),
      custody.setParticipantRole(analyst.address, ROLES.FORENSIC_ANALYST, true),
      custody.setParticipantRole(auditor.address, ROLES.AUDITOR, true)
    ]);
    evidenceId = ethers.id("evidence-001");
    evidenceHash = ethers.sha256(ethers.toUtf8Bytes("original evidence"));
  });

  async function register(id = evidenceId) {
    return custody.connect(investigator).registerEvidence(id, "CASE-2026-001", evidenceHash, "Disk image", investigator.address);
  }
  async function inCustody(id = evidenceId) { await register(id); await custody.connect(investigator).assignInitialCustody(id); }
  async function received(id = evidenceId) { await inCustody(id); await custody.connect(investigator).requestTransfer(id, analyst.address); await custody.connect(analyst).acceptTransfer(1); }
  async function analysisComplete(id = evidenceId) { await received(id); await custody.connect(analyst).beginAnalysis(id); await custody.connect(analyst).completeAnalysis(id); }

  it("TC-01 registers authorized evidence in REGISTERED state", async function () {
    await expect(register()).to.emit(custody, "EvidenceRegistered");
    const item = await custody.getEvidence(evidenceId);
    expect(item.state).to.equal(STATES.REGISTERED);
    expect(item.evidenceHash).to.equal(evidenceHash);
    expect(item.currentCustodian).to.equal(investigator.address);
  });
  it("TC-02 rejects duplicate evidence registration", async function () { await register(); await expect(register()).to.be.revertedWithCustomError(custody, "EvidenceAlreadyExists"); });
  it("TC-03 permits a valid transfer request", async function () { await inCustody(); await expect(custody.connect(investigator).requestTransfer(evidenceId, lab.address)).to.emit(custody, "TransferRequested"); expect((await custody.getEvidence(evidenceId)).state).to.equal(STATES.TRANSFER_REQUESTED); });
  it("TC-04 / core attack demo rejects a malicious non-custodian transfer", async function () { await inCustody(); await expect(custody.connect(attacker).requestTransfer(evidenceId, lab.address)).to.be.revertedWithCustomError(custody, "Unauthorized"); });
  it("TC-05 rejects an unauthorized transfer recipient", async function () { await inCustody(); await expect(custody.connect(investigator).requestTransfer(evidenceId, attacker.address)).to.be.revertedWithCustomError(custody, "InvalidRecipient"); });
  it("TC-06 accepts a transfer only through the designated recipient", async function () { await inCustody(); await custody.connect(investigator).requestTransfer(evidenceId, lab.address); await expect(custody.connect(lab).acceptTransfer(1)).to.emit(custody, "TransferAccepted"); const item = await custody.getEvidence(evidenceId); expect(item.state).to.equal(STATES.RECEIVED); expect(item.currentCustodian).to.equal(lab.address); });
  it("TC-07 rejects acceptance by the wrong recipient", async function () { await inCustody(); await custody.connect(investigator).requestTransfer(evidenceId, lab.address); await expect(custody.connect(analyst).acceptTransfer(1)).to.be.revertedWithCustomError(custody, "NotDesignatedRecipient"); });
  it("TC-08 rejects duplicate transfer acceptance", async function () { await inCustody(); await custody.connect(investigator).requestTransfer(evidenceId, lab.address); await custody.connect(lab).acceptTransfer(1); await expect(custody.connect(lab).acceptTransfer(1)).to.be.revertedWithCustomError(custody, "TransferAlreadyAccepted"); });
  it("TC-09 keeps custody unchanged while a transfer is pending", async function () { await inCustody(); await custody.connect(investigator).requestTransfer(evidenceId, lab.address); const item = await custody.getEvidence(evidenceId); expect(item.currentCustodian).to.equal(investigator.address); expect(item.state).to.equal(STATES.TRANSFER_REQUESTED); });
  it("TC-10 rejects analysis before receipt", async function () { await inCustody(); await expect(custody.connect(analyst).beginAnalysis(evidenceId)).to.be.revertedWithCustomError(custody, "InvalidState"); });
  it("TC-11 starts analysis after an analyst receives custody", async function () { await received(); await expect(custody.connect(analyst).beginAnalysis(evidenceId)).to.emit(custody, "AnalysisStarted"); expect((await custody.getEvidence(evidenceId)).state).to.equal(STATES.UNDER_ANALYSIS); });
  it("TC-12 rejects analysis completion before analysis starts", async function () { await received(); await expect(custody.connect(analyst).completeAnalysis(evidenceId)).to.be.revertedWithCustomError(custody, "InvalidState"); });
  it("TC-13 completes analysis by the custodial analyst", async function () { await received(); await custody.connect(analyst).beginAnalysis(evidenceId); await expect(custody.connect(analyst).completeAnalysis(evidenceId)).to.emit(custody, "AnalysisCompleted"); expect((await custody.getEvidence(evidenceId)).state).to.equal(STATES.ANALYSIS_COMPLETE); });
  it("TC-14 rejects archival before analysis completion", async function () { await received(); await expect(custody.connect(analyst).archiveEvidence(evidenceId)).to.be.revertedWithCustomError(custody, "InvalidState"); });
  it("TC-15 archives completed evidence", async function () { await analysisComplete(); await expect(custody.connect(analyst).archiveEvidence(evidenceId)).to.emit(custody, "EvidenceArchived"); expect((await custody.getEvidence(evidenceId)).state).to.equal(STATES.ARCHIVED); });
  it("TC-16 prevents archived evidence from transitioning again", async function () { await analysisComplete(); await custody.connect(analyst).archiveEvidence(evidenceId); await expect(custody.connect(analyst).requestTransfer(evidenceId, lab.address)).to.be.revertedWithCustomError(custody, "InvalidState"); });
  it("TC-17 returns true when the integrity hash matches", async function () { await register(); expect(await custody.verifyIntegrity(evidenceId, evidenceHash)).to.equal(true); });
  it("TC-18 returns false when the SHA-256 integrity hash differs", async function () { await register(); expect(await custody.verifyIntegrity(evidenceId, ethers.sha256(ethers.toUtf8Bytes("modified evidence")))).to.equal(false); });
  it("TC-19 rejects unauthorized state-changing operations", async function () { await expect(custody.connect(attacker).registerEvidence(evidenceId, "CASE", evidenceHash, "File", attacker.address)).to.be.revertedWithCustomError(custody, "Unauthorized"); await expect(custody.connect(attacker).setParticipantRole(attacker.address, ROLES.INVESTIGATOR, true)).to.be.revertedWithCustomError(custody, "Unauthorized"); });
  it("TC-20 / lifecycle demo rejects REGISTERED or IN_CUSTODY to ANALYSIS_COMPLETE", async function () { await register(); await expect(custody.connect(analyst).completeAnalysis(evidenceId)).to.be.revertedWithCustomError(custody, "InvalidState"); await custody.connect(investigator).assignInitialCustody(evidenceId); await expect(custody.connect(analyst).completeAnalysis(evidenceId)).to.be.revertedWithCustomError(custody, "InvalidState"); });
  it("TC-21 rejects initial custody assignment by an unauthorized participant", async function () { await register(); await expect(custody.connect(attacker).assignInitialCustody(evidenceId)).to.be.revertedWithCustomError(custody, "NotDesignatedInitialCustodian"); });
  it("TC-22 permits only the designated initial custodian to activate custody", async function () { await custody.connect(investigator).registerEvidence(evidenceId, "CASE-2026-001", evidenceHash, "Disk image", lab.address); await expect(custody.connect(investigator).assignInitialCustody(evidenceId)).to.be.revertedWithCustomError(custody, "NotDesignatedInitialCustodian"); await custody.connect(lab).assignInitialCustody(evidenceId); expect((await custody.getEvidence(evidenceId)).state).to.equal(STATES.IN_CUSTODY); });
  it("TC-23 keeps the registered evidence hash unchanged through the complete lifecycle", async function () { await analysisComplete(); await custody.connect(analyst).archiveEvidence(evidenceId); const item = await custody.getEvidence(evidenceId); expect(item.evidenceHash).to.equal(evidenceHash); expect(await custody.verifyIntegrity(evidenceId, evidenceHash)).to.equal(true); });
  it("TC-24 reports a SHA-256 fingerprint for modified evidence as a mismatch", async function () { await register(); const modifiedHash = ethers.sha256(ethers.toUtf8Bytes("modified evidence")); expect(await custody.verifyIntegrity(evidenceId, modifiedHash)).to.equal(false); });
  it("TC-25 rejects participant-role modification by a non-administrator", async function () { await expect(custody.connect(attacker).setParticipantRole(attacker.address, ROLES.INVESTIGATOR, true)).to.be.revertedWithCustomError(custody, "Unauthorized"); });
});
