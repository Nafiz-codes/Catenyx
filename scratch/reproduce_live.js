const API_BASE = "http://localhost:3001";

async function main() {
  console.log("=== LIVE API END-TO-END DIAGNOSTIC REPRODUCTION ===");

  // 1. Get Network Info
  const netRes = await fetch(`${API_BASE}/api/network`).then(r => r.json());
  console.log("\n[NETWORK INFO]", netRes);

  // 2. Get Identities
  const idRes = await fetch(`${API_BASE}/api/identities`).then(r => r.json());
  console.log("\n[IDENTITIES]");
  for (const id of idRes.identities) {
    console.log(`  ${id.name.padEnd(20)} : ${id.address} (${id.role})`);
  }

  // 3. Register Evidence
  const formData = new FormData();
  const blob = new Blob(["test forensic file content"], { type: "text/plain" });
  formData.append("file", blob, "test_file.txt");
  formData.append("caseId", "CASE-LIVE-001");
  formData.append("evidenceLabel", "CTNX-LIVE-" + Date.now().toString().slice(-4));
  formData.append("evidenceType", "Disk Image");
  formData.append("initialCustodian", "Investigator");
  formData.append("identity", "Investigator");

  console.log("\n1. Registering evidence...");
  const regRes = await fetch(`${API_BASE}/api/evidence/register`, { method: "POST", body: formData }).then(r => r.json());
  console.log("   Register Result:", regRes);
  const evidenceId = regRes.evidenceId;

  // Inspect state
  let ev = await fetch(`${API_BASE}/api/evidence/${evidenceId}`).then(r => r.json());
  console.log("   After Register:", ev.evidence);

  // 4. Assign Initial Custody
  console.log("\n2. Assigning initial custody (Investigator)...");
  const assignRes = await fetch(`${API_BASE}/api/custody/assign`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity: "Investigator", evidenceId }),
  }).then(r => r.json());
  console.log("   Assign Result:", assignRes);

  ev = await fetch(`${API_BASE}/api/evidence/${evidenceId}`).then(r => r.json());
  console.log("   After Assign:", ev.evidence);

  // 5. Transfer 1: Investigator -> Forensic Laboratory
  console.log("\n3. Requesting Transfer 1: Investigator -> Forensic Laboratory...");
  const req1Res = await fetch(`${API_BASE}/api/custody/transfer/request`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity: "Investigator", evidenceId, recipientName: "Forensic Laboratory" }),
  }).then(r => r.json());
  console.log("   Req1 Result:", req1Res);

  ev = await fetch(`${API_BASE}/api/evidence/${evidenceId}`).then(r => r.json());
  console.log("   After Req1:", ev.evidence);

  const transferId1 = ev.evidence.pendingTransferId;
  console.log("\n4. Accepting Transfer 1 as Forensic Laboratory (Transfer ID #" + transferId1 + ")...");
  const acc1Res = await fetch(`${API_BASE}/api/custody/transfer/accept`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity: "Forensic Laboratory", transferId: transferId1 }),
  }).then(r => r.json());
  console.log("   Acc1 Result:", acc1Res);

  ev = await fetch(`${API_BASE}/api/evidence/${evidenceId}`).then(r => r.json());
  console.log("   After Acc1:", ev.evidence);

  // 6. Transfer 2: Forensic Laboratory -> Forensic Analyst
  console.log("\n5. Requesting Transfer 2: Forensic Laboratory -> Forensic Analyst...");
  const req2Res = await fetch(`${API_BASE}/api/custody/transfer/request`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity: "Forensic Laboratory", evidenceId, recipientName: "Forensic Analyst" }),
  }).then(r => r.json());
  console.log("   Req2 Result:", req2Res);

  ev = await fetch(`${API_BASE}/api/evidence/${evidenceId}`).then(r => r.json());
  console.log("   After Req2:", ev.evidence);

  const transferId2 = ev.evidence.pendingTransferId;
  console.log("\n6. Accepting Transfer 2 as Forensic Analyst (Transfer ID #" + transferId2 + ")...");
  const acc2Res = await fetch(`${API_BASE}/api/custody/transfer/accept`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity: "Forensic Analyst", transferId: transferId2 }),
  }).then(r => r.json());
  console.log("   Acc2 Result:", acc2Res);

  ev = await fetch(`${API_BASE}/api/evidence/${evidenceId}`).then(r => r.json());
  console.log("   After Acc2:", ev.evidence);

  // 7. Begin Analysis as Forensic Analyst
  console.log("\n7. Beginning Analysis as Forensic Analyst...");
  const beginRes = await fetch(`${API_BASE}/api/custody/analysis/begin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity: "Forensic Analyst", evidenceId }),
  }).then(r => r.json());
  console.log("   Begin Result:", beginRes);

  ev = await fetch(`${API_BASE}/api/evidence/${evidenceId}`).then(r => r.json());
  console.log("   After Begin Analysis:", ev.evidence);
}

main().catch(console.error);
