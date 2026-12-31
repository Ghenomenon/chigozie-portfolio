#!/usr/bin/env python3
"""Build the CV PDF and the Job Radar default CV from cv.html, so all three agree.

Run from the repository root:
    python3 scripts/build-cv.py

Needs reportlab (pip install reportlab). cv.html is the single source of truth.
"""
import re
import sys
from html import escape
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

SITE = 'https://chigozie-nkwopara.netlify.app'


class CvParser(HTMLParser):
    """Turn the <main> of cv.html into a flat list of (kind, text) blocks.

    Text keeps <b> and <br/> as ReportLab inline markup. Entities are decoded, then escaped.
    """

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.blocks = []
        self.in_main = False
        self.started = False  # set once the h1 is seen
        self.kind = None
        self.buf = []
        self.link_depth = 0
        self.line = False  # a cv-line: its items are separated by dots in the PDF, by spacing on the page
        self.items = 0

    def _flush(self):
        if self.kind is not None:
            text = ''.join(self.buf).strip()
            text = re.sub(r'[ \t\r\n]+', ' ', text)
            text = re.sub(r'\s*<br/>\s*', '<br/>', text)
            if text:
                self.blocks.append((self.kind, text))
        self.kind, self.buf, self.line, self.items = None, [], False, 0

    def _item(self):
        """Separate the items of a cv-line. In the contact line, email and phone keep a line of their own."""
        if self.items:
            self.buf.append('<br/>' if self.kind == 'contact' and self.items == 2 else ' · ')
        self.items += 1

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = a.get('class', '')
        if tag == 'main':
            self.in_main = True
            return
        if not self.in_main:
            return
        if tag == 'section' and 'cv-page-two' in cls:
            self._flush()
            self.blocks.append(('pagebreak', ''))
            return
        if tag == 'h1':
            self._flush(); self.kind = 'h1'; self.started = True
        elif not self.started:
            return
        elif tag == 'h2':
            self._flush(); self.kind = 'h2'
        elif tag == 'h3':
            self._flush(); self.kind = 'h3'
        elif tag == 'li':
            self._flush(); self.kind = 'li'
        elif tag == 'p':
            self._flush()
            if 'subtitle' in cls:
                self.kind = 'subtitle'
            elif 'dates' in cls:
                self.kind = 'dates'
            elif 'cv-contact' in cls:
                self.kind = 'contact'
            else:
                self.kind = 'p'
            self.line = 'cv-line' in cls
        elif tag == 'span' and self.line:
            self._item()
        elif tag == 'b' and self.kind:
            self.buf.append('<b>')
        elif tag == 'a' and self.kind and a.get('href'):
            if self.line:
                self._item()
            self.buf.append('<a href="%s">' % escape(a['href'], quote=True))
        elif tag == 'br' and self.kind:
            self.buf.append('<br/>')

    def handle_endtag(self, tag):
        if tag == 'main':
            self._flush(); self.in_main = False
        elif tag in ('h1', 'h2', 'h3', 'li', 'p'):
            self._flush()
        elif tag == 'b' and self.kind:
            self.buf.append('</b>')
        elif tag == 'a' and self.kind:
            self.buf.append('</a>')

    def handle_data(self, data):
        if self.in_main and self.started and self.kind:
            self.buf.append(escape(data, quote=False))


def parse():
    p = CvParser()
    p.feed((ROOT / 'cv.html').read_text(encoding='utf-8'))
    return p.blocks


LINK = re.compile(r'<a href="([^"]*)">(.*?)</a>')


def _is_address(text):
    """Link text that already shows where it points, such as a bare domain or an email."""
    return bool(re.match(r'^[\w.+-]+(@|\.[a-z]{2,}(/|$)|/)', text.strip()))


def links(markup, mode):
    """Resolve <a> tags. Descriptive links also show their address so print and PDF readers can use them."""
    def sub(m):
        href, text = m.group(1).replace('&amp;', '&'), m.group(2).replace(' \u2197', '').strip()
        if href.startswith('/'):
            href = SITE + href
        if href.startswith('mailto:') or _is_address(text):
            return text if mode != 'pdf' else '<a href="%s" color="#1D3557">%s</a>' % (escape(href, quote=True), text)
        shown = re.sub(r'^https?://', '', href).rstrip('/')
        if mode == 'pdf':
            return '<a href="%s" color="#1D3557">%s</a> (%s)' % (escape(href, quote=True), text, shown)
        return '%s (%s)' % (text, href)
    return LINK.sub(sub, markup)


