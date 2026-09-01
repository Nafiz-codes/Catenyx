# Catenyx — Security Model

## 1. Security Objective

Catenyx aims to protect the integrity and provenance of digital forensic evidence throughout its registered custody lifecycle.

It focuses on:

1. Evidence integrity.
2. Custody authorization.
3. Lifecycle integrity.
4. Transfer accountability.
5. Auditability.

---

## 2. Trust Model

Catenyx assumes:

- Participants may belong to different organizations.
- Not every participant is trusted equally.
- Wallet credentials represent authorized identities.
- The blockchain execution environment is trusted to execute smart-contract rules.
- Off-chain storage requires separate security controls (see §4: the prototype store is local plaintext; production storage is not implemented).

**CURRENT PROTOTYPE network:** A single local Hardhat EVM node (`npx hardhat node`, chain ID 31337, instant mining). The Express backend signs transactions with well-known local development keys **selected by a server-side demo session**, not by an `identity` field on each mutation. This is not a multi-organization validator network.

**PRODUCTION ARCHITECTURE (not implemented):** A permissioned multi-organization EVM network (for example Hyperledger Besu, GoQuorum, or a permissioned chain using a BFT-family protocol such as IBFT 2.0 or QBFT), with each participating institution operating a node. See the whitepaper production sketch; it is not the running prototype.

Catenyx does NOT assume that blockchain alone makes evidence trustworthy.

---

## 3. Threat Model

### T1 — Unauthorized Custody Transfer

Attacker attempts to transfer evidence without being the current custodian.

Mitigation:

Smart contract checks:

currentCustodian == msg.sender

---

### T2 — Unauthorized Recipient

Attacker attempts to transfer evidence to an unauthorized account.

Mitigation:

Recipient must be present in the authorized participant registry.

---

### T3 — False Acceptance

A third party attempts to accept a transfer intended for another participant.

Mitigation:

Smart contract checks:

msg.sender == designatedRecipient

---

### T4 — Lifecycle Bypass

An attacker attempts to skip required forensic stages.

Example:

REGISTERED → ANALYSIS_COMPLETE

Mitigation:

Explicit state transition validation.

---

### T5 — One-Sided Custody Claim

A participant claims that evidence was transferred without recipient acknowledgement.

Mitigation:

Transfer remains TRANSFER_REQUESTED until the designated recipient accepts.

---

### T6 — Evidence Modification

Evidence is modified after registration.

Mitigation:

Recalculate SHA-256 and compare with the registered fingerprint.

---

### T7 — Ledger Record Manipulation

An actor attempts to alter historical custody records.

Mitigation:

Custody events are recorded on the blockchain ledger **of the network in use**. On the current prototype that network is a local Hardhat node (an operator can restart it and drop history). Tamper-evidence against a dishonest **shared** ledger requires the production multi-organization deployment, which is not implemented.

---

### T8 — Frontend Bypass

An attacker bypasses UI restrictions and directly calls contract functions.

Mitigation:

All critical authorization and state checks are implemented in the smart contract.

---

### T9 — Compromised Identity

An authorized wallet/private key is compromised.

Mitigation in prototype:

- Role-based authorization.
- Explicit participant registry.
- Audit logging.

Production future work:

- Hardware-backed keys.
- Institutional identity providers.
- Key rotation.
- Multi-signature organizational accounts.

---

### T10 — Pre-registration Evidence Tampering

Evidence is compromised before its original fingerprint is generated.

Catenyx cannot detect this.

This is an explicit system limitation.

---

## 4. On-Chain / Off-Chain Security Boundary

### On-chain

- Evidence ID
- Case ID
- SHA-256 fingerprint
- State
- Current custodian
- Authorized participants
- Transfer records
- Attestations
- Timestamps

### Off-chain

- Actual evidence artifact bytes
- Large files
- Sensitive content that is not required for protocol operation

**CURRENT PROTOTYPE:** The Express backend writes uploaded files as plaintext to `backend/evidence-store/` on the local host (`{evidenceLabel}_{originalFilename}`). There is no encryption at rest, no per-organization store, and no per-custodian access-control layer on those files. Integrity verification hashes a file the caller **uploads**, and compares that SHA-256 digest to the on-chain fingerprint; it does not automatically re-hash the disk copy.

**PRODUCTION ARCHITECTURE (not implemented):** Encrypted, organization-controlled off-chain repositories. The organization **currently holding custody** would control access to the evidence bytes. The on-chain record would continue to store only fingerprints and custody metadata. Evidence is not an NFT or token.

This on-chain / off-chain split still avoids placing forensic file bytes on the ledger. It does **not** currently provide encrypted or independently access-controlled storage.

---

## 5. Integrity Model

Catenyx provides two distinct integrity properties.

### Evidence Integrity

Does the **supplied** file match the originally registered SHA-256 fingerprint?

| Layer | Meaning |
|---|---|
| Evidence bytes | Off-chain forensic artifact |
| SHA-256 | Integrity fingerprint (`evidenceHash`) |
| Blockchain state / events | Provenance and custody record |

`verifyIntegrity` compares a caller-supplied digest to the registered hash. A mismatch is detectable. A hash **cannot** prove that an organization was truthful about which physical or digital file it originally possessed.

### Custody Integrity

Does the custody history follow the protocol's authorized state transitions?

These are distinct properties and must not be conflated.

---

## 6. Security Limitations

Catenyx does not guarantee:

- Authenticity of evidence before acquisition.
- Security of compromised endpoints.
- Security of compromised private keys.
- Security of off-chain storage without appropriate controls.
- Legal admissibility by itself.
- Truthfulness of information entered during legitimate registration (including which file was hashed).
- That a SHA-256 match identifies the original physical exhibit, only that presented bytes match the registered digest.

Catenyx provides a mechanism for making subsequent modification and unauthorized lifecycle operations detectable or rejectable.

### Auditor (prototype vs production)

**CURRENT PROTOTYPE:** Auditor may inspect on-chain metadata, custody/transfer events, and `verifyIntegrity` for a hash of a file they already possess. The role does not retrieve evidence bytes and does not pass any mutator. HTTP reads are unauthenticated; contract checks remain the authorization boundary.

**PRODUCTION (not implemented):** Need-to-know authenticated reads, institutional identity, and encrypted per-org stores. Not claimed as the running prototype.

### API identity (prototype)

**CURRENT PROTOTYPE:** State-changing HTTP routes require `POST /api/session` and sign as the bound identity. A body field named `identity` is ignored. Optional `CATENYX_OPERATOR_TOKEN`. This stops per-request impersonation from the UI; it is not wallet authentication. Reads stay unauthenticated.

**PRODUCTION (not implemented):** Client- or institution-signed transactions; no shared backend key pool.

### LIMS / case management (not implemented)

No LIMS connector ships in the prototype. A production adapter would pass identifiers, SHA-256, type, actor, tx id, timestamps, and state — not evidence bytes, credentials, or keys. See `Catenyx_Whitepaper.md`.

---

## 7. Security Principle

The system follows the principle:

"Do not merely record trusted behavior. Make invalid behavior difficult or impossible at the protocol layer."
