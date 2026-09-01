const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CatenyxEvidenceCustody", function () {
  const STATES = { REGISTERED: 0n, IN_CUSTODY: 1n, TRANSFER_REQUESTED: 2n, RECEIVED: 3n, UNDER_ANALYSIS: 4n, ANALYSIS_COMPLETE: 5n, ARCHIVED: 6n };
  const ROLES = { INVESTIGATOR: 0, FORENSIC_LAB: 1, FORENSIC_ANALYST: 2, AUDITOR: 3 };
  let custody, admin, investigator, lab, analyst, auditor, attacker, adminB;
  let evidenceId, evidenceHash;

  beforeEach(async function () {
    [admin, investigator, lab, analyst, auditor, attacker, adminB] = await ethers.getSigners();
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
  async function receivedByLab(id = evidenceId) {
    await inCustody(id);
    await custody.connect(investigator).requestTransfer(id, lab.address);
    await custody.connect(lab).acceptTransfer(1);
  }
  async function receivedByAnalystViaLab(id = evidenceId) {
    await receivedByLab(id);
    await custody.connect(lab).requestTransfer(id, analyst.address);
    await custody.connect(analyst).acceptTransfer(2);
  }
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
  it("TC-26 permits Lab to request onward transfer from RECEIVED", async function () {
    await receivedByLab();
    await expect(custody.connect(lab).requestTransfer(evidenceId, analyst.address)).to.emit(custody, "TransferRequested");
    const item = await custody.getEvidence(evidenceId);
    expect(item.state).to.equal(STATES.TRANSFER_REQUESTED);
    expect(item.currentCustodian).to.equal(lab.address);
    expect(item.pendingTransferId).to.equal(2n);
  });
  it("TC-27 transfers Lab custody to Analyst only after Analyst accepts", async function () {
    await receivedByLab();
    await custody.connect(lab).requestTransfer(evidenceId, analyst.address);
    expect((await custody.getEvidence(evidenceId)).currentCustodian).to.equal(lab.address);
    await expect(custody.connect(analyst).acceptTransfer(2)).to.emit(custody, "TransferAccepted");
    const item = await custody.getEvidence(evidenceId);
    expect(item.state).to.equal(STATES.RECEIVED);
    expect(item.currentCustodian).to.equal(analyst.address);
    expect(item.pendingTransferId).to.equal(0n);
  });
  it("TC-28 rejects Lab beginAnalysis while holding RECEIVED custody", async function () {
    await receivedByLab();
    await expect(custody.connect(lab).beginAnalysis(evidenceId)).to.be.revertedWithCustomError(custody, "Unauthorized");
  });
  it("TC-29 rejects Analyst beginAnalysis before Lab transfers custody", async function () {
    await receivedByLab();
    await expect(custody.connect(analyst).beginAnalysis(evidenceId)).to.be.revertedWithCustomError(custody, "Unauthorized");
  });
  it("TC-30 rejects a non-custodian transfer request from Lab RECEIVED state", async function () {
    await receivedByLab();
    await expect(custody.connect(attacker).requestTransfer(evidenceId, analyst.address)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await expect(custody.connect(investigator).requestTransfer(evidenceId, analyst.address)).to.be.revertedWithCustomError(custody, "Unauthorized");
  });
  it("TC-31 rejects an unauthorized recipient on Lab onward transfer", async function () {
    await receivedByLab();
    await expect(custody.connect(lab).requestTransfer(evidenceId, attacker.address)).to.be.revertedWithCustomError(custody, "InvalidRecipient");
  });
  it("TC-32 rejects wrong-recipient acceptance of Lab → Analyst transfer", async function () {
    await receivedByLab();
    await custody.connect(lab).requestTransfer(evidenceId, analyst.address);
    await expect(custody.connect(investigator).acceptTransfer(2)).to.be.revertedWithCustomError(custody, "NotDesignatedRecipient");
  });
  it("TC-33 completes Investigator → Lab → Analyst → analysis → archive", async function () {
    await receivedByAnalystViaLab();
    await expect(custody.connect(analyst).beginAnalysis(evidenceId)).to.emit(custody, "AnalysisStarted");
    await expect(custody.connect(analyst).completeAnalysis(evidenceId)).to.emit(custody, "AnalysisCompleted");
    await expect(custody.connect(analyst).archiveEvidence(evidenceId)).to.emit(custody, "EvidenceArchived");
    const item = await custody.getEvidence(evidenceId);
    expect(item.state).to.equal(STATES.ARCHIVED);
    expect(item.currentCustodian).to.equal(analyst.address);
    expect(item.evidenceHash).to.equal(evidenceHash);
  });
  it("TC-34 still rejects requestTransfer from UNDER_ANALYSIS and ARCHIVED", async function () {
    await receivedByAnalystViaLab();
    await custody.connect(analyst).beginAnalysis(evidenceId);
    await expect(custody.connect(analyst).requestTransfer(evidenceId, lab.address)).to.be.revertedWithCustomError(custody, "InvalidState");
    await custody.connect(analyst).completeAnalysis(evidenceId);
    await custody.connect(analyst).archiveEvidence(evidenceId);
    await expect(custody.connect(analyst).requestTransfer(evidenceId, lab.address)).to.be.revertedWithCustomError(custody, "InvalidState");
  });

  it("TC-35 permits the current custodian to cancel a pending transfer", async function () {
    await inCustody();
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    const tx = await custody.connect(investigator).cancelTransfer(1);
    await expect(tx).to.emit(custody, "TransferCancelled");
    const item = await custody.getEvidence(evidenceId);
    expect(item.state).to.equal(STATES.IN_CUSTODY);
    expect(item.pendingTransferId).to.equal(0n);
    const transfer = await custody.getTransfer(1);
    expect(transfer.cancelled).to.equal(true);
    expect(transfer.accepted).to.equal(false);
  });

  it("TC-36 rejects cancellation by unauthorized actors", async function () {
    await inCustody();
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    await expect(custody.connect(attacker).cancelTransfer(1)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await expect(custody.connect(lab).cancelTransfer(1)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await expect(custody.connect(analyst).cancelTransfer(1)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await expect(custody.connect(auditor).cancelTransfer(1)).to.be.revertedWithCustomError(custody, "Unauthorized");
    const item = await custody.getEvidence(evidenceId);
    expect(item.state).to.equal(STATES.TRANSFER_REQUESTED);
    expect(item.currentCustodian).to.equal(investigator.address);
  });

  it("TC-37 rejects cancellation after the recipient has accepted", async function () {
    await inCustody();
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    await custody.connect(lab).acceptTransfer(1);
    await expect(custody.connect(investigator).cancelTransfer(1)).to.be.revertedWithCustomError(custody, "TransferAlreadyAccepted");
    await expect(custody.connect(lab).cancelTransfer(1)).to.be.revertedWithCustomError(custody, "TransferAlreadyAccepted");
  });

  it("TC-38 rejects cancellation when no pending transfer exists", async function () {
    await inCustody();
    await expect(custody.connect(investigator).cancelTransfer(1)).to.be.revertedWithCustomError(custody, "TransferNotFound");
    await expect(custody.connect(investigator).cancelTransfer(99)).to.be.revertedWithCustomError(custody, "TransferNotFound");
  });

  it("TC-39 keeps evidence with the current custodian after cancellation", async function () {
    await inCustody();
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    await custody.connect(investigator).cancelTransfer(1);
    const item = await custody.getEvidence(evidenceId);
    expect(item.currentCustodian).to.equal(investigator.address);
    expect(item.state).to.equal(STATES.IN_CUSTODY);
  });

  it("TC-40 restores RECEIVED after cancelling an onward Lab transfer", async function () {
    await receivedByLab();
    await custody.connect(lab).requestTransfer(evidenceId, analyst.address);
    expect((await custody.getEvidence(evidenceId)).state).to.equal(STATES.TRANSFER_REQUESTED);
    await custody.connect(lab).cancelTransfer(2);
    const item = await custody.getEvidence(evidenceId);
    expect(item.state).to.equal(STATES.RECEIVED);
    expect(item.currentCustodian).to.equal(lab.address);
    expect(item.pendingTransferId).to.equal(0n);
  });

  it("TC-41 allows a new transfer after cancellation and rejects the cancelled request", async function () {
    await inCustody();
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    await custody.connect(investigator).cancelTransfer(1);
    await expect(custody.connect(investigator).requestTransfer(evidenceId, lab.address)).to.emit(custody, "TransferRequested");
    expect((await custody.getEvidence(evidenceId)).state).to.equal(STATES.TRANSFER_REQUESTED);
    expect((await custody.getEvidence(evidenceId)).pendingTransferId).to.equal(2n);
    await expect(custody.connect(lab).acceptTransfer(1)).to.be.revertedWithCustomError(custody, "TransferAlreadyCancelled");
    await expect(custody.connect(lab).acceptTransfer(2)).to.emit(custody, "TransferAccepted");
    const item = await custody.getEvidence(evidenceId);
    expect(item.state).to.equal(STATES.RECEIVED);
    expect(item.currentCustodian).to.equal(lab.address);
  });

  it("TC-42 emits TransferCancelled with transfer ID, evidence ID, actor, and timestamp", async function () {
    await inCustody();
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    const tx = await custody.connect(investigator).cancelTransfer(1);
    const receipt = await tx.wait();
    const parsed = receipt.logs.map((log) => {
      try { return custody.interface.parseLog(log); } catch { return null; }
    }).find((p) => p && p.name === "TransferCancelled");
    expect(parsed).to.not.equal(undefined);
    expect(parsed.args.transferId).to.equal(1n);
    expect(parsed.args.evidenceId).to.equal(evidenceId);
    expect(parsed.args.actor).to.equal(investigator.address);
    expect(parsed.args.timestamp).to.be.gt(0n);
  });

  it("TC-43 rejects a second cancellation of the same transfer", async function () {
    await inCustody();
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    await custody.connect(investigator).cancelTransfer(1);
    await expect(custody.connect(investigator).cancelTransfer(1)).to.be.revertedWithCustomError(custody, "TransferAlreadyCancelled");
  });

  it("TC-44 existing bilateral transfer still works after the cancel path exists", async function () {
    await inCustody();
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    await expect(custody.connect(lab).acceptTransfer(1)).to.emit(custody, "TransferAccepted");
    const item = await custody.getEvidence(evidenceId);
    expect(item.state).to.equal(STATES.RECEIVED);
    expect(item.currentCustodian).to.equal(lab.address);
  });

  it("TC-45 full path: cancel then new transfer then Lab→Analyst analysis archive", async function () {
    await inCustody();
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    await custody.connect(investigator).cancelTransfer(1);
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    await expect(custody.connect(lab).acceptTransfer(1)).to.be.revertedWithCustomError(custody, "TransferAlreadyCancelled");
    await custody.connect(lab).acceptTransfer(2);
    await custody.connect(lab).requestTransfer(evidenceId, analyst.address);
    await custody.connect(analyst).acceptTransfer(3);
    await custody.connect(analyst).beginAnalysis(evidenceId);
    await custody.connect(analyst).completeAnalysis(evidenceId);
    await custody.connect(analyst).archiveEvidence(evidenceId);
    const item = await custody.getEvidence(evidenceId);
    expect(item.state).to.equal(STATES.ARCHIVED);
    expect(item.currentCustodian).to.equal(analyst.address);
    await expect(custody.connect(lab).acceptTransfer(1)).to.be.revertedWithCustomError(custody, "TransferAlreadyCancelled");
  });

  it("TC-46 rotates administrator from the current administrator", async function () {
    expect(await custody.administrator()).to.equal(admin.address);
    await expect(custody.connect(admin).transferAdministrator(adminB.address)).to.emit(custody, "AdministratorTransferred");
    expect(await custody.administrator()).to.equal(adminB.address);
  });

  it("TC-47 rejects administrator rotation by non-administrators", async function () {
    await expect(custody.connect(attacker).transferAdministrator(attacker.address)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await expect(custody.connect(investigator).transferAdministrator(investigator.address)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await expect(custody.connect(adminB).transferAdministrator(adminB.address)).to.be.revertedWithCustomError(custody, "Unauthorized");
    expect(await custody.administrator()).to.equal(admin.address);
  });

  it("TC-48 rejects rotation to the zero address", async function () {
    await expect(custody.connect(admin).transferAdministrator(ethers.ZeroAddress)).to.be.revertedWithCustomError(custody, "InvalidAdministrator");
    expect(await custody.administrator()).to.equal(admin.address);
  });

  it("TC-49 revokes role-management authority from the previous administrator immediately", async function () {
    await custody.connect(admin).transferAdministrator(adminB.address);
    await expect(custody.connect(admin).setParticipantRole(attacker.address, ROLES.INVESTIGATOR, true)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await expect(custody.connect(admin).transferAdministrator(admin.address)).to.be.revertedWithCustomError(custody, "Unauthorized");
  });

  it("TC-50 grants role-management authority to the new administrator", async function () {
    const extra = attacker;
    await custody.connect(admin).transferAdministrator(adminB.address);
    await expect(custody.connect(adminB).setParticipantRole(extra.address, ROLES.INVESTIGATOR, true)).to.emit(custody, "ParticipantRoleUpdated");
    expect(await custody.hasRole(extra.address, ROLES.INVESTIGATOR)).to.equal(true);
    await expect(custody.connect(adminB).setParticipantRole(extra.address, ROLES.INVESTIGATOR, false)).to.emit(custody, "ParticipantRoleUpdated");
    expect(await custody.hasRole(extra.address, ROLES.INVESTIGATOR)).to.equal(false);
  });

  it("TC-51 keeps custody lifecycle and admin bypass protections after rotation", async function () {
    await custody.connect(admin).transferAdministrator(adminB.address);
    await receivedByAnalystViaLab();
    await custody.connect(analyst).beginAnalysis(evidenceId);
    await custody.connect(analyst).completeAnalysis(evidenceId);
    await custody.connect(analyst).archiveEvidence(evidenceId);
    expect((await custody.getEvidence(evidenceId)).state).to.equal(STATES.ARCHIVED);
    await expect(custody.connect(adminB).registerEvidence(ethers.id("admin-bypass"), "CASE", evidenceHash, "File", investigator.address)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await expect(custody.connect(adminB).assignInitialCustody(evidenceId)).to.be.revertedWithCustomError(custody, "InvalidState");
    await expect(custody.connect(attacker).setParticipantRole(attacker.address, ROLES.INVESTIGATOR, true)).to.be.revertedWithCustomError(custody, "Unauthorized");
  });

  it("TC-52 emits AdministratorTransferred with previous admin, new admin, and timestamp", async function () {
    const tx = await custody.connect(admin).transferAdministrator(adminB.address);
    const receipt = await tx.wait();
    const parsed = receipt.logs.map((log) => {
      try { return custody.interface.parseLog(log); } catch { return null; }
    }).find((p) => p && p.name === "AdministratorTransferred");
    expect(parsed).to.not.equal(undefined);
    expect(parsed.args.previousAdministrator).to.equal(admin.address);
    expect(parsed.args.newAdministrator).to.equal(adminB.address);
    expect(parsed.args.timestamp).to.be.gt(0n);
  });

  it("TC-53 supports repeated administrator rotation", async function () {
    await custody.connect(admin).transferAdministrator(adminB.address);
    expect(await custody.administrator()).to.equal(adminB.address);
    await custody.connect(adminB).transferAdministrator(attacker.address);
    expect(await custody.administrator()).to.equal(attacker.address);
    await expect(custody.connect(adminB).setParticipantRole(lab.address, ROLES.FORENSIC_LAB, false)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await expect(custody.connect(attacker).setParticipantRole(lab.address, ROLES.FORENSIC_LAB, false)).to.emit(custody, "ParticipantRoleUpdated");
    expect(await custody.hasRole(lab.address, ROLES.FORENSIC_LAB)).to.equal(false);
    await custody.connect(attacker).setParticipantRole(lab.address, ROLES.FORENSIC_LAB, true);
  });

  it("TC-54 Auditor can read evidence metadata", async function () {
    await register();
    const item = await custody.connect(auditor).getEvidence(evidenceId);
    expect(item.id).to.equal(evidenceId);
    expect(item.caseId).to.equal("CASE-2026-001");
    expect(item.evidenceType).to.equal("Disk image");
    expect(item.evidenceHash).to.equal(evidenceHash);
    expect(item.state).to.equal(STATES.REGISTERED);
    expect(item.currentCustodian).to.equal(investigator.address);
    expect(item.registeredAt).to.be.gt(0n);
    expect(await custody.connect(auditor).verifyIntegrity(evidenceId, evidenceHash)).to.equal(true);
    expect(await custody.connect(auditor).hasRole(auditor.address, ROLES.AUDITOR)).to.equal(true);
    expect(await custody.connect(auditor).isCustodyParticipant(auditor.address)).to.equal(false);
  });

  it("TC-55 Auditor can inspect custody and transfer history from events", async function () {
    await inCustody();
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    await custody.connect(investigator).cancelTransfer(1);
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    await custody.connect(lab).acceptTransfer(2);
    const requested = await custody.connect(auditor).queryFilter(custody.filters.TransferRequested(null, evidenceId));
    const accepted = await custody.connect(auditor).queryFilter(custody.filters.TransferAccepted(null, evidenceId));
    const cancelled = await custody.connect(auditor).queryFilter(custody.filters.TransferCancelled(null, evidenceId));
    const transitions = await custody.connect(auditor).queryFilter(custody.filters.StateTransition(evidenceId));
    expect(requested.length).to.equal(2);
    expect(cancelled.length).to.equal(1);
    expect(accepted.length).to.equal(1);
    expect(transitions.length).to.be.gte(4);
    const transfer = await custody.connect(auditor).getTransfer(1);
    expect(transfer.cancelled).to.equal(true);
    expect(transfer.accepted).to.equal(false);
  });

  it("TC-56 Auditor cannot perform any state-changing protocol operation", async function () {
    await expect(custody.connect(auditor).registerEvidence(ethers.id("aud-reg"), "CASE", evidenceHash, "File", investigator.address)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await register();
    await expect(custody.connect(auditor).assignInitialCustody(evidenceId)).to.be.revertedWithCustomError(custody, "NotDesignatedInitialCustodian");
    await custody.connect(investigator).assignInitialCustody(evidenceId);
    await expect(custody.connect(auditor).requestTransfer(evidenceId, lab.address)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    await expect(custody.connect(auditor).acceptTransfer(1)).to.be.revertedWithCustomError(custody, "NotDesignatedRecipient");
    await expect(custody.connect(auditor).cancelTransfer(1)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await custody.connect(lab).acceptTransfer(1);
    await custody.connect(lab).requestTransfer(evidenceId, analyst.address);
    await custody.connect(analyst).acceptTransfer(2);
    await expect(custody.connect(auditor).beginAnalysis(evidenceId)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await custody.connect(analyst).beginAnalysis(evidenceId);
    await expect(custody.connect(auditor).completeAnalysis(evidenceId)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await custody.connect(analyst).completeAnalysis(evidenceId);
    await expect(custody.connect(auditor).archiveEvidence(evidenceId)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await expect(custody.connect(auditor).setParticipantRole(attacker.address, ROLES.INVESTIGATOR, true)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await expect(custody.connect(auditor).transferAdministrator(auditor.address)).to.be.revertedWithCustomError(custody, "Unauthorized");
    expect((await custody.getEvidence(evidenceId)).state).to.equal(STATES.ANALYSIS_COMPLETE);
    expect(await custody.administrator()).to.equal(admin.address);
  });

  it("TC-57 Investigator → Lab → Analyst → archive still works with Auditor present", async function () {
    await receivedByAnalystViaLab();
    await custody.connect(analyst).beginAnalysis(evidenceId);
    await custody.connect(analyst).completeAnalysis(evidenceId);
    await custody.connect(analyst).archiveEvidence(evidenceId);
    const item = await custody.connect(auditor).getEvidence(evidenceId);
    expect(item.state).to.equal(STATES.ARCHIVED);
    expect(item.currentCustodian).to.equal(analyst.address);
  });

  it("TC-58 cancellation workflow still works with Auditor present", async function () {
    await inCustody();
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    await expect(custody.connect(auditor).cancelTransfer(1)).to.be.revertedWithCustomError(custody, "Unauthorized");
    await custody.connect(investigator).cancelTransfer(1);
    await custody.connect(investigator).requestTransfer(evidenceId, lab.address);
    await custody.connect(lab).acceptTransfer(2);
    expect((await custody.getEvidence(evidenceId)).state).to.equal(STATES.RECEIVED);
    expect((await custody.getEvidence(evidenceId)).currentCustodian).to.equal(lab.address);
  });
});
