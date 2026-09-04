# Catenyx_PitchDeck_BCOLBD2026

**Format:** 16:9 landscape · Paste into Gamma / Google Slides / PowerPoint
**Style:** Background `#0F172A` (dark navy), accent `#1D4ED8` (blue), large type, heavy whitespace, one idea per slide, max 4 short lines per slide, prefer diagrams over paragraphs.
**Total time:** 10:00

---

## SLIDE 1 — Title
`00:00–00:30`

```
CATENYX
Protocol-Enforced Chain of Custody
for Digital Evidence

Blockchain Olympiad Bangladesh 2026 — Blockchain Category
Nafiz Shahriar Sami · BRAC University
```

**Visual:** Full navy background, one large centered title, thin blue accent rule under it. Nothing else.

---

## SLIDE 2 — Who I Am
`00:30–01:00`

```
Solo team — I built all of it:

Smart contract (Solidity)
Backend (Express) + Frontend (React)
58 automated tests
```

**Visual:** 4-icon row (contract / server / browser / checkmark) on navy, blue accent icons.
**[Screenshot slot: repo folder tree]**

---

## SLIDE 3 — The Problem
`01:00–02:00`

```
Digital evidence changes hands many times —
investigator → lab → analyst.

Every handoff is a chance for logs to be
altered, lost, or disputed after the fact.

A log only records. It can't stop a bad transfer.
```

**Visual:** Simple 3-icon custody chain with a red "break" mark on one link.

---

## SLIDE 4 — Why Blockchain (and the honest part)
`02:00–03:00`

```
Blockchain lets rules be enforced, not just logged —
custody can't be edited after the fact.

Today's prototype runs on ONE local Hardhat node.
That is centralized — not a live multi-org network yet.
```

**Visual:** Split slide: left = "enforced rules" icon in blue; right = single node icon labeled "today," muted gray, honest tone.

---

## SLIDE 5 — The Custody State Machine
`03:00–03:45`

```
REGISTERED → IN_CUSTODY → TRANSFER_REQUESTED →
RECEIVED → UNDER_ANALYSIS → ANALYSIS_COMPLETE →
ARCHIVED

Every transition is enforced on-chain.
```

**Visual:** Horizontal 7-node state diagram, blue arrows, one line of text below it. No paragraph — diagram carries the slide.
**[Screenshot slot: Evidence Passport timeline view]**

---

## SLIDE 6 — Bilateral Transfer, Cancel, No Tokens
`03:45–04:30`

```
Custodian requests → only the named recipient can accept.
Custody does not move until they do.

Current custodian can cancel a pending transfer.

Not ERC-20. Not ERC-721. Not an NFT.
```

**Visual:** Two-actor handoff diagram (sender/recipient) with a small "cancel" branch arrow. Bottom line in a muted box, low visual weight.

---

## SLIDE 7 — Architecture
`04:30–05:30`

```
React UI → Express API → ethers.js → Hardhat EVM

Files stay OFF-chain. Hash + state + custody go ON-chain.

Auditor role: reads everything, changes nothing.
```

**Visual:** Left-to-right pipeline diagram with an "on-chain / off-chain" divider line.
**[Screenshot slot: architecture diagram from repo, or live UI]**

---

## SLIDE 8 — Proof, Not Just a Claim
`05:30–06:30`

```
58 / 58 automated tests passing

Live: register → transfer → accept → analyze → archive
Also shown: cancel path, unauthorized-transfer rejection,
hash tamper detection

(Full demo lives in the separate 10-minute demo video)
```

**Visual:** Large "58/58" in blue as the focal element, small checklist beneath it.
**[Screenshot slot: green terminal test run]**

---

## SLIDE 9 — Risks & Competition
`06:30–07:30`

```
A database audit log can be edited by whoever has admin rights.
Catenyx enforces the rules in the contract — no override.

Risk: a matching hash proves a copy wasn't altered —
not that an org was truthful about the original file.

Risk: today's network is centralized, not yet distributed.
```

**Visual:** Two-column comparison: "Database log" vs "Catenyx contract," minimal icons, red/blue accent split.

---

## SLIDE 10 — Market, Value, Next Step
`07:30–08:30`

