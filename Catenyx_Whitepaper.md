# CATENYX

A permissioned **production-design** digital-forensics custody protocol, implemented today as a **local Hardhat prototype**, with smart-contract–enforced chain of custody.

**Blockchain Olympiad Bangladesh 2026**  
Team: Catenyx · Nafiz Shahriar Sami · BRAC University

> **Authority.** This markdown file is aligned to the current repository (contract, backend, tests). The verified Hardhat suite is **58 tests passing**. If `Catenyx_Whitepaper.pdf` still states a 25-test suite, `requestTransfer` only from `IN_CUSTODY`, per-custodian encrypted storage, or Auditor-gated functions, **this file wins**. The PDF is not updated in this step.

---

## CURRENT PROTOTYPE vs PRODUCTION ARCHITECTURE

| | CURRENT PROTOTYPE (implemented) | PRODUCTION ARCHITECTURE (not implemented) |
|---|---|---|
| Network | Single-process Hardhat Network (`npx hardhat node`), chain ID 31337, instant mining. Demonstrates Solidity/EVM **contract semantics**, not production consensus | Permissioned multi-organization EVM (e.g. Hyperledger Besu, GoQuorum) with **4+ independent organizations**, **one validator per organization**, QBFT/IBFT-style BFT consensus |
| Operators | Whoever starts the local node (centralized) | Consortium of institutions; no single-laptop validator set |
| Transaction signing | Browser has **no** private keys. UI binds a **server-issued session**; backend signs with the matching Hardhat demo key. Request body **cannot** choose the signer. **Prototype/demo authentication, not production IAM** | Institution- or wallet-signed transactions; production key management |
| Evidence bytes | Plaintext files in `backend/evidence-store/` on one host. **Not** on-chain. **Not** an NFT/token | Encrypted store controlled by the **organization currently holding custody** |
| Identities | Five labeled local accounts + Unauthorized Actor | Institutional identity binding |
| Auditor | Assigned; **not** a custody participant; **no mutator** requires `AUDITOR`. Reads use public `getEvidence` / events / `verifyIntegrity`. UI: Auditor — Read-Only Oversight | Authenticated need-to-know oversight, without custody-transfer rights |

Catenyx is **not** currently a production permissioned consortium, a decentralized validator network, a Besu/QBFT deployment, or a multi-organization live network. The laptop prototype does **not** provide decentralized consensus. QBFT/IBFT, Consortium Council, Governor/Timelock, and LIMS integration are **production design**, not running features.

---

## 1. Abstract

Digital forensic investigations depend on proving that evidence remained authentic and traceable from collection to presentation. Existing custody logs — paper or ordinary databases — can record what a handler *claims* happened without enforcing that only valid custody transitions occur, and without a repeatable check that a presented artifact matches what was registered.

Catenyx addresses this with mechanisms in the **smart contract**: (1) a seven-state custody state machine that rejects invalid transitions, (2) bilateral transfer (request then designated-recipient accept), with `requestTransfer` from **IN_CUSTODY or RECEIVED**, (3) pending-transfer cancellation by the current custodian, and (4) SHA-256 fingerprint comparison via `verifyIntegrity`. Only hashes and required custody metadata/events are recorded on-chain. Evidence **bytes** are never written on-chain and are **not** represented as ERC-20, ERC-721, or any NFT/token.

The current software is a prototype on a local EVM development node. It demonstrates Solidity/EVM **contract semantics** and protocol enforcement. It does not provide production decentralization, BFT consensus, or institutional key management (see the table above).

---

## 2. Problem & Solution

### 2.1 Chain of custody

Investigations need both **integrity** of the artifact and **provenance** of who held it (NIST chain-of-custody guidance; Kent et al., 2006). Catenyx uses SHA-256 (FIPS 180-4) at registration and later comparison.

- **Integrity:** does this file match the registered fingerprint?
- **Provenance:** did custody follow the contract’s allowed lifecycle?

### 2.2 Multi-party trust

Once evidence is contested, no single institution’s database should be the only story. That is why a **shared ledger among organizations** is the production rationale (Yaga et al., 2018). The prototype shows the *rules* on one local chain; production would place those rules on a jointly operated permissioned network.

