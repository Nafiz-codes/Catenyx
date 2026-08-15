const { ethers } = require("hardhat");

async function main() {
  const [admin, investigator, lab, analyst, auditor, attacker] = await ethers.getSigners();
  const custody = await ethers.deployContract("CatenyxEvidenceCustody");

  console.log("--- TEST 1: Unauthorized ---");
  try {
    await custody.connect(attacker).registerEvidence(ethers.id("1"), "CASE", ethers.sha256(ethers.toUtf8Bytes("x")), "Disk image", attacker.address);
  } catch (err) {
    printErr(err);
  }

  console.log("\n--- TEST 2: InvalidState ---");
  try {
    await custody.setParticipantRole(investigator.address, 0, true);
    await custody.connect(investigator).registerEvidence(ethers.id("2"), "CASE", ethers.sha256(ethers.toUtf8Bytes("x")), "Disk image", investigator.address);
    // State is REGISTERED. Try to begin analysis (requires RECEIVED)
    await custody.connect(investigator).beginAnalysis(ethers.id("2"));
  } catch (err) {
    printErr(err);
  }
}

function printErr(err) {
  console.log("err.name:", err.name);
  console.log("err.errorName:", err.errorName);
  console.log("err.errorArgs:", err.errorArgs);
  console.log("err.revert:", err.revert);
  console.log("err.shortMessage:", err.shortMessage);
  console.log("err.message:", err.message);
  console.log("err.data:", err.data);
  console.log("err.info:", err.info);
  if (err.info && err.info.error) {
    console.log("err.info.error:", err.info.error);
  }
}

main().catch(console.error);
