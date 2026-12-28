#!/usr/bin/env python3
"""Build the thesis chapters (Markdown) into Typst sources and PDFs.

Layout follows the reference thesis report (Polinema):
- A4, margins left 4 cm, right 2.8 cm, top/bottom 3 cm
- Times New Roman 12 pt (FreeSerif fallback), justified, 1 cm first-line indent
- Chapter heading: CHAPTER N. / TITLE, 16 pt bold, centred
- Section headings: "2.1." at margin + title at 1 cm; subsections "2.1.1." inline
- Tables: caption above ("Table 2.1: ..."), 10 pt, horizontal rules only
- Figures: image centred, caption below ("Figure 2.1: ...")
- Bibliography: 16 pt bold heading, hanging indent 0.635 cm
"""

from __future__ import annotations

import os
import re
import sys

try:
    import typst
except ImportError:  # pragma: no cover
    typst = None

try:
    from docx import Document
    from docx.enum.section import WD_SECTION
    from docx.enum.style import WD_STYLE_TYPE
    from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    from docx.shared import Cm, Pt, RGBColor
except ImportError:  # pragma: no cover
    Document = None

CONTENT_WIDTH_CM = 14.2

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FIGURE_DIR = os.path.join(BASE_DIR, "figures")
COVER_LOGO = "assets/logo-polinema.png"

PREAMBLE = r"""#set page(paper: "a4", margin: (left: 4cm, right: 2.8cm, top: 3cm, bottom: 3cm), numbering: "1", number-align: center)
#set text(font: ("Times New Roman", "FreeSerif"), size: 12pt, lang: "en", hyphenate: true)
#set par(justify: true, first-line-indent: (amount: 1cm, all: true), leading: 1.0em, spacing: 1.2em)

#let chapter-heading(num, title) = block(above: 0pt, below: 2.92em, width: 100%, align(center)[
  #set par(justify: false, first-line-indent: 0pt, leading: 1.32em, spacing: 0em)
  #text(size: 16pt, weight: "bold", num) \
  #text(size: 16pt, weight: "bold", title)
])
#let chapter-heading-tight(num, title) = block(above: 0pt, below: 2.51em, width: 100%, align(center)[
  #set par(justify: false, first-line-indent: 0pt, leading: 1.32em, spacing: 0em)
  #text(size: 16pt, weight: "bold", num) \
  #text(size: 16pt, weight: "bold", title)
])
#let plain-heading(title) = block(above: 0pt, below: 3.8em, width: 100%, align(center, text(size: 16pt, weight: "bold", title)))
#let front-heading(body) = block(above: 0pt, below: 2em, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt)
  set text(hyphenate: false)
  text(size: 16pt, weight: "bold", body)
}))
#let cover-label(body) = block(above: 0pt, below: 0pt, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt, leading: 1.0em)
  set text(hyphenate: false)
  text(size: 14pt, weight: "bold", body)
}))
#let cover-title(body) = block(above: 0pt, below: 0pt, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt, leading: 1.0em)
  set text(hyphenate: false)
  text(size: 14pt, weight: "bold", body)
}))
#let cover-author(body) = block(above: 0pt, below: 0pt, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt, leading: 1.0em)
  set text(hyphenate: false)
  text(size: 12pt, weight: "bold", body)
}))
#let cover-line(body) = block(above: 0pt, below: 0pt, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt, leading: 1.0em)
  set text(hyphenate: false)
  text(size: 12pt, body)
}))
#let cover-affiliation(body) = block(above: 0pt, below: 0pt, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt, leading: 1.0em)
  set text(hyphenate: false)
  text(size: 14pt, weight: "bold", body)
}))
#let section-heading(num, title) = block(above: 1.2em, below: 0.62em, sticky: true, width: 100%, grid(columns: (1cm, 1fr), text(weight: "bold", num), text(weight: "bold", title)))
#let section-heading-top(num, title) = block(above: 0.79em, below: 0.62em, sticky: true, width: 100%, grid(columns: (1cm, 1fr), text(weight: "bold", num), text(weight: "bold", title)))
#let subsection-heading(body) = block(above: 1.44em, below: 0.75em, sticky: true, width: 100%, text(weight: "bold", body))
#let table-caption(body) = block(above: 1.2em, below: 0.875em, sticky: true, width: 100%, align(center, text(size: 12pt, body)))
#let figure-wrap(body, caption) = block(above: 0.6em, below: 0.75em, width: 100%, breakable: false, sticky: true, {
  align(center, body)
  v(0.25em)
  align(center, text(size: 12pt, caption))
})
#let figure-placeholder(path) = rect(width: 82%, height: 5cm, stroke: 0.5pt + luma(160), fill: luma(245), radius: 2pt, align(center + horizon, text(size: 10pt, fill: luma(110))[Figure placeholder: #path]))
#let bib-entry(body) = block(above: 1.2em, below: 1.2em, width: 100%, par(justify: true, first-line-indent: 0pt, hanging-indent: 0.635cm, body))
#let formula(body) = block(above: 1.2em, below: 1.2em, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt)
  set text(hyphenate: false)
  body
}))

"""

TABLE_WEIGHT_OVERRIDES = {
    "2.2": [26.0, 19.0, 17.0, 19.0, 19.0],
}

SPECIAL = set("\\#$*_`<>@[]~")


def render_plain(text: str) -> str:
    """Escape Typst markup and turn bare URLs into links."""
    out: list[str] = []
    for part in re.split(r"(https?://[^\s]+)", text):
        if not part:
            continue
        if re.match(r"^https?://", part):
            out.append(f'#link("{part}")')
        else:
            out.append("".join(("\\" + ch) if ch in SPECIAL else ch for ch in part))
    return "".join(out)