### 2.3 Why a conventional database is insufficient (as a production argument)

A centrally administered database can be altered by its administrator. A permissioned ledger **jointly operated** by participating organizations is intended to remove unilateral rewrite of history.

**Honesty about the prototype:** the current Hardhat deployment **is centralized**. One operator starts one node, holds the demo keys, and can restart the process and drop state. Multi-party trust does **not** come from the laptop prototype. It comes from the **intended shared permissioned deployment**: independent organizations, one validator each, BFT-family consensus, and council-governed membership (Section 5.6). While the local node is running, the contract still rejects invalid transactions; that is protocol enforcement, not decentralization.

### 2.4 Solution (implemented protocol)

- State machine in `CatenyxEvidenceCustody.sol`
- Bilateral `requestTransfer` / `acceptTransfer` (`requestTransfer` from IN_CUSTODY and RECEIVED)
- `cancelTransfer` for a pending request (current custodian only)
- SHA-256 stored as `bytes32`; `verifyIntegrity` is a view
- Rotatable `administrator` for `setParticipantRole` only

Catenyx **intentionally does not tokenize evidence** and does not use ERC-20, ERC-721, or NFT representations. Evidence is not an asset token. Catenyx does not claim legal admissibility by ledger storage alone.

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

1. **On-chain:** Solidity `^0.8.28`, `CatenyxEvidenceCustody`, Hardhat tests. This is EVM **bytecode semantics** on a single development node, not a production consensus network.
2. **Backend:** Express.js + Ethers.js. Registration, custody, analysis, archive, verify, list. Demo private keys remain on the server. The browser **does not possess private keys**. The selected participant is bound by `POST /api/session`; mutating routes sign as that bound identity and **ignore** an `identity` field in the request body. Optional `CATENYX_OPERATOR_TOKEN`. This is **prototype/demo authentication**, not production institutional IAM.
3. **Frontend:** React, TypeScript, Vite, Tailwind.

The complete forensic artifact is not on-chain and is not minted as ERC-20, ERC-721, NFT, or any other token. The **current prototype** stores demonstration files as plaintext under `backend/evidence-store/` on the Express host. Production would use encrypted off-chain storage controlled by the organization holding custody. SHA-256 is computed on the uploaded buffer at register/verify time. Only hashes and required custody metadata/events are recorded on-chain.

### 5.2 On-chain data model

On-chain: identifiers, `evidenceHash` (SHA-256 fingerprint), type, state, custodian, transfer records (including cancelled flag), events. Off-chain: evidence bytes. `Evidence` also stores `pendingTransferId` and `stateBeforePendingTransfer`.

### 5.3 Participant roles (current vs production)

Roles are set only by the **current** `administrator` via `setParticipantRole`. The deployer starts as administrator; `transferAdministrator` may rotate that address (prototype only; not consortium governance).

| Role | What the **contract** actually does |
|---|---|
| Investigator | Required for `registerEvidence` |
| Forensic Laboratory | Custody participant (may hold custody and transfer) |
| Forensic Analyst | Custody participant; required **together with current custody** for `beginAnalysis` / `completeAnalysis` |
| Auditor | Can be **assigned**. **No mutator** requires `Role.AUDITOR`. Not a custody participant, so cannot be a transfer recipient. May call existing view functions and inspect event logs |

**CURRENT PROTOTYPE Auditor:** demo identity in the UI and `.env`. Dedicated **Auditor — Read-Only Oversight** page inspects metadata, custody/transfer history (including requested / accepted / cancelled), and integrity verification for a file the Auditor **already possesses**. The Auditor does **not** receive evidence bytes by virtue of the role, and cannot register, assign custody, transfer, accept, cancel, begin/complete analysis, archive, set participant roles, or transfer administrator authority. REST list/get/verify remain unauthenticated. Hiding buttons in the UI is not authorization: the **contract** rejects Auditor mutations.

**PRODUCTION DESIGN (not implemented):** oversight body that reviews history and integrity without custody-transfer rights, with institutional identity and restricted authenticated reads.

Role membership alone is not enough for every call: the contract also checks current custodian or designated recipient where required.

### 5.4 Custody state machine (matches the contract)

Lifecycle:

