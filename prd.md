# Catenyx — Product Requirements Document

## 1. Project Overview

Catenyx is a permissioned blockchain-based digital forensic custody protocol.

Its purpose is to provide a cryptographically verifiable and protocol-enforced lifecycle for digital forensic evidence as that evidence moves between authorized investigators, forensic laboratories, analysts, and other authorized entities.

Catenyx does NOT store the actual forensic evidence on-chain.

Instead, it stores cryptographic fingerprints, custody state, custody transitions, participant identities, attestations, and timestamps on a blockchain while the actual evidence remains in secure off-chain storage.

The core technical contribution is a smart-contract-enforced custody state machine.

Catenyx does not merely record custody events. It enforces which custody transitions are valid.

---

## 2. Problem

Digital forensic evidence may move between multiple independent actors during acquisition, preservation, transfer, analysis, and archival.

A trustworthy custody system must answer:

- Who currently controls the evidence?
- Who previously controlled it?
- When did custody change?
- Was the receiving party authorized?
- Did the receiving party acknowledge custody?
- Did the evidence follow the expected lifecycle?
- Has the evidence changed since registration?

Traditional centralized systems can record these events, but a malicious or compromised administrator may potentially alter records.

Blockchain provides a shared tamper-evident ledger, but simply recording custody events does not guarantee that the recorded workflow itself is valid.

Catenyx therefore focuses on protocol-level enforcement.

---

## 3. Goals

### G1 — Evidence Integrity

Register a cryptographic SHA-256 fingerprint of evidence and detect subsequent modification.

### G2 — Enforced Custody Lifecycle

Represent evidence as a state machine and reject invalid state transitions.

### G3 — Authorized Custody

Only the current custodian may initiate a custody transfer.

### G4 — Bilateral Attestation

A custody transfer requires acknowledgement by both the outgoing and incoming parties before custody changes.

### G5 — Auditable Provenance

Maintain an immutable, timestamped history of evidence custody transitions.

### G6 — Privacy

Keep actual evidence off-chain.

### G7 — Demonstrability

Provide a clear user interface showing evidence status, custody history, verification status, and rejected operations.

---

## 4. Non-Goals

The prototype will NOT:

- Store forensic evidence directly on-chain.
- Create a cryptocurrency or token.
- Implement a public blockchain.
- Claim to guarantee legal admissibility.
- Claim that blockchain prevents compromise before evidence registration.
- Replace forensic acquisition tools.
- Implement a production-grade distributed storage network.
- Implement a complete national judicial infrastructure.
- Use AI unless required for a future extension.

---

## 5. Target Actors

### Investigator

Responsibilities:
- Register evidence.
- Become initial custodian.
- Initiate authorized transfers.

### Forensic Laboratory

Responsibilities:
- Accept custody.
- Maintain custody.
- Transfer custody where authorized.
- Participate in evidence analysis workflow.

### Forensic Analyst

Responsibilities:
- Accept assigned evidence.
- Begin analysis.
- Complete analysis.

### Auditor

Responsibilities:
- View evidence history.
- Verify evidence integrity.
- Inspect custody provenance.

### Unauthorized Actor

Has no ability to perform protected operations.

---

## 6. Core Features

### F1 — Evidence Registration

The system accepts an evidence file or evidence reference.

The system calculates its SHA-256 hash.

The blockchain stores:

- Evidence ID
- Case ID
- Evidence hash
- Evidence type
- Initial custodian
- Initial state
- Registration timestamp

Actual evidence remains off-chain.

---

### F2 — Custody State Machine

Every evidence item has a protocol state.

Supported states:

REGISTERED
IN_CUSTODY
TRANSFER_REQUESTED
RECEIVED
UNDER_ANALYSIS
ANALYSIS_COMPLETE
ARCHIVED

Only predefined transitions are permitted.

---

### F3 — Custody Transfer

The current custodian may request transfer to an authorized recipient.

The transfer enters:

TRANSFER_REQUESTED

The recipient must explicitly accept the transfer.

Only after successful recipient acknowledgement does custody change.

---

### F4 — Bilateral Attestation

A valid custody transfer requires:

1. Outgoing party authorization.
2. Incoming party authorization.
3. Outgoing acknowledgement.
4. Incoming acknowledgement.

A transfer that has only one acknowledgement remains pending.

---

### F5 — State Enforcement

The smart contract must reject:

