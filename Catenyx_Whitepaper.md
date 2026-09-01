# CATENYX

A permissioned **production-design** digital-forensics custody protocol, implemented today as a **local Hardhat prototype**, with smart-contract–enforced chain of custody.

**Blockchain Olympiad Bangladesh 2026**  
Team: Catenyx · Nafiz Shahriar Sami · BRAC University

> **Authority.** This markdown file is aligned to the current repository (contract, backend, tests). If `Catenyx_Whitepaper.pdf` still states a 25-test suite, `requestTransfer` only from `IN_CUSTODY`, per-custodian encrypted storage, or Auditor-gated functions, **this file wins**.

---

## CURRENT PROTOTYPE vs PRODUCTION ARCHITECTURE

| | CURRENT PROTOTYPE (implemented) | PRODUCTION ARCHITECTURE (not implemented) |
|---|---|---|
| Network | Single-process Hardhat Network (`npx hardhat node`), chain ID 31337, instant mining | Permissioned multi-organization EVM (e.g. Hyperledger Besu, GoQuorum, or a permissioned chain) with a BFT-family consensus such as IBFT 2.0 or QBFT |
| Operators | Whoever starts the local node | Participating institutions each running a validator |
| Transaction signing | Express signs with Hardhat keys bound to a **server session** (not a per-request identity string). Keys never go to the browser | Institution- or wallet-signed transactions; production key management |
| Evidence bytes | Plaintext files in `backend/evidence-store/` on one host. **Not** on-chain. **Not** an NFT/token | Encrypted store controlled by the **organization currently holding custody** |
| Identities | Five labeled local accounts + Unauthorized Actor | Institutional identity binding |
| Auditor | Assigned; **not** a custody participant; **no mutator** requires `AUDITOR`. Reads use public `getEvidence` / events / `verifyIntegrity`. UI: Auditor — Read-Only Oversight | Authenticated need-to-know oversight, without custody-transfer rights |

Catenyx is **not** currently a production permissioned consortium, a decentralized validator network, a Besu/QBFT deployment, or a multi-organization live network.

---

## 1. Abstract

Digital forensic investigations depend on proving that evidence remained authentic and traceable from collection to presentation. Existing custody logs — paper or ordinary databases — can record what a handler *claims* happened without enforcing that only valid custody transitions occur, and without a repeatable check that a presented artifact matches what was registered.

Catenyx addresses this with three mechanisms in the **smart contract**: (1) a seven-state custody state machine that rejects invalid transitions, (2) bilateral transfer (request then designated-recipient accept), and (3) SHA-256 fingerprint comparison via `verifyIntegrity`. Evidence **bytes** are not stored on-chain.

The current software is a prototype on a local EVM development node. It demonstrates protocol enforcement; it does not operate a shared institutional ledger by itself (see the table above).

---

## 2. Problem & Solution

### 2.1 Chain of custody

Investigations need both **integrity** of the artifact and **provenance** of who held it (NIST chain-of-custody guidance; Kent et al., 2006). Catenyx uses SHA-256 (FIPS 180-4) at registration and later comparison.

- **Integrity:** does this file match the registered fingerprint?
- **Provenance:** did custody follow the contract’s allowed lifecycle?

### 2.2 Multi-party trust

Once evidence is contested, no single institution’s database should be the only story. That is why a **shared ledger among organizations** is the production rationale (Yaga et al., 2018). The prototype shows the *rules* on one local chain; production would place those rules on a jointly operated permissioned network.

### 2.3 Why a conventional database is insufficient (as a production argument)

A centrally administered database can be altered by its administrator. A permissioned ledger **jointly operated** by participating organizations is intended to remove unilateral rewrite of history. **The Hardhat prototype does not provide that property:** the operator can restart the node and drop state. The contract still rejects invalid transactions *while that node is running*.

### 2.4 Solution (implemented protocol)

- State machine in `CatenyxEvidenceCustody.sol`
- Bilateral `requestTransfer` / `acceptTransfer`
- SHA-256 stored as `bytes32`; `verifyIntegrity` is a view

Catenyx does not tokenize evidence and does not claim legal admissibility by ledger storage alone.

---

## 3. Market & Partners

Addressable users: cybercrime units, forensic laboratories, prosecutorial/judicial consumers of records. Intended partners match protocol roles: investigators, labs, analysts, and an **oversight** auditor. Incentives are institutional defensibility, not a token.

