import re
import PyPDF2


def clean_text(text):
    """Remove common PDF artifacts: page numbers, 'Turn Over', barcodes, and trailing weightage notes."""
    text = re.sub(r'Page\s*\d+/\d+', '', text)
    text = re.sub(r'Turn\s+Over', '', text, flags=re.IGNORECASE)
    text = re.sub(r'\(\d+\s*[×x*]\s*\d+\s*=\s*\d+\s*(?:marks?|weightage)\)', '', text, flags=re.IGNORECASE)
    text = re.sub(r'(?:^|\n)\s*[A-Z0-9]{6,}\s*(?=\n|$)', '', text)  # standalone barcode/QP numbers
    text = re.sub(r'\d{6,}\s*\d{1,2}/\d{1,2}', '', text)  # glued barcode + leftover page number
    return text


def clean_question_string(q_string):
    """Aggressively strip nested question numbers, letters, and stray 'OR's from the actual question text."""
    if not q_string:
        return ""

    # Strip standalone/leading "OR"
    q_string = re.sub(r'^OR\s+', '', q_string, flags=re.IGNORECASE).strip()

    # Aggressively strip repeating nested markers (e.g., "4.", "a)", "14 a)", "14b)", "Q1.")
    pattern = r'^(?:(?:Q?\d{1,2}\s*[a-zA-Z]?[\.)]?|[a-zA-Z][\.)])\s*)+'
    q_string = re.sub(pattern, '', q_string, flags=re.IGNORECASE).strip()

    # Strip residual trailing "OR" or weightage text
    q_string = re.sub(r'\s+OR\s*$', '', q_string, flags=re.IGNORECASE).strip()
    q_string = re.sub(r'\(\d+\s*[×x*]\s*\d+\s*=\s*\d+\s*(?:marks?|weightage)\)', '', q_string, flags=re.IGNORECASE).strip()

    return q_string


def parse_section_marks_and_instructions(section_text):
    """Extract answer count, mark/weight per question, and total section weight from section text."""
    word_to_num = {
        'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
        'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
        'eleven': 11, 'twelve': 12
    }

    # Answer count
    ans_count = None
    ans_match = re.search(r'Answer\s+any\s+(\w+)\s+questions?', section_text, re.IGNORECASE)
    if ans_match:
        val = ans_match.group(1).lower()
        ans_count = int(val) if val.isdigit() else word_to_num.get(val)
    elif re.search(r'Answer\s+all\s+questions?', section_text, re.IGNORECASE):
        ans_count = 'ALL'

    # Weight / Marks per question
    marks = None
    weight_match = re.search(r'(?:Weight|carries|marks?)\s+(\d+)\s*(?:each|marks?)?', section_text, re.IGNORECASE)
    if weight_match:
        marks = int(weight_match.group(1))
    else:
        # Check summary pattern e.g. (8x1=8 weightage) or (6x2=12)
        sum_match = re.search(r'\(\d+\s*[×x*]\s*(\d+)\s*=\s*\d+\s*(?:weightage|marks?)?\)', section_text, re.IGNORECASE)
        if sum_match:
            marks = int(sum_match.group(1))

    return {
        'answer_count': ans_count,
        'marks': marks
    }