```
Market: cybercrime units, forensic labs, prosecutors.

Value: institutional defensibility — a provable custody
trail, not a token economy.

Next: harden the production network design, encrypted
per-organization storage, LIMS adapter.
```

**Visual:** Three stacked labels (Market / Value / Next) each with a single blue icon, generous spacing.

---

## SLIDE 11 — Prototype vs. Production (Design)
`08:30–09:30`

```
              Prototype (today)        Production (intended design)
Network       1 Hardhat node            4+ orgs, 1 validator each,
              (centralized)             QBFT/IBFT-style consensus
Keys          Backend, Hardhat          Institutional wallets,
              demo keys                 client-side keys
Files         Plaintext, one host       Encrypted, held by current
                                         custodian org
Admin         1 rotatable EOA           Council 2/3 + Governor +
                                         Timelock
```

**Visual:** Clean 4-row table, "Prototype" column in muted gray, "Production (intended design)" column in blue. Keep the words "intended design" visible on the slide — never show QBFT without that qualifier.

---

## SLIDE 12 — Close
`09:30–10:00`

```
Catenyx does not merely record what happened
to digital evidence.

It enforces what is allowed to happen to it.

github.com/Nafiz-codes/Catenyx
```

**Visual:** Full navy background, large centered closing line, GitHub URL in blue monospace beneath it. Nothing else on the slide.

---
---

# One-Page Slide List (seconds per slide)

| # | Slide | Start | Duration |
|---|-------|-------|----------|
| 1 | Title | 0:00 | 30s |
| 2 | Who I Am | 0:30 | 30s |
| 3 | The Problem | 1:00 | 60s |
| 4 | Why Blockchain (+ honesty) | 2:00 | 60s |
| 5 | Custody State Machine | 3:00 | 45s |
| 6 | Bilateral Transfer / Cancel / No Tokens | 3:45 | 45s |
| 7 | Architecture | 4:30 | 60s |
| 8 | Proof (58/58 tests) | 5:30 | 60s |
| 9 | Risks & Competition | 6:30 | 60s |
| 10 | Market, Value, Next Step | 7:30 | 60s |
| 11 | Prototype vs. Production | 8:30 | 60s |
| 12 | Close | 9:30 | 30s |
| | **Total** | | **10:00** |

---
---

# Speaker Script (timed, first person)

**[0:00–0:30] SLIDE 1**
"Hello — I'm Nafiz Shahriar Sami, from BRAC University. My team is Catenyx, competing in the Blockchain category of BCOLBD 2026."

**[0:30–1:00] SLIDE 2**
*[Screenshot: repo file tree]*
"It's a solo team — I built everything myself. The Solidity smart contract, the Express backend, the React frontend, all 58 automated tests, and this pitch. Every design decision you'll see is mine."

**[1:00–2:00] SLIDE 3**
"Digital evidence moves through many hands — an investigator collects it, hands it to a lab, the lab hands it to an analyst. Each handoff is a moment where a log entry could be altered, lost, or later disputed in court. The problem isn't that we don't keep logs — it's that a log only records what happened. It doesn't stop a bad transfer from happening in the first place."

**[2:00–3:00] SLIDE 4**
"Blockchain lets us go a step further than logging — we can enforce the rules of custody directly in code, so a transfer that breaks the rules simply can't execute. I want to be upfront here: today's prototype runs on a single local Hardhat node. That is centralized. It is not a live, multi-organization network yet — that's a production goal, not something running today."

**[3:00–3:45] SLIDE 5**
*[Screenshot: Evidence Passport timeline]*
"The contract enforces a seven-state custody lifecycle — from registration, through custody and transfer, into analysis, and finally archival. Every one of these transitions is checked and enforced on-chain, not just written to a log."

**[3:45–4:30] SLIDE 6**
"Transfers are bilateral: a custodian requests a transfer, but custody only moves once the named recipient actually accepts it — not on request alone. The current custodian can also cancel a pending transfer before it's accepted. And to be clear: this is not an NFT, not ERC-20, not ERC-721. If you're wondering how we tokenize the evidence — we don't. That's the point. Evidence isn't an asset to be transferred; it's custody state to be enforced."

