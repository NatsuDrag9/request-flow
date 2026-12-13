import re
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
)
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748B"))
        self.drawString(36, 20, "Work Sample: AI in Practice • RequestFlow Project")
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(612 - 36, 20, page_str)
        self.restoreState()

def build_pdf(filename="AI_Work_Sample_RequestFlow.pdf"):
    # 8.5 x 11 inches (612 x 792 pt).
    # Margins: 36pt left/right, 30pt top, 30pt bottom.
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=30,
        bottomMargin=30
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=16,
        leading=20,
        textColor=colors.HexColor("#0F172A")
    )

    meta_link_style = ParagraphStyle(
        'MetaLink',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor("#1E293B")
    )

    h2_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=13.5,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=7,
        spaceAfter=3
    )

    body_style = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=11.8,
        textColor=colors.HexColor("#334155")
    )

    bullet_style = ParagraphStyle(
        'BulletCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.3,
        leading=11.4,
        textColor=colors.HexColor("#1E293B"),
        leftIndent=12,
        firstLineIndent=-12,
        spaceBefore=2.2,
        spaceAfter=2.2
    )

    table_header_style = ParagraphStyle(
        'THStyle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10.2,
        textColor=colors.HexColor("#FFFFFF")
    )

    table_cell_style = ParagraphStyle(
        'TDStyle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.8,
        leading=10,
        textColor=colors.HexColor("#1E293B")
    )

    story = []

    # Title (Notice: "Evidence ... Agent Delivery" subtitle removed)
    story.append(Paragraph("How I Use AI in Practice: Building RequestFlow", title_style))
    story.append(Spacer(1, 6))

    # Links Bar
    links_data = [
        [
            Paragraph("<b>Live Deployed App:</b> <font color='#2563EB'><u><a href='https://requestflow-v0o76jkwr0.cloudcrane.ai/'>https://requestflow-v0o76jkwr0.cloudcrane.ai/</a></u></font>", meta_link_style),
            Paragraph("<b>GitHub Repository:</b> <font color='#2563EB'><u><a href='https://github.com/NatsuDrag9/request-flow'>https://github.com/NatsuDrag9/request-flow</a></u></font>", meta_link_style)
        ]
    ]
    t_links = Table(links_data, colWidths=[270, 270])
    t_links.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F1F5F9")),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('TOPPADDING', (0,0), (-1,-1), 4.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4.5),
        ('LEFTPADDING', (0,0), (-1,-1), 7),
        ('RIGHTPADDING', (0,0), (-1,-1), 7),
    ]))
    story.append(t_links)
    story.append(Spacer(1, 6))

    # Plain English Overview
    intro_p = (
        "<b>Project Overview:</b> To build <b>RequestFlow</b>—an interactive web app that visually explains how website requests "
        "travel across 6 backend stages (from the browser to DNS, load balancers, API gateways, app servers, and databases)—I used "
        "the engineering methods from <b>Anthropic’s AI-Native SDLC Playbook</b>. Instead of using AI as just an auto-complete chatbot, "
        "I gave the AI clear written plans, automated tests, and strict quality rules so it worked like a reliable software teammate."
    )
    story.append(Paragraph(intro_p, body_style))
    story.append(Spacer(1, 5))
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#CBD5E1"), spaceBefore=1, spaceAfter=5))

    # Section 1: What Was Done (Rewritten in Simple English)
    story.append(Paragraph("What Was Done: 5 Key Practices", h2_style))

    bullets = [
        "<b>1. Plan the blueprint before writing code:</b> Instead of jumping straight into coding, I first wrote clear architecture docs (<code>SPEC.md</code> and <code>AGENTS.md</code>) with the AI. Setting clear rules and system boundaries upfront kept the AI focused and stopped it from making up fake functions or drifting off track.",
        "<b>2. Write automated tests first:</b> I had the AI write fast automated tests before building features. Because the backend logic was built without web page dependencies, all tests ran in less than 0.2 seconds with a 100% pass rate—catching mistakes immediately whenever something broke.",
        "<b>3. Set strict quality guardrails:</b> The hosting platform required the entire app to fit inside a single file under 1 MB with no external downloads. I gave the AI automated checks to ensure the file stayed tiny (only 90 KB) and every button was easy to tap on phones.",
        "<b>4. Build custom helper tools for the AI:</b> I wrote a custom, offline QR code generator script for the AI. After every new build, the AI automatically generated a scannable QR card, making it effortless to test the app on physical mobile phones right away.",
        "<b>5. Save progress without losing user data:</b> I had the AI build a smart local save system. When new features were introduced, existing user data was automatically upgraded rather than wiped out, verified by automated tests."
    ]

    for b in bullets:
        story.append(Paragraph(f"• {b}", bullet_style))

    story.append(Spacer(1, 5))
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#CBD5E1"), spaceBefore=1, spaceAfter=5))

    # Section 2: Before vs. After Table
    story.append(Paragraph("Before vs. After: Ordinary AI Prompts vs. AI-Native SDLC", h2_style))

    comparison_data = [
        [
            Paragraph("<b>Area</b>", table_header_style),
            Paragraph("<b>Ordinary AI Usage (Ad-Hoc Prompts)</b>", table_header_style),
            Paragraph("<b>Anthropic AI-Native SDLC (RequestFlow)</b>", table_header_style)
        ],
        [
            Paragraph("<b>Planning</b>", table_cell_style),
            Paragraph("Vague prompts lead to messy, disorganized code and lost context.", table_cell_style),
            Paragraph("<b>Blueprint-First:</b> Clear living specs keep the AI on track at every step.", table_cell_style)
        ],
        [
            Paragraph("<b>Testing</b>", table_cell_style),
            Paragraph("Manual checks in the browser; bugs easily slip through unnoticed.", table_cell_style),
            Paragraph("<b>Automated Tests:</b> Instant tests run in under 0.2s before any UI is shown.", table_cell_style)
        ],
        [
            Paragraph("<b>Packaging</b>", table_cell_style),
            Paragraph("Heavy extra libraries and external scripts that fail in production.", table_cell_style),
            Paragraph("<b>Strict Guardrails:</b> Lean 90 KB single file with a 100/100 quality score.", table_cell_style)
        ],
        [
            Paragraph("<b>User Data</b>", table_cell_style),
            Paragraph("App updates accidentally wipe or corrupt saved user data.", table_cell_style),
            Paragraph("<b>Safe Upgrades:</b> Smart migration logic preserves saved experiments.", table_cell_style)
        ]
    ]

    t_comp = Table(comparison_data, colWidths=[65, 237, 238])
    t_comp.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#1E293B")),
        ('BACKGROUND', (0,1), (-1,1), colors.HexColor("#F8FAFC")),
        ('BACKGROUND', (0,2), (-1,2), colors.HexColor("#FFFFFF")),
        ('BACKGROUND', (0,3), (-1,3), colors.HexColor("#F8FAFC")),
        ('BACKGROUND', (0,4), (-1,4), colors.HexColor("#FFFFFF")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('LEFTPADDING', (0,0), (-1,-1), 5),
        ('RIGHTPADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(t_comp)
    story.append(Spacer(1, 5))
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#CBD5E1"), spaceBefore=1, spaceAfter=5))

    # Section 3: Measurable Results
    story.append(Paragraph("Key Results Achieved", h2_style))

    metrics_bullets = [
        "<b>Fast Delivery:</b> Built and shipped a complete interactive learning lab in hours instead of weeks.",
        "<b>100% Passing Automated Tests:</b> In-memory unit and integration tests run deterministically in under 0.2 seconds.",
        "<b>Tiny Download Size:</b> The entire production app is only <b>90 KB</b>—using less than 10% of the 1 MB budget.",
        "<b>100/100 Quality Score:</b> Passed all mobile checks on phone screens with zero errors and zero warnings."
    ]

    for mb in metrics_bullets:
        story.append(Paragraph(f"✔ {mb}", bullet_style))

    doc.build(story, canvasmaker=NumberedCanvas)

    with open(filename, 'rb') as f:
        content = f.read()
    page_count = len(re.findall(rb'/Type\s*/Page\b', content))
    print(f"Generated {filename} with {page_count} page(s).")
    return page_count

if __name__ == "__main__":
    pages = build_pdf()
