# Prompt for Claude — Catenyx BCOLBD 2026 pitch deck

Copy everything below the line into Claude. Attach `CATENYX_AI_CONTEXT.md` if you can. Do not attach `Catenyx_Whitepaper.pdf` (it is stale).

---

You are making the **pitch deck** for **Catenyx**, Blockchain Olympiad Bangladesh 2026, **Blockchain category**, student.

## Output

- **16:9** landscape slides.
- Deliver as **Markdown** I can paste into Gamma / Google Slides / PowerPoint, **plus** a speaker-script timed to **10:00 total**.
- Also give a **one-page slide list** with seconds per slide so I can hit 10 minutes on video.
- Visual direction: dark navy `#0F172A`, accent blue `#1D4ED8`, lots of whitespace, **large type**, almost no paragraphs. This is a booth pitch, not a paper. Max **~12–14 slides**. No wall of bullets (max 4 short lines per slide).
- Language: **English**.
- File title: `Catenyx_PitchDeck_BCOLBD2026`.
- PDF backup is required by the rules; keep layouts simple enough to export cleanly.

## Official pitch rules (must follow)

- Pitch is **maximum 10 minutes** (600 seconds). Speech in English.
- **First ~60 seconds:** introduce the team and **who does what**.
- Team name: **Catenyx**.
- **Only one member:** Nafiz Shahriar Sami, BRAC University. He is team lead, engineer, and presenter. Do not invent teammates, advisors, or logos we do not have.
- Repo (footer / last slide): https://github.com/Nafiz-codes/Catenyx

## What Catenyx is (facts — do not “upgrade” these)

Working **prototype**: React UI + Express backend + one Solidity contract on **local Hardhat** (chain 31337). **58/58** Hardhat tests. UI **writes to a blockchain**.

The contract enforces:

1. Seven-state custody machine (REGISTERED → IN_CUSTODY → TRANSFER_REQUESTED → RECEIVED → UNDER_ANALYSIS → ANALYSIS_COMPLETE → ARCHIVED).
2. Bilateral transfer: current custodian **requests**; only the **designated recipient** can **accept**. Custody does **not** move on request. `requestTransfer` from **IN_CUSTODY or RECEIVED** (Investigator → Lab → Analyst).
3. **Cancel** of a pending transfer by the current custodian; that transfer ID cannot later be accepted.
4. SHA-256 fingerprint on-chain; `verifyIntegrity` compare. Bytes are **off-chain**.
5. **Auditor** is an on-chain role, **not** a custody participant, **cannot** mutate.
6. **Not** ERC-20, **not** ERC-721, **not** an NFT. Evidence is not a token. If a slide asks “how is tokenization achieved?”, the answer is: **it is not; that is the point.**

Prototype honesty (say this out loud; judges will ask):

- One Hardhat node = **centralized**. Not Besu, not QBFT, not a multi-org validator set.
- Demo files are **plaintext** in `backend/evidence-store/`.
- Browser has **no keys**; backend signs with Hardhat demo keys via a **session**. Demo IAM, not production IAM.
- A hash mismatch can be detected. A matching hash **cannot** prove an org was truthful about the original file.

Production is **design only** (one comparison slide, not five): 4+ orgs, one validator each, QBFT/IBFT; encrypted store of the **current custodian organization**; council 2/3; Governor + Timelock; LIMS adapter for IDs/hashes only.

Do **not** claim: legal admissibility, formal audit, live consortium, encrypted production storage, token incentives, ML/inference model.

Closing line (use it):  
**“Catenyx does not merely record what happened to digital evidence. It enforces what is allowed to happen to it.”**

## Rubric to hit (without naming the rubric on slides)

Proposal: Problem (why blockchain vs a database), market/partners (institutions, not a token), competition/risks (honest), architecture & governance (prototype vs production table), value/next step.

Prototype: UI + chain write; privacy (bytes off-chain; identities are labeled EOAs); security (contract reverts); governance (admin vs intended council).

## Suggested 10-minute arc (edit if needed, keep timing)

| Time | Slide theme | Speak |
|---|---|---|
| 0:00–1:00 | Title + who I am | Name, BRAC, solo team: I built contract, backend, UI, tests, and this pitch. |
| 1:00–2:00 | Problem | Multi-party forensic custody; logs can be rewritten; integrity + provenance. |
| 2:00–3:00 | Why blockchain **in production** | Joint ledger among orgs. Then **one honest sentence**: today’s demo is one node; the contract still rejects illegal transitions. |
| 3:00–4:30 | What we built | State machine diagram (7 states). Bilateral + cancel. No NFT. Off-chain files. |
| 4:30–5:30 | Architecture | UI → API → EVM. On-chain vs off-chain. Auditor read-only. |
| 5:30–6:30 | Proof it works | 58 tests. Live demo beats: register, transfer, reject, cancel, tamper, Auditor. (This pitch is not the 10-min demo video.) |
| 6:30–7:30 | Risks + competition | Differentiator = **enforcement**, not a passive log. Risks: keys, single node, no formal audit. Mitigations = production column. |
| 7:30–8:30 | Market / value / next | Labs, cybercrime units. Value = defensibility. Next = permissioned multi-node + org keys + encrypted custodian store. |
| 8:30–9:30 | Prototype vs production | Four rows only: network, keys, files, admin. |
| 9:30–10:00 | Close | Tagline + GitHub + thank you. Leave Q&A unsaid (Q&A is a separate 20%). |

## Slide-writing rules

- One idea per slide.
- Prefer a **diagram** (states, layers, proto vs prod table) over text.
- Never show private keys.
- Never put “QBFT” on a slide without the word **intended** or **production design**.
- Do not include an “inference model” slide.
- Speaker notes: conversational, first person, timed. Flag where I should **pause** for a screenshot if I insert demo stills later.

After the deck, list **likely Q&A** (8 questions) with **two-sentence honest answers** (decentralization, storage, keys, NFT, legal, LIMS, why not a database, what 58 tests cover).