def split_into_questions(text):
    """
    Split raw text into individual questions across dynamic sections (Part A, Part B, Part C, Section A, Module 1, etc.).
    Handles both:
    1. Sequential questions (1..10, 11..18, 19..22) without OR choice.
    2. Either/Or choice questions (11. a) ... OR b) ...).
    Deduplicates questions with the same normalized text to avoid showing the same question twice.
    """
    questions = []
    seen_texts = set()  # Track normalized question texts to prevent duplicates

    # Standardize newlines before sections & question numbers
    text = re.sub(r'(?<=\S)\s*(Part\s+[A-Z]|Section\s+[A-Z\d]+|Module\s+[I|V|X|\d]+)', r'\n\1', text, flags=re.IGNORECASE)
    text = re.sub(r'(?<=\S)\s*(\d{1,2}\.\s+)', r'\n\1', text)

    # Split text into sections using Section headers
    section_split_pattern = r'(?:\n|^)\s*(Part\s+[A-Z](?:\s*\([^\)]+\))?|Section\s+[A-Z\d]+|Module\s+[I|V|X|\d]+)'
    matches = list(re.finditer(section_split_pattern, text, re.IGNORECASE))

    sections_blocks = []
    if matches:
        for i, match in enumerate(matches):
            sec_header = match.group(1).strip()
            start_idx = match.end()
            end_idx = matches[i+1].start() if i + 1 < len(matches) else len(text)
            sec_content = text[start_idx:end_idx]
            sections_blocks.append((sec_header, sec_content))
    else:
        # No explicit section header found, treat full text as "Part A"
        sections_blocks.append(('Part A', text))

    for sec_header, sec_content in sections_blocks:
        # Extract part tag e.g. "Part A", "Part B", "Part C"
        part_tag_match = re.search(r'(Part\s+[A-Z]|Section\s+[A-Z\d]+|Module\s+[I|V|X|\d]+)', sec_header, re.IGNORECASE)
        part_name = part_tag_match.group(1).strip() if part_tag_match else sec_header

        # Parse section marks & instructions
        meta = parse_section_marks_and_instructions(sec_content)
        sec_marks = meta['marks']

        # Check if this section contains "a) ... OR b) ..." blocks
        has_or_blocks = bool(re.search(r'\d{1,2}\.\s*a\)\s+.*?\s+OR\s+b\)', sec_content, re.DOTALL | re.IGNORECASE))

        if has_or_blocks:
            block_pattern = r'(?:^|\n)\s*(\d{1,2})\.\s*a\)\s+(.*?)\s*(?:OR\s*)?b\)\s+(.*?)(?=(?:\n\s*\d{1,2}\.\s*a\)|\Z))'
            for m in re.finditer(block_pattern, sec_content, re.DOTALL | re.IGNORECASE):
                q_num = int(m.group(1))
                a_text = clean_question_string(m.group(2))
                b_text = clean_question_string(m.group(3))

                # Normalize text for dedup check
                a_norm = re.sub(r'\s+', ' ', a_text.lower().strip())
                b_norm = re.sub(r'\s+', ' ', b_text.lower().strip())

                if len(a_text) > 5 and a_norm not in seen_texts:
                    seen_texts.add(a_norm)
                    questions.append({
                        'question_number': q_num, 'part': part_name, 'option': 'a',
                        'marks': sec_marks, 'text': a_text
                    })
                if len(b_text) > 5 and b_norm not in seen_texts:
                    seen_texts.add(b_norm)
                    questions.append({
                        'question_number': q_num, 'part': part_name, 'option': 'b',
                        'marks': sec_marks, 'text': b_text
                    })
        else:
            # Simple sequential question pattern: 1. ... 2. ... 19. ...
            q_pattern = r'(?:^|\n)\s*(\d{1,2})\.\s+([^\n]+(?:\n(?!\s*\d{1,2}\.)[^\n]+)*)'
            for m in re.finditer(q_pattern, sec_content):
                q_num = int(m.group(1))
                q_raw = m.group(2)
                q_text = clean_question_string(q_raw)

                # Normalize for dedup
                q_norm = re.sub(r'\s+', ' ', q_text.lower().strip())

                # Exclude header noise or tiny text
                if (len(q_text) > 5
                        and q_norm not in seen_texts
                        and not re.match(r'^(Part\s+[A-Z]|Answer\s+any|Weight|Carries)', q_text, re.IGNORECASE)):
                    seen_texts.add(q_norm)
                    questions.append({
                        'question_number': q_num,
                        'part': part_name,
                        'option': None,
                        'marks': sec_marks,
                        'text': q_text
                    })

    return questions


def extract_text_from_pdf(file_path):
    """Extract raw text from PDF file and apply global artifact cleaning."""
    text = ""
    try:
        with open(file_path, 'rb') as f:
            reader = PyPDF2.PdfReader(f, strict=False)
            for page in reader.pages:
                try:
                    page_text = page.extract_text()
                    if page_text:
                        text += page_text + "\n"
                except Exception:
                    # Skip pages that fail to extract
                    continue
    except Exception as e:
        raise RuntimeError(f"Failed to read PDF file: {e}")

    if not text.strip():
        raise RuntimeError("No text could be extracted from this PDF. It may be a scanned image-only PDF.")

    return clean_text(text)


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