INLINE_EMPHASIS = (
    r"(\*\*[^*\n]+\*\*|(?<![A-Za-z0-9_])__[^\n]+?__(?![A-Za-z0-9_])"
    r"|\*[^*\n]+\*|(?<![A-Za-z0-9_])_[^\n]+?_(?![A-Za-z0-9_]))"
)


def render_inline(text: str) -> str:
    """Convert Markdown inline formatting (**bold**, *italic*, _italic_) to Typst."""
    text = text.replace("\\*", "\x00")
    out: list[str] = []
    for token in re.split(INLINE_EMPHASIS, text):
        if not token:
            continue
        if (token.startswith("**") and token.endswith("**") and len(token) > 4) or (
            token.startswith("__") and token.endswith("__") and len(token) > 4
        ):
            out.append("*" + render_plain(token[2:-2]) + "*")
        elif (token.startswith("*") and token.endswith("*") and len(token) > 2) or (
            token.startswith("_") and token.endswith("_") and len(token) > 2
        ):
            out.append("_" + render_plain(token[1:-1]) + "_")
        else:
            out.append(render_plain(token))
    return "".join(out).replace("\x00", "\\*")


def split_number(title: str) -> tuple[str, str]:
    m = re.match(r"^(\d+(?:\.\d+)*\.)\s+(.+)$", title)
    if m:
        return m.group(1), m.group(2)
    return "", title


def parse_table(lines: list[str]) -> list[list[str]]:
    rows: list[list[str]] = []
    for line in lines:
        line = line.strip()
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip("|").split("|")]
        if all(re.fullmatch(r":?-{2,}:?", c) for c in cells if c):
            continue
        rows.append(cells)
    return rows


def table_weights(header: list[str], body: list[list[str]], ncols: int, label: str = "") -> list[float]:
    if label in TABLE_WEIGHT_OVERRIDES and len(TABLE_WEIGHT_OVERRIDES[label]) == ncols:
        return list(TABLE_WEIGHT_OVERRIDES[label])
    weights: list[float] = []
    for c in range(ncols):
        lengths = [len(re.sub(r"[*_`]", "", r[c])) for r in body if c < len(r)]
        avg = sum(lengths) / max(1, len(lengths))
        header_len = len(re.sub(r"[*_`]", "", header[c])) + 6
        weights.append(max(4.0, min(36.0, max(avg, header_len))))
    return weights


def table_aligns(body: list[list[str]], ncols: int) -> list[str]:
    aligns: list[str] = []
    for c in range(ncols):
        vals = [r[c] for r in body if r[c].strip()]
        if vals and all(len(v) <= 4 and " " not in v for v in vals):
            aligns.append("center")
        else:
            aligns.append("left")
    return aligns


def render_table(rows: list[list[str]], label: str = "") -> str:
    if not rows:
        return ""
    header, body = rows[0], rows[1:]
    ncols = max(len(r) for r in rows)
    header = header + [""] * (ncols - len(header))
    body = [r + [""] * (ncols - len(r)) for r in body]

    weights = table_weights(header, body, ncols, label)
    cols = ", ".join(f"{w:.2f}fr" for w in weights)

    aligns = table_aligns(body, ncols)
    align_arg = "(" + ", ".join(aligns) + ")" if ncols > 1 else aligns[0]

    parts: list[str] = []
    parts.append("#text(size: 10pt, table(")
    parts.append(f"  columns: ({cols}),")
    parts.append("  stroke: none,")
    parts.append("  inset: (x: 4pt, y: 3pt),")
    parts.append(f"  align: {align_arg},")
    parts.append("  table.hline(stroke: 0.8pt),")
    cell_prelude = "#set par(justify: false, first-line-indent: 0pt)\n"
    hcells = ", ".join(
        f"[{cell_prelude}*{render_inline(c)}*]" if c.strip() else "[]" for c in header
    )
    parts.append(f"  table.header({hcells}),")
    parts.append("  table.hline(stroke: 0.5pt),")
    for r in body:
        cells = ", ".join(
            f"[{cell_prelude}{render_inline(c)}]" if c.strip() else "[]" for c in r
        )
        parts.append(f"  {cells},")
        parts.append("  table.hline(stroke: 0.5pt),")
    # thick bottom rule replaces the last thin rule
    if parts[-1] == "  table.hline(stroke: 0.5pt),":
        parts[-1] = "  table.hline(stroke: 0.8pt),"
    parts.append("))")
    table_src = "\n".join(parts)
    if len(body) <= 12:
        table_src = "#block(breakable: false, sticky: true, " + table_src[1:] + ")"
    return table_src