- Transfers by non-current custodians.
- Transfers to unauthorized recipients.
- Acceptance by the wrong recipient.
- Duplicate acceptance.
- Analysis before custody is received.
- Completion of analysis before analysis begins.
- Archival before analysis completion.
- Any undefined state transition.

---

### F6 — Integrity Verification

The system calculates a SHA-256 hash of the supplied evidence.

During later verification:

1. Calculate current hash.
2. Retrieve registered hash.
3. Compare hashes.
4. Report MATCH or MISMATCH.

---

### F7 — Evidence Passport

Each evidence item receives a human-readable Evidence Passport.

The passport displays:

- Evidence ID
- Case ID
- Evidence type
- Current state
- Current custodian
- Registered hash
- Integrity status
- Custody history
- Transfer attestations
- Timeline
- Protocol status

---

### F8 — Custody Timeline

The UI must visualize important events chronologically.

Example:

Evidence Registered
↓
Hash Generated
↓
Transfer Requested
↓
Transfer Accepted
↓
Custody Received
↓
Analysis Started
↓
Analysis Completed
↓
Archived

---

### F9 — Security Test / Attack Demonstration

The prototype must make it easy to demonstrate rejected operations.

Required demonstrations:

1. Unauthorized transfer.
2. Wrong recipient acceptance.
3. Invalid state transition.
4. Missing bilateral acknowledgement.
5. Modified evidence.

---

## 7. Functional Requirements

### FR-01

The system shall generate a unique evidence ID during registration.

### FR-02

The system shall calculate a SHA-256 fingerprint for registered evidence.

### FR-03

The system shall store the evidence fingerprint on-chain.

### FR-04

The system shall assign an initial custodian.

### FR-05

The system shall maintain the current evidence state.

### FR-06

The system shall maintain the current custodian.

### FR-07

Only the current custodian shall be able to initiate a transfer.

### FR-08

Only authorized recipients shall be eligible to receive evidence.

### FR-09

A transfer shall enter TRANSFER_REQUESTED before custody changes.

### FR-10

Only the designated recipient shall be able to accept a pending transfer.

### FR-11

Custody shall not change until the transfer is accepted.

### FR-12

The system shall reject invalid lifecycle transitions.

### FR-13

The system shall record custody events.

### FR-14

The system shall verify evidence integrity by comparing SHA-256 fingerprints.

### FR-15

The system shall expose evidence provenance through the Evidence Passport.

### FR-16

The system shall expose rejected operations and their reasons.

---

## 8. Non-Functional Requirements

### Security

Authorization and state validation must occur at the blockchain protocol layer rather than exclusively in the frontend.

### Integrity

Evidence fingerprints must be cryptographically derived.

### Auditability

Custody events must be timestamped and immutable within the ledger.

### Privacy

Actual evidence must remain off-chain.

### Usability

A judge should be able to understand the evidence lifecycle without blockchain expertise.

### Demonstrability

The complete core workflow should be demonstrable in under three minutes.

---

## 9. Prototype Technology

Frontend:
React + TypeScript + Tailwind CSS

Backend:
Node.js + Express

Blockchain:
Solidity + EVM-compatible development network

Development:
Hardhat

Hashing:
SHA-256

Storage:
Local/off-chain prototype storage

Wallet/Identity:
EVM-compatible addresses with role authorization

---

## 10. Success Criteria

Catenyx is considered successful if the prototype can demonstrate:

1. Evidence registration.
2. SHA-256 generation.
3. On-chain evidence record.
4. Valid custody transfer.
5. Bilateral transfer acceptance.
6. Unauthorized transfer rejection.
7. Invalid state transition rejection.
8. Integrity mismatch detection.
9. Complete Evidence Passport.
10. Complete custody timeline.

---

## 11. Competition Demonstration

The primary demonstration should follow this sequence:

1. Register evidence.
2. Show generated SHA-256.
3. Show Evidence Passport.
4. Request valid transfer.
5. Accept transfer from recipient.
6. Show updated custody.
7. Attempt unauthorized transfer.
8. Show blockchain-level rejection.
9. Attempt invalid lifecycle transition.
10. Show blockchain-level rejection.
11. Modify evidence.
12. Run integrity verification.
13. Show integrity violation.
14. Return to Evidence Passport and show complete provenance.

Closing message:

"Catenyx does not simply record what happened to digital evidence. It enforces what is allowed to happen to it."