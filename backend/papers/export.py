import io
import html
import re
import os
from django.conf import settings
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage, HRFlowable
from reportlab.lib import colors
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH

LOGO_PATH = os.path.join(settings.BASE_DIR, 'assets', 'logo.png')

def clean_pdf_text(text):
    if not text:
        return ""
    # Escape XML entities for ReportLab, then preserve line breaks
    escaped = html.escape(str(text))
    return escaped.replace('\n', '<br/>')

def clean_docx_text(text):
    if not text:
        return ""
    # Strip illegal control characters for docx
    return re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F]', '', str(text))

from reportlab.graphics.shapes import Drawing, Rect, PolyLine, Polygon, Group

def get_pdf_brand_header(styles):
    """Renders ExamInsight brand logo (navy rounded icon with white arrow + ExamInsight text)."""
    # Create the icon drawing (24x24 pt rounded navy square with white trending arrow)
    d = Drawing(24, 24)
    # Dark navy rounded background
    d.add(Rect(0, 0, 24, 24, rx=6, ry=6, fillColor=colors.HexColor('#0f172a'), strokeColor=None))
    # White trending arrow up (perfect 45-degree angles)
    d.add(PolyLine([4, 9, 10, 15, 14, 11, 20, 17], strokeColor=colors.white, strokeWidth=2.2, strokeLineCap=1, strokeLineJoin=1))
    
    # Arrowhead triangle anchored perfectly at the end point (20, 17)
    d.add(Polygon([15, 17, 20, 17, 20, 12], fillColor=colors.white, strokeColor=colors.white, strokeWidth=1))

    text_style = ParagraphStyle(
        'BrandLogoText',
        parent=styles['Normal'],
        fontSize=18,
        leading=20,
        fontName='Helvetica-Bold'
    )
    brand_text = Paragraph('<font color="#0f172a">Exam</font><font color="#dc2626">Insight</font>', text_style)

    # Table to center icon + text together
    table = Table([[d, brand_text]], colWidths=[28, None])
    table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('LEFTPADDING', (0, 0), (-1, -1), 0),
        ('RIGHTPADDING', (0, 0), (-1, -1), 4),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
    ]))
    table.hAlign = 'CENTER'
    return table



# ============ PREDICTED PAPER EXPORTS ============