def parse_blocks(md: str) -> list[tuple]:
    """Parse the chapter Markdown into renderer-independent blocks."""
    lines = md.replace("\r\n", "\n").split("\n")
    blocks: list[tuple] = []
    i = 0
    in_bib = False
    n = len(lines)

    def is_block_start(idx: int) -> bool:
        s = lines[idx].strip()
        return (
            not s
            or s.startswith("#")
            or s.startswith("<!--")
            or s.startswith("|")
            or s.startswith("![")
            or re.match(r"^\*\*(Tabel|Table) \d+\.\d+:", s) is not None
            or re.match(r"^\d+\.\s+", s) is not None
            or s.startswith("- ")
        )

    while i < n:
        line = lines[i].strip()
        if not line:
            i += 1
            continue

        # Cover page block: "<!-- cover:start -->" ... "<!-- cover:end -->"
        if line == "<!-- cover:start -->":
            cover_lines: list[str] = []
            i += 1
            while i < n and lines[i].strip() != "<!-- cover:end -->":
                if lines[i].strip():
                    cover_lines.append(lines[i].strip())
                i += 1
            i += 1
            cover = {
                "title": "", "label": "", "year": "", "requirement": [],
                "by": "", "author": "", "affiliation": [],
            }
            for cl in cover_lines:
                key, sep, val = cl.partition(":")
                if not sep:
                    continue
                key = key.strip().lower()
                val = val.strip()
                if key in ("title", "label", "year", "by", "author"):
                    cover[key] = val
                elif key == "requirement":
                    cover["requirement"].append(val)
                elif key == "affiliation":
                    cover["affiliation"].append(val)
            blocks.append(("cover", cover))
            continue

        # Outline pages marker: "<!-- outline -->"
        if line == "<!-- outline -->":
            blocks.append(("outline",))
            i += 1
            continue

        # Chapter heading: "# BAB 2. LANDASAN TEORI" / "# CHAPTER 2. ..."
        m = re.match(r"^# ((?:BAB|CHAPTER) \d+\.)\s+(.+)$", line)
        if m:
            j = i + 1
            while j < n and not lines[j].strip():
                j += 1
            tight = j < n and lines[j].strip().startswith("## ")
            blocks.append(("chapter", m.group(1), m.group(2), tight))
            in_bib = False
            i += 1
            continue

        # Bibliography heading
        if line in ("# BIBLIOGRAPHY", "# DAFTAR PUSTAKA"):
            blocks.append(("bibheading", line[2:].strip()))
            in_bib = True
            i += 1
            continue

        # Front-matter heading such as "# ABSTRAK"
        m = re.match(r"^#\s+(.+)$", line)
        if m:
            blocks.append(("frontheading", m.group(1)))
            in_bib = False
            i += 1
            continue

        # Level-2 section heading: "## 2.1. Literature Review"
        m = re.match(r"^##\s+(.+)$", line)
        if m:
            num, title = split_number(m.group(1))
            blocks.append(("section", num, title))
            i += 1
            continue

        # Level-3 / level-4 subsection headings
        m = re.match(r"^###+\s+(.+)$", line)
        if m:
            blocks.append(("subsection", m.group(1)))
            i += 1
            continue

        # Table caption line "**Tabel 2.1: ...**" / "**Table 2.1: ...**"
        m = re.match(r"^\*\*(Tabel|Table) (\d+\.\d+):\s*(.+?)\*\*$", line)
        if m:
            table_word, label, caption = m.group(1), m.group(2), m.group(3)
            j = i + 1
            while j < n and not lines[j].strip():
                j += 1
            table_lines: list[str] = []
            while j < n and lines[j].strip().startswith("|"):
                table_lines.append(lines[j])
                j += 1
            rows = parse_table(table_lines)
            blocks.append(("table", table_word, label, caption, rows))
            i = j
            continue

        # Figure: "![Gambar 2.1: caption](path)" / "![Figure 2.1: caption](path)"
        m = re.match(r"^!\[(.+?)\]\((.+?)\)$", line)
        if m:
            alt, path = m.group(1), m.group(2)
            cap = re.match(r"^(Gambar|Figure) (\d+\.\d+):\s*(.+)$", alt)
            if cap:
                fig_word, label, caption = cap.group(1), cap.group(2), cap.group(3)
            else:
                fig_word, label, caption = "Gambar", "", alt
            blocks.append(("figure", fig_word, label, caption, path))
            i += 1
            continue

        # Ordered list
        if re.match(r"^\d+\.\s+", line):
            items: list[str] = []
            while i < n and re.match(r"^\d+\.\s+", lines[i].strip()):
                items.append(re.sub(r"^\d+\.\s+", "", lines[i].strip()))
                i += 1
            blocks.append(("enum", items))
            continue

        # Unordered list
        if line.startswith("- "):
            items = []
            while i < n and lines[i].strip().startswith("- "):
                items.append(lines[i].strip()[2:])
                i += 1
            blocks.append(("list", items))
            continue

        # Paragraph (possibly multi-line)
        para: list[str] = [line]
        i += 1
        while i < n and not is_block_start(i):
            para.append(lines[i].strip())
            i += 1
        text = " ".join(para)
        if in_bib:
            blocks.append(("bib", text))
        elif re.match(r"^(map score|skor peta|local coherence|koherensi lokal) = ", text):
            blocks.append(("formula", text))
        else:
            blocks.append(("para", text))

    return blocks


