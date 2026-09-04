# CATENYX — Context pack for other AIs

**Use this file as the project brief.** Prefer it over chat memory. If it conflicts with `Catenyx_Whitepaper.pdf`, **this file + `Catenyx_Whitepaper.md` + the Solidity source win.**

Last aligned: 4 September 2026. Repo: `https://github.com/Nafiz-codes/Catenyx.git` (local: `c:\Users\Sami\Desktop\Catenyx`).

---

## 0. Team and competition

| | |
|---|---|
| Project / team name | **Catenyx** |
| Members | **Only one:** Nafiz Shahriar Sami |
| Affiliation | BRAC University |
| Event | Blockchain Olympiad Bangladesh **2026** (BCOLBD), **Blockchain category**, student |
| One-liner | Protocol-enforced digital-forensic **chain of custody**: SHA-256 + custody state on-chain; **evidence bytes off-chain**; **not an NFT / not ERC-20 / not ERC-721**. |

BCOLBD Blockchain finals kit (official rules + Blockchain guideline PDF):

- Whitepaper PDF, **≤ 20 pages including appendices**, Calibri/TNR/Arial **11 pt**, single spacing, English, **project name + team details**
- Poster: **48 × 36 in landscape** = **14400 × 10800 px @ 300 dpi**, English, PDF or Figma
- Pitch deck PDF 16:9; **10 min** pitch video MP4 (English speech or English subs); **first minute: member responsibility** (solo: he does everything)
- **10 min** prototype/demo video MP4
- Prototype **mandatory**: UI **and** writes to a blockchain
- Blockchain category **does not** require an ML “inference model” (that is the AI-category column on bcolbd.org/rules)
- Proposal rubric (100): Problem 30, Market & partners 10, Competition & risks 20, Architecture & governance 30, Revenue & distribution 10
- Prototype rubric after UI+chain-write gate (100): Problem 40, Privacy & security 20, Architecture 20, Governance 20
- Guideline asks “how tokenization is achieved” → answer **we do not tokenize evidence**

Submit folder started: `submission/Catenyx_Poster_BCOLBD2026.pdf` (48×36 in). Generator: `submission/make_poster.py`. Whitepaper PDF / pitch / demo video **not finished** as of this pack.

---

## 1. What Catenyx is (and is not)

**Is:** A **local Hardhat prototype** of a **permissioned production design**. One Solidity contract enforces a seven-state custody lifecycle, bilateral transfer (request + designated-recipient accept), pending-transfer **cancel**, SHA-256 `verifyIntegrity`, rotatable admin for **roles only**, and a read-only **Auditor** role.

**Is not (do not claim in docs, pitch, or code comments as implemented):**

- Besu, GoQuorum, QBFT, IBFT, or any multi-validator / multi-org live network
- Encrypted or per-organization evidence storage
- Production IAM / institutional wallets / client-side keys
- LIMS / CMS integration
- NFT, tokenization, ERC-20, ERC-721
- Legal admissibility by being “on a blockchain”
- Formal third-party contract audit
- Decentralized consensus (one laptop node is **centralized**)

**Hash honesty:** A hash mismatch can be detected. A matching hash **cannot** prove an organization was truthful about which file it originally possessed.

**Closing line:** Catenyx does not merely record what happened to digital evidence. It enforces what is allowed to happen to it.

---

## 2. Document authority

| File | Role |
|---|---|
| `Catenyx_Whitepaper.md` | **Authoritative** implementation-aligned whitepaper |
| `Catenyx_Whitepaper2.0.docx` | Competition narrative rewrite; mostly aligned; small gaps vs markdown (`stateBeforePendingTransfer`, `Transfer.cancelled`, Auditor prohibited list, `archiveEvidence` also needs custody participant) |
| `Catenyx_Whitepaper.pdf` | **Stale.** Do not trust for test count, transfer-from-RECEIVED, storage, Auditor |
| `STATE_MACHINE.md` | States, transitions, invariants |
| `SECUIRTY_MODEL.md` | Filename typo is real (`SECUIRTY`). Threat model, on/off-chain |
| `prd.md` | Product requirements + judge demo sequence |
| `README.md` | How to run |
| This file | AI briefing |

---

## 3. Stack (what actually runs)

```
React/Vite  :5173  →  Express  :3001  →  ethers  →  Hardhat JSON-RPC  :8545  →  CatenyxEvidenceCustody.sol
                         ↓
              backend/evidence-store/   (plaintext files)
```

