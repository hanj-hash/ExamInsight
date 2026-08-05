def generate_predicted_paper(priority_ranked_topics, subject_name='', part_a_count=12, part_b_count=5):
    """
    Generates a predicted question paper formatted to match real exam paper structure:
    - Header with subject name
    - Part A: numbered 1-12, "Answer any ten questions", 3 marks each
    - Part B: numbered 13-17, a)/OR/b) alternatives, 9 marks each
    - Marks summary at the end of each part (matches real paper format)
    """
    part_a_questions = []
    part_b_questions = []

    for topic in priority_ranked_topics:
        questions = topic['questions']

        low_marks_qs = [q for q in questions if _get_marks(q) and _get_marks(q) <= 3]
        high_marks_qs = [q for q in questions if _get_marks(q) and _get_marks(q) >= 9]

        if not low_marks_qs and not high_marks_qs:
            low_marks_qs = [q for q in questions if len(q['text']) < 80]
            high_marks_qs = [q for q in questions if len(q['text']) >= 80]

        if low_marks_qs and len(part_a_questions) < part_a_count:
            part_a_questions.append({
                'topic_name': topic.get('topic_name', 'General Topic'),
                'text': low_marks_qs[0]['text'],
                'priority_label': topic['priority_label']
            })

        # Only add if we have TWO genuinely different questions for a)/b) alternatives
        distinct_high_marks_qs = []
        seen_texts = set()
        for q in high_marks_qs:
            if q['text'] not in seen_texts:
                distinct_high_marks_qs.append(q)
                seen_texts.add(q['text'])

        if len(distinct_high_marks_qs) >= 2 and len(part_b_questions) < part_b_count:
            part_b_questions.append({
                'topic_name': topic.get('topic_name', 'General Topic'),
                'option_a_text': distinct_high_marks_qs[0]['text'],
                'option_b_text': distinct_high_marks_qs[1]['text'],
                'priority_label': topic['priority_label']
            })

    final_part_a = part_a_questions[:part_a_count]
    final_part_b = part_b_questions[:part_b_count]

    # --- Number the questions exactly like a real paper ---
    numbered_part_a = [
        {'question_number': i + 1, **q}
        for i, q in enumerate(final_part_a)
    ]
    numbered_part_b = [
        {'question_number': len(final_part_a) + i + 1, **q}
        for i, q in enumerate(final_part_b)
    ]

    part_a_total = len(final_part_a) * 3
    part_b_total = len(final_part_b) * 9

    return {
        'header': {
            'title': f'PREDICTED QUESTION PAPER',
            'subject': subject_name or 'General',
            'time': '3 Hours',
            'max_marks': part_a_total + part_b_total
        },
        'part_a': {
            'instructions': f'Answer any {len(final_part_a)} questions. Each question carries 3 marks.',
            'questions': numbered_part_a,
            'marks_summary': f'({len(final_part_a)}×3={part_a_total} marks)'
        },
        'part_b': {
            'instructions': f'Answer all questions. Each question carries 9 marks.',
            'questions': numbered_part_b,
            'marks_summary': f'({len(final_part_b)}×9={part_b_total} marks)'
        },
        'total_marks': part_a_total + part_b_total
    }


def _get_marks(question):
    return question.get('marks')