def convert(md: str, source_dir: str, outline: bool = False) -> str:
    out: list[str] = [PREAMBLE]
    if outline:
        out.append("#set page(numbering: none)")
    prev_was_chapter = False
    first_chapter_done = False
    for block in parse_blocks(md):
        was_chapter = prev_was_chapter
        prev_was_chapter = False
        kind = block[0]
        if kind == "cover":
            cover = block[1]
            out.append("#v(1.35cm)")
            out.append(f'#cover-title([{render_inline(cover["title"])}])')
            out.append("#v(0.7cm)")
            label_year = f'{render_inline(cover["label"])} \\ {render_inline(cover["year"])}'
            out.append(f'#cover-label([{label_year}])')
            out.append("#v(0.35cm)")
            requirement = " \\ ".join(render_inline(line) for line in cover["requirement"])
            out.append(f'#cover-line([{requirement}])')
            out.append("#v(1.9cm)")
            by_author = f'{render_inline(cover["by"])} \\ {render_inline(cover["author"])}'
            out.append(f'#cover-author([{by_author}])')
            out.append("#v(3.15cm)")
            logo_path = os.path.join(source_dir, COVER_LOGO)
            if os.path.exists(logo_path):
                out.append(f'#align(center, image("{COVER_LOGO}", width: 4.0cm))')
            out.append("#v(2.1cm)")
            aff_lines = cover["affiliation"]
            if aff_lines:
                first_aff = render_inline(aff_lines[0])
                rest_aff = " \\ ".join(render_inline(line) for line in aff_lines[1:])
                inner = f"#text(size: 13pt)[{first_aff}]"
                if rest_aff:
                    inner += f" \\ {rest_aff}"
                out.append(f'#cover-affiliation([{inner}])')
            if outline:
                out.append("#pagebreak()")
                out.append('#set page(numbering: "i")')
                out.append("#counter(page).update(2)")
        elif kind == "frontheading":
            out.append(f'#front-heading([{render_inline(block[1])}])')
        elif kind == "outline":
            out.append("#pagebreak()")
            out.append("#front-heading([DAFTAR ISI])")
            out.append("#outline(title: none, depth: 3)")
            out.append("#pagebreak()")
            out.append("#front-heading([DAFTAR TABEL])")
            out.append("#outline(title: none, target: figure.where(kind: table))")
            out.append("#pagebreak()")
            out.append("#front-heading([DAFTAR GAMBAR])")
            out.append("#outline(title: none, target: figure.where(kind: image))")
        elif kind == "chapter":
            _, num, title, tight = block
            if outline:
                if not first_chapter_done:
                    out.append("#pagebreak()")
                    out.append('#set page(numbering: "1")')
                    out.append("#counter(page).update(1)")
                    first_chapter_done = True
                else:
                    out.append("#pagebreak()")
                out.append(f'#place(hide[#heading(level: 1)[{render_inline(num)} {render_inline(title)}]])')
            helper = "chapter-heading-tight" if tight else "chapter-heading"
            out.append(f'#{helper}([{render_inline(num)}], [{render_inline(title)}])')
            prev_was_chapter = True
        elif kind == "bibheading":
            out.append("#pagebreak()")
            out.append(f'#plain-heading([{render_inline(block[1])}])')
        elif kind == "section":
            if outline:
                out.append(f'#place(hide[#heading(level: 2)[{render_inline(block[1])} {render_inline(block[2])}]])')
            helper = "section-heading-top" if was_chapter else "section-heading"
            out.append(f'#{helper}([{render_inline(block[1])}], [{render_inline(block[2])}])')
        elif kind == "subsection":
            if outline:
                out.append(f'#place(hide[#heading(level: 3)[{render_inline(block[1])}]])')
            out.append(f'#subsection-heading([{render_inline(block[1])}])')
        elif kind == "table":
            _, table_word, label, caption, rows = block
            if outline:
                cap = f"{table_word}~{label}:~{render_inline(caption)}"
                out.append(
                    "#block(sticky: true, above: 0pt, below: 0pt)[\n"
                    f"  #table-caption([{table_word}~{label}:~{render_inline(caption)}])\n"
                    f"  #place(hide[#figure([], caption: [{cap}], kind: table, numbering: none)])\n"
                    "]"
                )
            else:
                out.append(f'#table-caption([{table_word}~{label}:~{render_inline(caption)}])')
            out.append(render_table(rows, label))
            out.append("#v(0.6em)")
        elif kind == "figure":
            _, fig_word, label, caption, path = block
            abs_path = os.path.join(source_dir, path)
            if os.path.exists(abs_path):
                body = f'image("{path}", width: 82%)'
            else:
                body = f'figure-placeholder("{path}")'
            out.append(f'#figure-wrap({body}, [{fig_word}~{label}:~{render_inline(caption)}])')
            if outline:
                cap = f"{fig_word}~{label}:~{render_inline(caption)}"
                out.append(f'#place(hide[#figure([], caption: [{cap}], kind: image, numbering: none)])')
        elif kind == "enum":
            inner = ",\n  ".join(f"[{render_inline(it)}]" for it in block[1])
            out.append(f'#enum(numbering: "1.", indent: 1cm, body-indent: 0.5cm, spacing: 0.25em,\n  {inner},\n)')
        elif kind == "list":
            inner = ",\n  ".join(f"[{render_inline(it)}]" for it in block[1])
            out.append(f'#list(indent: 1cm, body-indent: 0.5cm, spacing: 0.25em,\n  {inner},\n)')
        elif kind == "bib":
            out.append(f'#bib-entry([{render_inline(block[1])}])')
        elif kind == "formula":
            out.append(f'#formula([{render_inline(block[1])}])')
        else:
            out.append(render_inline(block[1]))
            out.append("")
    return "\n".join(out).rstrip() + "\n"


def add_docx_runs(paragraph, text, size=12, bold=False, italic=False, color=None):
    text = text.replace("\\*", "\x00")
    for token in re.split(INLINE_EMPHASIS, text):
        if not token:
            continue
        is_bold, is_italic = bold, italic
        if (token.startswith("**") and token.endswith("**") and len(token) > 4) or (
            token.startswith("__") and token.endswith("__") and len(token) > 4
        ):
            token = token[2:-2]
            is_bold = True
        elif (token.startswith("*") and token.endswith("*") and len(token) > 2) or (
            token.startswith("_") and token.endswith("_") and len(token) > 2
        ):
            token = token[1:-1]
            is_italic = True
        run = paragraph.add_run(token.replace("\x00", "*"))
        run.font.name = "Times New Roman"
        run.font.size = Pt(size)
        run.bold = is_bold
        run.italic = is_italic
        if color is not None:
            run.font.color.rgb = color
        rpr = run._element.get_or_add_rPr()
        rfonts = rpr.find(qn("w:rFonts"))
        if rfonts is None:
            rfonts = OxmlElement("w:rFonts")
            rpr.insert(0, rfonts)
        rfonts.set(qn("w:ascii"), "Times New Roman")
        rfonts.set(qn("w:hAnsi"), "Times New Roman")
        rfonts.set(qn("w:eastAsia"), "Times New Roman")
    return paragraph