---

## 4. Competition & Risks

Prior blockchain custody work includes Forensic-chain (Lone et al., 2019), Ahmad et al. (2020), LEChain (Li et al., 2021), Block-DEF (Tian et al., 2019). Catenyx’s differentiation is **enforcement in the contract**, not a passive event log.

**Bilateral confirmation (current):** two authenticated EVM transactions (request + accept). Not multi-party co-signatures (future work).

**Technical risk — tests:** guard logic is covered by the Hardhat suite (**58 passing** in `test/CatenyxEvidenceCustody.js`), plus Security Lab live reverts. Formal third-party audit is future work.

**Technical risk — off-chain files:** hash detects mismatch of a *presented* file vs chain; availability and encryption of the blob are separate. Prototype storage is local plaintext (Section 8.2).

---

## 5. Architecture & Governance

### 5.1 Platform and technology stack (current)

Three layers:

1. **On-chain:** Solidity `^0.8.28`, `CatenyxEvidenceCustody`, Hardhat tests.
2. **Backend:** Express.js + Ethers.js. Registration, custody, analysis, archive, verify, list. The backend **holds demo private keys** and signs as the **session-bound** identity.
3. **Frontend:** React, TypeScript, Vite, Tailwind.

The complete forensic artifact is not on-chain and is not minted as a token or NFT. SHA-256 is computed on the uploaded buffer at register/verify time.

### 5.2 On-chain data model

On-chain: identifiers, `evidenceHash` (SHA-256 fingerprint), type, state, custodian, transfer records (including cancelled flag), events. Off-chain: evidence bytes. `Evidence` also stores `pendingTransferId` and `stateBeforePendingTransfer`.

### 5.3 Participant roles (current vs production)

Roles are set only by `administrator` via `setParticipantRole` (deployer account in the prototype).

| Role | What the **contract** actually does |
|---|---|
| Investigator | Required for `registerEvidence` |
| Forensic Laboratory | Custody participant (may hold custody and transfer) |
| Forensic Analyst | Custody participant; required **together with current custody** for `beginAnalysis` / `completeAnalysis` |
| Auditor | Can be **assigned**. **No mutator** requires `Role.AUDITOR`. Not a custody participant, so cannot be a transfer recipient. May call existing view functions and inspect event logs |

**CURRENT PROTOTYPE Auditor:** demo identity in the UI and `.env`. Dedicated **Auditor — Read-Only Oversight** page inspects on-chain facts (id, case, type, hash, state, custodian, timestamps, transfer events) and verifies a file the Auditor is separately given. The role does not receive evidence bytes. REST list/get/verify are unauthenticated. Authorization for mutations remains the contract: Auditor calls revert.

**PRODUCTION DESIGN (not implemented):** oversight body that reviews history and integrity without custody-transfer rights, with institutional identity and restricted authenticated reads.

Role membership alone is not enough for every call: the contract also checks current custodian or designated recipient where required.

### 5.4 Custody state machine (matches the contract)

Lifecycle:

`REGISTERED → IN_CUSTODY → TRANSFER_REQUESTED → RECEIVED → UNDER_ANALYSIS → ANALYSIS_COMPLETE → ARCHIVED`

Onward custody after receipt uses the same transfer pair again: **RECEIVED → TRANSFER_REQUESTED → RECEIVED** (e.g. Lab holds RECEIVED, requests Analyst, Analyst accepts).

| Operation | Required state | Authorization | Next state |
|---|---|---|---|
| `registerEvidence` | new id | `INVESTIGATOR` | REGISTERED |
| `assignInitialCustody` | REGISTERED | caller is designated initial custodian and custody participant | IN_CUSTODY |
| `requestTransfer` | **IN_CUSTODY or RECEIVED** | caller == `currentCustodian`; recipient custody participant and not self; no pending transfer | TRANSFER_REQUESTED |
| `acceptTransfer` | TRANSFER_REQUESTED | caller == designated recipient; not already accepted | RECEIVED (custodian := recipient) |
| `beginAnalysis` | RECEIVED | `FORENSIC_ANALYST` **and** current custodian | UNDER_ANALYSIS |
| `completeAnalysis` | UNDER_ANALYSIS | same as begin | ANALYSIS_COMPLETE |
| `archiveEvidence` | ANALYSIS_COMPLETE | current custodian and custody participant | ARCHIVED |
| `verifyIntegrity` | exists | view; compare supplied hash | no change |

