import { Router } from "express";
import { IDENTITIES } from "../config.js";
import { createSession, destroySession, getSession, operatorTokenMatches } from "../session.js";

const router = Router();

function readExistingToken(req) {
  const header = req.headers["x-catenyx-session"];
  if (header && typeof header === "string") return header.trim();
  const auth = req.headers.authorization;
  if (auth && typeof auth === "string" && auth.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  return "";
}

/**
 * POST /api/session
 * Bind this client to a demo identity. Signing keys stay on the server.
 * Body: { identity, operatorToken? }
 */
router.post("/", (req, res) => {
  const { identity, operatorToken } = req.body || {};
  if (!operatorTokenMatches(operatorToken || req.headers["x-catenyx-operator"])) {
    return res.status(403).json({
      success: false,
      error: "Operator token required or invalid.",
      errorName: "OperatorTokenRequired",
    });
  }
  const created = createSession(identity);
  if (!created) {
    return res.status(400).json({ success: false, error: "Unknown demo identity", errorName: "UnknownIdentity" });
  }
  const previous = readExistingToken(req);
  if (previous) destroySession(previous);
  res.json({
    success: true,
    sessionId: created.sessionId,
    identity: created.identityName,
    role: created.role,
    address: created.address,
  });
});

/**
 * GET /api/session
 * Return the bound demo identity for the current session token.
 */
router.get("/", (req, res) => {
  const session = getSession(readExistingToken(req));
  if (!session) {
    return res.status(401).json({ success: false, errorName: "NoSession", error: "No active session" });
  }
  const identity = IDENTITIES.find((i) => i.name === session.identityName);
  res.json({
    success: true,
    identity: session.identityName,
    role: identity?.role,
    address: identity?.address,
  });
});

export default router;