def docx_para(doc, text="", *, align=None, size=12, bold=False, italic=False,
              first_indent=None, left_indent=None, right_indent=None,
              space_before=0, space_after=2.5, line_spacing=1.5,
              keep_with_next=False, page_break_before=False, color=None,
              style=None):
    p = doc.add_paragraph()
    if style:
        p.style = doc.styles[style]
    pf = p.paragraph_format
    if align is not None:
        p.alignment = align
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    if line_spacing is not None:
        pf.line_spacing = line_spacing
    if first_indent is not None:
        pf.first_line_indent = first_indent
    if left_indent is not None:
        pf.left_indent = left_indent
    if right_indent is not None:
        pf.right_indent = right_indent
    pf.keep_with_next = keep_with_next
    pf.page_break_before = page_break_before
    if text:
        add_docx_runs(p, text, size=size, bold=bold, italic=italic, color=color)
    return p


def docx_table_borders(table):
    tbl_pr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge, val, sz in (
        ("top", "single", "8"),
        ("left", "nil", None),
        ("bottom", "single", "8"),
        ("right", "nil", None),
        ("insideH", "single", "4"),
        ("insideV", "nil", None),
    ):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), val)
        if sz is not None:
            el.set(qn("w:sz"), sz)
            el.set(qn("w:space"), "0")
            el.set(qn("w:color"), "000000")
        borders.append(el)
    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    margins = OxmlElement("w:tblCellMar")
    for edge, width in (("top", "40"), ("left", "80"), ("bottom", "40"), ("right", "80")):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:w"), width)
        el.set(qn("w:type"), "dxa")
        margins.append(el)
    look = tbl_pr.find(qn("w:tblLook"))
    for el in (borders, layout, margins):
        if look is not None:
            look.addprevious(el)
        else:
            tbl_pr.append(el)


def docx_table(doc, table_word, label, caption, rows, combined=False):
    docx_para(doc, f"{table_word}\u00A0{label}:\u00A0{caption}", align=WD_ALIGN_PARAGRAPH.CENTER,
              size=12, space_before=10, space_after=6, line_spacing=1.5, keep_with_next=True,
              style="TabelCaption" if combined else None)
    if not rows:
        return
    header, body = rows[0], rows[1:]
    ncols = max(len(r) for r in rows)
    header = header + [""] * (ncols - len(header))
    body = [r + [""] * (ncols - len(r)) for r in body]
    weights = table_weights(header, body, ncols, label)
    total = sum(weights)
    widths = [w / total * CONTENT_WIDTH_CM for w in weights]
    aligns = table_aligns(body, ncols)

    table = doc.add_table(rows=1 + len(body), cols=ncols)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    docx_table_borders(table)

    for r_idx, values in enumerate([header] + body):
        row = table.rows[r_idx]
        tr_pr = row._tr.get_or_add_trPr()
        tr_pr.append(OxmlElement("w:cantSplit"))
        if r_idx == 0:
            tr_pr.append(OxmlElement("w:tblHeader"))
        for c_idx, value in enumerate(values):
            cell = row.cells[c_idx]
            cell.width = Cm(widths[c_idx])
            cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
            p = cell.paragraphs[0]
            pf = p.paragraph_format
            pf.space_before = Pt(0)
            pf.space_after = Pt(0)
            pf.line_spacing = 1.0
            pf.first_line_indent = Cm(0)
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if aligns[c_idx] == "center" else WD_ALIGN_PARAGRAPH.LEFT
            add_docx_runs(p, value, size=10, bold=(r_idx == 0))
    for c_idx in range(ncols):
        table.columns[c_idx].width = Cm(widths[c_idx])

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_before = Pt(0)
    spacer.paragraph_format.space_after = Pt(6)
    spacer.paragraph_format.line_spacing = Pt(2)
    spacer.add_run("").font.size = Pt(2)


def docx_figure(doc, fig_word, label, caption, path, source_dir, combined=False):
    abs_path = os.path.join(source_dir, path)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pf = p.paragraph_format
    pf.first_line_indent = Cm(0)
    pf.space_before = Pt(6)
    pf.space_after = Pt(2)
    pf.line_spacing = 1.0
    pf.keep_with_next = True
    if os.path.exists(abs_path):
        p.add_run().add_picture(abs_path, width=Cm(11.6))
    else:
        pf.left_indent = Cm(1.3)
        pf.right_indent = Cm(1.3)
        p_pr = p._p.get_or_add_pPr()
        p_bdr = OxmlElement("w:pBdr")
        for edge in ("top", "left", "bottom", "right"):
            el = OxmlElement(f"w:{edge}")
            el.set(qn("w:val"), "single")
            el.set(qn("w:sz"), "4")
            el.set(qn("w:space"), "6")
            el.set(qn("w:color"), "999999")
            p_bdr.append(el)
        p_pr.insert_element_before(
            p_bdr,
            "w:shd", "w:tabs", "w:suppressAutoHyphens", "w:kinsoku", "w:wordWrap",
            "w:overflowPunct", "w:topLinePunct", "w:autoSpaceDE", "w:autoSpaceDN",
            "w:bidi", "w:adjustRightInd", "w:snapToGrid", "w:spacing", "w:ind",
            "w:contextualSpacing", "w:mirrorIndents", "w:suppressOverlap", "w:jc",
            "w:textDirection", "w:textAlignment", "w:textboxTightWrap", "w:outlineLvl",
            "w:divId", "w:cnfStyle", "w:rPr", "w:sectPr", "w:pPrChange",
        )
        add_docx_runs(p, f"Placeholder gambar: {path}", size=10, italic=True, color=RGBColor(0x66, 0x66, 0x66))
    docx_para(doc, f"{fig_word}\u00A0{label}:\u00A0{caption}", align=WD_ALIGN_PARAGRAPH.CENTER,
              size=12, space_before=4, space_after=12, line_spacing=1.5,
              style="GambarCaption" if combined else None)


