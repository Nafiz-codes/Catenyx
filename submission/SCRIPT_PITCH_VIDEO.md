# Pitch video script (talking over the PDF slides)

**Upload this video as:** 10-minute pitch presentation (MP4, ≤100 MB, English).  
**Do not upload** `Catenyx_PitchDeck_BCOLBD2026.md`. That file is notes only.

**File to show on screen:** `submission/Catenyx_PitchDeck_BCOLBD2026.pdf`  
**Length:** aim **9:20–9:50**. Stop before 10:00.  
**First minute:** you are a **solo** team. Say your name and that you built everything.

Record: full-screen slides + your voice (webcam optional). Change slides when the script says **[SLIDE n]**. If you stumble, keep going — do not restart for small mistakes.

---

### [SLIDE 1]  0:00–0:30

Hello. I am Nafiz Shahriar Sami, from BRAC University. My team is Catenyx. We are in the Blockchain category of Blockchain Olympiad Bangladesh 2026.

### [SLIDE 2]  0:30–1:00

This is a solo team. I built the Solidity contract, the Express backend, the React frontend, the fifty-eight automated tests, and this pitch. Every design choice you will see is mine.

### [SLIDE 3]  1:00–2:00

Digital forensic evidence changes hands many times. An investigator collects it. A laboratory receives it. An analyst works on it. Each handoff is a moment where a paper log or a database log can be altered, lost, or disputed later.

The problem is not that we fail to keep logs. A log only records what someone claims happened. It cannot stop a bad transfer from happening in the first place.

### [SLIDE 4]  2:00–3:00

A shared ledger lets us put the rules in a smart contract, so an illegal custody jump simply reverts. It does not get written as if it were valid.

I want to be clear about today. This prototype runs on one local Hardhat node. That is centralized. It is not Besu. It is not QBFT. It is not a live multi-organization network. That network is the production design. While this node is running, the contract still rejects invalid custody actions. That is protocol enforcement, not decentralization.

### [SLIDE 5]  3:00–3:45

The contract enforces seven states: registered, in custody, transfer requested, received, under analysis, analysis complete, and archived. Invalid jumps revert on-chain. Transfer is allowed from in-custody or received, so evidence can move investigator to lab, then lab to analyst. Custody does not move until the designated recipient accepts.

### [SLIDE 6]  3:45–4:30

Transfers are bilateral. The current custodian requests. Only the named recipient can accept. The current custodian can cancel a pending request. That cancelled ID cannot be accepted later.

This is not an NFT. Not ERC-20. Not ERC-721. If the question is how we tokenize evidence: we do not. Evidence is not a token. Catenyx enforces custody state.

### [SLIDE 7]  4:30–5:30

The React UI talks to an Express API, which signs with demo keys and writes to the Hardhat chain. File bytes stay off-chain. On-chain we store the SHA-256 fingerprint, custody state, and transfer records.

The Auditor role can read. The Auditor cannot change protocol state. The browser holds no private keys.

### [SLIDE 8]  5:30–6:30

This is not only a claim. Fifty-eight out of fifty-eight automated tests pass. The separate ten-minute demo video shows the live path: register, transfer, accept, analyze, archive — plus cancel, an unauthorized revert, and hash tamper detection. Please watch that video for the click-through.

### [SLIDE 9]  6:30–7:30

The real alternative is a database with an audit log. Whoever has admin can rewrite that log. Catenyx puts the rules in the contract. There is no admin override of custody logic.

Two honest limits. A matching hash proves the file was not altered after we registered it. It does not prove an organization was truthful about the original file. And today’s network is one node, not a distributed consortium.

### [SLIDE 10]  7:30–8:30

The market is cybercrime units, forensic labs, and prosecutors. The value is institutional defensibility, not a token economy. Next steps are a permissioned multi-organization network, organization-held keys, encrypted storage under the current custodian organization, and a LIMS adapter that sends identifiers and hashes only.

### [SLIDE 11]  8:30–9:25

Here is the comparison. Today: one Hardhat node, backend demo keys, plaintext files on one host, one rotatable administrator. Intended production: four or more organizations, one validator each, QBFT or IBFT-style consensus, institutional wallets, encrypted custodian-org storage, and council governance with a governor and timelock. The production column is not built. It is the design we are working toward.

### [SLIDE 12]  9:25–9:50

Catenyx does not merely record what happened to digital evidence. It enforces what is allowed to happen to it. The code is at github.com/Nafiz-codes/Catenyx. Thank you.
