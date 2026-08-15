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
- Off-chain storage requires separate security controls.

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

Custody events are recorded on the blockchain ledger.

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

- Actual evidence
- Large files
- Sensitive metadata
- Encrypted evidence storage

This separation reduces unnecessary exposure of sensitive forensic material.

---

## 5. Integrity Model

Catenyx provides two distinct integrity properties.

### Evidence Integrity

Does the current evidence match the originally registered cryptographic fingerprint?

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
- Truthfulness of information entered during legitimate registration.

Catenyx provides a mechanism for making subsequent modification and unauthorized lifecycle operations detectable or rejectable.

---

## 7. Security Principle

The system follows the principle:

"Do not merely record trusted behavior. Make invalid behavior difficult or impossible at the protocol layer."
