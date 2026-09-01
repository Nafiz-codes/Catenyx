/**
 * Clean-node API E2E: Investigator custody → request → cancel → new transfer →
 * Lab accept → Analyst → analysis → archive. Confirms cancelled transfer cannot be accepted.
 */
const API = process.env.CATENYX_API || "http://127.0.0.1:3001";
const OPERATOR = process.env.CATENYX_OPERATOR_TOKEN || "";

async function openSession(identity) {
  const res = await fetch(`${API}/api/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity, operatorToken: OPERATOR || undefined }),
  });
  const json = await res.json();
  if (!json.success || !json.sessionId) throw new Error(`session ${identity} failed: ${JSON.stringify(json)}`);
  return json.sessionId;
}

async function postJson(path, body, sessionId) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Catenyx-Session": sessionId,
    },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, json };
}

async function getJson(path) {
  const res = await fetch(`${API}${path}`);
  const json = await res.json();
  return { status: res.status, json };
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function main() {
  const health = await fetch(`${API}/api/identities`);
  if (!health.ok) throw new Error(`API not reachable at ${API}`);

  const inv = await openSession("Investigator");
  const lab = await openSession("Forensic Laboratory");
  const analyst = await openSession("Forensic Analyst");

  const form = new FormData();
  form.append("file", new Blob(["cancel-e2e-evidence-bytes"]), "disk.bin");
  form.append("caseId", "CASE-CANCEL-E2E");
  form.append("evidenceType", "Disk image");
  form.append("initialCustodian", "Investigator");
  form.append("evidenceLabel", `cancel-e2e-${Date.now()}`);

  const regRes = await fetch(`${API}/api/evidence/register`, {
    method: "POST",
    headers: { "X-Catenyx-Session": inv },
    body: form,
  });
  const registered = await regRes.json();
  assert(registered.success, `register failed: ${JSON.stringify(registered)}`);
  const evidenceId = registered.evidenceId;
  console.log(`registered ${evidenceId}`);

  const assign = await postJson("/api/custody/assign", { evidenceId }, inv);
  assert(assign.json.success, `assign failed: ${JSON.stringify(assign.json)}`);
  assert(assign.json.evidence.state === "IN_CUSTODY", `expected IN_CUSTODY, got ${assign.json.evidence.state}`);

  const req1 = await postJson("/api/custody/transfer/request", {
    evidenceId,
    recipientName: "Forensic Laboratory",
  }, inv);
  assert(req1.json.success, `request 1 failed: ${JSON.stringify(req1.json)}`);
  const cancelledTransferId = req1.json.evidence.pendingTransferId;
  assert(req1.json.evidence.state === "TRANSFER_REQUESTED", "expected TRANSFER_REQUESTED");
  assert(req1.json.evidence.currentCustodian.toLowerCase() === assign.json.evidence.currentCustodian.toLowerCase(), "custodian must not change on request");

  const cancel = await postJson("/api/custody/transfer/cancel", { transferId: cancelledTransferId }, inv);
  assert(cancel.json.success, `cancel failed: ${JSON.stringify(cancel.json)}`);
  assert(cancel.json.evidence.state === "IN_CUSTODY", `after cancel expected IN_CUSTODY, got ${cancel.json.evidence.state}`);
  assert(cancel.json.evidence.currentCustodian.toLowerCase() === assign.json.evidence.currentCustodian.toLowerCase(), "custodian must remain Investigator after cancel");
  assert(cancel.json.evidence.pendingTransferId === 0, "pendingTransferId must clear");
  assert(cancel.json.transfer.cancelled === true, "transfer.cancelled must be true");
  console.log(`cancelled transfer ${cancelledTransferId}; custody remains Investigator`);

  const req2 = await postJson("/api/custody/transfer/request", {
    evidenceId,
    recipientName: "Forensic Laboratory",
  }, inv);
  assert(req2.json.success, `request 2 failed: ${JSON.stringify(req2.json)}`);
  const newTransferId = req2.json.evidence.pendingTransferId;
  assert(newTransferId !== cancelledTransferId, "new transfer must have a new id");

  const staleAccept = await postJson("/api/custody/transfer/accept", { transferId: cancelledTransferId }, lab);
  assert(!staleAccept.json.success, "cancelled transfer must not be acceptable");
  assert(staleAccept.json.errorName === "TransferAlreadyCancelled", `expected TransferAlreadyCancelled, got ${staleAccept.json.errorName}`);
  console.log(`accept of cancelled transfer ${cancelledTransferId} rejected`);

  const accept2 = await postJson("/api/custody/transfer/accept", { transferId: newTransferId }, lab);
  assert(accept2.json.success, `accept 2 failed: ${JSON.stringify(accept2.json)}`);
  assert(accept2.json.evidence.state === "RECEIVED", "expected RECEIVED after Lab accept");

  const onward = await postJson("/api/custody/transfer/request", {
    evidenceId,
    recipientName: "Forensic Analyst",
  }, lab);
  assert(onward.json.success, `Lab onward request failed: ${JSON.stringify(onward.json)}`);
  const analystTransferId = onward.json.evidence.pendingTransferId;

  const acceptAnalyst = await postJson("/api/custody/transfer/accept", { transferId: analystTransferId }, analyst);
  assert(acceptAnalyst.json.success, `Analyst accept failed: ${JSON.stringify(acceptAnalyst.json)}`);

  const begin = await postJson("/api/custody/analysis/begin", { evidenceId }, analyst);
  assert(begin.json.success, `beginAnalysis failed: ${JSON.stringify(begin.json)}`);
  const complete = await postJson("/api/custody/analysis/complete", { evidenceId }, analyst);
  assert(complete.json.success, `completeAnalysis failed: ${JSON.stringify(complete.json)}`);
  const archive = await postJson("/api/custody/archive", { evidenceId }, analyst);
  assert(archive.json.success, `archive failed: ${JSON.stringify(archive.json)}`);
  assert(archive.json.evidence.state === "ARCHIVED", `expected ARCHIVED, got ${archive.json.evidence.state}`);

  const staleAgain = await postJson("/api/custody/transfer/accept", { transferId: cancelledTransferId }, lab);
  assert(!staleAgain.json.success, "cancelled transfer must still be un-acceptable after archive");
  assert(staleAgain.json.errorName === "TransferAlreadyCancelled", `expected TransferAlreadyCancelled after archive, got ${staleAgain.json.errorName}`);

  const timeline = await getJson(`/api/evidence/${evidenceId}/timeline`);
  const cancelledEvent = (timeline.json.timeline || []).find((e) => e.type === "TransferCancelled");
  assert(cancelledEvent, "timeline must include TransferCancelled");
  assert(Number(cancelledEvent.transferId) === Number(cancelledTransferId), "cancelled event transfer id mismatch");

  console.log("E2E PASS: cancel → new transfer → Lab → Analyst → analysis → archive");
  console.log(`cancelled transfer ${cancelledTransferId} cannot be accepted; final state ARCHIVED`);
}

main().catch((err) => {
  console.error("E2E FAIL:", err.message || err);
  process.exit(1);
});
