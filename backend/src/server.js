import express from "express";
import cors from "cors";
import { PORT, CORS_ORIGINS } from "./config.js";
import { initBlockchain } from "./blockchain.js";
import evidenceRoutes from "./routes/evidence.js";
import custodyRoutes from "./routes/custody.js";
import identityRoutes from "./routes/identity.js";
import securityRoutes from "./routes/security.js";
import sessionRoutes from "./routes/session.js";

const app = express();

app.use(cors({ origin: CORS_ORIGINS }));
app.use(express.json());

app.use("/api/session", sessionRoutes);
app.use("/api/evidence", evidenceRoutes);
app.use("/api/custody", custodyRoutes);
app.use("/api/identities", identityRoutes);
app.use("/api/security", securityRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "catenyx-backend" });
});

// Network info (convenience alias)
app.get("/api/network", async (req, res) => {
  try {
    const { getNetworkInfo } = await import("./blockchain.js");
    const info = await getNetworkInfo();
    res.json({ success: true, ...info });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Evidence list (convenience alias)
app.get("/api/evidence-list", async (req, res) => {
  try {
    const { getAllEvidence } = await import("./blockchain.js");
    const items = await getAllEvidence();
    res.json({ success: true, evidence: items });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Initialize blockchain and start server
try {
  initBlockchain();
  app.listen(PORT, () => {
    console.log(`\\n╔══════════════════════════════════════════════════════╗`);
    console.log(`║          CATENYX Backend — Running                   ║`);
    console.log(`╚══════════════════════════════════════════════════════╝`);
    console.log(`\\n  Server:  http://localhost:${PORT}`);
    console.log(`  Health:  http://localhost:${PORT}/api/health\\n`);
  });
} catch (error) {
  console.error("Failed to start server:", error.message);
  process.exit(1);
}
