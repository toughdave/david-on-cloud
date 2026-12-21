"""Build the public résumé and five printable case notes from the site's CMS data.

Run python3 scripts/build_resume.py with ReportLab and licensed Arial fonts.
Set ARIAL_DIR to the directory holding arial.ttf and arialbd.ttf outside WSL.
The application résumé and private contact information are never inputs.
"""
import json
import os
from calendar import month_name
from contextlib import contextmanager
from io import BytesIO
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.pdfdoc import PDFArray, PDFDictionary, PDFName, PDFString, PDFtrue
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
FONT_DIR = Path(os.environ.get('ARIAL_DIR', '/mnt/c/Windows/Fonts'))
for font, file in [('Arial', 'arial.ttf'), ('ArialBold', 'arialbd.ttf')]:
    pdfmetrics.registerFont(TTFont(font, str(FONT_DIR / file)))

W, H = LETTER
M = 38
RESUME_LEADING = 13.5
INK, BLUE = '#18283A', '#134D69'
SITE = 'https://davidoncloud.com'
# Pin the public edition date so rebuilds have stable metadata.
EDITION = '20261220'


def data(name):
    return json.loads((ROOT / 'js' / (name + '.json')).read_text(encoding='utf-8'))


class ReadingOrder:
    """Single-page PDF structure for screen readers, built as the text is drawn.

    ReportLab has no high-level tagging API. Keep its page and annotation
    internals here. ParentTree key 0 maps content IDs back to structure
    elements, and each later key maps one clickable annotation to its link.
    """

    def __init__(self, pdf):
        self.pdf = pdf
        self.doc = pdf._doc
        self.page = self.doc.thisPageRef()
        self.content = []
        self.annotations = []
        self.root = PDFDictionary(dict(Type=PDFName('StructTreeRoot'), K=PDFArray([])))
        self.document = self.element('Document', self.root)
        self.doc.Catalog.StructTreeRoot = self.root
        self.doc.Catalog.MarkInfo = PDFDictionary(dict(Marked=PDFtrue))
        self.pdf.setViewerPreference('DisplayDocTitle', 'true')

    def element(self, role, parent=None):
        if parent is None:
            parent = self.document
        node = PDFDictionary(dict(Type=PDFName('StructElem'), S=PDFName(role),
                                  P=self.doc.Reference(parent), Pg=self.page, K=PDFArray([])))
        parent['K'].sequence.append(self.doc.Reference(node))
        return node

    @contextmanager
    def marked(self, role, parent=None):
        node = None
        if role == 'Artifact':
            self.pdf.addLiteral('/Artifact BMC')
        else:
            node = self.element(role, parent)
            mcid = len(self.content)
            self.content.append(self.doc.Reference(node))
            node['K'].sequence.append(mcid)
            self.pdf.addLiteral(f'/{role} <</MCID {mcid}>> BDC')
        try:
            yield node
        finally:
            self.pdf.addLiteral('EMC')

    def link(self, node, url, rect, label):
        description = PDFString(label)
        self.annotations.append(self.doc.Reference(node))
        self.pdf.linkURL(url, rect, Contents=description, StructParent=len(self.annotations),
                         P=self.page, F=4)
        node['Alt'] = description
        node['K'].sequence.append(PDFDictionary(dict(Type=PDFName('OBJR'),
                                                      Obj=self.pdf._annotationrefs[-1], Pg=self.page)))

    def finish(self):
        parents = [0, PDFArray(self.content)]
        for key, ref in enumerate(self.annotations, 1):
            parents.extend([key, ref])
        self.root['ParentTree'] = PDFDictionary(dict(Nums=PDFArray(parents)))
        self.root['ParentTreeNextKey'] = len(self.annotations) + 1
        self.pdf.showPage()
        page = self.doc.Pages[0]
        # These page keys are optional and outside ReportLab's default list.
        page.__NoDefault__ = [*page.__NoDefault__, 'StructParents', 'Tabs']
        page.StructParents = 0
        page.Tabs = PDFName('S')


