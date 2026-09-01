# Catenyx

Permissioned **production design** for digital-forensic chain of custody, implemented today as a **local Hardhat prototype**.

If `Catenyx_Whitepaper.pdf` differs from `Catenyx_Whitepaper.md` on protocol, tests, storage, Auditor, or network topology, **the markdown file is authoritative** and matches the current code.

## CURRENT PROTOTYPE

- One Hardhat EVM process (`npx hardhat node`, chain ID 31337, instant mining). Not Besu, not QBFT, not a multi-organization validator set.
- One Solidity contract: `contracts/CatenyxEvidenceCustody.sol`.
- Express backend signs with well-known local development keys (`backend/.env`). The UI binds a **server session** to the selected demo identity (`POST /api/session`). Mutating routes ignore a client `identity` field. Keys are never sent to the browser. Optional `CATENYX_OPERATOR_TOKEN` gates session creation.
- Off-chain evidence: plaintext files in `backend/evidence-store/`. Not encrypted. Not per-organization. **Not on-chain. Not an NFT or token.** Catenyx records SHA-256 fingerprints, custody state, and events.
- Production data ownership (**not implemented**): the organization currently holding custody would keep evidence bytes in its own encrypted off-chain store. A hash mismatch can be detected; a hash cannot prove an organization was truthful about which file it originally possessed.
- LIMS / case-management integration is **not implemented**. Production sketch: LIMS → authenticated adapter → Catenyx custody transaction → chain event → LIMS stores evidence/tx identifiers (not file bytes). See `Catenyx_Whitepaper.md`.
- Roles: Investigator, Forensic Laboratory, Forensic Analyst, Auditor, plus an Unauthorized Actor for demos. Auditor is assigned on-chain, is **not** a custody participant, and cannot change protocol state. The UI exposes **Auditor — Read-Only Oversight** over public view/event data; REST reads are still unauthenticated.
- Transfers: `requestTransfer` from **IN_CUSTODY** or **RECEIVED**; accept is bilateral (`acceptTransfer` by the designated recipient only).
- Tests: `npx hardhat test` — **58 passing**.

## PRODUCTION ARCHITECTURE (not implemented)

Described in `Catenyx_Whitepaper.md` (and the PDF narrative) as future work: permissioned multi-node EVM (e.g. Hyperledger Besu / GoQuorum / permissioned chain) with a BFT-family consensus such as IBFT 2.0 or QBFT; institutional identity and key management; encrypted per-organization evidence stores under the **current custodian organization**; client- or institution-signed transactions; Auditor as read-only oversight with need-to-know access; LIMS adapter (identifiers and hashes only).

## Documents

| File | Role |
|---|---|
| `Catenyx_Whitepaper.md` | Implementation-aligned whitepaper |
| `STATE_MACHINE.md` | Contract state machine |
| `SECUIRTY_MODEL.md` | Threat model and on/off-chain boundary |
| `prd.md` | Product requirements |

## Run (local)

1. `npx hardhat node`
2. `npx hardhat run scripts/deploy.js --network localhost`
3. `npm start` in `backend/`
4. `npm run dev` in `frontend/`
