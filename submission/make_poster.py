"""BCOLBD 2026 poster — 48 x 36 in landscape. Large type, sparse copy."""

from pathlib import Path

from reportlab.lib.colors import HexColor, white
from reportlab.lib.units import inch
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

try:
    import qrcode
    from qrcode.image.pil import PilImage
except ImportError:
    qrcode = None

OUT = Path(__file__).resolve().parent / "Catenyx_Poster_BCOLBD2026.pdf"
# If the PDF is open in the editor, write a sibling then replace.
OUT_FALLBACK = Path(__file__).resolve().parent / "Catenyx_Poster_BCOLBD2026_print.pdf"
QR_PATH = Path(__file__).resolve().parent / "_qr_repo.png"
REPO = "https://github.com/Nafiz-codes/Catenyx"

NAVY = HexColor("#0F172A")
BLUE = HexColor("#1D4ED8")
BLUE_SOFT = HexColor("#EFF6FF")
AMBER_BG = HexColor("#FFFBEB")
AMBER = HexColor("#92400E")
GREEN_BG = HexColor("#ECFDF5")
GREEN = HexColor("#065F46")
SLATE = HexColor("#334155")
MUTED = HexColor("#64748B")
LINE = HexColor("#E2E8F0")
PAPER = HexColor("#FFFFFF")

PAGE_W = 48 * inch
PAGE_H = 36 * inch

pdfmetrics.registerFont(TTFont("Calibri", r"C:\Windows\Fonts\calibri.ttf"))
pdfmetrics.registerFont(TTFont("Calibri-Bold", r"C:\Windows\Fonts\calibrib.ttf"))
pdfmetrics.registerFont(TTFont("Calibri-Italic", r"C:\Windows\Fonts\calibrii.ttf"))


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


def rounded(c, x, y, w, h, r, fill, stroke=None, sw=1.5):
    c.saveState()
    c.setFillColor(fill)
    if stroke:
        c.setStrokeColor(stroke)
        c.setLineWidth(sw)
        c.roundRect(x, y, w, h, r, fill=1, stroke=1)
    else:
        c.setStrokeColor(fill)
        c.roundRect(x, y, w, h, r, fill=1, stroke=0)
    c.restoreState()


def heading(c, x, y, title):
    c.setFillColor(BLUE)
    c.rect(x, y - 6, 16, 38, fill=1, stroke=0)
    c.setFillColor(NAVY)
    c.setFont("Calibri-Bold", 36)
    c.drawString(x + 30, y, title)
    return y - 58


def body(c, x, y, w, text, size=22, leading=30, font="Calibri", color=SLATE):
    c.setFillColor(color)
    c.setFont(font, size)
    lines = wrap(c, text, font, size, w)
    for i, line in enumerate(lines):
        c.drawString(x, y - i * leading, line)
    return y - len(lines) * leading


def bullets(c, x, y, w, items, size=22, leading=30):
    for item in items:
        c.setFillColor(BLUE)
        c.circle(x + 7, y + 7, 5, fill=1, stroke=0)
        y = body(c, x + 24, y, w - 24, item, size=size, leading=leading) - 14
    return y


def make_qr():
    if not qrcode:
        return None
    img = qrcode.make(REPO, image_factory=PilImage, box_size=14, border=1)
    img.save(QR_PATH)
    return QR_PATH


def draw_states(c, x, y, w):
    states = [
        ("REGISTERED", HexColor("#DBEAFE"), HexColor("#1E40AF")),
        ("IN CUSTODY", HexColor("#E0E7FF"), HexColor("#3730A3")),
        ("TRANSFER\nREQUESTED", HexColor("#FEF3C7"), HexColor("#B45309")),
        ("RECEIVED", HexColor("#CFFAFE"), HexColor("#0F766E")),
        ("UNDER\nANALYSIS", HexColor("#EDE9FE"), HexColor("#6D28D9")),
        ("ANALYSIS\nCOMPLETE", HexColor("#D1FAE5"), HexColor("#047857")),
        ("ARCHIVED", HexColor("#E2E8F0"), HexColor("#334155")),
    ]
    gap = 14
    n = len(states)
    box_w = (w - gap * (n - 1)) / n
    box_h = 118
    for i, (label, bg, fg) in enumerate(states):
        bx = x + i * (box_w + gap)
        rounded(c, bx, y, box_w, box_h, 12, bg, fg, 2.5)
        c.setFillColor(fg)
        c.setFont("Calibri-Bold", 18)
        parts = label.split("\n")
        start = y + box_h / 2 + (len(parts) - 1) * 12
        for j, p in enumerate(parts):
            c.drawCentredString(bx + box_w / 2, start - j * 20, p)
        if i < n - 1:
            c.setFillColor(MUTED)
            ax0 = bx + box_w + 2
            ay = y + box_h / 2
            c.setStrokeColor(MUTED)
            c.setLineWidth(2.5)
            c.line(ax0, ay, ax0 + gap - 4, ay)
            path = c.beginPath()
            path.moveTo(ax0 + gap - 4, ay)
            path.lineTo(ax0 + gap - 12, ay + 6)
            path.lineTo(ax0 + gap - 12, ay - 6)
            path.close()
            c.setFillColor(MUTED)
            c.drawPath(path, fill=1, stroke=0)