**[4:30–5:30] SLIDE 7**
*[Screenshot: architecture diagram or live UI]*
"Architecturally, the React UI talks to an Express API, which uses ethers.js to write to the Hardhat chain. Evidence files themselves stay off-chain — only the SHA-256 fingerprint, the custody state, and the transfer records go on-chain. There's also an Auditor role that can read everything but mutate nothing."

**[5:30–6:30] SLIDE 8**
*[Screenshot: terminal, green test run]*
"This isn't just a claim — 58 out of 58 automated tests pass. In the live demo, which is a separate 10-minute video, you'll see the full path: registering evidence, requesting and accepting a transfer, running analysis, and archiving. We also demonstrate the cancel path, a rejected unauthorized transfer, and hash-tamper detection."

**[6:30–7:30] SLIDE 9**
"Our real competition is a database with an audit log — and the problem there is that whoever holds admin rights can edit that log. Catenyx enforces the rules inside the contract itself, so there's no admin override of custody logic. I'll also flag two honest risks: a hash match proves a file wasn't altered after we recorded it — it can't prove an organization was truthful about the original file. And our current network is centralized, not yet a distributed, multi-party system."

**[7:30–8:30] SLIDE 10**
"The market here is cybercrime units, forensic labs, and prosecutors — anyone who needs to defend a chain of custody. The value isn't a token economy; it's institutional defensibility — a custody trail that can't be quietly rewritten. Our next steps are hardening the production network design, building encrypted per-organization storage, and a LIMS adapter for case and hash data."

**[8:30–9:30] SLIDE 11**
"So here's the honest comparison between what's running today and what we intend to build. Today: one Hardhat node, backend-held demo keys, plaintext files on one host, and a single rotatable admin account. The intended production design: four or more independent organizations each running one validator under QBFT or IBFT-style consensus, institutional client-side keys, encrypted storage owned by whichever org currently holds custody, and governance through a council plus a Governor-and-Timelock contract. None of the production column is built yet — it's the design we're working toward."

**[9:30–10:00] SLIDE 12**
"Catenyx does not merely record what happened to digital evidence. It enforces what is allowed to happen to it. You can find the full code at github.com/Nafiz-codes/Catenyx. Thank you."

---
---

# Q&A — 8 Likely Questions (honest, two sentences each)

**1. Is this actually decentralized?**
No — today's prototype runs on a single local Hardhat node, so it's centralized by design. The production design calls for four or more independent organizations each running one validator under QBFT/IBFT-style consensus, but that network isn't built or running yet.

**2. Where is the evidence actually stored?**
Evidence file bytes never go on-chain; in the prototype they're written as plaintext to one backend server. The production design is an encrypted store owned by whichever organization currently holds custody, but that encryption layer doesn't exist yet.

**3. Who holds the private keys?**
The browser holds no private keys at all — the backend signs transactions using well-known Hardhat demo keys through a session token bound to a UI identity. That's a demo IAM setup for the prototype, not production-grade institutional key management.

**4. Is evidence turned into an NFT?**
No — Catenyx is not an NFT, not ERC-20, not ERC-721, and evidence is never tokenized. Custody is tracked as state on a fixed evidence record inside the contract, because the goal is enforcing custody rules, not creating a transferable asset.

**5. Does putting this on a blockchain make it legally admissible?**
No, and we don't claim that. A matching SHA-256 hash proves a file hasn't changed since it was registered, but it can't prove an organization was truthful about the file it originally submitted.

**6. How does this integrate with a lab's existing LIMS?**
LIMS integration is a design sketch, not built code: an authenticated adapter would send only case and evidence IDs, hashes, actor addresses, and timestamps on-chain. File bytes, credentials, and keys would always stay off-chain and out of that integration.

**7. Why not just use a regular database with an audit log?**
A database's audit log can be edited or deleted by whoever holds admin rights, so it records history rather than enforcing it. Catenyx's contract enforces the state machine and the bilateral-transfer rules directly, so no participant — including the admin — can simply relabel custody state.

**8. What do the 58 tests actually cover?**
They cover the full seven-state custody lifecycle for both custody-participant roles and the read-only Auditor, plus the full transfer-request, accept, and cancel paths. They also cover adversarial cases — unauthorized transfers, wrong-recipient acceptance attempts, invalid state transitions, and administrator rotation — all of which revert as expected.