def docx_page_number(section, fmt=None, start=None):
    section.footer.is_linked_to_previous = False
    p = section.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run()
    run.font.name = "Times New Roman"
    run.font.size = Pt(12)
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = "PAGE"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.append(begin)
    run._r.append(instr)
    run._r.append(end)
    if fmt is not None or start is not None:
        sect_pr = section._sectPr
        pg_num = sect_pr.find(qn("w:pgNumType"))
        if pg_num is None:
            pg_num = OxmlElement("w:pgNumType")
            cols = sect_pr.find(qn("w:cols"))
            if cols is not None:
                cols.addprevious(pg_num)
            else:
                sect_pr.append(pg_num)
        if fmt is not None:
            pg_num.set(qn("w:fmt"), fmt)
        if start is not None:
            pg_num.set(qn("w:start"), str(start))


def docx_page_setup(section):
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(4)
    section.right_margin = Cm(2.8)
    section.top_margin = Cm(3)
    section.bottom_margin = Cm(3)


def docx_set_font_rpr(element, size=12, bold=True, color=RGBColor(0, 0, 0)):
    rpr = element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.insert(0, rfonts)
    rfonts.set(qn("w:ascii"), "Times New Roman")
    rfonts.set(qn("w:hAnsi"), "Times New Roman")
    rfonts.set(qn("w:eastAsia"), "Times New Roman")


def docx_configure_styles(doc):
    """Set up Heading 1-3 and caption styles used by the combined document."""
    heading_specs = {
        "Heading 1": (16, WD_ALIGN_PARAGRAPH.CENTER, 0, 30),
        "Heading 2": (12, WD_ALIGN_PARAGRAPH.LEFT, 10, 4),
        "Heading 3": (12, WD_ALIGN_PARAGRAPH.LEFT, 10, 3),
    }
    for name, (size, align, before, after) in heading_specs.items():
        st = doc.styles[name]
        st.font.name = "Times New Roman"
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.color.rgb = RGBColor(0, 0, 0)
        docx_set_font_rpr(st.element, size=size)
        pf = st.paragraph_format
        pf.alignment = align
        pf.space_before = Pt(before)
        pf.space_after = Pt(after)
        pf.line_spacing = 1.5
        pf.keep_with_next = True
        pf.first_line_indent = Cm(0)
    for name in ("TabelCaption", "GambarCaption"):
        if name in [s.name for s in doc.styles]:
            st = doc.styles[name]
        else:
            st = doc.styles.add_style(name, WD_STYLE_TYPE.PARAGRAPH)
            st.base_style = doc.styles["Normal"]
        st.font.name = "Times New Roman"
        st.font.size = Pt(12)
        st.font.bold = False
        st.font.italic = False
        st.font.color.rgb = RGBColor(0, 0, 0)
        docx_set_font_rpr(st.element, size=12, bold=False)
        pf = st.paragraph_format
        pf.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pf.first_line_indent = Cm(0)
        pf.line_spacing = 1.5
        pf.space_before = Pt(10 if name == "TabelCaption" else 4)
        pf.space_after = Pt(6 if name == "TabelCaption" else 12)
        pf.keep_with_next = name == "TabelCaption"


def docx_toc_field(doc, instruction, placeholder):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.first_line_indent = Cm(0)
    pf.line_spacing = 1.15
    pf.space_before = Pt(0)
    pf.space_after = Pt(6)
    begin_run = p.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    begin.set(qn("w:dirty"), "true")
    begin_run._r.append(begin)
    instr_run = p.add_run()
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = instruction
    instr_run._r.append(instr)
    sep_run = p.add_run()
    sep = OxmlElement("w:fldChar")
    sep.set(qn("w:fldCharType"), "separate")
    sep_run._r.append(sep)
    result_run = p.add_run(placeholder)
    result_run.font.name = "Times New Roman"
    result_run.font.size = Pt(12)
    result_run.italic = True
    result_run.font.color.rgb = RGBColor(0x66, 0x66, 0x66)
    end_run = p.add_run()
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    end_run._r.append(end)
    return p


def docx_enable_update_fields(doc):
    settings = doc.settings.element
    if settings.find(qn("w:updateFields")) is None:
        el = OxmlElement("w:updateFields")
        el.set(qn("w:val"), "true")
        settings.append(el)


def docx_cover(doc, cover, source_dir=""):
    docx_para(doc, cover["title"], align=WD_ALIGN_PARAGRAPH.CENTER, size=14, bold=True,
              space_before=28, space_after=0, line_spacing=1.45)
    docx_para(doc, cover["label"], align=WD_ALIGN_PARAGRAPH.CENTER, size=14, bold=True,
              space_before=28, space_after=0, line_spacing=1.45)
    docx_para(doc, cover["year"], align=WD_ALIGN_PARAGRAPH.CENTER, size=14, bold=True,
              space_before=0, space_after=0, line_spacing=1.45)
    for idx, line in enumerate(cover["requirement"]):
        docx_para(doc, line, align=WD_ALIGN_PARAGRAPH.CENTER, size=12,
                  space_before=(4 if idx == 0 else 0), space_after=0, line_spacing=1.45)
    docx_para(doc, cover["by"], align=WD_ALIGN_PARAGRAPH.CENTER, size=12, bold=True,
              space_before=44, space_after=0, line_spacing=1.45)
    docx_para(doc, cover["author"], align=WD_ALIGN_PARAGRAPH.CENTER, size=12, bold=True,
              space_before=0, space_after=0, line_spacing=1.45)
    if source_dir:
        logo_abs = os.path.join(source_dir, COVER_LOGO)
        if os.path.exists(logo_abs):
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            pf = p.paragraph_format
            pf.first_line_indent = Cm(0)
            pf.space_before = Pt(71)
            pf.space_after = Pt(0)
            pf.line_spacing = 1.0
            p.add_run().add_picture(logo_abs, width=Cm(4.0))
    for idx, line in enumerate(cover["affiliation"]):
        docx_para(doc, line, align=WD_ALIGN_PARAGRAPH.CENTER, size=(13 if idx == 0 else 14), bold=True,
                  space_before=(45 if idx == 0 else 0),
                  space_after=0, line_spacing=1.45)