def generate_predicted_paper_pdf(predicted_paper_data):
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        topMargin=0.4*inch,
        bottomMargin=0.4*inch,
        leftMargin=0.5*inch,
        rightMargin=0.5*inch
    )
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle('TitleCustom', parent=styles['Heading1'], alignment=1, fontSize=14, leading=16, spaceAfter=2, textColor=colors.HexColor('#0f172a'))
    subj_style = ParagraphStyle('SubjCustom', parent=styles['Normal'], alignment=1, fontSize=11, leading=13, textColor=colors.HexColor('#334155'))
    center_style = ParagraphStyle('CenterCustom', parent=styles['Normal'], alignment=1, fontSize=9.5, leading=12, textColor=colors.HexColor('#475569'))
    heading_part_style = ParagraphStyle('PartHeading', parent=styles['Heading2'], alignment=1, fontSize=12, leading=14, spaceBefore=4, spaceAfter=2, textColor=colors.HexColor('#0f172a'))
    instr_style = ParagraphStyle('InstrCustom', parent=styles['Italic'], alignment=1, fontSize=8.5, leading=11, textColor=colors.HexColor('#64748b'), spaceAfter=4)
    q_style = ParagraphStyle('QuestionCustom', parent=styles['Normal'], spaceAfter=4, fontSize=9.5, leading=13, textColor=colors.HexColor('#1e293b'))

    elements = []

    # Styled ExamInsight Header
    elements.append(get_pdf_brand_header(styles))
    elements.append(Spacer(1, 4))
    header = predicted_paper_data['header']

    elements.append(Paragraph(f"<b>{clean_pdf_text(header['title'])}</b>", title_style))
    elements.append(Paragraph(clean_pdf_text(header['subject']), subj_style))
    elements.append(Spacer(1, 2))
    elements.append(Paragraph(f"<b>Time:</b> {clean_pdf_text(header['time'])} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; <b>Maximum Marks:</b> {header['max_marks']}", center_style))
    elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#cbd5e1'), spaceBefore=4, spaceAfter=6))

    # Dynamic Sections or Part A / Part B fallback
    sections_list = predicted_paper_data.get('sections')
    if sections_list:
        for section in sections_list:
            elements.append(Paragraph(f"<b>{clean_pdf_text(section['name']).upper()}</b>", heading_part_style))
            elements.append(Paragraph(clean_pdf_text(section['instructions']), instr_style))

            for q in section['questions']:
                if 'option_a_text' in q and 'option_b_text' in q:
                    a_text = clean_pdf_text(q['option_a_text'])
                    b_text = clean_pdf_text(q['option_b_text'])
                    elements.append(Paragraph(f"<b>{q['question_number']}. a)</b> {a_text}", q_style))
                    elements.append(Paragraph("<b>OR</b>", ParagraphStyle('CenterOR', parent=styles['Normal'], alignment=1, fontSize=8.5, textColor=colors.HexColor('#94a3b8'), spaceBefore=1, spaceAfter=1)))
                    elements.append(Paragraph(f"&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<b>b)</b> {b_text}", q_style))
                    elements.append(Spacer(1, 2))
                else:
                    text = clean_pdf_text(q.get('text', ''))
                    elements.append(Paragraph(f"<b>{q['question_number']}.</b> {text}", q_style))

            elements.append(Paragraph(f"<i>{clean_pdf_text(section.get('marks_summary', ''))}</i>", ParagraphStyle('RightSec', parent=styles['Normal'], alignment=2, fontSize=8.5, textColor=colors.HexColor('#64748b'), spaceAfter=4)))
            elements.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor('#e2e8f0'), spaceBefore=2, spaceAfter=6))
    else:
        # Part A
        part_a = predicted_paper_data['part_a']
        elements.append(Paragraph("<b>PART A</b>", heading_part_style))
        elements.append(Paragraph(clean_pdf_text(part_a['instructions']), instr_style))

        for q in part_a['questions']:
            text = clean_pdf_text(q['text'])
            elements.append(Paragraph(f"<b>{q['question_number']}.</b> {text}", q_style))

        elements.append(Paragraph(f"<i>{clean_pdf_text(part_a['marks_summary'])}</i>", ParagraphStyle('RightA', parent=styles['Normal'], alignment=2, fontSize=8.5, textColor=colors.HexColor('#64748b'), spaceAfter=4)))
        elements.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor('#e2e8f0'), spaceBefore=2, spaceAfter=6))

        # Part B
        part_b = predicted_paper_data['part_b']
        elements.append(Paragraph("<b>PART B</b>", heading_part_style))
        elements.append(Paragraph(clean_pdf_text(part_b['instructions']), instr_style))

        for q in part_b['questions']:
            a_text = clean_pdf_text(q.get('option_a_text', q.get('text', '')))
            b_text = clean_pdf_text(q.get('option_b_text', ''))
            elements.append(Paragraph(f"<b>{q['question_number']}. a)</b> {a_text}", q_style))
            if b_text:
                elements.append(Paragraph("<b>OR</b>", ParagraphStyle('CenterOR', parent=styles['Normal'], alignment=1, fontSize=8.5, textColor=colors.HexColor('#94a3b8'), spaceBefore=1, spaceAfter=1)))
                elements.append(Paragraph(f"&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<b>b)</b> {b_text}", q_style))
            elements.append(Spacer(1, 2))

        elements.append(Paragraph(f"<i>{clean_pdf_text(part_b['marks_summary'])}</i>", ParagraphStyle('RightB', parent=styles['Normal'], alignment=2, fontSize=8.5, textColor=colors.HexColor('#64748b'), spaceBefore=2)))

    doc.build(elements)
    buffer.seek(0)
    return buffer