`REGISTERED → IN_CUSTODY → TRANSFER_REQUESTED → RECEIVED → UNDER_ANALYSIS → ANALYSIS_COMPLETE → ARCHIVED`

Onward custody after receipt uses the same transfer pair again: **RECEIVED → TRANSFER_REQUESTED → RECEIVED** (e.g. Lab holds RECEIVED, requests Analyst, Analyst accepts). That is how Investigator → Laboratory and Laboratory → Analyst hops are both expressed.

| Operation | Required state | Authorization | Next state |
|---|---|---|---|
| `registerEvidence` | new id | `INVESTIGATOR` | REGISTERED |
| `assignInitialCustody` | REGISTERED | caller is designated initial custodian and custody participant | IN_CUSTODY |
| `requestTransfer` | **IN_CUSTODY or RECEIVED** | caller == `currentCustodian`; recipient custody participant and not self; no pending transfer | TRANSFER_REQUESTED |
| `acceptTransfer` | TRANSFER_REQUESTED | caller == designated recipient; not already accepted; not cancelled | RECEIVED (custodian := recipient) |
| `cancelTransfer` | TRANSFER_REQUESTED | caller == `currentCustodian`; not accepted; not already cancelled | prior IN_CUSTODY or RECEIVED (`stateBeforePendingTransfer`); custodian unchanged |
| `beginAnalysis` | RECEIVED | `FORENSIC_ANALYST` **and** current custodian | UNDER_ANALYSIS |
| `completeAnalysis` | UNDER_ANALYSIS | same as begin | ANALYSIS_COMPLETE |
| `archiveEvidence` | ANALYSIS_COMPLETE | current custodian and custody participant | ARCHIVED |
| `verifyIntegrity` | exists | view; compare supplied hash | no change |

**Transfer step 1:** `requestTransfer`. Custodian unchanged.  
**Transfer step 2:** `acceptTransfer`. Only then does custody change.

**Cancellation:** only the **current custodian** may cancel while state is `TRANSFER_REQUESTED`. Custody has not moved. The evidence returns to `stateBeforePendingTransfer`. The original `TransferRequested` log remains; a `TransferCancelled` event is appended. The cancelled transfer ID cannot later be accepted. Cancellation is not available after acceptance or from any other state.

A laboratory in RECEIVED **cannot** `beginAnalysis`. It must transfer to an analyst (or an analyst who already is custodian may begin analysis).

### 5.5 Security and protocol testing

Hardhat suite: **58 passing tests**, including unauthorized/wrong-recipient/invalid-state/integrity cases, Investigator → Laboratory → Analyst onward transfer, pending-transfer cancel, administrator rotation, and read-only Auditor. Security Lab demonstrates live `Unauthorized`, `NotDesignatedRecipient`, `InvalidState`, and hash mismatch.

### 5.6 Governance

**CURRENT PROTOTYPE — administrator rotation (implemented).** `administrator` is not immutable. The constructor sets it to the deployer. `transferAdministrator(newAdministrator)` may be called only by the current administrator, rejects the zero address, immediately moves authority, and emits `AdministratorTransferred`. After rotation the previous address cannot `setParticipantRole` or rotate again. The administrator **cannot** bypass custody, role, or state-machine checks (for example it cannot register evidence without Investigator). This is a **single** rotatable demo admin, not a council.

**PRODUCTION GOVERNANCE (not implemented — design only).** Do not read the following as present on the Hardhat node:

- **4+ independent organizations**, each operating **one validator** (no org with a validator majority by headcount of a single institution).
- **QBFT / IBFT-style** BFT consensus on a permissioned EVM (e.g. Besu).
- **Consortium Council:** one vote per organization; **2/3** approval for membership changes, network configuration, and upgrades.
- **Governor + Timelock** for contract or parameter upgrades (delay and proposal process).
- **Emergency pause** only where appropriate (narrow, council-controlled), not a silent rewrite of history.
- Disputes and timeouts are operating-agreement matters; they do not erase ledger events.

