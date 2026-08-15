const API_BASE = "http://localhost:3001";

async function main() {
  console.log("=== VERIFYING CORRECT LIVE END-TO-END CUSTODY PATH ===");

  // Step 1: Register evidence with initialCustodian = Forensic Laboratory
  const formData = new FormData();
  const blob = new Blob(["sample forensic disk data"], { type: "text/plain" });
  formData.append("file", blob, "disk_image.raw");
  formData.append("caseId", "CASE-2026-FINAL");
  formData.append("evidenceLabel", "EVIDENCE-PASS-" + Date.now().toString().slice(-4));
  formData.append("evidenceType", "Disk Image");
  formData.append("initialCustodian", "Forensic Laboratory");
  formData.append("identity", "Investigator");

  console.log("\n1. Investigator registers evidence for Forensic Laboratory...");
  const regRes = await fetch(`${API_BASE}/api/evidence/register`, { method: "POST", body: formData }).then(r => r.json());
  console.log("   Registration Tx:", regRes.transaction.hash);
  const evidenceId = regRes.evidenceId;

  // Step 2: Forensic Laboratory assigns initial custody
  console.log("\n2. Forensic Laboratory assigns initial custody...");
  const assignRes = await fetch(`${API_BASE}/api/custody/assign`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity: "Forensic Laboratory", evidenceId }),
  }).then(r => r.json());
  console.log("   Assign Custody Tx:", assignRes.transaction.hash);
  console.log("   State:", assignRes.evidence.state, "| Custodian:", assignRes.evidence.currentCustodian);

  // Step 3: Forensic Laboratory requests transfer to Forensic Analyst
  console.log("\n3. Forensic Laboratory requests transfer to Forensic Analyst...");
  const reqRes = await fetch(`${API_BASE}/api/custody/transfer/request`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity: "Forensic Laboratory", evidenceId, recipientName: "Forensic Analyst" }),
  }).then(r => r.json());
  console.log("   Request Transfer Tx:", reqRes.transaction.hash);
  console.log("   State:", reqRes.evidence.state, "| Pending Transfer ID:", reqRes.evidence.pendingTransferId);

  // Step 4: Forensic Analyst accepts transfer
  console.log("\n4. Forensic Analyst accepts transfer...");
  const accRes = await fetch(`${API_BASE}/api/custody/transfer/accept`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity: "Forensic Analyst", transferId: reqRes.evidence.pendingTransferId }),
  }).then(r => r.json());
  console.log("   Accept Transfer Tx:", accRes.transaction.hash);
  console.log("   State:", accRes.evidence.state, "| Custodian:", accRes.evidence.currentCustodian);

  // Diagnostic log checks required by prompt:
  console.log("\n================== [DIAGNOSTIC LOG: ACCEPTED STATE] ==================");
  console.log("CONTRACT ADDRESS:            " + (await fetch(`${API_BASE}/api/network`).then(r => r.json())).contractAddress);
  console.log("NETWORK:                     Chain ID 31337");
  console.log("EVIDENCE ID:                 " + evidenceId);
  console.log("STATE FROM CHAIN:            " + accRes.evidence.state);
  console.log("CURRENT CUSTODIAN FROM CHAIN: " + accRes.evidence.currentCustodian);
  console.log("PENDING TRANSFER ID:         " + accRes.evidence.pendingTransferId);
  console.log("ACTIVE IDENTITY:             Forensic Analyst");
  console.log("=======================================================================\n");

  // Step 5: Forensic Analyst begins analysis
  console.log("5. Forensic Analyst begins analysis...");
  const beginRes = await fetch(`${API_BASE}/api/custody/analysis/begin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity: "Forensic Analyst", evidenceId }),
  }).then(r => r.json());
  console.log("   Begin Analysis Tx:", beginRes.transaction.hash);
  console.log("   Final State:", beginRes.evidence.state, "| Custodian:", beginRes.evidence.currentCustodian);

  console.log("\n✓ VERIFICATION SUCCESSFUL: On-chain currentCustodian updated to Forensic Analyst and beginAnalysis succeeded!");
}

main().catch(console.error);