| Layer | Tech |
|---|---|
| Contract | Solidity `^0.8.28`, `contracts/CatenyxEvidenceCustody.sol` |
| Tests | Hardhat, `test/CatenyxEvidenceCustody.js`, **TC-01–TC-58, 58 passing** (`npx hardhat test`) |
| Deploy | `scripts/deploy.js` → writes `.env.deployed` and **`backend/.env`** |
| Backend | Express ESM, `backend/src/server.js`, port **3001**, CORS `localhost:5173` / `127.0.0.1:5173` |
| Frontend | React 19 + Vite 8 + Tailwind 4 + react-router 7, port **5173** |
| Chain | Hardhat Network, **chain ID 31337**, instant mining |

**Run order:**

1. `npx hardhat node`
2. `npx hardhat run scripts/deploy.js --network localhost`
3. `npm start` in `backend/`
4. `npm run dev` in `frontend/`

Deploy overwrites `backend/.env` with the new `CONTRACT_ADDRESS`. Restart the backend after deploy. Hardhat accounts 0–5 are used (admin, investigator, lab, analyst, auditor, unauthorized).

---

## 4. Demo identities (Hardhat account #0–#5)

Well-known **local-only** keys. Never treat as production secrets.

| UI name | Role enum | Address (default Hardhat) |
|---|---|---|
| Investigator | INVESTIGATOR (0) | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` |
| Forensic Laboratory | FORENSIC_LAB (1) | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` |
| Forensic Analyst | FORENSIC_ANALYST (2) | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` |
| Auditor | AUDITOR (3) | `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65` |
| Unauthorized Actor | none | `0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc` |
| Administrator (deployer, not a UI custody role) | `administrator` storage | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` |

`isCustodyParticipant` = Investigator **or** Lab **or** Analyst. **Auditor is excluded.** Auditor cannot hold or receive custody.

---

## 5. Session / signing (Option A)

- Browser has **no private keys**.
- UI `POST /api/session` with `{ identity: "<UI name>" }` → `sessionId`.
- Mutations send header **`X-Catenyx-Session`**. Signer = session identity. **Body `identity` is ignored.**
- Optional **`CATENYX_OPERATOR_TOKEN`**: if set, session create needs matching header `X-Catenyx-Operator` or body `operatorToken`. If unset, anyone who can hit `:3001` can bind Investigator.
- Session TTL 8 hours, in-memory Map (lost on backend restart).
- Security Lab attack routes **hardcode** attacker signers (Unauthorized Actor / Forensic Analyst), not the session role — but they still `requireSession`.

---

## 6. Contract protocol (source of truth)

File: `contracts/CatenyxEvidenceCustody.sol`

### 6.1 Enums

`EvidenceState`: REGISTERED, IN_CUSTODY, TRANSFER_REQUESTED, RECEIVED, UNDER_ANALYSIS, ANALYSIS_COMPLETE, ARCHIVED

`Role`: INVESTIGATOR, FORENSIC_LAB, FORENSIC_ANALYST, AUDITOR

### 6.2 Evidence fields

`id`, `caseId`, `evidenceHash` (bytes32 SHA-256), `evidenceType`, `state`, `currentCustodian`, `registeredAt`, `exists`, `pendingTransferId`, **`stateBeforePendingTransfer`**

### 6.3 Transfer fields

`id`, `evidenceId`, `sender`, `recipient`, `requestedAt`, `acceptedAt`, `accepted`, **`cancelled`**

### 6.4 Mutators and rules

| Function | Who | From → To | Notes |
|---|---|---|---|
| `registerEvidence` | INVESTIGATOR | — → REGISTERED | `initialCustodian` must be custody participant; hash ≠ 0; unique id |
| `assignInitialCustody` | designated initial custodian + custody participant | REGISTERED → IN_CUSTODY | |
| `requestTransfer` | current custodian | IN_CUSTODY **or** RECEIVED → TRANSFER_REQUESTED | Recipient custody participant, not self; no pending transfer; saves `stateBeforePendingTransfer`; custody **unchanged** |
| `acceptTransfer` | designated recipient only | TRANSFER_REQUESTED → RECEIVED | Reverts if accepted or **cancelled**; custodian becomes recipient; clears pending |
| `cancelTransfer` | **current custodian only** | TRANSFER_REQUESTED → `stateBeforePendingTransfer` | Custody unchanged; `TransferRequested` kept; `TransferCancelled` appended; no timeout |
| `beginAnalysis` | FORENSIC_ANALYST **and** current custodian | RECEIVED → UNDER_ANALYSIS | Lab in RECEIVED **cannot** begin analysis |
| `completeAnalysis` | FORENSIC_ANALYST and current custodian | UNDER_ANALYSIS → ANALYSIS_COMPLETE | |
| `archiveEvidence` | current custodian **and** custody participant | ANALYSIS_COMPLETE → ARCHIVED | Terminal |
| `setParticipantRole` | `administrator` | — | |
| `transferAdministrator` | current `administrator` | — | Rejects address(0) |

