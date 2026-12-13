import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, 
    KeepTogether, HRFlowable, Image, PageBreak
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT, TA_JUSTIFY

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
        
        # Running Header (pages > 1)
        if self._pageNumber > 1:
            self.setFont("Helvetica-Bold", 7.5)
            self.setFillColor(colors.HexColor("#0F172A"))
            self.drawString(45, 755, "AI-NATIVE SYSTEMS ENGINEERING CASE STUDY")
            self.setFont("Helvetica", 7.5)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(245, 755, "|  RequestFlow SDLC & Continuous Verification")
            self.drawRightString(612 - 45, 755, "Rohit Imandi (NatsuDrag9)")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.6)
            self.line(45, 747, 612 - 45, 747)

        # Running Footer (all pages)
        self.setFont("Helvetica", 7.5)
        self.setFillColor(colors.HexColor("#64748B"))
        self.drawString(45, 26, "Prepared for Nomni Engineering Team  •  Real-World AI Workflow & Project Evidence")
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(612 - 45, 26, page_str)
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.6)
        self.line(45, 36, 612 - 45, 36)
        
        self.restoreState()

def build_pdf(filename="RequestFlow_AI_Native_Engineering_Approach.pdf"):
    # Margins: 45 pt (~0.625 inch) for maximum clean layout area
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=45,
        rightMargin=45,
        topMargin=46,
        bottomMargin=46
    )

    styles = getSampleStyleSheet()

    # Brand Colors
    c_primary = colors.HexColor("#0F172A")    # Deep Slate
    c_secondary = colors.HexColor("#0284C7")  # Tech Blue
    c_text = colors.HexColor("#334155")       # Body Text
    c_muted = colors.HexColor("#64748B")      # Muted Label
    c_bg_light = colors.HexColor("#F8FAFC")   # Light Gray
    c_border = colors.HexColor("#E2E8F0")     # Light Border
    c_code_txt = colors.HexColor("#0369A1")   # Code Color
    c_tag_bg = colors.HexColor("#E0F2FE")     # Light Cyan
    c_tag_txt = colors.HexColor("#0369A1")    # Cyan Text

    # Custom Typography Styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=c_primary,
        spaceAfter=2
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=c_secondary,
        spaceAfter=10
    )

    h1_style = ParagraphStyle(
        'CustomH1',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=15,
        textColor=c_primary,
        spaceBefore=8,
        spaceAfter=4,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'CustomBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=c_text,
        spaceAfter=4
    )

    body_bold = ParagraphStyle(
        'CustomBodyBold',
        parent=body_style,
        fontName='Helvetica-Bold',
        textColor=c_primary
    )

    meta_label = ParagraphStyle(
        'MetaLabel',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9,
        textColor=c_muted
    )

    meta_val = ParagraphStyle(
        'MetaVal',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        textColor=c_primary
    )

    callout_text = ParagraphStyle(
        'CalloutText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11.5,
        textColor=c_primary
    )

    table_header = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9.5,
        textColor=colors.white
    )

    table_cell = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        leading=9.5,
        textColor=c_text
    )

    table_cell_bold = ParagraphStyle(
        'TableCellBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9.5,
        textColor=c_primary
    )

    story = []

    # ==========================================
    # PAGE 1: TITLE, PROJECT SPOTLIGHT, ARCHITECTURE
    # ==========================================
    story.append(Paragraph("AI-Native Systems Engineering Case Study", title_style))
    story.append(Paragraph("<b>Building RequestFlow:</b> Spec-Driven Architecture, Custom MCP Tooling & Continuous Verification", subtitle_style))

    # Top Metadata Table
    meta_data = [
        [
            Paragraph("ENGINEER / CANDIDATE", meta_label),
            Paragraph("PROJECT & REPOSITORY", meta_label),
            Paragraph("LIVE DEPLOYMENT", meta_label),
            Paragraph("SUBMISSION TARGET", meta_label)
        ],
        [
            Paragraph("<b>Rohit Imandi</b><br/>GitHub: @NatsuDrag9<br/>rohitimandi9@zoho.com", meta_val),
            Paragraph("<b>RequestFlow</b><br/>github.com/NatsuDrag9/request-flow<br/>TypeScript / Node / Vitest", meta_val),
            Paragraph("<b>CloudCrane Live PWA</b><br/>requestflow-v0o76jkwr0.cloudcrane.ai<br/>Standalone PWA (&lt;1 MB)", meta_val),
            Paragraph("<b>Nomni Application</b><br/>Hospitality Tech Platform<br/>Real-World AI Evidence", meta_val)
        ]
    ]
    meta_table = Table(meta_data, colWidths=[125, 135, 142, 120])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), c_bg_light),
        ('BOX', (0, 0), (-1, -1), 0.5, c_border),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, c_border),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 8))

    # Section 1: Executive Philosophy
    story.append(Paragraph("1. Executive Summary & Engineering Philosophy", h1_style))
    story.append(HRFlowable(width="100%", thickness=1, color=c_secondary, spaceBefore=1, spaceAfter=5))
    story.append(Paragraph(
        "Many developers treat Large Language Models as unstructured conversational code generators, resulting in context drift, untested regressions, bloated monolithic files, and architectural erosion. In contrast, my approach treats AI as an <b>autonomous systems engineer bound by strict contracts</b>. By combining <b>living specifications</b>, <b>feature-level typing</b>, <b>automated Test-Driven Development (TDD)</b>, and <b>Model Context Protocol (MCP)</b> tooling, the AI operates within a closed feedback loop: it cannot modify code without satisfying strict unit test gates, bundle budgets, and mobile touch constraints.",
        body_style
    ))

    # Section 2: RequestFlow Architecture & QR
    story.append(Spacer(1, 4))
    story.append(Paragraph("2. Project Showcase: RequestFlow Distributed Systems Simulator", h1_style))
    story.append(HRFlowable(width="100%", thickness=1, color=c_secondary, spaceBefore=1, spaceAfter=5))

    qr_path = "dist/qr.png"
    has_qr = os.path.exists(qr_path)
    
    rf_left = [
        Paragraph("<b>RequestFlow</b> is an interactive, mobile-first learning laboratory that deterministically models and visualizes how client requests navigate modern cloud infrastructure layers under both happy paths and distributed failure modes.", body_style),
        Paragraph("<b>The 6-Node Architecture Model:</b>", body_bold),
        Paragraph("<b>• Client / Browser:</b> Dispatches HTTP methods, telemetry headers, and Bearer JWT tokens.<br/>"
                  "<b>• DNS & TLS 1.3:</b> Domain resolution, cipher negotiation, and cryptographic session setup.<br/>"
                  "<b>• Load Balancer:</b> L4/L7 traffic routing, round-robin server selection, and <code>X-Forwarded-For</code>.<br/>"
                  "<b>• API Gateway:</b> Token-Bucket rate limiting (HTTP 429) & Idempotency key replay caching.<br/>"
                  "<b>• Backend Controller:</b> Express/Spring middleware, JWT auth (401), and RBAC role checks (403).<br/>"
                  "<b>• PostgreSQL Database:</b> Deterministic ACID transactions, CAS optimistic locks (409), and pool timeouts (504).", body_style)
    ]

    if has_qr:
        qr_img = Image(qr_path, width=88, height=88)
        qr_caption = Paragraph("<font size=7 color='#64748B'><b>SCAN WITH PHONE</b><br/>Instant Mobile PWA<br/>requestflow-v0o76jkwr0</font>", ParagraphStyle('QRCap', parent=styles['Normal'], alignment=TA_CENTER))
        qr_box = [qr_img, Spacer(1, 2), qr_caption]
        
        proj_table = Table([[rf_left, qr_box]], colWidths=[412, 110])
        proj_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('BACKGROUND', (1, 0), (1, 0), c_bg_light),
            ('BOX', (1, 0), (1, 0), 0.5, c_border),
            ('TOPPADDING', (0, 0), (-1, -1), 3),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
            ('LEFTPADDING', (1, 0), (1, 0), 6),
            ('RIGHTPADDING', (1, 0), (1, 0), 6),
            ('ALIGN', (1, 0), (1, 0), 'CENTER'),
        ]))
        story.append(proj_table)
    else:
        for p in rf_left:
            story.append(p)

    story.append(Spacer(1, 6))

    # Section 3: The 5 Pillars
    story.append(Paragraph("3. The 5 Pillars of My AI-Native Engineering SDLC", h1_style))
    story.append(HRFlowable(width="100%", thickness=1, color=c_secondary, spaceBefore=1, spaceAfter=5))

    pillars_data = [
        ("Pillar 1: Specification-First Architecture",
         "Living markdown specifications (<code>docs/SPEC.md</code>, <code>ARCHITECTURE.md</code>, <code>intent.md</code>) serve as the absolute single source of truth. The AI is strictly required to update specs synchronously before altering implementation code."),
        ("Pillar 2: Headless Test-Driven Development (TDD)",
         "Automated Vitest test suites execute in &lt;200ms with zero browser overhead. Simulation logic in <code>src/core/</code> has <b>zero DOM dependencies</b> (mocking <code>window</code>, <code>document</code>, and <code>localStorage</code>) to enable headless verification."),
        ("Pillar 3: Agent Rulebook & Feature Isolation (`AGENTS.md`)",
         "Feature encapsulation via isolated <code>src/features/*/types.ts</code> to prevent global type pollution. Strict guardrails prohibit hazardous idioms (e.g. <code>window.open</code>, unstyled dialogs <code>alert()</code>) and enforce touch targets &ge; 44x44px and safe-area insets."),
        ("Pillar 4: Model Context Protocol (MCP) Tool Integration",
         "Direct API integration with platform tooling: <code>check_publish</code> (pre-flight checks), <code>publish_app</code> (cloud deployment), <code>look_at_app</code> (mobile viewport evaluation), and <code>rollback_app</code> (instant zero-downtime regression reversion)."),
        ("Pillar 5: Custom Agent Skills & Closed-Loop Tooling",
         "Created an automated agent skill (<code>.agents/skills/cloudcrane-qr</code>). Upon release, the agent automatically triggers Python scripts to generate high-resolution QR codes and mobile install cards for real physical phone testing.")
    ]

    for title, desc in pillars_data:
        story.append(Paragraph(f"<b>• {title}:</b> {desc}", body_style))

    # ==========================================
    # PAGE 2: LIFECYCLE, CONTROLLED ROLLBACK, WORKFLOW COMPARISON
    # ==========================================
    story.append(PageBreak())

    story.append(Paragraph("4. Iterative 3-Version Lifecycle & Controlled Rollback", h1_style))
    story.append(HRFlowable(width="100%", thickness=1, color=c_secondary, spaceBefore=1, spaceAfter=5))
    story.append(Paragraph(
        "To prove operational rigor, I guided the AI through a multi-stage release lifecycle including an intentional UI regression test and backward-compatible data evolution:",
        body_style
    ))

    lifecycle_data = [
        [
            Paragraph("VERSION / MILESTONE", table_header),
            Paragraph("FEATURE DELIVERABLES & ARCHITECTURE", table_header),
            Paragraph("AI VERIFICATION & QUALITY GATE", table_header)
        ],
        [
            Paragraph("<b>v1.0: MVP Foundation</b>", table_cell_bold),
            Paragraph("6-node pipeline topology, 3 core scenarios (Happy Path, Expired Token, Rate Limit), SVG isometric network visualizer, and in-memory simulation engine.", table_cell),
            Paragraph("Automated Vitest suite passed 100%. <code>check_publish</code> verified zero errors, CSP compliance, and single-file bundle size &lt;50 KB.", table_cell)
        ],
        [
            Paragraph("<b>v2.0: Deliberate Regression</b>", table_cell_bold),
            Paragraph("Controlled experiment: injected tightly packed, unpadded button clusters into mobile viewports to simulate UI crowding on small devices.", table_cell),
            Paragraph("Headless visual inspection via <code>look_at_app</code> (390x844 viewport) immediately caught touch target violations (&lt;44px) and overlapping layout.", table_cell)
        ],
        [
            Paragraph("<b>Automated Rollback</b>", table_cell_bold),
            Paragraph("Executed <code>rollback_app</code> via MCP toolchain to instantly revert production to stable v1 without service interruption or state loss.", table_cell),
            Paragraph("Demonstrated safe failure-recovery discipline before proceeding with major architecture upgrades.", table_cell)
        ],
        [
            Paragraph("<b>v3.0: Production Polish & Zero-Loss Persistence</b>", table_cell_bold),
            Paragraph("Expanded 8-scenario catalog, interactive Lab Controls (RBAC role toggling, Token Bucket rate limiters, DB query lag), and custom scenario configuration saving.", table_cell),
            Paragraph("<b>Zero-Loss Linear Migration:</b> Upgraded storage contract (v1 &rarr; v2 &rarr; v3) seamlessly preserving historical run analytics and node inspection history.", table_cell)
        ]
    ]

    lifecycle_table = Table(lifecycle_data, colWidths=[105, 235, 182])
    lifecycle_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), c_primary),
        ('BOX', (0, 0), (-1, -1), 0.5, c_border),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, c_border),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, c_bg_light])
    ]))
    story.append(lifecycle_table)
    story.append(Spacer(1, 10))

    # Section 5: Traditional vs AI-Native Comparison
    story.append(Paragraph("5. Workflow Comparison: Traditional vs. AI-Native SDLC", h1_style))
    story.append(HRFlowable(width="100%", thickness=1, color=c_secondary, spaceBefore=1, spaceAfter=5))

    comparison_data = [
        [
            Paragraph("DIMENSION", table_header),
            Paragraph("TRADITIONAL HUMAN-ONLY WORKFLOW", table_header),
            Paragraph("AI-NATIVE AGENTIC SDLC (MY APPROACH)", table_header)
        ],
        [
            Paragraph("<b>Architecture & Scaffolding</b>", table_cell_bold),
            Paragraph("Manual boilerplate creation, repetitive typing, and high risk of spec-to-code drift over time.", table_cell),
            Paragraph("<b>Spec-First Execution:</b> AI implements strictly typed slices from living markdown specifications, ensuring 100% architectural fidelity.", table_cell)
        ],
        [
            Paragraph("<b>Testing & TDD</b>", table_cell_bold),
            Paragraph("Tests often written late or skipped due to timeline constraints; mocks tightly coupled to browser APIs.", table_cell),
            Paragraph("<b>Automated TDD Gates:</b> Headless Vitest suites written alongside logic; core engine completely decoupled from DOM for instant execution.", table_cell)
        ],
        [
            Paragraph("<b>Mobile Quality Auditing</b>", table_cell_bold),
            Paragraph("Manual inspection in devtools; easy to miss notch insets, touch target sizing, and viewport unit bugs.", table_cell),
            Paragraph("<b>Constraint Automation:</b> Automated viewport audits via MCP and strict behavioral rules enforcing safe-area insets and 44px touch targets.", table_cell)
        ],
        [
            Paragraph("<b>Physical Device Testing</b>", table_cell_bold),
            Paragraph("Manually messaging preview URLs, opening mobile browsers, and diagnosing issues blindly.", table_cell),
            Paragraph("<b>Custom Skill Loop:</b> Custom agent skill automatically renders scannable QR codes for immediate mobile camera scanning and testing.", table_cell)
        ],
        [
            Paragraph("<b>Cycle Time & Velocity</b>", table_cell_bold),
            Paragraph("2 to 3 weeks for end-to-end design, implementation, test coverage, and deployment.", table_cell),
            Paragraph("<b>Under 48 hours:</b> Shipped 3 release iterations, 8 distributed scenarios, and zero regressions with complete test coverage.", table_cell)
        ]
    ]

    comp_table = Table(comparison_data, colWidths=[105, 195, 222])
    comp_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), c_secondary),
        ('BOX', (0, 0), (-1, -1), 0.5, c_border),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, c_border),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, c_bg_light])
    ]))
    story.append(comp_table)

    # ==========================================
    # PAGE 3: METRICS, RELEVANCE TO NOMNI, CONCLUSION
    # ==========================================
    story.append(PageBreak())

    story.append(Paragraph("6. Quantitative Results & Production Telemetry", h1_style))
    story.append(HRFlowable(width="100%", thickness=1, color=c_secondary, spaceBefore=1, spaceAfter=5))

    metrics_data = [
        [
            Paragraph("ENGINEERING METRIC", table_header),
            Paragraph("TARGET BENCHMARK", table_header),
            Paragraph("ACHIEVED RESULT", table_header),
            Paragraph("VERIFICATION TOOL / METHOD", table_header)
        ],
        [
            Paragraph("<b>Automated Test Suite</b>", table_cell_bold),
            Paragraph("100% Pass Rate", table_cell),
            Paragraph("<font color='#059669'><b>100% Pass (18/18 Unit & Integration)</b></font>", table_cell),
            Paragraph("Headless Vitest in &lt;200ms", table_cell)
        ],
        [
            Paragraph("<b>Bundle Size Constraint</b>", table_cell_bold),
            Paragraph("&lt; 1,024 KB (1 MB)", table_cell),
            Paragraph("<font color='#059669'><b>68 KB (Inline, Zero External CDNs)</b></font>", table_cell),
            Paragraph("Custom Node.js compiler (bundle.js)", table_cell)
        ],
        [
            Paragraph("<b>Client Storage Migration</b>", table_cell_bold),
            Paragraph("Zero Data Loss across v1 &rarr; v3", table_cell),
            Paragraph("<font color='#059669'><b>100% Data Preservation</b></font>", table_cell),
            Paragraph("Automated schema persistence test suite", table_cell)
        ],
        [
            Paragraph("<b>Touch Target & A11y</b>", table_cell_bold),
            Paragraph("&ge; 44x44px, Contrast &ge; 4.5:1", table_cell),
            Paragraph("<font color='#059669'><b>Compliant across all mobile targets</b></font>", table_cell),
            Paragraph("Headless viewport inspection (390x844)", table_cell)
        ],
        [
            Paragraph("<b>End-to-End Cycle Time</b>", table_cell_bold),
            Paragraph("14 Days (Standard Sprint)", table_cell),
            Paragraph("<font color='#059669'><b>&lt; 48 Hours (&gt;70% reduction)</b></font>", table_cell),
            Paragraph("Git milestone logs on 'main' branch", table_cell)
        ]
    ]

    metrics_table = Table(metrics_data, colWidths=[120, 110, 150, 142])
    metrics_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), c_primary),
        ('BOX', (0, 0), (-1, -1), 0.5, c_border),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, c_border),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, c_bg_light])
    ]))
    story.append(metrics_table)
    story.append(Spacer(1, 10))

    # Section 7: Relevance to Nomni's Mission
    story.append(Paragraph("7. Direct Relevance to Nomni's Mission", h1_style))
    story.append(HRFlowable(width="100%", thickness=1, color=c_secondary, spaceBefore=1, spaceAfter=5))
    story.append(Paragraph(
        "Nomni is building an <b>AI-native hospitality technology platform</b> operating in high-tempo, frontline operational environments. Hospitality workflows demand software that is <b>extremely fast, fault-tolerant, mobile-optimized, and resilient against regressions</b>. The practices demonstrated in this project directly align with Nomni's technical ethos:",
        body_style
    ))
    story.append(Paragraph(
        "<b>• Frontline Mobile Ergonomics:</b> Enforcing strict touch targets (&ge;44px), thumb-accessible action docks, safe-area insets, and zero browser dialog interruptions reflects the standard needed for handheld staff devices and customer-facing interfaces.<br/>"
        "<b>• Autonomous Agent Reliability:</b> By constraining LLMs with living specifications and pre-flight quality gates, AI can be trusted to build and maintain production systems without degrading code quality or introducing silent regressions.<br/>"
        "<b>• Resilient Data Evolution:</b> Frontend state persistence with backward-compatible migration handlers ensures user workflows and offline-cached data persist across version updates without operational disruption.<br/>"
        "<b>• Full-Stack Distributed Understanding:</b> Simulating real-world distributed challenges—such as token bucket rate limits, RBAC permissions, and database lock contention—mirrors the exact backend challenges encountered when scaling multi-tenant hospitality systems.",
        body_style
    ))
    story.append(Spacer(1, 8))

    # Key Takeaway Box
    callout_data = [[
        Paragraph("<b>Key Takeaway for Engineering Leadership:</b><br/>"
                  "AI achieves maximum leverage when embedded into a disciplined, automated software engineering pipeline. When combined with headless test harnesses, platform APIs (MCP), and explicit architectural rules, AI enables dramatic velocity gains while strictly raising the quality bar. I look forward to bringing this disciplined, AI-native engineering capability to the team at Nomni.",
                  callout_text)
    ]]
    callout_table = Table(callout_data, colWidths=[522])
    callout_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), c_bg_light),
        ('BOX', (0, 0), (-1, -1), 1, c_secondary),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(callout_table)

    # Build Document
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"PDF successfully built: {filename} (Size: {os.path.getsize(filename)} bytes)")

if __name__ == "__main__":
    out_pdf = sys.argv[1] if len(sys.argv) > 1 else "RequestFlow_AI_Native_Engineering_Approach.pdf"
    build_pdf(out_pdf)