def plain(markup):
    """ReportLab markup to plain text."""
    t = links(markup, 'md').replace('<br/>', '\n').replace('<b>', '').replace('</b>', '')
    return t.replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>')


def md_inline(markup):
    t = links(markup, 'md').replace('<b>', '**').replace('</b>', '**').replace('<br/>', '\n')
    return t.replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>')


def build_markdown(blocks):
    out = []
    contact = []
    for kind, text in blocks:
        if kind == 'h1':
            out.append('# CV: ' + plain(text))
        elif kind == 'subtitle':
            out.append(plain(text))
        elif kind == 'h2':
            out.append('\n## ' + plain(text) + '\n')
        elif kind == 'h3':
            out.append('\n### ' + plain(text))
        elif kind == 'dates':
            out.append(plain(text) + '\n')
        elif kind == 'li':
            out.append('- ' + md_inline(text))
        elif kind == 'contact':
            out.append(md_inline(text).replace('\n', '  \n'))
        elif kind == 'p':
            out.append(md_inline(text).replace('\n', '\n\n'))
    md = '\n'.join(out)
    md = re.sub(r'\n{3,}', '\n\n', md).strip() + '\n'
    return md


def build_pdf(blocks, path):
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.platypus import (KeepTogether, ListFlowable, ListItem, PageBreak,
                                    Paragraph, SimpleDocTemplate, Spacer)

    navy = colors.HexColor('#1D3557')
    grey = colors.HexColor('#555555')
    base = dict(fontName='Helvetica', fontSize=8.6, leading=10.5, textColor=colors.black)
    st = {
        'h1': ParagraphStyle('h1', fontName='Helvetica-Bold', fontSize=21, leading=24, textColor=colors.black),
        'subtitle': ParagraphStyle('sub', fontName='Helvetica', fontSize=9, leading=12, textColor=navy, spaceAfter=3),
        'p': ParagraphStyle('p', spaceAfter=4, **base),
        'contact': ParagraphStyle('c', spaceAfter=3, **{**base, 'leading': 10.5}),
        'h2': ParagraphStyle('h2', fontName='Helvetica-Bold', fontSize=12, leading=15, spaceBefore=9, spaceAfter=3),
        'h3': ParagraphStyle('h3', fontName='Helvetica-Bold', fontSize=9, leading=11.5, textColor=navy, spaceBefore=6),
        'dates': ParagraphStyle('d', fontName='Helvetica', fontSize=8.2, leading=10.5, textColor=grey, spaceAfter=2),
        'li': ParagraphStyle('li', **base),
    }

    def footer(canvas, doc):
        canvas.saveState()
        canvas.setFont('Helvetica', 7.5)
        canvas.setFillColor(grey)
        canvas.drawRightString(A4[0] - 16 * mm, 10 * mm, 'Chigozie Nkwopara | %d' % doc.page)
        canvas.restoreState()

    doc = SimpleDocTemplate(str(path), pagesize=A4, leftMargin=16 * mm, rightMargin=16 * mm,
                            topMargin=12 * mm, bottomMargin=13 * mm, title='Chigozie Nkwopara CV',
                            author='Chigozie Nkwopara')
    story, bullets = [], []

    def flush_bullets():
        nonlocal bullets
        if bullets:
            story.append(ListFlowable([ListItem(Paragraph(b, st['li']), leftIndent=10, value='-') for b in bullets],
                                      bulletType='bullet', start='-', leftIndent=10, bulletFontSize=8.6,
                                      bulletOffsetY=0))
            bullets = []

    blocks = [(k, links(t, 'pdf')) for k, t in blocks]
    for kind, text in blocks:
        if kind != 'li':
            flush_bullets()
        if kind == 'pagebreak':
            story.append(PageBreak())
        elif kind == 'li':
            bullets.append(text)
        elif kind == 'contact':
            story.append(Paragraph(text.replace('·', '|'), st['contact']))
        elif kind in st:
            story.append(Paragraph(text.replace('·', '|') if kind in ('subtitle', 'h3', 'dates') else text, st[kind]))
    flush_bullets()
    doc.build(story, onFirstPage=footer, onLaterPages=footer)


if __name__ == '__main__':
    blocks = parse()
    if not blocks or blocks[0][0] != 'h1':
        sys.exit('Could not read cv.html')
    (ROOT / 'jobs' / 'cv.md').write_text(build_markdown(blocks), encoding='utf-8')
    build_pdf(blocks, ROOT / 'Chigozie-Nkwopara-CV.pdf')
    print('Wrote jobs/cv.md and Chigozie-Nkwopara-CV.pdf from cv.html')
