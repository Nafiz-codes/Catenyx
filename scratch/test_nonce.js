import { ethers } from "ethers";

async function main() {
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const pk = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d"; // Investigator
  const wallet = new ethers.Wallet(pk, provider);

  console.log("wallet.getNonce('latest'):", await wallet.getNonce('latest'));
  console.log("wallet.getNonce('pending'):", await wallet.getNonce('pending'));
  console.log("eth_getTransactionCount(pending):", await provider.send("eth_getTransactionCount", [wallet.address, "pending"]));
  console.log("eth_getTransactionCount(latest):", await provider.send("eth_getTransactionCount", [wallet.address, "latest"]));
}

main().catch(console.error);
