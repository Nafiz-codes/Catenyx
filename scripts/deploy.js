const { ethers } = require("hardhat");

async function main() {
  const signers = await ethers.getSigners();
  const [admin, investigator, lab, analyst, auditor, unauthorized] = signers;

  console.log("\\n╔══════════════════════════════════════════════════════╗");
  console.log("║          CATENYX — Contract Deployment               ║");
  console.log("╚══════════════════════════════════════════════════════╝\\n");

  // Deploy
  console.log("Deploying CatenyxEvidenceCustody...");
  const custody = await ethers.deployContract("CatenyxEvidenceCustody");
  await custody.waitForDeployment();
  const contractAddress = await custody.getAddress();
  console.log(`Contract deployed at: ${contractAddress}`);

  // Assign roles
  console.log("\\nAssigning participant roles...\\n");

  const ROLES = { INVESTIGATOR: 0, FORENSIC_LAB: 1, FORENSIC_ANALYST: 2, AUDITOR: 3 };

  await (await custody.setParticipantRole(investigator.address, ROLES.INVESTIGATOR, true)).wait();
  console.log(`  ✓ Investigator  : ${investigator.address}`);

  await (await custody.setParticipantRole(lab.address, ROLES.FORENSIC_LAB, true)).wait();
  console.log(`  ✓ Forensic Lab  : ${lab.address}`);

  await (await custody.setParticipantRole(analyst.address, ROLES.FORENSIC_ANALYST, true)).wait();
  console.log(`  ✓ Forensic Analyst: ${analyst.address}`);

  await (await custody.setParticipantRole(auditor.address, ROLES.AUDITOR, true)).wait();
  console.log(`  ✓ Auditor       : ${auditor.address}`);

  console.log(`\\n  ✗ Unauthorized  : ${unauthorized.address} (no role assigned)`);

  // Output env config
  const fs = require("fs");
  const envContent = `# Catenyx Deployment Configuration (auto-generated)
# Network: Hardhat Local Node
# Generated: ${new Date().toISOString()}

CONTRACT_ADDRESS=${contractAddress}
RPC_URL=http://127.0.0.1:8545

# Hardhat default deterministic accounts (local dev only — NEVER use in production)
ADMIN_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
INVESTIGATOR_PRIVATE_KEY=0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
LAB_PRIVATE_KEY=0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a
ANALYST_PRIVATE_KEY=0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6
AUDITOR_PRIVATE_KEY=0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a
UNAUTHORIZED_PRIVATE_KEY=0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba

ADMIN_ADDRESS=${admin.address}
INVESTIGATOR_ADDRESS=${investigator.address}
LAB_ADDRESS=${lab.address}
ANALYST_ADDRESS=${analyst.address}
AUDITOR_ADDRESS=${auditor.address}
UNAUTHORIZED_ADDRESS=${unauthorized.address}

# Optional. If set, POST /api/session requires the same value (header X-Catenyx-Operator or body operatorToken).
# CATENYX_OPERATOR_TOKEN=
`;

  fs.writeFileSync(".env.deployed", envContent);
  console.log("\\n✓ Configuration written to .env.deployed");

  // Copy to backend
  const backendEnvPath = "backend/.env";
  fs.mkdirSync("backend", { recursive: true });
  fs.writeFileSync(backendEnvPath, envContent);
  console.log("✓ Configuration copied to backend/.env");

  console.log("\\n╔══════════════════════════════════════════════════════╗");
  console.log("║          Deployment Complete                         ║");
  console.log("╚══════════════════════════════════════════════════════╝\\n");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