`administrator` is **storage, not immutable**.

### 6.5 Views

`hasRole`, `getEvidence`, `getTransfer`, `verifyIntegrity(id, suppliedHash) → bool`, `isCustodyParticipant`

### 6.6 Intended happy path

Investigator registers → assign IN_CUSTODY → request Lab → Lab accepts RECEIVED → Lab requests Analyst → Analyst accepts RECEIVED → beginAnalysis → completeAnalysis → archive.

Cancel path: while TRANSFER_REQUESTED, custodian cancels → prior IN_CUSTODY or RECEIVED; that `transferId` cannot be accepted; a **new** `requestTransfer` is allowed.

### 6.7 Custom errors (names used in UI / tests)

`Unauthorized`, `EvidenceNotFound`, `EvidenceAlreadyExists`, `InvalidState`, `InvalidRecipient`, `InvalidCustodian`, `InvalidHash`, `TransferNotFound`, `TransferAlreadyAccepted`, `TransferAlreadyPending`, `TransferAlreadyCancelled`, `NotDesignatedRecipient`, `NotDesignatedInitialCustodian`, `InvalidAdministrator`

---

## 7. Off-chain storage

**Prototype:** `backend/evidence-store/`. Multer memory → `writeFileSync` as `{label}_{originalName}`. Limit 50 MB. **Plaintext. One host. Not encrypted.**

**Production design (not built):** encrypted store owned by the **organization currently holding custody**.

**Never on-chain:** file bytes, credentials, private keys.

**On-chain:** fingerprint, caseId, evidenceType, state, addresses, transfer records, events, role flags.

Evidence id at register: `ethers.id(label)` = keccak256 of the label string (not the file hash). File hash is SHA-256 stored as `bytes32`.

---

## 8. HTTP API

Base: `http://localhost:3001`

**No session:** `GET /api/health`, `GET /api/network`, `GET /api/identities`, `GET /api/evidence-list`, `GET /api/evidence/:id`, `GET /api/evidence/:id/timeline`, `GET /api/custody/transfer/:id`, `POST /api/evidence/:id/verify` (file upload). **Reads are unauthenticated.**

**Session required:**

- `POST /api/session` `{ identity }` → `{ sessionId, identity, role, address }`
- `GET /api/session`
- `POST /api/evidence/register` multipart: `file`, `caseId`, `evidenceType`, `initialCustodian` (name), `evidenceLabel`
- `POST /api/custody/assign` `{ evidenceId }`
- `POST /api/custody/transfer/request` `{ evidenceId, recipientName }`
- `POST /api/custody/transfer/accept` `{ transferId }`
- `POST /api/custody/transfer/cancel` `{ transferId }`
- `POST /api/custody/analysis/begin` `{ evidenceId }`
- `POST /api/custody/analysis/complete` `{ evidenceId }`
- `POST /api/custody/archive` `{ evidenceId }`
- Security Lab: `POST /api/security/unauthorized-transfer` `{ evidenceId }`, `wrong-recipient` `{ transferId }`, `invalid-transition` `{ evidenceId, action }`, `tampered-evidence` `{ evidenceId }`  
  Attack responses are often `200` with `{ success: true, rejected: true, errorName, ... }` when the **contract** reverts.

Frontend: `VITE_API_URL` or default `http://localhost:3001`. Session in `sessionStorage` key `catenyx-session`.

---

## 9. Frontend routes and UX rules

`frontend/src/App.tsx`

| Path | Page | Auditor |
|---|---|---|
| `/` | Command Center (`Dashboard.tsx`) | Read-only copy; no Register CTA |
| `/register` | Register Evidence | Blocked copy; contract would reject anyway |
| `/passport`, `/evidence/:id` | Evidence Passport | Hides lifecycle buttons |
| `/transfer` | Transfer Center | Hides request/accept/cancel |
| `/security` | Security Lab | **No Auditor gate**; nav hides it; URL still works |
| `/audit` | Auditor Oversight | Non-auditor sees “switch identity” gate |

Nav: Auditor sees Command Center, Auditor Oversight, Evidence Passport only.

**Known UX nits (not protocol bugs):**

