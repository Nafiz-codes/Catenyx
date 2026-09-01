# Catenyx — Evidence Custody State Machine

## 1. Purpose

The Catenyx state machine defines the valid lifecycle of a digital forensic evidence item.

The blockchain smart contract is responsible for enforcing this state machine.

The frontend MUST NOT be treated as a security boundary.

The state machine applies to the **on-chain custody record**. Evidence **bytes** are not stored in the contract and are not tokenized. SHA-256 is a fingerprint of a presented file; blockchain events are provenance. See `SECUIRTY_MODEL.md` and `Catenyx_Whitepaper.md`.

---

## 2. States

### REGISTERED

Evidence has been registered and fingerprinted but has not yet entered active custody.

### IN_CUSTODY

A specific authorized participant currently controls the evidence.

### TRANSFER_REQUESTED

The current custodian has requested transfer to an authorized recipient.

Custody remains with the original custodian until acceptance.

### RECEIVED

The designated recipient has accepted custody.

The recipient becomes the current custodian.

### UNDER_ANALYSIS

An authorized analyst has begun analysis while holding valid custody.

### ANALYSIS_COMPLETE

Analysis has been completed by the authorized analyst.

### ARCHIVED

The evidence lifecycle has been completed and the item has entered archival status.

---

## 3. Valid Transitions

| Current State | Action | Required Actor | Next State |
|---|---|---|---|
| NONE | registerEvidence | Authorized investigator | REGISTERED |
| REGISTERED | assignInitialCustody | Designated initial custodian (must be a custody participant) | IN_CUSTODY |
| IN_CUSTODY | requestTransfer | Current custodian | TRANSFER_REQUESTED |
| RECEIVED | requestTransfer | Current custodian | TRANSFER_REQUESTED |
| TRANSFER_REQUESTED | acceptTransfer | Designated recipient | RECEIVED |
| RECEIVED | beginAnalysis | Current custodian who also holds FORENSIC_ANALYST | UNDER_ANALYSIS |
| UNDER_ANALYSIS | completeAnalysis | Current custodian who also holds FORENSIC_ANALYST | ANALYSIS_COMPLETE |
| ANALYSIS_COMPLETE | archiveEvidence | Current custodian who is a custody participant | ARCHIVED |

`requestTransfer` is permitted from **IN_CUSTODY** (first hop, e.g. Investigator → Forensic Laboratory) and from **RECEIVED** (onward hop, e.g. Laboratory → Forensic Analyst). This matches `CatenyxEvidenceCustody.requestTransfer`.

A Forensic Laboratory that holds **RECEIVED** cannot call `beginAnalysis` (analyst role required). It must request an onward transfer to an analyst. An analyst who is current custodian in **RECEIVED** may either begin analysis or request a further transfer.

---

## 4. Invalid Transitions

The smart contract MUST reject transitions such as:

REGISTERED → ANALYSIS_COMPLETE

REGISTERED → ARCHIVED

IN_CUSTODY → ANALYSIS_COMPLETE

TRANSFER_REQUESTED → ANALYSIS_COMPLETE

TRANSFER_REQUESTED → ARCHIVED

UNDER_ANALYSIS → RECEIVED

ARCHIVED → any state

---

## 5. Authorization Rules

### Rule 1 — Current Custodian

Only the current custodian can initiate a transfer.

### Rule 2 — Authorized Recipient

The recipient must be a **custody participant**: Investigator, Forensic Laboratory, or Forensic Analyst. The Auditor role does not qualify. The recipient must not be the current caller.

### Rule 3 — Designated Recipient

Only the recipient specified in a transfer request can accept it.

### Rule 4 — Analyst Authorization

Only an authorized forensic analyst can begin or complete analysis.

### Rule 5 — Current Custody

An analyst must hold valid custody before beginning analysis.

### Rule 6 — Auditor is read-only

`Role.AUDITOR` does not authorize any state-changing function. Auditor is excluded from `isCustodyParticipant`. Oversight uses existing view functions and event logs. Frontend hiding is not a security boundary.

---

## 6. Transfer Lifecycle

A transfer is a two-stage operation.

### Stage 1 — Request

Current custodian submits:

requestTransfer(evidenceId, recipient)

Requirements:

- Evidence exists.
- State == IN_CUSTODY **or** State == RECEIVED.
- msg.sender == currentCustodian.
- Recipient is an authorized custody participant (Investigator, Forensic Laboratory, or Forensic Analyst) and is not the caller.
- No transfer is currently pending (`pendingTransferId == 0`).

Result:

State → TRANSFER_REQUESTED

---

### Stage 2 — Acceptance

Designated recipient submits:

acceptTransfer(transferId)

Requirements:

- Transfer exists.
- State == TRANSFER_REQUESTED.
- msg.sender == designated recipient.
- Transfer has not already been accepted.

Result:

State → RECEIVED

currentCustodian → recipient

---

## 7. Bilateral Attestation

A custody transfer should preserve evidence that both parties participated.

The transfer record contains:

- sender
- recipient
- request timestamp
- acceptance timestamp
- outgoing authorization
- incoming authorization

The prototype may use authenticated wallet transactions as the cryptographic attestations.

The outgoing transaction establishes the sender's authorization.

The incoming transaction establishes recipient acknowledgement.

---

## 8. State Invariants

The following conditions must always hold.

### INV-01

An evidence item has exactly one current state.

### INV-02

An evidence item in IN_CUSTODY, TRANSFER_REQUESTED, RECEIVED, or UNDER_ANALYSIS has a valid custodian/participant assignment.

### INV-03

A pending transfer does not change the current custodian.

### INV-04

A transfer can only be accepted by its designated recipient.

### INV-05

An unauthorized actor cannot modify custody state.

### INV-06

ARCHIVED evidence cannot transition back into an active state.

### INV-07

Analysis cannot begin unless state is RECEIVED, the caller holds FORENSIC_ANALYST, and the caller is the current custodian.

### INV-08

Analysis cannot complete before UNDER_ANALYSIS.

### INV-09

The evidence hash associated with an evidence ID cannot be silently replaced.

---

## 9. Required Test Cases

The Hardhat suite in `test/CatenyxEvidenceCustody.js` currently contains **58 passing tests** (TC-01 through TC-58). Cases below are the protocol requirements; the Solidity file is finer-grained, including onward transfer, cancel, administrator rotation, and Auditor read-only checks.

### TC-01 — Valid registration

Expected: SUCCESS

### TC-02 — Valid transfer

Expected: SUCCESS

### TC-03 — Valid transfer acceptance

Expected: SUCCESS

### TC-04 — Non-custodian transfer

Expected: REVERT

### TC-05 — Unauthorized recipient

Expected: REVERT

### TC-06 — Wrong recipient acceptance

Expected: REVERT

### TC-07 — Duplicate acceptance

Expected: REVERT

### TC-08 — Analysis before receipt

Expected: REVERT

### TC-09 — Analysis completion before analysis

Expected: REVERT

### TC-10 — Archive before analysis completion

Expected: REVERT

### TC-11 — Archived evidence modification attempt

Expected: REVERT

### TC-12 — Hash mismatch

Expected: INTEGRITY_FAILURE

---

## 10. Design Principle

The blockchain is not merely an event log.

The smart contract is the enforcement layer for the evidence lifecycle.

Invalid transitions must fail at the protocol level.