def to_docx(blocks: list[tuple], source_dir: str, out_path: str, combined: bool = False) -> None:
    doc = Document()
    section = doc.sections[0]
    docx_page_setup(section)

    style = doc.styles["Normal"]
    style.font.name = "Times New Roman"
    style.font.size = Pt(12)
    rpr = style.element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.insert(0, rfonts)
    rfonts.set(qn("w:ascii"), "Times New Roman")
    rfonts.set(qn("w:hAnsi"), "Times New Roman")
    rfonts.set(qn("w:eastAsia"), "Times New Roman")
    style.paragraph_format.line_spacing = 1.5
    style.paragraph_format.space_after = Pt(2.5)
    style.paragraph_format.space_before = Pt(0)

    if combined:
        docx_configure_styles(doc)
        docx_enable_update_fields(doc)
    else:
        docx_page_number(section)

    prev_was_chapter = False
    body_section_added = False
    for block in blocks:
        kind = block[0]
        if kind == "cover":
            if combined:
                docx_cover(doc, block[1], source_dir)
                front_sec = doc.add_section(WD_SECTION.NEW_PAGE)
                docx_page_setup(front_sec)
                front_sec.header.is_linked_to_previous = False
                docx_page_number(front_sec, fmt="lowerRoman", start=2)
            prev_was_chapter = False
        elif kind == "frontheading":
            docx_para(doc, block[1], align=WD_ALIGN_PARAGRAPH.CENTER, size=16, bold=True,
                      space_before=0, space_after=24, line_spacing=1.5)
            prev_was_chapter = False
        elif kind == "outline":
            docx_para(doc, "DAFTAR ISI", align=WD_ALIGN_PARAGRAPH.CENTER, size=16, bold=True,
                      space_before=0, space_after=18, line_spacing=1.5, page_break_before=True)
            docx_toc_field(doc, 'TOC \\o "1-3" \\h \\z \\u',
                           "Daftar isi akan diperbarui saat bidang dokumen diperbarui di Word.")
            docx_para(doc, "DAFTAR TABEL", align=WD_ALIGN_PARAGRAPH.CENTER, size=16, bold=True,
                      space_before=0, space_after=18, line_spacing=1.5, page_break_before=True)
            docx_toc_field(doc, 'TOC \\h \\z \\t "TabelCaption,1"',
                           "Daftar tabel akan diperbarui saat bidang dokumen diperbarui di Word.")
            docx_para(doc, "DAFTAR GAMBAR", align=WD_ALIGN_PARAGRAPH.CENTER, size=16, bold=True,
                      space_before=0, space_after=18, line_spacing=1.5, page_break_before=True)
            docx_toc_field(doc, 'TOC \\h \\z \\t "GambarCaption,1"',
                           "Daftar gambar akan diperbarui saat bidang dokumen diperbarui di Word.")
            prev_was_chapter = False
        elif kind == "chapter":
            _, num, title, tight = block
            if combined:
                if not body_section_added:
                    body_sec = doc.add_section(WD_SECTION.NEW_PAGE)
                    docx_page_setup(body_sec)
                    body_sec.header.is_linked_to_previous = False
                    docx_page_number(body_sec, fmt="decimal", start=1)
                    body_section_added = True
                    page_break = False
                else:
                    page_break = True
                p = doc.add_paragraph(style=doc.styles["Heading 1"])
                pf = p.paragraph_format
                pf.alignment = WD_ALIGN_PARAGRAPH.CENTER
                pf.space_before = Pt(0)
                pf.space_after = Pt(18 if tight else 30)
                pf.line_spacing = 1.5
                pf.first_line_indent = Cm(0)
                pf.page_break_before = page_break
                pf.keep_with_next = True
                add_docx_runs(p, num, size=16, bold=True)
                p.add_run().add_break()
                add_docx_runs(p, title, size=16, bold=True)
            else:
                docx_para(doc, num, align=WD_ALIGN_PARAGRAPH.CENTER, size=16, bold=True,
                          space_before=0, space_after=0, line_spacing=1.5)
                docx_para(doc, title, align=WD_ALIGN_PARAGRAPH.CENTER, size=16, bold=True,
                          space_before=0, space_after=(18 if tight else 30), line_spacing=1.5)
            prev_was_chapter = True
        elif kind == "bibheading":
            docx_para(doc, block[1], align=WD_ALIGN_PARAGRAPH.CENTER, size=16, bold=True,
                      space_before=0, space_after=30, line_spacing=1.5, page_break_before=True)
            prev_was_chapter = False
        elif kind == "section":
            p = doc.add_paragraph(style=doc.styles["Heading 2"] if combined else None)
            pf = p.paragraph_format
            pf.alignment = WD_ALIGN_PARAGRAPH.LEFT
            pf.left_indent = Cm(1)
            pf.first_line_indent = Cm(-1)
            pf.tab_stops.add_tab_stop(Cm(1))
            pf.space_before = Pt(2 if prev_was_chapter else 10)
            pf.space_after = Pt(4)
            pf.line_spacing = 1.5
            pf.keep_with_next = True
            add_docx_runs(p, f"{block[1]}\t{block[2]}", size=12, bold=True)
            prev_was_chapter = False
        elif kind == "subsection":
            docx_para(doc, block[1], align=WD_ALIGN_PARAGRAPH.LEFT, size=12, bold=True,
                      space_before=10, space_after=3, line_spacing=1.5, keep_with_next=True,
                      style="Heading 3" if combined else None)
            prev_was_chapter = False
        elif kind == "table":
            _, table_word, label, caption, rows = block
            docx_table(doc, table_word, label, caption, rows, combined=combined)
            prev_was_chapter = False
        elif kind == "figure":
            _, fig_word, label, caption, path = block
            docx_figure(doc, fig_word, label, caption, path, source_dir, combined=combined)
            prev_was_chapter = False
        elif kind == "enum":
            for idx, item in enumerate(block[1], 1):
                p = doc.add_paragraph()
                pf = p.paragraph_format
                pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
                pf.left_indent = Cm(1.5)
                pf.first_line_indent = Cm(-0.5)
                pf.tab_stops.add_tab_stop(Cm(1.5))
                pf.space_before = Pt(0)
                pf.space_after = Pt(2.5)
                pf.line_spacing = 1.5
                add_docx_runs(p, f"{idx}.\t{item}", size=12)
            prev_was_chapter = False
        elif kind == "list":
            for item in block[1]:
                p = doc.add_paragraph()
                pf = p.paragraph_format
                pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
                pf.left_indent = Cm(1.5)
                pf.first_line_indent = Cm(-0.5)
                pf.tab_stops.add_tab_stop(Cm(1.5))
                pf.space_before = Pt(0)
                pf.space_after = Pt(2.5)
                pf.line_spacing = 1.5
                add_docx_runs(p, f"\u2022\t{item}", size=12)
            prev_was_chapter = False
        elif kind == "bib":
            docx_para(doc, block[1], align=WD_ALIGN_PARAGRAPH.JUSTIFY, size=12,
                      first_indent=Cm(-0.635), left_indent=Cm(0.635),
                      space_before=0, space_after=2.5, line_spacing=1.5)
        elif kind == "formula":
            docx_para(doc, block[1], align=WD_ALIGN_PARAGRAPH.CENTER, size=12,
                      first_indent=Cm(0), space_before=8, space_after=8, line_spacing=1.5)
        else:
            docx_para(doc, block[1], align=WD_ALIGN_PARAGRAPH.JUSTIFY, size=12,
                      first_indent=Cm(1), space_before=0, space_after=2.5, line_spacing=1.5)
    doc.save(out_path)