| Dimension | CURRENT PROTOTYPE | PRODUCTION (not implemented) |
|---|---|---|
| Member on/off-boarding | `setParticipantRole` by the **current** (rotatable) `administrator` | Consortium Council, 2/3, validator membership |
| Administrator | Single rotatable address; `transferAdministrator` | Council / Governor+Timelock; no lone hot admin as the network root |
| Auditor | Role assigned; read-only UI over public views/events; **no mutator** | Authenticated restricted oversight (Section 5.3) |
| Permissions | Solidity role + custodian/recipient checks | Same contract rules on a shared permissioned network |
| Network operations | One local Hardhat process; instant mining; **not** BFT | 4+ orgs, one validator each, QBFT/IBFT-style consensus |
| Business charter / SLA / dispute | Transfer **cancel** for `TRANSFER_REQUESTED`; timeout/dispute are not | Shared operating agreement |
| Upgrades | No proxy; redeploy does not migrate state | Governor + Timelock; explicit upgrade policy |
| Emergency pause | Not implemented | Only if specified, council-gated, append-only history |

### 5.7 Integrity verification

Application SHA-256 of the **uploaded** file; `verifyIntegrity(id, hash)` compares to `evidenceHash`. Read-only.

Keep these distinct:

- **Evidence bytes** — off-chain
- **SHA-256** — integrity fingerprint
- **Blockchain state/events** — provenance and custody

A mismatch is detectable. A hash cannot prove that an organization was truthful about which physical or digital file it originally possessed.

### 5.8 Evidence Passport

UI over chain state (metadata, fingerprint, state, custodian, timeline). Not a second source of truth.

### 5.9 Data ownership and LIMS/CMS (production sketch, not implemented)

**Data ownership.** The organization **currently holding custody** controls the evidence **bytes**. Catenyx records the verifiable custody and provenance layer (hashes, metadata, events). It does not become the file store or an NFT registry.

- **Prototype:** demonstration files in local plaintext `backend/evidence-store/`. One host. Not encrypted. Not per-organization.
- **Production (not implemented):** encrypted off-chain storage under the current custodian organization. Bytes never go on-chain.

**LIMS / CMS.** There is **no** laboratory information management or case-management integration in the running software. The following is a **production design sketch only**.

Existing LIMS / Case Management System  
→ authenticated integration / API adapter  
→ Catenyx registration or custody transaction  
→ blockchain event  
→ LIMS/CMS stores returned evidence ID and transaction identifiers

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

Local Hardhat EVM (contract semantics only) and demonstration identities. Production would require: institutional IAM; secure keys; **multi-organization network governance as in §5.6 (not built)**; production nodes; operational access control; **LIMS/CMS adapter as in §5.9 (not built)**; security review; legal/procedural validation.

The backend signs for demo identities after `POST /api/session`. The request body cannot choose the signer. This is not a user-wallet co-signature and not production IAM.

### 7.3 Legal admissibility

Not claimed from blockchain alone.

---

## 8. Prototype (BCOLBD graded mapping)

Mandatory: UI + writes to a blockchain (local Hardhat).

### 8.1 Problem & Solution

The prototype demonstrates registration, guarded transfer (including from RECEIVED), pending-transfer cancel, analysis, archive, integrity verify, Auditor inspection, and demo session signing.

### 8.2 Privacy & Security Risks

- **Data privacy (current):** Artifact **bytes** are not on-chain. Case ID, type, SHA-256, addresses, and state **are** on-chain and also returned by unauthenticated prototype REST list/get APIs.
- **Off-chain store (current):** Plaintext `backend/evidence-store/{label}_{originalName}` on the machine running Express. **Not** encrypted. **Not** partitioned per custodian. **Not** independent access control per organization.
- **Off-chain store (production, not implemented):** Encrypted repositories controlled by the **organization currently holding custody**; ledger still holds fingerprints and custody metadata only. Not claimed as the prototype store.
- **Identity privacy (current):** EVM addresses and demo role names, not national ID numbers on-chain.
- **Key management (current):** Well-known Hardhat keys in `backend/.env` / `.env.deployed`; server-side signing. Production-grade key management is future work.
- **Access control (current):** **Contract** checks are real. Mutating HTTP calls require a demo **session** (`POST /api/session`); the backend signs as the bound identity and **ignores** `identity` in the request body. The browser never holds participant private keys. Keys stay on the server. Reads remain unauthenticated. Optional `CATENYX_OPERATOR_TOKEN`. CORS is limited to the Vite origin. **Prototype/demo authentication, not production institutional IAM.**

