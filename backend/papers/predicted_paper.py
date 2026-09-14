from collections import Counter

def generate_predicted_paper(priority_ranked_topics, subject_name='',  papers_metadata=None, part_a_count=12, part_b_count=5):
    
    if papers_metadata:
        answer_counts = [p['part_a_answer_count'] for p in papers_metadata if p.get('part_a_answer_count')]
        a_marks = [p['part_a_marks'] for p in papers_metadata if p.get('part_a_marks')]
        b_marks = [p['part_b_marks'] for p in papers_metadata if p.get('part_b_marks')]

        real_answer_count = Counter(answer_counts).most_common(1)[0][0] if answer_counts else None
        low_mark_value = Counter(a_marks).most_common(1)[0][0] if a_marks else 2
        high_mark_value = Counter(b_marks).most_common(1)[0][0] if b_marks else 9
    else:
        real_answer_count = None
        low_mark_value, high_mark_value = 2, 9


    part_a_questions = []
    part_b_questions = []

    # all_marks = [q.get('marks') for topic in priority_ranked_topics for q in topic['questions'] if q.get('marks')]
    # if all_marks:
    #     sorted_unique = sorted(set(all_marks))
    #     low_mark_value = sorted_unique[0]
    #     high_mark_value = sorted_unique[-1] if len(sorted_unique) > 1 else sorted_unique[0]
    # else:
    #     low_mark_value, high_mark_value = 3, 9

    for topic in priority_ranked_topics:
        questions = topic['questions']
        low_marks_qs = [q for q in questions if q.get('marks') == low_mark_value]
        high_marks_qs = [q for q in questions if q.get('marks') == high_mark_value and high_mark_value != low_mark_value]

        if low_marks_qs and len(part_a_questions) < part_a_count:
            part_a_questions.append({
                'topic_name': topic.get('topic_name', 'General Topic'),
                'text': low_marks_qs[0]['text'],
                'priority_label': topic['priority_label']
            })

        distinct_high = []
        seen = set()
        for q in high_marks_qs:
            if q['text'] not in seen:
                distinct_high.append(q)
                seen.add(q['text'])

        if len(distinct_high) >= 2 and len(part_b_questions) < part_b_count:
            part_b_questions.append({
                'topic_name': topic.get('topic_name', 'General Topic'),
                'option_a_text': distinct_high[0]['text'],
                'option_b_text': distinct_high[1]['text'],
                'priority_label': topic['priority_label']
            })

    # Fallback: if we don't have enough distinct topics for Part A,
    # pull additional 3-mark questions from topics already used (multiple per topic allowed)
    if len(part_a_questions) < part_a_count:
        used_texts = set(q['text'] for q in part_a_questions)
        for topic in priority_ranked_topics:
            if len(part_a_questions) >= part_a_count:
                break
            for q in topic['questions']:
                if q.get('marks') == low_mark_value and q['text'] not in used_texts:
                    part_a_questions.append({
                        'topic_name': topic.get('topic_name', 'General Topic'),
                        'text': q['text'],
                        'priority_label': topic['priority_label']
                    })
                    used_texts.add(q['text'])
                    if len(part_a_questions) >= part_a_count:
                        break

    final_part_a = part_a_questions[:part_a_count]
    final_part_b = part_b_questions[:part_b_count]

    numbered_part_a = [{'question_number': i + 1, **q} for i, q in enumerate(final_part_a)]
    numbered_part_b = [{'question_number': len(final_part_a) + i + 1, **q} for i, q in enumerate(final_part_b)]

    part_a_total = len(final_part_a) * low_mark_value
    part_b_total = len(final_part_b) * high_mark_value
    answer_count = real_answer_count if real_answer_count else max(1, len(final_part_a) - 2)

    return {
        'header': {
            'title': 'PREDICTED QUESTION PAPER',
            'subject': subject_name or 'General',
            'time': '3 Hours',
            'max_marks': 75
        },
        'part_a': {
            'instructions': f'Answer any {answer_count} questions. Each question carries {low_mark_value} marks.',
            'questions': numbered_part_a,
            'marks_summary': f'({answer_count}×{low_mark_value}={answer_count * low_mark_value} marks)'
        },
        'part_b': {
            'instructions': f'Answer all questions. Each question carries {high_mark_value} marks.',
            'questions': numbered_part_b,
            'marks_summary': f'({len(final_part_b)}×{high_mark_value}={part_b_total} marks)'
        },
        'total_marks': part_a_total + part_b_total
    }

def _get_marks(question):
    return question.get('marks')