def build(md_path: str, pdf: bool = True) -> str:
    with open(md_path, encoding="utf-8") as f:
        md = f.read()
    source_dir = os.path.dirname(os.path.abspath(md_path))
    blocks = parse_blocks(md)
    combined = any(b[0] in ("cover", "outline") for b in blocks)
    typ_content = convert(md, source_dir, outline=combined)
    typ_path = os.path.splitext(md_path)[0] + ".typ"
    with open(typ_path, "w", encoding="utf-8") as f:
        f.write(typ_content)
    print(f"wrote {os.path.relpath(typ_path)}")
    if pdf and typst is not None:
        pdf_path = os.path.splitext(md_path)[0] + ".pdf"
        _, warnings = typst.compile_with_warnings(typ_path, output=pdf_path)
        for w in warnings:
            if "times new roman" not in str(w).lower():
                print("warning:", w)
        print(f"wrote {os.path.relpath(pdf_path)}")
    elif pdf:
        print("typst package not installed; run: pip install typst")
    if Document is not None:
        docx_path = os.path.splitext(md_path)[0] + ".docx"
        to_docx(blocks, source_dir, docx_path, combined=combined)
        print(f"wrote {os.path.relpath(docx_path)}")
    else:
        print("python-docx package not installed; run: pip install python-docx")
    return typ_path


def build_combined() -> str:
    """Combine front matter, Bab 1-3, and the shared bibliography into skripsi.*"""
    parts: list[str] = []
    fm_path = os.path.join(BASE_DIR, "front-matter.md")
    if os.path.exists(fm_path):
        with open(fm_path, encoding="utf-8") as f:
            parts.append(f.read().strip())
    for name in ("bab-1.md", "bab-2.md", "bab-3.md"):
        path = os.path.join(BASE_DIR, name)
        with open(path, encoding="utf-8") as f:
            text = f.read()
        text = re.split(r"^# DAFTAR PUSTAKA\s*$", text, maxsplit=1, flags=re.M)[0].rstrip()
        parts.append(text)
    bib_path = os.path.join(BASE_DIR, "bibliography.md")
    with open(bib_path, encoding="utf-8") as f:
        parts.append(f.read().strip())
    combined_md = "\n\n".join(parts) + "\n"
    out_md = os.path.join(BASE_DIR, "skripsi.md")
    with open(out_md, "w", encoding="utf-8") as f:
        f.write(combined_md)
    print(f"wrote {os.path.relpath(out_md)}")
    return build(out_md)


if __name__ == "__main__":
    args = sys.argv[1:]
    if args == ["--combined"]:
        build_combined()
    elif args:
        for t in args:
            path = t if os.path.isabs(t) else os.path.join(BASE_DIR, t)
            build(path)
    else:
        for t in ("bab-1.md", "bab-2.md", "bab-3.md"):
            build(os.path.join(BASE_DIR, t))
        build_combined()
