/**
 * API session hardening checks (requires backend on :3001).
 */
const API = process.env.CATENYX_API || "http://127.0.0.1:3001";
const OPERATOR = process.env.CATENYX_OPERATOR_TOKEN || "";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function openSession(identity) {
  const res = await fetch(`${API}/api/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identity, operatorToken: OPERATOR || undefined }),
  });
  const json = await res.json();
  assert(json.success, `session failed: ${JSON.stringify(json)}`);
  return json.sessionId;
}

async function main() {
  const noSession = await fetch(`${API}/api/custody/assign`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ evidenceId: "0x01", identity: "Investigator" }),
  });
  const noSessionJson = await noSession.json();
  assert(noSession.status === 401, `expected 401 without session, got ${noSession.status}`);
  assert(noSessionJson.errorName === "NoSession", `expected NoSession, got ${noSessionJson.errorName}`);
  console.log("mutation without session → 401 NoSession");

  const auditor = await openSession("Auditor");
  const form = new FormData();
  form.append("file", new Blob(["auditor-cannot-register"]), "x.bin");
  form.append("caseId", "CASE-SPOOF");
  form.append("evidenceType", "Disk image");
  form.append("initialCustodian", "Investigator");
  form.append("identity", "Investigator");
  const spoof = await fetch(`${API}/api/evidence/register`, {
    method: "POST",
    headers: { "X-Catenyx-Session": auditor },
    body: form,
  });
  const spoofJson = await spoof.json();
  assert(!spoofJson.success, "Auditor session must not register even if body claims Investigator");
  assert(spoofJson.errorName === "Unauthorized", `expected Unauthorized, got ${JSON.stringify(spoofJson)}`);
  console.log("Auditor session + body identity Investigator → Unauthorized (contract)");

  const inv = await openSession("Investigator");
  const me = await fetch(`${API}/api/session`, { headers: { "X-Catenyx-Session": inv } });
  const meJson = await me.json();
  assert(meJson.identity === "Investigator", "GET /api/session should report Investigator");
  console.log("GET /api/session reports bound identity");

  console.log("E2E PASS: demo session signing");
}

main().catch((err) => {
  console.error("E2E FAIL:", err.message || err);
  process.exit(1);
});