def generate_predicted_paper_docx(predicted_paper_data):
    doc = Document()
    header = predicted_paper_data['header']

    # Compact page margins
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(0.5)
        section.bottom_margin = Inches(0.5)
        section.left_margin = Inches(0.6)
        section.right_margin = Inches(0.6)

    # Styled ExamInsight Header for DOCX
    brand_p = doc.add_paragraph()
    brand_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    brand_p.paragraph_format.space_after = Pt(2)
    
    run_exam = brand_p.add_run("Exam")
    run_exam.bold = True
    run_exam.font.size = Pt(20)
    run_exam.font.color.rgb = RGBColor(15, 23, 42)    # Dark Navy (#0f172a)
    
    run_insight = brand_p.add_run("Insight")
    run_insight.bold = True
    run_insight.font.size = Pt(20)
    run_insight.font.color.rgb = RGBColor(220, 38, 38)  # Accent Red (#dc2626)

    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title.paragraph_format.space_after = Pt(2)
    run = title.add_run(clean_docx_text(header['title']))
    run.bold = True
    run.font.size = Pt(14)

    subject = doc.add_paragraph()
    subject.alignment = WD_ALIGN_PARAGRAPH.CENTER
    subject.paragraph_format.space_after = Pt(2)
    subject.add_run(clean_docx_text(header['subject'])).font.size = Pt(11)

    meta = doc.add_paragraph()
    meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    meta.paragraph_format.space_after = Pt(6)
    meta.add_run(f"Time: {clean_docx_text(header['time'])}         Maximum Marks: {header['max_marks']}").font.size = Pt(9.5)

    sections_list = predicted_paper_data.get('sections')
    if sections_list:
        for sec in sections_list:
            sec_heading = doc.add_paragraph()
            sec_heading.alignment = WD_ALIGN_PARAGRAPH.CENTER
            sec_heading.paragraph_format.space_before = Pt(4)
            sec_heading.paragraph_format.space_after = Pt(2)
            sec_heading.add_run(clean_docx_text(sec['name']).upper()).bold = True

            instr = doc.add_paragraph()
            instr.alignment = WD_ALIGN_PARAGRAPH.CENTER
            instr.paragraph_format.space_after = Pt(4)
            instr.add_run(clean_docx_text(sec['instructions'])).italic = True

            for q in sec['questions']:
                if 'option_a_text' in q and 'option_b_text' in q:
                    p1 = doc.add_paragraph()
                    p1.paragraph_format.space_after = Pt(1)
                    p1.add_run(f"{q['question_number']}. a) {clean_docx_text(q['option_a_text'])}")

                    or_p = doc.add_paragraph()
                    or_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    or_p.paragraph_format.space_before = Pt(1)
                    or_p.paragraph_format.space_after = Pt(1)
                    or_p.add_run("OR").italic = True

                    p2 = doc.add_paragraph()
                    p2.paragraph_format.space_after = Pt(3)
                    p2.add_run(f"      b) {clean_docx_text(q['option_b_text'])}")
                else:
                    p = doc.add_paragraph()
                    p.paragraph_format.space_after = Pt(3)
                    p.add_run(f"{q['question_number']}. {clean_docx_text(q.get('text', ''))}")

            marks_p = doc.add_paragraph()
            marks_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            marks_p.paragraph_format.space_after = Pt(6)
            marks_p.add_run(clean_docx_text(sec.get('marks_summary', ''))).italic = True
    else:
        # Part A
        part_a = predicted_paper_data['part_a']
        part_a_heading = doc.add_paragraph()
        part_a_heading.alignment = WD_ALIGN_PARAGRAPH.CENTER
        part_a_heading.paragraph_format.space_before = Pt(4)
        part_a_heading.paragraph_format.space_after = Pt(2)
        part_a_heading.add_run("PART A").bold = True

        instr = doc.add_paragraph()
        instr.alignment = WD_ALIGN_PARAGRAPH.CENTER
        instr.paragraph_format.space_after = Pt(4)
        instr.add_run(clean_docx_text(part_a['instructions'])).italic = True

        for q in part_a['questions']:
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(3)
            p.add_run(f"{q['question_number']}. {clean_docx_text(q['text'])}")

        marks_p = doc.add_paragraph()
        marks_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        marks_p.paragraph_format.space_after = Pt(6)
        marks_p.add_run(clean_docx_text(part_a['marks_summary'])).italic = True

        # Part B
        part_b = predicted_paper_data['part_b']
        part_b_heading = doc.add_paragraph()
        part_b_heading.alignment = WD_ALIGN_PARAGRAPH.CENTER
        part_b_heading.paragraph_format.space_before = Pt(6)
        part_b_heading.paragraph_format.space_after = Pt(2)
        part_b_heading.add_run("PART B").bold = True

        instr_b = doc.add_paragraph()
        instr_b.alignment = WD_ALIGN_PARAGRAPH.CENTER
        instr_b.paragraph_format.space_after = Pt(4)
        instr_b.add_run(clean_docx_text(part_b['instructions'])).italic = True

        for q in part_b['questions']:
            p1 = doc.add_paragraph()
            p1.paragraph_format.space_after = Pt(1)
            p1.add_run(f"{q['question_number']}. a) {clean_docx_text(q.get('option_a_text', q.get('text', '')))}")

            if 'option_b_text' in q:
                or_p = doc.add_paragraph()
                or_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                or_p.paragraph_format.space_before = Pt(1)
                or_p.paragraph_format.space_after = Pt(1)
                or_p.add_run("OR").italic = True

                p2 = doc.add_paragraph()
                p2.paragraph_format.space_after = Pt(3)
                p2.add_run(f"      b) {clean_docx_text(q['option_b_text'])}")

        marks_p2 = doc.add_paragraph()
        marks_p2.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        marks_p2.paragraph_format.space_after = Pt(4)
        marks_p2.add_run(clean_docx_text(part_b['marks_summary'])).italic = True

    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    return buffer