**Transfer step 1:** `requestTransfer`. Custodian unchanged.  
**Transfer step 2:** `acceptTransfer`. Only then does custody change.

A laboratory in RECEIVED **cannot** `beginAnalysis`. It must transfer to an analyst (or an analyst who already is custodian may begin analysis).

### 5.5 Security and protocol testing

Hardhat suite: **58 passing tests**, including unauthorized/wrong-recipient/invalid-state/integrity cases, Investigator → Laboratory → Analyst onward transfer, pending-transfer cancel, administrator rotation, and read-only Auditor. Security Lab demonstrates live `Unauthorized`, `NotDesignatedRecipient`, `InvalidState`, and hash mismatch.

### 5.6 Governance

| Dimension | CURRENT PROTOTYPE | PRODUCTION (not implemented) |
|---|---|---|
| Member on/off-boarding | `setParticipantRole` by immutable `administrator` (Hardhat account #0 after deploy) | Operating agreement among institutions; validator membership |
| Auditor | Role assigned; read-only UI over public views/events; **no mutator** | Authenticated restricted oversight (Section 5.3) — **production, not implemented** |
| Permissions | Solidity role + custodian/recipient checks | Same contract rules on a shared permissioned network |
| Network operations | One local Hardhat process | Multi-node permissioned EVM, BFT-family consensus |
| Business charter / SLA / dispute | Transfer **cancel** is implemented for `TRANSFER_REQUESTED`; timeout/dispute are not | Shared operating agreement |
| Upgrades | No proxy; redeploy does not migrate state | Explicit upgrade or immutability policy |

### 5.7 Integrity verification

Application SHA-256 of the **uploaded** file; `verifyIntegrity(id, hash)` compares to `evidenceHash`. Read-only.

Keep these distinct:

- **Evidence bytes** — off-chain
- **SHA-256** — integrity fingerprint
- **Blockchain state/events** — provenance and custody

A mismatch is detectable. A hash cannot prove that an organization was truthful about which physical or digital file it originally possessed.

### 5.8 Evidence Passport

UI over chain state (metadata, fingerprint, state, custodian, timeline). Not a second source of truth.

### 5.9 Data ownership and LIMS (production sketch, not implemented)

**Ownership.** The prototype writes demo files to one local plaintext directory. Production intent: the organization currently holding custody controls the bytes in its own encrypted off-chain store. Catenyx records verification metadata and custody events, not the evidence itself, and does not tokenize exhibits.

**LIMS.** There is **no** LIMS, EMS, or case-management integration in the running software.

Production flow:

Existing LIMS / Case Management System  
→ authenticated integration / API adapter  
→ Catenyx registration or custody transaction  
→ blockchain event  
→ LIMS stores returned evidence ID and transaction identifiers

**May cross:** case/evidence identifier, SHA-256, evidence type, custody actor/address, transaction ID, timestamps, protocol state.

**Must remain off-chain:** evidence bytes, sensitive forensic content, credentials, private keys.

---

## 6. Revenue & Distribution

Value is risk reduction for institutions, not per-tx tokens. Path: pilot → expansion → procedural adoption. Unchanged as a **proposal**; not claimed as deployed.

---

## 7. Implementation status and limitations

### 7.1 Implemented

Solidity protocol; seven-state lifecycle; rotatable administrator; registration; assign initial custody; bilateral transfer including **onward transfer from RECEIVED**; pending-transfer cancel; analysis; archive; SHA-256 verify; Express + React UI; Security Lab; Auditor read-only UI; demo session signing; **58** automated tests; local EVM e2e.

### 7.2 Current limitations

Local EVM and demonstration identities. Production would require: institutional identity; secure keys; **multi-organization network governance**; production nodes; operational access control; **LIMS adapter as in §5.9 (not built)**; security review; legal/procedural validation.

The backend signs for demo identities after `POST /api/session`. Authenticated txs are not cryptographic co-signatures from a user wallet.

### 7.3 Legal admissibility

Not claimed from blockchain alone.

---

## 8. Prototype (BCOLBD graded mapping)

Mandatory: UI + writes to a blockchain (local Hardhat).

### 8.1 Problem & Solution

The prototype demonstrates registration, guarded transfer, analysis, archive, and integrity verify.

### 8.2 Privacy & Security Risks

- **Data privacy (current):** Artifact **bytes** are not on-chain. Case ID, type, SHA-256, addresses, and state **are** on-chain and also returned by unauthenticated prototype REST list/get APIs.
- **Off-chain store (current):** Plaintext `backend/evidence-store/{label}_{originalName}` on the machine running Express. **Not** encrypted. **Not** partitioned per custodian. **Not** independent access control per organization.
- **Off-chain store (production, not implemented):** Encrypted per-organization repositories under each institution’s access control; ledger still holds fingerprints and custody metadata only.
- **Identity privacy (current):** EVM addresses and demo role names, not national ID numbers on-chain.
- **Key management (current):** Well-known Hardhat keys in `backend/.env` / `.env.deployed`; server-side signing. Production-grade key management is future work.
- **Access control (current):** **Contract** checks are real. Mutating HTTP calls require a demo **session** (`POST /api/session`); the backend signs as the bound identity and **ignores** `identity` in the request body. Keys stay on the server. Reads remain unauthenticated. Optional `CATENYX_OPERATOR_TOKEN`. CORS is limited to the Vite origin. This is not production wallet authentication.

### 8.3 Architecture (prototype)

Transaction verification: Hardhat node executes contract bytecode; failed guards revert and are not mined as successful state changes. Semantics match EVM; **consensus is not BFT**.

**Production considerations (not running):** replace the single Hardhat node with a multi-node permissioned EVM (e.g. Besu, GoQuorum, permissioned CDK) and IBFT 2.0 / QBFT among institutions.

### 8.4 Governance (prototype)

Implemented: `setParticipantRole` for Investigator, Forensic Laboratory, Forensic Analyst, and Auditor.

**Auditor does not authorize any smart-contract mutation.** Custody operations check Investigator / Lab / Analyst / custodian / recipient / administrator as in Section 5.4. The Auditor identity plus the oversight UI inspect public ledger data. Frontend control hiding is not authorization.

A stronger production Auditor workflow (authenticated need-to-know reads, no transfers) remains **future / production architecture**, not the current REST or network model.

---

## 9. Demonstration walkthrough

Unchanged in intent: register → assign custody → transfer request → accept → (optional Lab→Analyst onward transfer) → analysis → archive; Security Lab rejections; integrity mismatch. Figures in the PDF still apply as UI screenshots.

---

## 10. Use case

Investigator registers a device image; laboratory may take custody; laboratory transfers to analyst **from RECEIVED**; analyst analyzes and evidence is archived. SHA-256 can be rechecked against the registered fingerprint.

---

## 11. Future work

1. Cryptographic co-attestation beyond two sequential txs  
2. **Real** multi-organization permissioned network and node governance  
3. Production identity and key management  
4. LIMS / case-management adapter as sketched in §5.9 (identifiers and hashes only; **not implemented**)  
5. Merkle partial verification  
6. Formal security audit  
7. Jurisdiction-specific procedure  
8. Production-grade **encrypted** off-chain repositories  
9. Transfer timeout and dispute process (cancel of `TRANSFER_REQUESTED` is already in the contract)

---

## 12. Conclusion

Catenyx’s contribution is protocol enforcement in Solidity. The prototype makes that inspectable on Hardhat, including a read-only Auditor inspection UI. Production multi-organization operation, encrypted per-org storage, and authenticated Auditor need-to-know access remain future work and are not claimed as the current deployment.

---

## Appendix A — Prototype verification summary

- Solidity `^0.8.28` · Hardhat · `CatenyxEvidenceCustody.sol`
- Automated tests: **58 passing**
- Lifecycle as in §5.4 (including RECEIVED → transfer request)
- Security demos: unauthorized transfer, wrong recipient, invalid state, hash mismatch
- Backend Express + Ethers; frontend React/Vite/Tailwind
- Artifact storage: **off-chain plaintext prototype directory**
- Protocol state: on-chain
- Scope: prototype. Production network, identity, governance, keys, tool integration, co-attestation, legal integration: future work

---

## Appendix B — Rubric map

Unchanged mapping: Problem & Solution §2; Market §3; Competition §4; Architecture & Governance §5; Revenue §6; Prototype §8.

---

## References

As in `Catenyx_Whitepaper.pdf` (NIST SP 800-86, FIPS 180-4, NIST IR 8202, Lone et al., Ahmad et al., Li et al., Tian et al., and related forensic-ledger literature).