class Sheet:
    def __init__(self, title):
        self.stream = BytesIO()
        self.pdf = Canvas(self.stream, pagesize=LETTER, invariant=True, lang='en-CA',
                          pdfVersion=(1, 7), initialFontName='Arial')
        self.pdf.setCreator('David on Cloud')
        self.pdf.setDateFormatter(lambda *_: 'D:' + EDITION)
        self.pdf.setTitle(title)
        self.pdf.setAuthor('Tope David Matthew')
        self.tags = ReadingOrder(self.pdf)
        self.y = H - 46

    def draw_text(self, text, size=11, font='Arial', x=M, color=INK):
        width = pdfmetrics.stringWidth(text.rstrip(), font, size)
        if x + width > W - M + 0.1:
            raise ValueError('Line exceeds right margin: ' + text)
        self.pdf.setFont(font, size)
        self.pdf.setFillColor(HexColor(color))
        self.pdf.drawString(x, self.y, text)
        return x + width

    def line(self, text, size=11, font='Arial', x=M, color=INK, url=None,
             role='P', parent=None, description=None):
        with self.tags.marked('Link' if url else role, parent) as node:
            right = self.draw_text(text, size, font, x, color)
            if url:
                rect = (x, self.y - 3, right, self.y + size)
                self.tags.link(node, url, rect, description or text)
        if url:
            with self.tags.marked('Artifact'):
                self.pdf.setStrokeColor(HexColor(color))
                self.pdf.setLineWidth(0.45)
                self.pdf.line(x, self.y - 1.6, right, self.y - 1.6)
        return right

    def centered(self, text, size=11, font='Arial', **kwargs):
        x = (W - pdfmetrics.stringWidth(text, font, size)) / 2
        self.line(text, size, font, x=x, **kwargs)

    def paragraph(self, text, leading=RESUME_LEADING, x=M, parent=None, size=11):
        with self.tags.marked('P', parent):
            width = W - M - x
            lines = simpleSplit(text, 'Arial', size, width)
            # Keep a compound role together when its slash lands on a new line.
            # Reflow the rest of the paragraph rather than exceeding the margin.
            for i in range(1, len(lines)):
                if lines[i].startswith('/ '):
                    prefix, separator, role = lines[i-1].rpartition(' · ')
                    if separator:
                        lines[i-1] = prefix + separator.rstrip()
                        lines[i:] = simpleSplit(' '.join([role, *lines[i:]]), 'Arial', size, width)
                        break
            if len(lines) > 1 and len(lines[-1].split()) == 1:
                parts = lines[-2].rsplit(' ', 2)
                candidate = ' '.join(parts[1:] + [lines[-1]])
                if len(parts) == 3 and pdfmetrics.stringWidth(candidate, 'Arial', size) <= width:
                    lines[-2], lines[-1] = parts[0], candidate
            for i, row in enumerate(lines):
                # Structure readers concatenate runs, even across line breaks.
                if i < len(lines) - 1:
                    row += ' '
                self.draw_text(row, size, x=x)
                self.y -= leading

    def bullets(self, points):
        group = self.tags.element('L')
        for text in points:
            item = self.tags.element('LI', group)
            self.line('•', role='Lbl', parent=item)
            self.paragraph(text, x=M + 13, parent=self.tags.element('LBody', item))

    def section(self, title, spacing=18):
        self.y -= 10
        self.pdf.bookmarkPage(title, fit='XYZ', top=self.y + 16)
        self.pdf.addOutlineEntry(title, title)
        self.line(title.upper(), 11, 'ArialBold', color=BLUE, role='H2')
        with self.tags.marked('Artifact'):
            self.pdf.setStrokeColor(HexColor('#93ACBB'))
            self.pdf.setLineWidth(0.6)
            self.pdf.line(M, self.y - 4, W - M, self.y - 4)
        self.y -= spacing

    def save(self, path):
        if self.y < 22:
            raise ValueError(f'{path} exceeds one page ({self.y} pt remaining)')
        self.tags.finish()
        self.pdf.save()
        (ROOT / path).write_bytes(self.stream.getvalue())
        print(f'{path} · final cursor {self.y:g} pt')


