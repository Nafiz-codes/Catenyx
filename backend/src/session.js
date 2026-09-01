import { randomBytes, timingSafeEqual } from "crypto";
import { IDENTITIES } from "./config.js";

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const sessions = new Map();

function readToken(req) {
  const header = req.headers["x-catenyx-session"];
  if (header && typeof header === "string") return header.trim();
  const auth = req.headers.authorization;
  if (auth && typeof auth === "string" && auth.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  return "";
}

function purgeExpired() {
  const now = Date.now();
  for (const [id, session] of sessions) {
    if (now - session.createdAt > SESSION_TTL_MS) sessions.delete(id);
  }
}

export function operatorTokenMatches(provided) {
  const expected = process.env.CATENYX_OPERATOR_TOKEN || "";
  if (!expected) return true;
  const a = Buffer.from(String(provided || ""), "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || a.length === 0) return false;
  return timingSafeEqual(a, b);
}

export function createSession(identityName) {
  purgeExpired();
  const identity = IDENTITIES.find((i) => i.name === identityName);
  if (!identity) return null;
  const id = randomBytes(32).toString("hex");
  sessions.set(id, { identityName: identity.name, createdAt: Date.now() });
  return { sessionId: id, identityName: identity.name, role: identity.role, address: identity.address };
}

export function getSession(sessionId) {
  if (!sessionId) return null;
  purgeExpired();
  const session = sessions.get(sessionId);
  if (!session) return null;
  if (Date.now() - session.createdAt > SESSION_TTL_MS) {
    sessions.delete(sessionId);
    return null;
  }
  return session;
}

export function destroySession(sessionId) {
  if (sessionId) sessions.delete(sessionId);
}

export function requireSession(req, res, next) {
  const session = getSession(readToken(req));
  if (!session) {
    return res.status(401).json({
      success: false,
      error: "A demo session is required. Select an identity in the UI (POST /api/session) before state-changing calls.",
      errorName: "NoSession",
    });
  }
  req.sessionIdentity = session.identityName;
  next();
}
