import io
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
from docx import Document
from docx.shared import Pt, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH


# ============ PREDICTED PAPER EXPORTS ============

def generate_predicted_paper_pdf(predicted_paper_data):
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=0.6*inch, bottomMargin=0.6*inch)
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle('TitleCustom', parent=styles['Heading1'], alignment=1, fontSize=14)
    center_style = ParagraphStyle('CenterCustom', parent=styles['Normal'], alignment=1)
    instr_style = ParagraphStyle('InstrCustom', parent=styles['Italic'], alignment=1, fontSize=10)
    q_style = ParagraphStyle('QuestionCustom', parent=styles['Normal'], spaceAfter=10, fontSize=11)

    elements = []
    header = predicted_paper_data['header']

    elements.append(Paragraph(header['title'], title_style))
    elements.append(Paragraph(header['subject'], center_style))
    elements.append(Spacer(1, 6))
    elements.append(Paragraph(f"Time: {header['time']}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Maximum Marks: {header['max_marks']}", center_style))
    elements.append(Spacer(1, 12))

    # Part A
    part_a = predicted_paper_data['part_a']
    elements.append(Paragraph("<b>Part A</b>", center_style))
    elements.append(Paragraph(part_a['instructions'], instr_style))
    elements.append(Spacer(1, 10))

    for q in part_a['questions']:
        text = q['text'].replace('\n', '<br/>')
        elements.append(Paragraph(f"{q['question_number']}. {text}", q_style))

    elements.append(Spacer(1, 6))
    elements.append(Paragraph(part_a['marks_summary'], ParagraphStyle('Right', parent=styles['Normal'], alignment=2)))
    elements.append(Spacer(1, 20))

    # Part B
    part_b = predicted_paper_data['part_b']
    elements.append(Paragraph("<b>Part B</b>", center_style))
    elements.append(Paragraph(part_b['instructions'], instr_style))
    elements.append(Spacer(1, 10))

    for q in part_b['questions']:
        a_text = q['option_a_text'].replace('\n', '<br/>')
        b_text = q['option_b_text'].replace('\n', '<br/>')
        elements.append(Paragraph(f"{q['question_number']}. a) {a_text}", q_style))
        elements.append(Paragraph("<i>OR</i>", ParagraphStyle('Center', parent=styles['Normal'], alignment=1)))
        elements.append(Paragraph(f"&nbsp;&nbsp;&nbsp;b) {b_text}", q_style))
        elements.append(Spacer(1, 6))

    elements.append(Spacer(1, 6))
    elements.append(Paragraph(part_b['marks_summary'], ParagraphStyle('Right', parent=styles['Normal'], alignment=2)))

    doc.build(elements)
    buffer.seek(0)
    return buffer


def generate_predicted_paper_docx(predicted_paper_data):
    doc = Document()
    header = predicted_paper_data['header']

    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = title.add_run(header['title'])
    run.bold = True
    run.font.size = Pt(16)

    subject = doc.add_paragraph()
    subject.alignment = WD_ALIGN_PARAGRAPH.CENTER
    subject.add_run(header['subject']).font.size = Pt(13)

    meta = doc.add_paragraph()
    meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    meta.add_run(f"Time: {header['time']}          Maximum Marks: {header['max_marks']}")

    doc.add_paragraph()

    # Part A
    part_a = predicted_paper_data['part_a']
    part_a_heading = doc.add_paragraph()
    part_a_heading.alignment = WD_ALIGN_PARAGRAPH.CENTER
    part_a_heading.add_run("Part A").bold = True

    instr = doc.add_paragraph()
    instr.alignment = WD_ALIGN_PARAGRAPH.CENTER
    instr.add_run(part_a['instructions']).italic = True

    doc.add_paragraph()

    for q in part_a['questions']:
        p = doc.add_paragraph()
        p.add_run(f"{q['question_number']}. {q['text']}")

    marks_p = doc.add_paragraph()
    marks_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    marks_p.add_run(part_a['marks_summary'])

    doc.add_paragraph()

    # Part B
    part_b = predicted_paper_data['part_b']
    part_b_heading = doc.add_paragraph()
    part_b_heading.alignment = WD_ALIGN_PARAGRAPH.CENTER
    part_b_heading.add_run("Part B").bold = True

    instr_b = doc.add_paragraph()
    instr_b.alignment = WD_ALIGN_PARAGRAPH.CENTER
    instr_b.add_run(part_b['instructions']).italic = True

    doc.add_paragraph()

    for q in part_b['questions']:
        p1 = doc.add_paragraph()
        p1.add_run(f"{q['question_number']}. a) {q['option_a_text']}")

        or_p = doc.add_paragraph()
        or_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        or_p.add_run("OR").italic = True

        p2 = doc.add_paragraph()
        p2.add_run(f"      b) {q['option_b_text']}")
        doc.add_paragraph()

    marks_p2 = doc.add_paragraph()
    marks_p2.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    marks_p2.add_run(part_b['marks_summary'])

    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    return buffer


# ============ PRIORITY REPORT EXPORTS ============

def generate_priority_report_pdf(report_data):
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=0.6*inch, bottomMargin=0.6*inch)
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle('TitleCustom', parent=styles['Heading1'], alignment=1, fontSize=16)
    topic_style = ParagraphStyle('TopicCustom', parent=styles['Heading2'], fontSize=13, spaceBefore=12)
    meta_style = ParagraphStyle('MetaCustom', parent=styles['Normal'], fontSize=9, textColor=colors.grey)
    q_style = ParagraphStyle('QCustom', parent=styles['Normal'], fontSize=10, leftIndent=15, spaceAfter=4)

    elements = []
    elements.append(Paragraph("Priority Study Report", title_style))
    elements.append(Paragraph(f"Subject: {report_data.get('subject_filter', 'All Subjects')}", meta_style))
    elements.append(Paragraph(
        f"{report_data['total_questions']} questions analyzed across {report_data['num_topics']} topics",
        meta_style
    ))
    elements.append(Spacer(1, 16))

    for topic in report_data['priority_ranked_topics']:
        name = topic.get('topic_name', 'General Topic')
        elements.append(Paragraph(
            f"{name} — <font color='{'red' if topic['priority_label']=='High' else ('orange' if topic['priority_label']=='Medium' else 'grey')}'>{topic['priority_label']} Priority</font>",
            topic_style
        ))
        elements.append(Paragraph(
            f"{topic['total_questions']} questions, appeared in {topic['appeared_in_papers']} paper(s)",
            meta_style
        ))
        elements.append(Spacer(1, 4))

        for q in topic['questions'][:5]:  # limit to keep PDF reasonable
            text = q['text'].replace('\n', ' ')
            elements.append(Paragraph(f"• {text}", q_style))

    doc.build(elements)
    buffer.seek(0)
    return buffer


def generate_priority_report_docx(report_data):
    doc = Document()

    title = doc.add_heading("Priority Study Report", level=1)
    doc.add_paragraph(f"Subject: {report_data.get('subject_filter', 'All Subjects')}")
    doc.add_paragraph(
        f"{report_data['total_questions']} questions analyzed across {report_data['num_topics']} topics"
    )
    doc.add_paragraph()

    for topic in report_data['priority_ranked_topics']:
        name = topic.get('topic_name', 'General Topic')
        heading = doc.add_heading(f"{name} — {topic['priority_label']} Priority", level=2)

        doc.add_paragraph(
            f"{topic['total_questions']} questions, appeared in {topic['appeared_in_papers']} paper(s)"
        )

        for q in topic['questions'][:5]:
            doc.add_paragraph(q['text'], style='List Bullet')

        doc.add_paragraph()

    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    return buffer