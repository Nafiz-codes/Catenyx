# Catenyx — Evidence Custody State Machine

## 1. Purpose

The Catenyx state machine defines the valid lifecycle of a digital forensic evidence item.

The blockchain smart contract is responsible for enforcing this state machine.

The frontend MUST NOT be treated as a security boundary.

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
| REGISTERED | assignInitialCustody | Authorized registrar | IN_CUSTODY |
| IN_CUSTODY | requestTransfer | Current custodian | TRANSFER_REQUESTED |
| TRANSFER_REQUESTED | acceptTransfer | Designated recipient | RECEIVED |
| RECEIVED | beginAnalysis | Authorized analyst/current custodian | UNDER_ANALYSIS |
| UNDER_ANALYSIS | completeAnalysis | Authorized analyst | ANALYSIS_COMPLETE |
| ANALYSIS_COMPLETE | archiveEvidence | Authorized custodian | ARCHIVED |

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

The recipient must have an authorized role.

### Rule 3 — Designated Recipient

Only the recipient specified in a transfer request can accept it.

### Rule 4 — Analyst Authorization

Only an authorized forensic analyst can begin or complete analysis.

### Rule 5 — Current Custody

An analyst must hold valid custody before beginning analysis.

---

## 6. Transfer Lifecycle

A transfer is a two-stage operation.

### Stage 1 — Request

Current custodian submits:

requestTransfer(evidenceId, recipient)

Requirements:

- Evidence exists.
- State == IN_CUSTODY.
- msg.sender == currentCustodian.
- Recipient is authorized.
- No transfer is currently pending.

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

Analysis cannot begin before RECEIVED.

### INV-08

Analysis cannot complete before UNDER_ANALYSIS.

### INV-09

The evidence hash associated with an evidence ID cannot be silently replaced.

---

## 9. Required Test Cases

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