# ============ PRIORITY REPORT EXPORTS ============

def generate_priority_report_pdf(report_data):
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        topMargin=0.5*inch,
        bottomMargin=0.5*inch,
        leftMargin=0.6*inch,
        rightMargin=0.6*inch
    )
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle('TitleCustom', parent=styles['Heading1'], alignment=1, fontSize=16, spaceAfter=4, textColor=colors.HexColor('#0f172a'))
    topic_style = ParagraphStyle('TopicCustom', parent=styles['Heading2'], fontSize=12, spaceBefore=10, spaceAfter=2, textColor=colors.HexColor('#0f172a'))
    meta_style = ParagraphStyle('MetaCustom', parent=styles['Normal'], alignment=1, fontSize=9, textColor=colors.HexColor('#64748b'))
    topic_meta_style = ParagraphStyle('TopicMetaCustom', parent=styles['Normal'], fontSize=9, textColor=colors.HexColor('#64748b'), spaceAfter=4)
    q_style = ParagraphStyle('QCustom', parent=styles['Normal'], fontSize=9.5, leading=13, leftIndent=12, spaceAfter=3, textColor=colors.HexColor('#334155'))

    elements = []

    elements = []

    # Styled ExamInsight Header
    elements.append(get_pdf_brand_header(styles))
    elements.append(Spacer(1, 4))

    elements.append(Paragraph("<b>Priority Study Report</b>", title_style))
    subj_clean = clean_pdf_text(report_data.get('subject_filter', 'All Subjects'))
    elements.append(Paragraph(f"<b>Subject:</b> {subj_clean}", meta_style))
    elements.append(Paragraph(
        f"{report_data['total_questions']} questions analyzed across {report_data['num_topics']} topics",
        meta_style
    ))
    elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#cbd5e1'), spaceBefore=8, spaceAfter=12))

    for topic in report_data['priority_ranked_topics']:
        name = clean_pdf_text(topic.get('topic_name', 'General Topic'))
        label = topic.get('priority_label', 'Low')
        color_hex = '#e11d48' if label == 'High' else ('#d97706' if label == 'Medium' else '#64748b')

        elements.append(Paragraph(
            f"<b>{name}</b> &nbsp;&nbsp; [<font color='{color_hex}'><b>{label} Priority</b></font>]",
            topic_style
        ))
        elements.append(Paragraph(
            f"{topic['total_questions']} questions · Appeared in {topic['appeared_in_papers']} paper(s)",
            topic_meta_style
        ))

        # Show ALL questions associated with the topic (removed [:5] slice cap)
        for q in topic.get('questions', []):
            text = clean_pdf_text(q['text'])
            elements.append(Paragraph(f"• {text}", q_style))

        elements.append(Spacer(1, 6))

    doc.build(elements)
    buffer.seek(0)
    return buffer


def generate_priority_report_docx(report_data):
    doc = Document()

    # Replace the logo check with:
    brand_p = doc.add_paragraph()
    brand_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    run_exam = brand_p.add_run("Exam")
    run_exam.bold = True
    run_exam.font.size = Pt(22)
    run_exam.font.color.rgb = RGBColor(15, 23, 42)
    
    run_insight = brand_p.add_run("Insight")
    run_insight.bold = True
    run_insight.font.size = Pt(22)
    run_insight.font.color.rgb = RGBColor(244, 63, 94)
    
    title = doc.add_heading("Priority Study Report", level=1)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_meta1 = doc.add_paragraph()
    p_meta1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_meta1.add_run(f"Subject: {clean_docx_text(report_data.get('subject_filter', 'All Subjects'))}").bold = True

    p_meta2 = doc.add_paragraph()
    p_meta2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_meta2.add_run(f"{report_data['total_questions']} questions analyzed across {report_data['num_topics']} topics")

    doc.add_paragraph()

    for topic in report_data['priority_ranked_topics']:
        name = clean_docx_text(topic.get('topic_name', 'General Topic'))
        label = topic.get('priority_label', 'Low')
        doc.add_heading(f"{name} — {label} Priority", level=2)

        doc.add_paragraph(
            f"{topic['total_questions']} questions, appeared in {topic['appeared_in_papers']} paper(s)"
        )

        # Show ALL questions associated with the topic (removed [:5] slice cap)
        for q in topic.get('questions', []):
            doc.add_paragraph(clean_docx_text(q['text']), style='List Bullet')

        doc.add_paragraph()

    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    return buffer