def resume_period(period):
    # The site abbreviates months on small screens. The public résumé spells
    # them out and keeps the same month/year values as the CMS.
    months = {name[:3]: name for name in month_name[1:]}

    def full_date(date):
        month, year = date.split()
        return f'{months[month[:3]]} {year}'

    return ' - '.join(full_date(date) for date in period.split(' - '))


def resume():
    hero, contact = data('hero'), data('contact')
    headline = 'Application Support Analyst'
    sheet = Sheet(hero['fullName'] + ' | ' + headline)
    sheet.pdf.setSubject('Résumé | ' + headline)
    sheet.centered(hero['fullName'].upper(), 14, 'ArialBold', role='H1')
    sheet.y -= 16
    sheet.centered(headline, 10, 'ArialBold', color=BLUE)
    sheet.y -= 16
    sheet.centered('Toronto, ON  |  Willing to relocate')
    sheet.y -= 15
    email = contact['emails'][0]['address']
    links = [(email, 'mailto:' + email), ('davidoncloud.com', SITE + '/')]
    links.extend((s['label'], s['url']) for s in contact['socialLinks'])
    gap = 19
    width = sum(pdfmetrics.stringWidth(label, 'Arial', 11) for label, _ in links)
    x = (W - width - gap * (len(links) - 1)) / 2
    contacts = sheet.tags.element('P')
    for label, url in links:
        description = (f'Email {hero["fullName"]} at {email}' if url.startswith('mailto:')
                       else f'{label} | {hero["fullName"]}')
        x = sheet.line(label, x=x, color=BLUE, url=url, parent=contacts,
                       description=description) + gap
    sheet.y -= 16
    sheet.section('Profile')
    sheet.paragraph('I resolve production issues, test fixes and document the steps. I led a team of three supporting academic systems at a university continuing education centre with 4,000+ cumulative users.')
    sheet.section('Technical skills')
    skills = [
        ('Support', 'Ticket queues, incident triage, troubleshooting, escalation, SLA tracking, user training'),
        ('Microsoft', 'Microsoft 365, Entra ID, Active Directory, SharePoint, Power Automate, Dynamics 365 CE'),
        ('Data', 'SQL (PostgreSQL, MySQL), Excel, Power BI, Python'),
        ('Tools', 'Windows, Linux, PowerShell, Git, GitHub, Sentry, PostHog'),
    ]
    column = M + 12 + max(pdfmetrics.stringWidth(label, 'ArialBold', 11) for label, _ in skills)
    for label, tools in skills:
        with sheet.tags.marked('P'):
            sheet.draw_text(label + ' ', font='ArialBold')
            sheet.draw_text(tools, x=column)
        sheet.y -= RESUME_LEADING
    sheet.section('Experience')
    bullets = {
        'Anchor Coaching': [
            'Built a ticketing system that turned support emails into tickets for agents to prioritise and assign.',
            'Traced double bookings to simultaneous requests and blocked overlapping sessions in PostgreSQL.',
            'Registered the app in Entra ID and configured delegated Microsoft Graph access for calendars and mail.',
            'Resolved sign-in and multi-factor authentication (MFA) issues and helped users restore calendar access.',
            'Reconciled payment fees against processor deductions and investigated differences before payout.',
            'Shipped 300+ pull requests across features, infrastructure, documentation and research.',
            'Wrote 127+ chapters of role-based documentation and automated checks for broken links.'],
        'Outlier': [
            'Reviewed scoring rules and flagged tests that rejected valid alternative solutions.',
            'Documented which checks could be automated and which decisions needed human review.'],
        'Pures College of Technology': [
            'Helped 250+ students resolve software, sign-in and connectivity issues in one-to-one sessions.',
            'Built Windows Server and client labs for Active Directory and networking exercises.'],
        'Federal University of Technology, Akure - Centre for Continuing Education': [
            'Designed and shipped Gradent, graphical grading software that replaced the SMARTY command-line program. Processing fell from three to five days to the same day, saving about 200 hours a year.',
            'Built a Power Automate flow to check exam score uploads in SharePoint and notify staff in Teams.',
            'Built and operated software for biometric student registration and exam verification.',
            'Validated 800+ student records per cycle with SQL and Excel and resolved errors with department staff.',
            'Automated data preparation in Python and delivered 250+ reports per academic or programme cycle.',
            'Supported Exchange and SharePoint users and worked with Dynamics 365 CRM for 3+ years.'],
        'Community Secondary School, Agulu-Awka': [
            'Taught computer science and guided students through practical exercises.']}
    for job in data('experience')['entries']:
        sheet.y -= 5.5
        right = sheet.line(job['title'], 11, 'ArialBold', role='H3')
        dates = resume_period(job['period'])
        x = W - M - pdfmetrics.stringWidth(dates, 'Arial', 11)
        if right > x - 6:
            raise ValueError('Date collision for ' + job['title'])
        sheet.line(dates, x=x)
        sheet.y -= RESUME_LEADING
        sheet.paragraph(job['company'] + ' - ' + job['location'])
        sheet.bullets(bullets[job['company']])
    # Award years stay on the website. Coursework is not a credential.
    sheet.section('Education')
    sheet.paragraph('Master of Technology in Computer Science | Federal University of Technology, Akure')
    sheet.paragraph('Bachelor of Technology in Computer Science | Federal University of Technology, Akure')
    sheet.paragraph('Cloud Computing (coursework) | Loyalist College')
    primary = hero['resumePath'].lstrip('/')
    sheet.save(primary)
    legacy = json.loads((ROOT / 'scripts/fact-lock.json').read_text())['resume']['legacyPath']
    (ROOT / legacy).write_bytes((ROOT / primary).read_bytes())


