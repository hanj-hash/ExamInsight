import re
import PyPDF2


def clean_text(text):
    """Remove common PDF artifacts: page numbers, 'Turn Over', repeated headers, QP codes."""
    text = re.sub(r'Page\s*\d+/\d+', '', text)
    text = re.sub(r'Turn Over', '', text, flags=re.IGNORECASE)
    text = re.sub(r'\(\d+[×x]\d+=\d+\s*marks?\)', '', text, flags=re.IGNORECASE)
    text = re.sub(r'M\.?C\.?A\.?\s*DEGREE EXAMINATION.*?(?=\n|$)', '', text, flags=re.IGNORECASE)
    text = re.sub(r'First Semester', '', text, flags=re.IGNORECASE)
    text = re.sub(r'(?:^|\n)\s*\d{8,}\s*(?=\n|$)', '', text)  # standalone barcode/QP numbers on their own line
    text = re.sub(r'\d{6,}\s*\d{1,2}/\d{1,2}', '', text)  # glued barcode + leftover page number (e.g. "4220100912 2/2")
    text = re.sub(r'(?<=[a-zA-Z])\d{6,}', '', text)
    return text


def extract_text_from_pdf(file_path):
    """Extract raw text from PDF file"""
    text = ""
    with open(file_path, 'rb') as f:
        reader = PyPDF2.PdfReader(f, strict=False)
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
    return text


def split_into_questions(text):
    """Split raw text into individual questions.
       Looks for patterns like 1., 2., Q1, Q2, etc."""
    questions = []

    #----Split the text into Part A and Part B sections----
    part_split = re.split(r'Part\s*B', text, maxsplit=1, flags=re.IGNORECASE)
    part_a_text = part_split[0]
    part_b_text = part_split[1] if len(part_split) > 1 else ""

    #----detect marks per question in each part-----
    part_a_marks_match = re.search(r'carries\s+(\d+)\s+marks?', part_a_text, re.IGNORECASE)
    part_a_marks = int(part_a_marks_match.group(1)) if part_a_marks_match else None

    part_b_marks_match = re.search(r'carries\s+(\d+)\s+marks?', part_b_text, re.IGNORECASE)
    part_b_marks = int(part_b_marks_match.group(1)) if part_b_marks_match else None

    #-----Extract Part A questions: pattern "1. Explain....."------
    part_a_pattern = r'(?:^|\n)\s*(\d{1,2})\.\s+([A-Z][^\n]*(?:\n(?!\s*\d{1,2}\.)[^\n]*)*)'
    for match in re.finditer(part_a_pattern, part_a_text):
        q_number = int(match.group(1))
        q_text = match.group(2).strip()

        if len(q_text) > 8 and 'marks' not in q_text.lower()[:20]:
            questions.append({
                'question_number': q_number,
                'part': 'A',
                'option': None,
                'marks': part_a_marks,
                'text': q_text
            })

    #-----Extract Part B questions: directly anchor on "a)" ... "b)" as hard delimiters------
    #-----(no longer relies on "OR" being clean/well-formatted between them)------
    block_pattern = r'(?:^|\n)\s*(\d{1,2})\.\s*a\)\s+(.*?)\s*(?:OR\s*)?b\)\s+(.*?)(?=(?:\n\s*\d{1,2}\.\s*a\)|\Z))'
    for match in re.finditer(block_pattern, part_b_text, re.DOTALL):
        q_number = int(match.group(1))
        a_text = match.group(2).strip()
        b_text = match.group(3).strip()

        if len(a_text) > 8:
            questions.append({
                'question_number': q_number,
                'part': 'B',
                'option': 'a',
                'marks': part_b_marks,
                'text': a_text
            })

        if len(b_text) > 8:
            questions.append({
                'question_number': q_number,
                'part': 'B',
                'option': 'b',
                'marks': part_b_marks,
                'text': b_text
            })

    return questions

def extract_answer_count(text):
    """Extracts the 'Answer any N questions' instruction, handling both digits and number words."""
    word_to_num = {
        'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
        'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
        'eleven': 11, 'twelve': 12
    }
    match = re.search(r'[Aa]nswer\s+any\s+(\w+)\s+questions?', text)
    if not match:
        return None
    value = match.group(1).lower()
    if value.isdigit():
        return int(value)
    return word_to_num.get(value)