def main():
    OUT.parent.mkdir(parents=True, exist_ok=True)
    qr_file = make_qr()
    target = OUT
    try:
        with open(target, "ab"):
            pass
    except PermissionError:
        target = OUT_FALLBACK

    c = canvas.Canvas(str(target), pagesize=(PAGE_W, PAGE_H))
    c.setTitle("CATENYX — Digital-forensic chain of custody")
    c.setAuthor("Nafiz Shahriar Sami, Team Catenyx, BRAC University")
    c.setSubject("BCOLBD 2026 Blockchain Category poster 48x36 in")

    c.setFillColor(PAPER)
    c.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)

    # Header
    c.setFillColor(NAVY)
    c.rect(0, PAGE_H - 5.1 * inch, PAGE_W, 5.1 * inch, fill=1, stroke=0)
    c.setFillColor(BLUE)
    c.rect(0, PAGE_H - 5.1 * inch, PAGE_W, 14, fill=1, stroke=0)

    c.setFillColor(HexColor("#93C5FD"))
    c.setFont("Calibri-Bold", 18)
    c.drawString(0.85 * inch, PAGE_H - 0.7 * inch, "BLOCKCHAIN OLYMPIAD BANGLADESH 2026   ·   BLOCKCHAIN CATEGORY")

    c.setFillColor(white)
    c.setFont("Calibri-Bold", 108)
    c.drawString(0.85 * inch, PAGE_H - 2.15 * inch, "CATENYX")

    c.setFillColor(HexColor("#BFDBFE"))
    c.setFont("Calibri", 28)
    c.drawString(
        0.85 * inch,
        PAGE_H - 2.85 * inch,
        "Protocol-enforced chain of custody for digital forensic evidence",
    )

    c.setFillColor(white)
    c.setFont("Calibri", 24)
    c.drawString(
        0.85 * inch,
        PAGE_H - 3.7 * inch,
        "Team Catenyx    ·    Nafiz Shahriar Sami    ·    BRAC University",
    )
    c.setFillColor(HexColor("#93C5FD"))
    c.setFont("Calibri", 20)
    c.drawString(
        0.85 * inch,
        PAGE_H - 4.25 * inch,
        "Hashes and custody state on-chain.  Evidence files stay off-chain.  Not an NFT.",
    )

    rounded(c, PAGE_W - 8.4 * inch, PAGE_H - 4.35 * inch, 7.5 * inch, 3.15 * inch, 14, HexColor("#1E3A8A"))
    c.setFillColor(HexColor("#93C5FD"))
    c.setFont("Calibri-Bold", 16)
    c.drawString(PAGE_W - 7.95 * inch, PAGE_H - 1.7 * inch, "WORKING PROTOTYPE")
    c.setFillColor(white)
    c.setFont("Calibri-Bold", 36)
    c.drawString(PAGE_W - 7.95 * inch, PAGE_H - 2.4 * inch, "58 / 58 tests")
    c.setFont("Calibri", 18)
    c.setFillColor(HexColor("#DBEAFE"))
    c.drawString(PAGE_W - 7.95 * inch, PAGE_H - 2.95 * inch, "UI writes to a local EVM.")
    c.drawString(PAGE_W - 7.95 * inch, PAGE_H - 3.35 * inch, "Hardhat 31337 — not Besu/QBFT.")
    c.drawString(PAGE_W - 7.95 * inch, PAGE_H - 3.75 * inch, "Production network is design only.")

    # Footer
    c.setFillColor(NAVY)
    c.rect(0, 0, PAGE_W, 1.35 * inch, fill=1, stroke=0)
    c.setFillColor(white)
    c.setFont("Calibri", 20)
    c.drawString(
        0.85 * inch,
        0.72 * inch,
        "Catenyx does not merely record what happened to evidence. It enforces what is allowed to happen to it.",
    )
    c.setFillColor(HexColor("#93C5FD"))
    c.setFont("Calibri", 16)
    c.drawString(0.85 * inch, 0.38 * inch, f"github.com/Nafiz-codes/Catenyx    ·    BCOLBD 2026")
    if qr_file and qr_file.exists():
        c.drawImage(str(qr_file), PAGE_W - 1.85 * inch, 0.22 * inch, 1.0 * inch, 1.0 * inch, mask="auto")

    band_top = PAGE_H - 5.5 * inch
    c.setFillColor(NAVY)
    c.setFont("Calibri-Bold", 26)
    c.drawString(0.85 * inch, band_top, "Custody lifecycle  —  invalid jumps revert on-chain")
    draw_states(c, 0.85 * inch, band_top - 1.95 * inch, PAGE_W - 1.7 * inch)
    c.setFillColor(MUTED)
    c.setFont("Calibri-Italic", 18)
    c.drawString(
        0.85 * inch,
        band_top - 2.3 * inch,
        "Transfer from IN CUSTODY or RECEIVED. Custody does not move until the designated recipient accepts.",
    )

    margin = 0.75 * inch
    gutter = 0.4 * inch
    usable = PAGE_W - 2 * margin
    col_w = (usable - 2 * gutter) / 3
    xs = [margin, margin + col_w + gutter, margin + 2 * (col_w + gutter)]
    card_top = band_top - 2.55 * inch
    inner_w = col_w

    x, y = xs[0], card_top
    y = heading(c, x, y, "The problem")
    y = body(
        c,
        x,
        y,
        inner_w,
        "Evidence moves between investigators, labs, and analysts. A database can log a story. It cannot stop an administrator from rewriting that story.",
        size=26,
        leading=36,
    )
    y -= 32
    y = bullets(
        c,
        x,
        y,
        inner_w,
        [
            "Integrity — does this file still match the SHA-256 from intake?",
            "Provenance — who held it, and was each handoff allowed?",
            "Trust — after a dispute, one institution should not own the only record.",
        ],
        size=24,
        leading=34,
    )
    y -= 24
    call_h = 2.6 * inch
    rounded(c, x - 4, y - call_h, inner_w + 8, call_h, 12, AMBER_BG, HexColor("#F59E0B"), 2)
    c.setFillColor(AMBER)
    c.setFont("Calibri-Bold", 22)
    c.drawString(x + 14, y - 0.48 * inch, "Be honest at the booth")
    body(
        c,
        x + 14,
        y - 1.0 * inch,
        inner_w - 28,
        "This demo is one Hardhat node — not a consortium. Production trust is 4+ organizations, one validator each, QBFT/IBFT.",
        size=20,
        leading=28,
        color=NAVY,
    )

    x, y = xs[1], card_top
    y = heading(c, x, y, "What the contract does")
    y = bullets(
        c,
        x,
        y,
        inner_w,
        [
            "Bilateral transfer: request, then only the named recipient can accept.",
            "Cancel: the current custodian can retract a pending request. That ID cannot be accepted later.",
            "Analysis only after an analyst holds RECEIVED. A lab cannot skip to analysis.",
            "Auditor is on-chain and read-only. No custody. No mutations.",
            "No ERC-20, ERC-721, or NFT. Evidence is not a token.",
        ],
        size=24,
        leading=34,
    )
    y -= 24
    call_h = 2.85 * inch
    rounded(c, x - 4, y - call_h, inner_w + 8, call_h, 12, BLUE_SOFT, BLUE, 2)
    c.setFillColor(BLUE)
    c.setFont("Calibri-Bold", 22)
    c.drawString(x + 14, y - 0.48 * inch, "On-chain vs off-chain")
    body(
        c,
        x + 14,
        y - 1.0 * inch,
        inner_w - 28,
        "On-chain: fingerprint, state, custodian, transfers, events. Off-chain today: plaintext files on the demo host. Production: encrypted store of the current custodian organization.",
        size=20,
        leading=28,
        color=NAVY,
    )

    x, y = xs[2], card_top
    y = heading(c, x, y, "Show the judges")
    y = bullets(
        c,
        x,
        y,
        inner_w,
        [
            "Register a file. Show the SHA-256 on the Evidence Passport.",
            "Investigator → Lab → Analyst. Then analyze and archive.",
            "Cancel a pending transfer, then try to accept it — it must fail.",
            "Security Lab: unauthorized actor and wrong recipient revert.",
            "Tamper the file. Verification returns INTEGRITY_VIOLATION.",
            "Switch to Auditor. Mutation controls disappear.",
        ],
        size=24,
        leading=34,
    )
    y -= 24
    call_h = 2.7 * inch
    rounded(c, x, y - call_h, inner_w, call_h, 12, GREEN_BG, HexColor("#10B981"), 2)
    c.setFillColor(GREEN)
    c.setFont("Calibri-Bold", 22)
    c.drawString(x + 18, y - 0.48 * inch, "Prototype  vs  production")
    c.setFillColor(NAVY)
    c.setFont("Calibri", 20)
    rows = [
        "Network:  one local node  →  multi-org BFT",
        "Keys:  server demo session  →  institution wallets",
        "Files:  plaintext folder  →  org-controlled encryption",
        "Admin:  one rotatable EOA  →  council 2/3 + timelock",
    ]
    yy = y - 1.0 * inch
    for row in rows:
        c.drawString(x + 18, yy, row)
        yy -= 34

    c.showPage()
    c.save()
    if QR_PATH.exists():
        QR_PATH.unlink(missing_ok=True)
    print(f"Wrote {target}")
    if target != OUT:
        print("Close Catenyx_Poster_BCOLBD2026.pdf in the editor and replace it with this file.")
    print("48 x 36 in · title 108 pt · body 22–24 pt")


if __name__ == "__main__":
    main()