def case_notes(project):
    sheet = Sheet(project['title'] + ' | Tope David Matthew')
    sheet.pdf.setSubject('Academic systems case study')
    sheet.line('TOPE DAVID MATTHEW    /    ACADEMIC SYSTEMS', 10, 'ArialBold', color=BLUE, role='Artifact')
    sheet.y -= 36
    sheet.line(project['title'], 17, 'ArialBold', role='H1')
    sheet.y -= 25
    content = (ROOT / project['link']).read_text(encoding='utf-8')
    for block in content.split('\n## ')[1:]:
        label, text = block.strip().split('\n', 1)
        if label == 'Related material':
            continue
        sheet.section(label, spacing=23)
        for i, paragraph in enumerate(text.strip().split('\n\n')):
            if i:
                sheet.y -= 6
            # Keep a command at the end of a paragraph intact for copy/paste.
            prose, command, arguments = paragraph.partition(' python scripts/')
            sheet.paragraph(prose, leading=19, size=12)
            if command:
                sheet.line(command.lstrip() + arguments, font='ArialBold', color=BLUE, role='Code')
                sheet.y -= 19
        sheet.y -= 14
    sheet.line('Open this case online', color=BLUE, url=f"{SITE}/projects/{project['id']}.html",
               description='Open this case online | ' + project['title'])
    sheet.y -= 22
    sheet.line(project['sourceText'], color=BLUE, url=project['sourceUrl'])
    sheet.save(project['pdf'])


if __name__ == '__main__':
    resume()
    for item in data('projects')['projects']:
        if item.get('pdf', '').startswith('docs/case-studies/'):
            case_notes(item)