- Passport shows **Begin Forensic Analysis** for any non-Auditor in RECEIVED (Lab click → on-chain `Unauthorized`). Transfer Center correctly requires `FORENSIC_ANALYST`.
- Passport “Accept transfer” is not limited to the designated recipient (contract still reverts).
- Dashboard hardcodes **“0 violations”**.
- Security Lab “unauthorized transfer” on an item already `TRANSFER_REQUESTED` reverts `InvalidState` rather than `Unauthorized` — demo on **IN_CUSTODY** items.

UI is **not** a security boundary. Contract is.

---

## 10. Tests and e2e scripts

`npx hardhat test` → **58 passing**.

| Range | Topic |
|---|---|
| TC-01–TC-25 | Core lifecycle, attacks, hash, non-admin roles |
| TC-26–TC-34 | Lab RECEIVED onward transfer; Lab cannot beginAnalysis; no transfer from UNDER_ANALYSIS/ARCHIVED |
| TC-35–TC-45 | Cancel |
| TC-46–TC-53 | `transferAdministrator` |
| TC-54–TC-58 | Auditor read-only; lifecycle still works with Auditor present |

Scripts: `scripts/e2e-session.mjs`, `e2e-cancel-transfer.mjs`, `e2e-admin-rotation.js`, `e2e-auditor-oversight.js`.

---

## 11. Production governance (design only)

Intended: **4+ independent organizations**, **one validator each**, QBFT/IBFT-style BFT. Consortium Council **2/3** for membership/roles; OpenZeppelin-style **Governor + Timelock** for contract upgrades/parameters; **narrow pause**. Not in the running prototype. Prototype admin = one rotatable EOA.

LIMS sketch: LIMS → authenticated adapter → Catenyx tx → event → LIMS stores evidence/tx ids. **May cross:** case/evidence id, SHA-256, type, actor address, tx id, timestamps, state. **Must stay off-chain:** bytes, secrets, keys.

Market: cybercrime units, labs, prosecutors. Incentives = institutional defensibility, **not a token**.

---

## 12. Judge / demo sequence (from `prd.md`)

Register → show SHA-256 → Passport → valid transfer request → recipient accept → updated custodian → unauthorized transfer (Security Lab) → invalid lifecycle → tamper verify → INTEGRITY_VIOLATION → Passport timeline. Also show **cancel** and **Auditor**.

Do **not** spend the 10-minute pitch claiming QBFT is running.

---

## 13. Standing QA (4 Sep 2026)

- Contract 58/58; live API happy path, cancel, Auditor/unauth rejects, hash match/mismatch, Security Lab rejects, CORS not `*`.
- Prototype grade ~**8.1/10** as a competition demo. **Submit-worthy as prototype, not as production network.**
- Privacy/security of the **HTTP layer** is weak by design of the demo (open GETs, optional operator token). Do not “fix” by pretending the API is IAM unless asked.

---

## 14. Working rules for other AIs

1. **Do not** describe the prototype as a consortium, Besu, QBFT, encrypted store, or NFT system.
2. **Do not** write exploits, attack PoCs, or malware. Security Lab already demonstrates reverts. High-level security talk is OK.
3. **Do not** commit or push unless the user asks. **Do not** amend git config.
4. If `Catenyx_Whitepaper.pdf` disagrees with markdown/Solidity, **fix docs toward the code**, or tell the user the PDF is stale.
5. Filename `SECUIRTY_MODEL.md` is intentional existing typo unless the user asks to rename.
6. Frontend changes that affect UI: verify behavior, not only a screenshot, if browser tools exist.
7. After `scripts/deploy.js`, restart backend so it loads the new address.
8. Solo team: do not invent co-authors.
9. Next submit-package items after poster: whitepaper PDF ≤20 pages from 2.0/markdown, then pitch deck, then 10-min videos.

---

## 15. Key file map

```
contracts/CatenyxEvidenceCustody.sol
test/CatenyxEvidenceCustody.js
scripts/deploy.js
backend/src/server.js          config.js session.js blockchain.js
backend/src/routes/{session,evidence,custody,identity,security}.js
frontend/src/App.tsx
frontend/src/pages/{Dashboard,RegisterEvidence,EvidencePassport,TransferCenter,SecurityLab,AuditorOversight}.tsx
frontend/src/context/IdentityContext.tsx
frontend/src/api/{client,evidence,custody,identity,security}.ts
submission/Catenyx_Poster_BCOLBD2026.pdf
Catenyx_Whitepaper.md
prd.md  STATE_MACHINE.md  SECUIRTY_MODEL.md
```
