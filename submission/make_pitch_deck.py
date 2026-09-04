"""16:9 BCOLBD pitch deck PDF from Catenyx_PitchDeck_BCOLBD2026.md."""

from pathlib import Path

from reportlab.lib.colors import HexColor, white, Color
from reportlab.lib.units import inch
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

OUT = Path(__file__).resolve().parent / "Catenyx_PitchDeck_BCOLBD2026.pdf"
FALLBACK = Path(__file__).resolve().parent / "Catenyx_PitchDeck_BCOLBD2026_print.pdf"

# 16:9 widescreen (PowerPoint default)
W, H = 13.333 * inch, 7.5 * inch

NAVY = HexColor("#0F172A")
NAVY2 = HexColor("#1E293B")
BLUE = HexColor("#3B82F6")
BLUE_DK = HexColor("#1D4ED8")
MUTED = HexColor("#94A3B8")
SLATE = HexColor("#CBD5E1")
AMBER = HexColor("#FBBF24")
RED = HexColor("#F87171")
GREEN = HexColor("#34D399")

pdfmetrics.registerFont(TTFont("Calibri", r"C:\Windows\Fonts\calibri.ttf"))
pdfmetrics.registerFont(TTFont("Calibri-Bold", r"C:\Windows\Fonts\calibrib.ttf"))
pdfmetrics.registerFont(TTFont("Calibri-Italic", r"C:\Windows\Fonts\calibrii.ttf"))


def bg(c):
    c.setFillColor(NAVY)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    c.setFillColor(BLUE_DK)
    c.rect(0, H - 6, W, 6, fill=1, stroke=0)


def footer(c, n, total=12):
    c.setFillColor(MUTED)
    c.setFont("Calibri", 9)
    c.drawString(0.5 * inch, 0.28 * inch, "Catenyx  ·  BCOLBD 2026")
    c.drawRightString(W - 0.5 * inch, 0.28 * inch, f"{n} / {total}")


