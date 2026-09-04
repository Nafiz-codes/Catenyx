# Demo video script (click the live app)

**Upload this video as:** 10-minute prototype / demo (MP4, ≤100 MB, English voiceover).  
**This is not the pitch.** Do not read the slide deck here. Show the UI writing to the chain.

**Length:** aim **8:30–9:45**. Stop before 10:00.  
**Setup (before you hit record):**

1. `npx hardhat node`
2. `npx hardhat run scripts/deploy.js --network localhost`
3. `npm start` in `backend/`
4. `npm run dev` in `frontend/`
5. Browser: `http://localhost:5173` — identity **Investigator**
6. Have a small text file ready, e.g. `demo.txt` with a sentence inside
7. Have a **second** copy with one word changed (`demo-tampered.txt`) for the hash fail
8. Hide bookmarks. Full screen. Cursor large if you can.

If a tx is slow, wait. Narrate “waiting for the block” rather than clicking twice.

Security Lab: run attacks while the item is **IN_CUSTODY** (after assign, **before** a pending transfer). Otherwise unauthorized-transfer may revert as `InvalidState` instead of looking like an access deny.

---

### 0:00–0:20  Open

This is the Catenyx prototype. A React UI writes custody transactions to a local Ethereum-compatible chain. File bytes stay off-chain. This is Hardhat, not a production consortium.

### 0:20–1:25  Register  [Register Evidence]

Identity is Investigator. I choose a file, a case id, and an evidence label. The UI hashes the file with SHA-256. Register writes that fingerprint on-chain. The bytes go to a local folder, not onto the chain.

*[Click Register. Wait for success + tx hash.]*

### 1:25–2:10  Passport  [Evidence Passport]

This is the Evidence Passport. State is REGISTERED. I assign initial custody. That moves the item to IN_CUSTODY. I am still the custodian.

*[Click Assign Initial Custody. Show state badge and hash.]*

### 2:10–3:10  Security Lab  [Security Lab]

Same evidence, still IN_CUSTODY, no pending transfer. I run Unauthorized Transfer. The contract rejects it. Then Invalid State Transition — skip ahead in the lifecycle. That also reverts. These are protocol failures, not a UI toast only.

*[Run those two attacks. Pause on the rejection cards. Skip tamper here if you will do verify later.]*

### 3:10–3:50  Request transfer  [Transfer Center]

Back as Investigator. I request transfer to Forensic Laboratory. State becomes TRANSFER_REQUESTED. Custody has **not** moved. That is bilateral design.

*[Request. Show pending.]*

### 3:50–4:25  Wrong recipient

I stay Investigator and try to accept my own request. I am not the designated recipient. The contract rejects it.

*[Accept — should fail. If the button is hidden, use Security Lab Wrong Recipient on this pending transfer.]*

### 4:25–5:00  Cancel

I cancel as the current custodian. State returns to IN_CUSTODY. The cancelled request cannot be accepted later.

*[Cancel. Confirm the dialog. Show restored state.]*

### 5:00–5:50  Real accept

I request Lab again. Switch identity to **Forensic Laboratory**. Accept. State is RECEIVED. I am now custodian.

*[Switch identity. Accept. Show custodian change.]*

### 5:50–7:10  Onward to analyst, then archive

Lab cannot begin analysis. I request **Forensic Analyst**. Switch to Analyst. Accept. Begin analysis. Complete analysis. Archive.

*[Do not click Begin Analysis as Lab — if you do, say “the contract rejected that” and continue.]*

### 7:10–8:10  Tamper  [Evidence Passport → verify]

I re-upload the **altered** file. Verification should show INTEGRITY_VIOLATION. Then I can upload the original and show a match if time remains.

### 8:10–9:10  Auditor

Switch identity to **Auditor**. Mutation pages are hidden or blocked. Oversight can see metadata, timeline, and verify a possessed file. Auditor cannot take custody.

### 9:10–9:40  Close

Fifty-eight contract tests cover this path. Production would be a multi-organization permissioned network. This laptop is the prototype.

Catenyx does not merely record what happened to digital evidence. It enforces what is allowed to happen to it.

---

**If you are over time:** skip the second hash-match, skip complete+archive after begin analysis, keep cancel + one reject + Auditor.  
**If you are under time:** linger on the tx hash and the timeline on Passport.
