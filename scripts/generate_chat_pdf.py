import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, 
    KeepTogether, HRFlowable, PageBreak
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
            self.setFont("Helvetica-Bold", 8)
            self.setFillColor(colors.HexColor("#0F172A"))
            self.drawString(50, 750, "REQUESTFLOW — AI COLLABORATION & DECISION LOG")
            self.setFont("Helvetica", 8)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(320, 750, "| Key Phases & Decision Making")
            
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.5)
            self.line(50, 742, 562, 742)
        
        # Running Footer (all pages)
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.5)
        self.line(50, 48, 562, 48)
        
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748B"))
        self.drawString(50, 35, "RequestFlow Project • CloudCrane Assignment")
        
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(562, 35, page_str)
        self.restoreState()


def build_pdf():
    os.makedirs("docs", exist_ok=True)
    pdf_filename = "docs/RequestFlow_Project_Decision_Log.pdf"
    
    doc = SimpleDocTemplate(
        pdf_filename,
        pagesize=letter,
        leftMargin=50,
        rightMargin=50,
        topMargin=54,
        bottomMargin=54
    )
    
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=4
    )
    
    subtitle_style = ParagraphStyle(
        'DocSub',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=15,
        textColor=colors.HexColor("#475569"),
        spaceAfter=14
    )
    
    phase_header_style = ParagraphStyle(
        'PhaseHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#1E3A8A"),
        spaceBefore=12,
        spaceAfter=6
    )
    
    human_label_style = ParagraphStyle(
        'HumanLabel',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        textColor=colors.HexColor("#B45309")
    )
    
    human_text_style = ParagraphStyle(
        'HumanText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#1E293B")
    )
    
    gemini_label_style = ParagraphStyle(
        'GeminiLabel',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        textColor=colors.HexColor("#047857")
    )
    
    gemini_text_style = ParagraphStyle(
        'GeminiText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=14,
        textColor=colors.HexColor("#1F2937")
    )
    
    meta_style = ParagraphStyle(
        'MetaText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#64748B")
    )

    story = []
    
    # Header block
    story.append(Paragraph("RequestFlow — AI Collaboration & Decision Log", title_style))
    story.append(Paragraph("A Step-by-Step Record of Engineering Decisions Across 40+ Iterations", subtitle_style))
    
    meta_html = (
        "<b>Project:</b> RequestFlow (CloudCrane AI-Native Systems Engineering)<br/>"
        "<b>CloudCrane Blueprint:</b> https://cloudcrane.ai/blueprints/requestflow-v0o76jkwr0 &bull; <b>Quality Score:</b> 99/100<br/>"
        "<b>Format:</b> Human Prompt &rarr; Gemini Response (Simple English Decision Walkthrough)"
    )
    meta_table = Table(
        [[Paragraph(meta_html, meta_style)]],
        colWidths=[512]
    )
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F1F5F9")),
        ('BOX', (0,0), (-1,-1), 0.75, colors.HexColor("#CBD5E1")),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 14))

    # Dialogue phases data
    dialogue_phases = [
        {
            "phase": "Phase 1: Project Conception & Architectural Strategy",
            "human": "What is RequestFlow and why build it on CloudCrane? What core design constraints should we follow?",
            "gemini": (
                "<b>RequestFlow</b> is an interactive educational laboratory built to show what actually happens "
                "behind the scenes when a user taps a button or completes a checkout on the web. "
                "Web architecture and distributed systems can feel abstract in textbooks. We decided to make it visible and hands-on.<br/><br/>"
                "<b>Key Decisions:</b><br/>"
                "&bull; <b>6-Node Topology:</b> Break the request lifecycle into 6 clear stations: Client (Phone/Browser), "
                "DNS & TLS (Find & Encrypt), Load Balancer (Traffic Cop), API Gateway (Front Door), Backend Server (The Brain), and Database (The Vault).<br/>"
                "&bull; <b>Zero-Framework Single-File Bundle:</b> To comply with CloudCrane's strict mobile sandbox, we decided against heavy frameworks "
                "(React/Angular/Vue). We used modern Vanilla TypeScript and compiled all HTML, CSS, JavaScript, and SVG graphics into a single self-contained "
                "file of just 108 KB (well below CloudCrane's 1 MB ceiling).<br/>"
                "&bull; <b>Completely Offline-First:</b> No external cloud servers or CDNs are required. The entire simulation runs directly inside the client's web browser."
            )
        },
        {
            "phase": "Phase 2: Decoupled Simulation Engine & Test-Driven Development (TDD)",
            "human": "How do we simulate real backend behavior like TLS handshakes, rate limits, and database transactions without a real server?",
            "gemini": (
                "We designed a deterministic, headless state machine engine (<code>engine.ts</code> and <code>scenarios.ts</code>).<br/><br/>"
                "<b>Key Decisions:</b><br/>"
                "&bull; <b>Zero DOM Dependencies:</b> The simulation engine does not depend on <code>window</code> or <code>document</code>. "
                "This decoupled architecture allows us to run automated unit tests at lightning speed in Vitest without needing a browser.<br/>"
                "&bull; <b>Strict TDD Pipeline:</b> We authored 56 automated unit and integration tests covering token bucket mathematics, "
                "JWT expiration validation, RBAC role restrictions, PostgreSQL connection pool timeouts, and optimistic lock CAS version checks.<br/>"
                "&bull; <b>100% Deterministic:</b> Every hop advances predictable state, ensuring students and developers always observe consistent, "
                "repeatable behavior when inspecting packets."
            )
        },
        {
            "phase": "Phase 3: Visual Ergonomics, Retro Design System & Mobile Touch",
            "human": "How do we make complex networking feel intuitive and comfortable on mobile screens?",
            "gemini": (
                "We engineered a custom retro-tech design system that matches CloudCrane's vintage computing workstation aesthetic.<br/><br/>"
                "<b>Key Decisions:</b><br/>"
                "&bull; <b>Dual Visualization Modes:</b> Created both an interactive <b>2.5D Isometric Network Map</b> (with glowing wires and animated "
                "packet halos) and a linear vertical <b>Subway Sequence Track</b> for step-by-step station progression.<br/>"
                "&bull; <b>Dual Hardware Themes:</b> Built <code>CRT_DARK</code> (phosphor green/amber vintage monitor with glowing highlights) and "
                "<code>PAPER_LIGHT</code> (clean blueprint drafting paper with crisp engineering linework).<br/>"
                "&bull; <b>Mobile Touch Standards:</b> Switched from <code>100vh</code> to dynamic <code>100dvh</code> to prevent UI clipping beneath "
                "mobile browser address bars, respected safe-area notches via <code>env(safe-area-inset-*)</code>, and ensured all touch hitboxes are at least 44&times;44 px."
            )
        },
        {
            "phase": "Phase 4: Wire Protocol Inspector & The 8 Scenarios",
            "human": "What failure modes and distributed systems scenarios should users be able to explore? How do they see the raw data?",
            "gemini": (
                "We created the <b>Wire Inspector</b> bottom sheet and configured 8 distinct architectural scenarios spanning auth, perimeter security, and database storage.<br/><br/>"
                "<b>The 8 Scenarios:</b><br/>"
                "1. <b>Happy Path (201 Created):</b> Normal checkout completing through all 6 stations with PostgreSQL ACID commit.<br/>"
                "2. <b>Expired Bearer Token (401 Unauthorized):</b> Backend catches stale JWT token and rejects it, protecting the database.<br/>"
                "3. <b>RBAC Viewer Restriction (403 Forbidden):</b> User is authenticated, but Viewer role is blocked from modifying data.<br/>"
                "4. <b>Token Bucket Rate Limiter (429 Too Many Requests):</b> Gateway throttles rapid clicking to protect downstream services.<br/>"
                "5. <b>DB Connection Pool Timeout (504 Gateway Timeout):</b> Database connections are exhausted, triggering gateway cutoff.<br/>"
                "6. <b>Slow Query Latency (200 OK Degraded):</b> Unindexed table scan finishes but includes latency telemetry warnings.<br/>"
                "7. <b>Idempotency Cache Replay (200 OK Cached):</b> Gateway recognizes duplicate request UUID and returns cached answer.<br/>"
                "8. <b>Optimistic Concurrency Conflict (409 Conflict):</b> Two shoppers race for the last item; database stops the second person.<br/><br/>"
                "The <b>Wire Inspector</b> gives two tabs: <i>Overview</i> (human summary) and <i>Wire Telemetry</i> (exact HTTP headers, JSON payloads, and SQL statements)."
            )
        },
        {
            "phase": "Phase 5: Live LAB Interception Drawer & Schema Migrations",
            "human": "Can users change simulation variables in real time to see what breaks? How do we save their custom settings safely?",
            "gemini": (
                "We built the <b>⚙ LAB</b> drawer and a multi-version, zero-data-loss storage engine.<br/><br/>"
                "<b>Key Decisions:</b><br/>"
                "&bull; <b>Live Interception:</b> Users can toggle the Rate Limiter (ON/OFF), switch User Roles (Viewer/Member/Admin), "
                "inject 1.5s Database Lag, or toggle Concurrency modes (Idempotent UUID vs CAS Lock).<br/>"
                "&bull; <b>Pulsing Amber Notification Beacon:</b> Whenever a Lab parameter is modified, a glowing amber beacon dot appears on "
                "<code>[ ℹ SCENARIO INFO ]</code>, and the guidance modal dynamically surfaces an <i>Active Lab Override</i> banner.<br/>"
                "&bull; <b>Fixing the v37 Scope Crash:</b> When adding the Lab, an error occurred (<code>currentLabParams is not defined</code>). "
                "We resolved this by creating a central state resolver (<code>resolveEffectiveScenario()</code>) that cleanly combines custom lab tweaks with base scenarios.<br/>"
                "&bull; <b>Non-Destructive Storage Migrations:</b> Handled automatic versioned migrations (<code>v1 &rarr; v2 &rarr; v3</code>) in <code>localStorage</code>, "
                "ensuring users never lose saved runs or preferences across app updates."
            )
        },
        {
            "phase": "Phase 6: Continuous Verification, Verification Fixes & CloudCrane Deployment",
            "human": "How do we verify everything before deployment and ensure zero bugs on CloudCrane?",
            "gemini": (
                "We established a strict 4-stage release verification pipeline before publishing:<br/><br/>"
                "1. <b>Build Locally:</b> Ran <code>npm test</code> (100% pass rate across 56 tests) and compiled single-file bundle (108 KB).<br/>"
                "2. <b>Built-in Browser Review:</b> Served on <code>http://localhost:4173/</code> and validated all touch gestures, modals, and drawers.<br/>"
                "3. <b>Pre-Flight Audit:</b> Checked with CloudCrane's <code>check_publish</code> tool to guarantee zero warnings and zero security blockers.<br/>"
                "4. <b>Deploy & Visual Proof:</b> Published to CloudCrane, confirmed 390&times;844 mobile layout with <code>look_at_app</code>, and achieved a "
                "<b>CloudCrane Quality Score of 99/100</b>. The app is publicly published on CloudCrane Explore."
            )
        },
        {
            "phase": "Phase 7: Developer Feedback & Platform Companion (CloudPort)",
            "human": "How do we turn the friction we experienced into constructive feedback for CloudCrane?",
            "gemini": (
                "Rather than writing complaints, we decided to build <b>CloudPort</b> (<code>https://cloudcrane.ai/blueprints/cloudport-i97eu9g24b</code>) "
                "directly on CloudCrane to solve the exact tooling gaps we experienced:<br/><br/>"
                "&bull; <b>Pre-Flight Codebase Auditor:</b> Scans code manifests against CloudCrane rules (no CDNs, single bundle &lt; 1 MB, no <code>window.open</code>).<br/>"
                "&bull; <b>27-Tool MCP Catalog:</b> Organized CloudCrane's MCP tools into a searchable directory with real-time ping latency checks.<br/>"
                "&bull; <b>Mini MCP Postman:</b> Allows running live JSON-RPC calls on mobile with cURL exports and privacy-first token memory.<br/><br/>"
                "<b>Summary Feedback:</b> CloudCrane's automated quality audits and instant mobile previews are fantastic. Adding a native pre-flight audit "
                "and a clearer visual toggle between private preview and public live versions would make the developer experience even stronger."
            )
        }
    ]

    for item in dialogue_phases:
        flowables = []
        flowables.append(Paragraph(item["phase"], phase_header_style))
        flowables.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#CBD5E1"), spaceBefore=2, spaceAfter=8))
        
        # Human block
        human_content = [
            Paragraph("Human:", human_label_style),
            Spacer(1, 2),
            Paragraph(item["human"], human_text_style)
        ]
        human_table = Table([[human_content]], colWidths=[512])
        human_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#FEF3C7")),
            ('BOX', (0,0), (-1,-1), 0.75, colors.HexColor("#F59E0B")),
            ('TOPPADDING', (0,0), (-1,-1), 6),
            ('BOTTOMPADDING', (0,0), (-1,-1), 6),
            ('LEFTPADDING', (0,0), (-1,-1), 8),
            ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ]))
        flowables.append(human_table)
        flowables.append(Spacer(1, 6))
        
        # Gemini block
        gemini_content = [
            Paragraph("Gemini Response:", gemini_label_style),
            Spacer(1, 2),
            Paragraph(item["gemini"], gemini_text_style)
        ]
        gemini_table = Table([[gemini_content]], colWidths=[512])
        gemini_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#ECFDF5")),
            ('BOX', (0,0), (-1,-1), 0.75, colors.HexColor("#10B981")),
            ('TOPPADDING', (0,0), (-1,-1), 7),
            ('BOTTOMPADDING', (0,0), (-1,-1), 7),
            ('LEFTPADDING', (0,0), (-1,-1), 8),
            ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ]))
        flowables.append(gemini_table)
        flowables.append(Spacer(1, 14))
        
        story.append(KeepTogether(flowables))

    doc.build(story, canvasmaker=NumberedCanvas)
    print("Successfully built:", pdf_filename, "Size:", os.path.getsize(pdf_filename) / 1024, "KB")

if __name__ == "__main__":
    build_pdf()