def wrap(c, text, font, size, max_w):
    words = text.split()
    lines, cur = [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if c.stringWidth(trial, font, size) <= max_w:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines or [""]


def rounded(c, x, y, w, h, r, fill, stroke=None, sw=1.2):
    c.setFillColor(fill)
    if stroke:
        c.setStrokeColor(stroke)
        c.setLineWidth(sw)
        c.roundRect(x, y, w, h, r, fill=1, stroke=1)
    else:
        c.setStrokeColor(fill)
        c.roundRect(x, y, w, h, r, fill=1, stroke=0)


def slide1(c):
    bg(c)
    c.setFillColor(BLUE)
    c.setFont("Calibri-Bold", 14)
    c.drawCentredString(W / 2, H - 1.55 * inch, "BLOCKCHAIN OLYMPIAD BANGLADESH 2026")
    c.setFillColor(white)
    c.setFont("Calibri-Bold", 54)
    c.drawCentredString(W / 2, H / 2 + 28, "CATENYX")
    c.setStrokeColor(BLUE_DK)
    c.setLineWidth(3)
    c.line(W / 2 - 120, H / 2 + 8, W / 2 + 120, H / 2 + 8)
    c.setFillColor(SLATE)
    c.setFont("Calibri", 20)
    c.drawCentredString(W / 2, H / 2 - 28, "Protocol-enforced chain of custody")
    c.drawCentredString(W / 2, H / 2 - 54, "for digital forensic evidence")
    c.setFillColor(MUTED)
    c.setFont("Calibri", 13)
    c.drawCentredString(W / 2, 1.15 * inch, "Nafiz Shahriar Sami  ·  Team Catenyx  ·  BRAC University")
    c.drawCentredString(W / 2, 0.85 * inch, "Not an NFT  ·  Hashes and state on-chain  ·  Files off-chain")
    footer(c, 1)


def slide2(c):
    bg(c)
    c.setFillColor(white)
    c.setFont("Calibri-Bold", 28)
    c.drawString(0.7 * inch, H - 1.15 * inch, "Solo team — I built all of it")
    items = [
        ("01", "Smart contract", "Solidity custody protocol"),
        ("02", "Backend + UI", "Express and React"),
        ("03", "Tests", "58 / 58 passing"),
        ("04", "This pitch", "Design, docs, and demo"),
    ]
    box_w = 2.7 * inch
    gap = 0.22 * inch
    x0 = 0.7 * inch
    y = 2.35 * inch
    for i, (num, title, sub) in enumerate(items):
        x = x0 + i * (box_w + gap)
        rounded(c, x, y, box_w, 2.55 * inch, 10, NAVY2, BLUE_DK, 1.4)
        c.setFillColor(BLUE)
        c.setFont("Calibri-Bold", 16)
        c.drawString(x + 16, y + 2.1 * inch, num)
        c.setFillColor(white)
        c.setFont("Calibri-Bold", 16)
        c.drawString(x + 16, y + 1.45 * inch, title)
        c.setFillColor(MUTED)
        c.setFont("Calibri", 12)
        for j, line in enumerate(wrap(c, sub, "Calibri", 12, box_w - 32)):
            c.drawString(x + 16, y + 1.05 * inch - j * 16, line)
    footer(c, 2)


def slide3(c):
    bg(c)
    c.setFillColor(white)
    c.setFont("Calibri-Bold", 28)
    c.drawString(0.7 * inch, H - 1.15 * inch, "The problem")
    c.setFillColor(SLATE)
    c.setFont("Calibri", 18)
    lines = [
        "Digital evidence changes hands many times —",
        "investigator  →  lab  →  analyst.",
        "",
        "Every handoff is a chance for logs to be",
        "altered, lost, or disputed after the fact.",
    ]
    y = H - 1.85 * inch
    for line in lines:
        c.drawString(0.7 * inch, y, line)
        y -= 28
    labels = ["Investigator", "Lab", "Analyst"]
    xs = [1.3 * inch, 5.3 * inch, 9.3 * inch]
    by = 1.15 * inch
    for i, (lab, x) in enumerate(zip(labels, xs)):
        rounded(c, x, by, 2.4 * inch, 0.85 * inch, 8, NAVY2, BLUE, 1.5)
        c.setFillColor(white)
        c.setFont("Calibri-Bold", 14)
        c.drawCentredString(x + 1.2 * inch, by + 0.35 * inch, lab)
        if i < 2:
            c.setStrokeColor(BLUE)
            c.setLineWidth(2)
            c.line(x + 2.5 * inch, by + 0.42 * inch, xs[i + 1] - 0.1 * inch, by + 0.42 * inch)
    c.setFillColor(RED)
    c.setFont("Calibri-Bold", 11)
    c.drawCentredString(W / 2, 0.72 * inch, "A log only records. It cannot stop a bad transfer.")
    footer(c, 3)


def slide4(c):
    bg(c)
    c.setFillColor(white)
    c.setFont("Calibri-Bold", 26)
    c.drawString(0.7 * inch, H - 1.1 * inch, "Why a ledger — and what is running today")
    rounded(c, 0.7 * inch, 3.15 * inch, 5.7 * inch, 2.7 * inch, 12, NAVY2, BLUE, 1.5)
    c.setFillColor(BLUE)
    c.setFont("Calibri-Bold", 13)
    c.drawString(0.95 * inch, 5.4 * inch, "THE IDEA")
    c.setFillColor(white)
    c.setFont("Calibri", 15)
    t = "Rules are enforced in the contract, not only logged. An illegal custody jump reverts."
    y = 4.95 * inch
    for line in wrap(c, t, "Calibri", 15, 5.2 * inch):
        c.drawString(0.95 * inch, y, line)
        y -= 22

    rounded(c, 6.85 * inch, 3.15 * inch, 5.7 * inch, 2.7 * inch, 12, HexColor("#1C1917"), HexColor("#A16207"), 1.5)
    c.setFillColor(AMBER)
    c.setFont("Calibri-Bold", 13)
    c.drawString(7.1 * inch, 5.4 * inch, "TODAY — HONEST")
    c.setFillColor(SLATE)
    c.setFont("Calibri", 15)
    t2 = "The prototype is one local Hardhat node. Centralized. Not Besu. Not QBFT. Not a live multi-org network."
    y = 4.95 * inch
    for line in wrap(c, t2, "Calibri", 15, 5.2 * inch):
        c.drawString(7.1 * inch, y, line)
        y -= 22

    c.setFillColor(MUTED)
    c.setFont("Calibri-Italic", 13)
    c.drawString(0.7 * inch, 2.45 * inch, "While that node runs, invalid transfers still fail on-chain. That is protocol, not decentralization.")
    footer(c, 4)


def slide5(c):
    bg(c)
    c.setFillColor(white)
    c.setFont("Calibri-Bold", 26)
    c.drawString(0.7 * inch, H - 1.05 * inch, "Seven states. Invalid jumps revert.")
    states = [
        "REGISTERED",
        "IN_CUSTODY",
        "TRANSFER\nREQUESTED",
        "RECEIVED",
        "UNDER\nANALYSIS",
        "ANALYSIS\nCOMPLETE",
        "ARCHIVED",
    ]
    n = len(states)
    gap = 8
    bw = (W - 1.4 * inch - gap * (n - 1)) / n
    y = 3.55 * inch
    for i, lab in enumerate(states):
        x = 0.7 * inch + i * (bw + gap)
        rounded(c, x, y, bw, 1.55 * inch, 8, NAVY2, BLUE, 1.2)
        c.setFillColor(BLUE)
        c.setFont("Calibri-Bold", 8.5)
        parts = lab.split("\n")
        start = y + 0.85 * inch + (len(parts) - 1) * 7
        for j, p in enumerate(parts):
            c.drawCentredString(x + bw / 2, start - j * 14, p)
        if i < n - 1:
            c.setStrokeColor(BLUE)
            c.setLineWidth(1.5)
            c.line(x + bw + 1, y + 0.77 * inch, x + bw + gap - 1, y + 0.77 * inch)
    c.setFillColor(SLATE)
    c.setFont("Calibri", 15)
    c.drawString(0.7 * inch, 2.7 * inch, "Transfer is allowed from IN_CUSTODY or RECEIVED  (Investigator → Lab → Analyst).")
    c.drawString(0.7 * inch, 2.35 * inch, "Custody does not move until the designated recipient accepts.")
    footer(c, 5)


def slide6(c):
    bg(c)
    c.setFillColor(white)
    c.setFont("Calibri-Bold", 26)
    c.drawString(0.7 * inch, H - 1.1 * inch, "Bilateral transfer. Cancel. No token.")
    cards = [
        ("Request then accept", "Only the named recipient can accept. Custody stays put until they do."),
        ("Cancel", "Current custodian can retract a pending request. That ID cannot be accepted later."),
        ("Not an NFT", "No ERC-20. No ERC-721. Evidence is custody state, not a tokenized asset."),
    ]
    for i, (t, b) in enumerate(cards):
        y = 4.55 * inch - i * 1.25 * inch
        rounded(c, 0.7 * inch, y, W - 1.4 * inch, 1.1 * inch, 10, NAVY2, BLUE_DK, 1)
        c.setFillColor(BLUE)
        c.setFont("Calibri-Bold", 16)
        c.drawString(0.95 * inch, y + 0.68 * inch, t)
        c.setFillColor(SLATE)
        c.setFont("Calibri", 14)
        c.drawString(0.95 * inch, y + 0.32 * inch, b)
    footer(c, 6)


def slide7(c):
    bg(c)
    c.setFillColor(white)
    c.setFont("Calibri-Bold", 26)
    c.drawString(0.7 * inch, H - 1.1 * inch, "Architecture")
    parts = ["React UI", "Express API", "ethers.js", "Hardhat EVM"]
    bw = 2.4 * inch
    for i, p in enumerate(parts):
        x = 0.7 * inch + i * 3.05 * inch
        rounded(c, x, 4.35 * inch, bw, 0.95 * inch, 8, NAVY2, BLUE, 1.4)
        c.setFillColor(white)
        c.setFont("Calibri-Bold", 14)
        c.drawCentredString(x + bw / 2, 4.7 * inch, p)
        if i < 3:
            c.setFillColor(BLUE)
            c.setFont("Calibri-Bold", 16)
            c.drawCentredString(x + bw + 0.32 * inch, 4.7 * inch, "→")
    rounded(c, 0.7 * inch, 1.55 * inch, 5.7 * inch, 2.4 * inch, 10, NAVY2, GREEN, 1.4)
    c.setFillColor(GREEN)
    c.setFont("Calibri-Bold", 13)
    c.drawString(0.95 * inch, 3.5 * inch, "OFF-CHAIN")
    c.setFillColor(SLATE)
    c.setFont("Calibri", 14)
    c.drawString(0.95 * inch, 3.05 * inch, "Evidence file bytes")
    c.drawString(0.95 * inch, 2.7 * inch, "Prototype: plaintext on one host")
    c.drawString(0.95 * inch, 2.35 * inch, "Production design: encrypted org store")

    rounded(c, 6.85 * inch, 1.55 * inch, 5.7 * inch, 2.4 * inch, 10, NAVY2, BLUE, 1.4)
    c.setFillColor(BLUE)
    c.setFont("Calibri-Bold", 13)
    c.drawString(7.1 * inch, 3.5 * inch, "ON-CHAIN")
    c.setFillColor(SLATE)
    c.setFont("Calibri", 14)
    c.drawString(7.1 * inch, 3.05 * inch, "SHA-256, state, custodian, transfers")
    c.drawString(7.1 * inch, 2.7 * inch, "Auditor reads. Auditor cannot mutate.")
    c.drawString(7.1 * inch, 2.35 * inch, "Browser holds no private keys.")
    footer(c, 7)


def slide8(c):
    bg(c)
    c.setFillColor(BLUE)
    c.setFont("Calibri-Bold", 72)
    c.drawCentredString(W / 2, H - 2.15 * inch, "58 / 58")
    c.setFillColor(white)
    c.setFont("Calibri", 18)
    c.drawCentredString(W / 2, H - 2.7 * inch, "automated contract tests passing")
    items = [
        "Happy path: register → transfer → accept → analyze → archive",
        "Cancel, unauthorized transfer, wrong recipient, hash tamper",
        "Full click-through is the separate 10-minute demo video",
    ]
    y = 3.35 * inch
    for it in items:
        rounded(c, 1.6 * inch, y, W - 3.2 * inch, 0.55 * inch, 6, NAVY2)
        c.setFillColor(SLATE)
        c.setFont("Calibri", 13)
        c.drawCentredString(W / 2, y + 0.2 * inch, it)
        y -= 0.7 * inch
    footer(c, 8)


def slide9(c):
    bg(c)
    c.setFillColor(white)
    c.setFont("Calibri-Bold", 26)
    c.drawString(0.7 * inch, H - 1.1 * inch, "Competition and risks")
    rounded(c, 0.7 * inch, 3.35 * inch, 5.7 * inch, 2.55 * inch, 10, NAVY2, RED, 1.3)
    c.setFillColor(RED)
    c.setFont("Calibri-Bold", 13)
    c.drawString(0.95 * inch, 5.45 * inch, "DATABASE AUDIT LOG")
    c.setFillColor(SLATE)
    c.setFont("Calibri", 14)
    y = 4.95 * inch
    for line in wrap(c, "Whoever has admin can rewrite history. A log records. It does not refuse an illegal handoff.", "Calibri", 14, 5.2 * inch):
        c.drawString(0.95 * inch, y, line)
        y -= 20

    rounded(c, 6.85 * inch, 3.35 * inch, 5.7 * inch, 2.55 * inch, 10, NAVY2, GREEN, 1.3)
    c.setFillColor(GREEN)
    c.setFont("Calibri-Bold", 13)
    c.drawString(7.1 * inch, 5.45 * inch, "CATENYX CONTRACT")
    c.setFillColor(SLATE)
    c.setFont("Calibri", 14)
    y = 4.95 * inch
    for line in wrap(c, "Illegal transitions revert. No admin override of custody logic. Enforcement, not a nicer log.", "Calibri", 14, 5.2 * inch):
        c.drawString(7.1 * inch, y, line)
        y -= 20

    c.setFillColor(AMBER)
    c.setFont("Calibri-Bold", 12)
    c.drawString(0.7 * inch, 2.7 * inch, "TWO HONEST LIMITS")
    c.setFillColor(MUTED)
    c.setFont("Calibri", 13)
    c.drawString(0.7 * inch, 2.3 * inch, "A matching hash proves the copy was not altered after registration — not that the original intake was truthful.")
    c.drawString(0.7 * inch, 1.95 * inch, "Today’s network is one node. Distribution is the production design, not this laptop.")
    footer(c, 9)


def slide10(c):
    bg(c)
    c.setFillColor(white)
    c.setFont("Calibri-Bold", 26)
    c.drawString(0.7 * inch, H - 1.1 * inch, "Market, value, next")
    rows = [
        ("Market", "Cybercrime units, forensic laboratories, prosecutors."),
        ("Value", "Institutional defensibility — not a token economy."),
        ("Next", "Permissioned multi-org network, org keys, encrypted custodian store, LIMS IDs only."),
    ]
    y = 4.85 * inch
    for title, body in rows:
        rounded(c, 0.7 * inch, y, W - 1.4 * inch, 1.15 * inch, 10, NAVY2, BLUE_DK, 1)
        c.setFillColor(BLUE)
        c.setFont("Calibri-Bold", 16)
        c.drawString(0.95 * inch, y + 0.7 * inch, title)
        c.setFillColor(SLATE)
        c.setFont("Calibri", 15)
        c.drawString(0.95 * inch, y + 0.32 * inch, body)
        y -= 1.35 * inch
    footer(c, 10)


def slide11(c):
    bg(c)
    c.setFillColor(white)
    c.setFont("Calibri-Bold", 24)
    c.drawString(0.7 * inch, H - 1.0 * inch, "Prototype today  vs  production design")
    c.setFillColor(MUTED)
    c.setFont("Calibri-Italic", 11)
    c.drawString(0.7 * inch, H - 1.28 * inch, "QBFT / IBFT and council governance are intended — not running.")
    headers = ["", "Prototype (runs now)", "Production (design only)"]
    data = [
        ["Network", "One Hardhat node, centralized", "4+ orgs, one validator each, QBFT/IBFT-style"],
        ["Keys", "Backend session, demo keys", "Institution / client wallets"],
        ["Files", "Plaintext on one host", "Encrypted store of current custodian org"],
        ["Admin", "One rotatable EOA", "Council 2/3 + Governor + Timelock"],
    ]
    colw = [1.7 * inch, 5.15 * inch, 5.15 * inch]
    x0 = 0.7 * inch
    y = 5.45 * inch
    rh = 0.78 * inch
    c.setFillColor(HexColor("#1E3A8A"))
    c.rect(x0, y, sum(colw), 0.45 * inch, fill=1, stroke=0)
    c.setFillColor(white)
    c.setFont("Calibri-Bold", 11)
    x = x0 + colw[0]
    c.drawString(x + 8, y + 0.16 * inch, headers[1])
    c.drawString(x + colw[1] + 8, y + 0.16 * inch, headers[2])
    y -= rh
    for i, row in enumerate(data):
        c.setFillColor(NAVY2 if i % 2 == 0 else HexColor("#162032"))
        c.rect(x0, y, sum(colw), rh, fill=1, stroke=0)
        c.setFillColor(BLUE)
        c.setFont("Calibri-Bold", 12)
        c.drawString(x0 + 10, y + 0.32 * inch, row[0])
        c.setFillColor(SLATE)
        c.setFont("Calibri", 11)
        c.drawString(x0 + colw[0] + 8, y + 0.32 * inch, row[1])
        c.setFillColor(GREEN)
        c.setFont("Calibri", 11)
        c.drawString(x0 + colw[0] + colw[1] + 8, y + 0.32 * inch, row[2])
        y -= rh
    footer(c, 11)


def slide12(c):
    bg(c)
    c.setFillColor(SLATE)
    c.setFont("Calibri", 18)
    c.drawCentredString(W / 2, H / 2 + 70, "Catenyx does not merely record")
    c.drawCentredString(W / 2, H / 2 + 42, "what happened to digital evidence.")
    c.setFillColor(white)
    c.setFont("Calibri-Bold", 22)
    c.drawCentredString(W / 2, H / 2 - 8, "It enforces what is allowed to happen to it.")
    c.setStrokeColor(BLUE_DK)
    c.setLineWidth(2)
    c.line(W / 2 - 90, H / 2 - 32, W / 2 + 90, H / 2 - 32)
    c.setFillColor(BLUE)
    c.setFont("Calibri", 14)
    c.drawCentredString(W / 2, 1.55 * inch, "github.com/Nafiz-codes/Catenyx")
    c.setFillColor(MUTED)
    c.setFont("Calibri", 12)
    c.drawCentredString(W / 2, 1.15 * inch, "Nafiz Shahriar Sami  ·  Team Catenyx  ·  BRAC University")
    footer(c, 12)


def main():
    target = OUT
    try:
        with open(target, "ab"):
            pass
    except PermissionError:
        target = FALLBACK
    c = canvas.Canvas(str(target), pagesize=(W, H))
    c.setTitle("Catenyx — BCOLBD 2026 Pitch Deck")
    c.setAuthor("Nafiz Shahriar Sami, Team Catenyx, BRAC University")
    c.setSubject("16:9 pitch deck PDF backup")
    for fn in (slide1, slide2, slide3, slide4, slide5, slide6, slide7, slide8, slide9, slide10, slide11, slide12):
        fn(c)
        c.showPage()
    c.save()
    print(f"Wrote {target}  ({W/inch:.3f} x {H/inch:.1f} in, 16:9, 12 slides)")


if __name__ == "__main__":
    main()