### 8.3 Architecture (prototype)

Transaction verification: Hardhat node executes contract bytecode; failed guards revert and are not mined as successful state changes. This demonstrates **Solidity/EVM contract semantics**. It does **not** provide production decentralization, BFT consensus, or institutional key management.

**Production considerations (not running):** 4+ independent organizations, one validator per organization, QBFT/IBFT-style consensus (e.g. Besu), Consortium Council (one vote per org, 2/3 for membership/configuration/upgrades), Governor + Timelock, emergency pause only where appropriate. None of that is the current laptop node.

### 8.4 Governance (prototype)

Implemented: `setParticipantRole` for Investigator, Forensic Laboratory, Forensic Analyst, and Auditor; `transferAdministrator` for the prototype admin.

**Auditor does not authorize any smart-contract mutation** (no custody, analysis, archive, role, or administrator transfer). Enforcement is at the contract, not the UI.

A stronger production Auditor workflow (authenticated need-to-know reads, no transfers) remains **future / production architecture**, not the current REST or network model. Consortium Council / Governor / Timelock are likewise **not** in this prototype.

---

## 9. Demonstration walkthrough

Unchanged in intent: register → assign custody → transfer request → accept → (optional Lab→Analyst onward transfer from RECEIVED) → optional cancel of a pending request → analysis → archive; Security Lab rejections; integrity mismatch; Auditor read-only inspection. Figures in the PDF still apply as UI screenshots where they do not contradict this markdown.

---

## 10. Use case

Investigator registers a device image; laboratory may take custody; laboratory transfers to analyst **from RECEIVED**; analyst analyzes and evidence is archived. SHA-256 can be rechecked against the registered fingerprint.

---

## 11. Future work

1. Cryptographic co-attestation beyond two sequential txs  
2. **Real** multi-organization permissioned network and node governance (§5.6: 4+ orgs, QBFT/IBFT, council 2/3, Governor+Timelock — **not implemented**)  
3. Production identity and key management  
4. LIMS / CMS adapter as sketched in §5.9 (identifiers and hashes only; **not implemented**)  
5. Merkle partial verification  
6. Formal security audit  
7. Jurisdiction-specific procedure  
8. Production-grade **encrypted** off-chain repositories  
9. Transfer timeout and dispute process (cancel of `TRANSFER_REQUESTED` is already in the contract)

---

## 12. Conclusion

Catenyx’s contribution is protocol enforcement in Solidity. The prototype makes that inspectable on a **single Hardhat node**, including a read-only Auditor UI, transferable demo administrator, pending-transfer cancel, and session-bound demo signing. Production multi-organization consensus, encrypted per-custodian-org storage, LIMS/CMS integration, Governor/Timelock, and authenticated Auditor need-to-know access remain future work and are **not** the current deployment.

---

## Appendix A — Prototype verification summary

- Solidity `^0.8.28` · Hardhat · `CatenyxEvidenceCustody.sol`
- Automated tests: **58 passing**
- Lifecycle as in §5.4 (`requestTransfer` from IN_CUSTODY and RECEIVED; `cancelTransfer` while TRANSFER_REQUESTED)
- Security demos: unauthorized transfer, wrong recipient, invalid state, hash mismatch
- Backend Express + Ethers; frontend React/Vite/Tailwind; demo session signing (browser has no keys)
- Artifact storage: **off-chain plaintext `backend/evidence-store/`**; not encrypted; not an NFT
- Protocol state and hashes: on-chain
- Scope: prototype. Production network, IAM, governance, encrypted org stores, LIMS/CMS: future work / design sketches only

---

## Appendix B — Rubric map

Unchanged mapping: Problem & Solution §2; Market §3; Competition §4; Architecture & Governance §5; Revenue §6; Prototype §8.

---

## References

As in `Catenyx_Whitepaper.pdf` (NIST SP 800-86, FIPS 180-4, NIST IR 8202, Lone et al., Ahmad et al., Li et al., Tian et al., and related forensic-ledger literature).
