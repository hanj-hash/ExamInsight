import random
import re
from collections import Counter, defaultdict


def num_to_word(n):
    words = {
        1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five',
        6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten',
        11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen'
    }
    return words.get(n, str(n))


def normalize_part_name(part_str):
    if not part_str:
        return 'Part A'
    p = str(part_str).strip()
    if p.upper() in ['A', 'B', 'C', 'D', 'E']:
        return f'Part {p.upper()}'
    match = re.match(r'^(Part\s+[A-Za-z0-9]+|Section\s+[A-Za-z0-9]+|Module\s+[I|V|X|\d]+)', p, re.IGNORECASE)
    if match:
        return match.group(1).title()
    return p.title()


def infer_paper_structure(questions_queryset=None, all_q_objects=None, papers_metadata=None):
    """
    Infers the exact section structure, question counts, option styles, and marks
    by analyzing the uploaded papers and questions for the subject.
    """
    if questions_queryset is not None and hasattr(questions_queryset, 'select_related'):
        papers = list(set(q.paper for q in questions_queryset.select_related('paper')))
        paper_structures = []

        for p in papers:
            p_qs = [q for q in questions_queryset if q.paper_id == p.id]
            part_map = defaultdict(list)
            for q in p_qs:
                part_name = normalize_part_name(q.part)
                part_map[part_name].append(q)

            sec_info = {}
            for part, qlist in sorted(part_map.items()):
                distinct_qnums = sorted(list(set(q.question_number for q in qlist)))
                has_options = any(bool(q.option and q.option.strip().lower() in ['a', 'b']) for q in qlist)
                marks_list = [q.marks for q in qlist if q.marks is not None]
                common_mark = Counter(marks_list).most_common(1)[0][0] if marks_list else None
                sec_info[part] = {
                    'count': len(distinct_qnums),
                    'has_options': has_options,
                    'mark': common_mark,
                    'part_a_ans': p.part_a_answer_count
                }
            if sec_info:
                paper_structures.append(sec_info)

        if paper_structures:
            all_sections = sorted(list(set(sec for ps in paper_structures for sec in ps.keys())))
            consensus_sections = []

            for sec in all_sections:
                counts = [ps[sec]['count'] for ps in paper_structures if sec in ps]
                has_opts = [ps[sec]['has_options'] for ps in paper_structures if sec in ps]
                marks = [ps[sec]['mark'] for ps in paper_structures if sec in ps and ps[sec]['mark'] is not None]
                part_a_ans_list = [ps[sec]['part_a_ans'] for ps in paper_structures if sec in ps and ps[sec].get('part_a_ans')]

                avg_count = Counter(counts).most_common(1)[0][0] if counts else 10
                consensus_opts = Counter(has_opts).most_common(1)[0][0] if has_opts else False
                consensus_mark = Counter(marks).most_common(1)[0][0] if marks else 1
                consensus_part_a_ans = Counter(part_a_ans_list).most_common(1)[0][0] if part_a_ans_list else None

                consensus_sections.append({
                    'name': sec,
                    'count': avg_count,
                    'has_options': consensus_opts,
                    'mark': consensus_mark,
                    'part_a_ans': consensus_part_a_ans
                })

            if consensus_sections:
                return consensus_sections

    # Fallback to inspecting all_q_objects if queryset was not provided
    if all_q_objects:
        parts_present = sorted(list(set(normalize_part_name(q.get('part', 'Part A')) for q in all_q_objects)))
        if 'Part C' in parts_present:
            return [
                {'name': 'Part A', 'count': 10, 'has_options': False, 'mark': 1, 'part_a_ans': 8},
                {'name': 'Part B', 'count': 8, 'has_options': False, 'mark': 2, 'part_a_ans': None},
                {'name': 'Part C', 'count': 4, 'has_options': False, 'mark': 5, 'part_a_ans': None},
            ]

    # Default standard 2-part structure
    return [
        {'name': 'Part A', 'count': 12, 'has_options': False, 'mark': 3, 'part_a_ans': 10},
        {'name': 'Part B', 'count': 5, 'has_options': True, 'mark': 9, 'part_a_ans': None},
    ]


def generate_predicted_paper(priority_ranked_topics, subject_name='', papers_metadata=None, questions_queryset=None):
    """
    Generates a predicted paper adapting dynamically to the paper format of the uploaded course:
    - Automatically detects whether the paper has 2 parts, 3 parts (Part A, B, C), or more.
    - Determines if sections contain sequential questions or Either/Or choice questions.
    - Determines marks, answer requirements, and weightage summaries.
    - Pulls high-probability, diverse questions without duplication.
    """
    all_q_objects = []
    for topic in priority_ranked_topics:
        for q in topic.get('questions', []):
            q_copy = dict(q)
            q_copy['topic_name'] = topic.get('topic_name', 'General Topic')
            q_copy['priority_label'] = topic.get('priority_label', 'MEDIUM')
            all_q_objects.append(q_copy)

    # Infer the structural blueprint from uploaded papers
    inferred_sections = infer_paper_structure(
        questions_queryset=questions_queryset,
        all_q_objects=all_q_objects,
        papers_metadata=papers_metadata
    )

    # Determine if this paper is the 30-weightage MGU PG pattern (marks 1, 2, 5 across Parts A, B, C)
    has_part_c = any(s['name'].upper().endswith('C') or 'PART C' in s['name'].upper() for s in inferred_sections)
    marks_profile = [s['mark'] for s in inferred_sections]
    is_mgu_weightage = has_part_c and (marks_profile == [1, 2, 5] or all(m in [1, 2, 5] for m in marks_profile if m))

    global_seen_texts = set()
    current_q_num = 1
    sections_output = []
    total_paper_marks = 0

    for s_idx, sec_info in enumerate(inferred_sections):
        sec_name = sec_info['name']
        sec_count = sec_info['count']
        has_opts = sec_info['has_options']
        sec_mark = sec_info['mark'] or 1
        part_a_ans = sec_info.get('part_a_ans')

        # Filter candidate questions suitable for this section
        candidates = []
        for q in all_q_objects:
            q_part = normalize_part_name(q.get('part', ''))
            q_norm = re.sub(r'\s+', ' ', q['text'].lower().strip())
            if q_norm in global_seen_texts:
                continue

            # Prioritize matching section name or matching marks
            score = 0
            if q_part.upper() == sec_name.upper():
                score += 10
            elif sec_name.upper() in q_part.upper():
                score += 8
            if q.get('marks') == sec_mark:
                score += 5
            candidates.append((score, q))

        # Sort candidates: highest score first, preserving topic priority ranking
        candidates.sort(key=lambda x: x[0], reverse=True)
        sec_pool = [c[1] for c in candidates]

        # Determine section answer count and instructions
        is_part_a = bool(sec_name.upper().endswith('A') or 'PART A' in sec_name.upper())
        is_part_b = bool(sec_name.upper().endswith('B') or 'PART B' in sec_name.upper())
        is_part_c = bool(sec_name.upper().endswith('C') or 'PART C' in sec_name.upper())

        if is_mgu_weightage:
            if is_part_a:
                sec_display_name = 'Part A (Short Answer Questions)'
                ans_count = part_a_ans or 8
                instructions = f'Answer any {num_to_word(ans_count)} questions. Weight 1 each.'
                marks_summary = f'({ans_count} × 1 = {ans_count} weightage)'
                sec_total = ans_count * 1
            elif is_part_b:
                sec_display_name = 'Part B (Short Essay/Problems)'
                ans_count = 6
                instructions = f'Answer any {num_to_word(ans_count)} questions. Weight 2 each.'
                marks_summary = f'({ans_count} × 2 = {ans_count * 2} weightage)'
                sec_total = ans_count * 2
            elif is_part_c:
                sec_display_name = 'Part C (Essay Type Questions)'
                ans_count = 2
                instructions = f'Answer any {num_to_word(ans_count)} questions. Weight 5 each.'
                marks_summary = f'({ans_count} × 5 = {ans_count * 5} weightage)'
                sec_total = ans_count * 5
            else:
                sec_display_name = sec_name
                ans_count = sec_count
                instructions = f'Answer all questions. Weight {sec_mark} each.'
                marks_summary = f'({ans_count} × {sec_mark} = {ans_count * sec_mark} weightage)'
                sec_total = ans_count * sec_mark
        else:
            sec_display_name = sec_name
            if has_opts:
                instructions = f'Answer all questions. Each question carries {sec_mark} marks.'
                marks_summary = f'({sec_count} × {sec_mark} = {sec_count * sec_mark} marks)'
                sec_total = sec_count * sec_mark
            else:
                ans_count = part_a_ans if (is_part_a and part_a_ans) else (sec_count - 2 if sec_count > 6 else sec_count)
                if ans_count < sec_count:
                    instructions = f'Answer any {ans_count} questions. Each question carries {sec_mark} marks.'
                    marks_summary = f'({ans_count} × {sec_mark} = {ans_count * sec_mark} marks)'
                    sec_total = ans_count * sec_mark
                else:
                    instructions = f'Answer all questions. Each question carries {sec_mark} marks.'
                    marks_summary = f'({sec_count} × {sec_mark} = {sec_count * sec_mark} marks)'
                    sec_total = sec_count * sec_mark

        total_paper_marks += sec_total

        # Assemble the questions
        picked_questions = []

        if has_opts:
            # Questions with Either/Or choices (Option a vs Option b)
            # Group candidate questions by topic for natural either/or pairs
            topic_groups = defaultdict(list)
            for q in sec_pool:
                t_name = q.get('topic_name', 'General Topic')
                topic_groups[t_name].append(q)

            # Build pairs
            available_topics = list(topic_groups.keys())
            pair_idx = 0

            while len(picked_questions) < sec_count and available_topics:
                t_name = available_topics.pop(0)
                qs_in_t = topic_groups[t_name]

                # Filter unused questions
                fresh_qs = [q for q in qs_in_t if re.sub(r'\s+', ' ', q['text'].lower().strip()) not in global_seen_texts]
                if len(fresh_qs) >= 2:
                    q_a = fresh_qs[0]
                    q_b = fresh_qs[1]
                    global_seen_texts.add(re.sub(r'\s+', ' ', q_a['text'].lower().strip()))
                    global_seen_texts.add(re.sub(r'\s+', ' ', q_b['text'].lower().strip()))
                    picked_questions.append({
                        'question_number': current_q_num,
                        'option_a_text': q_a['text'],
                        'option_b_text': q_b['text'],
                        'topic_name': t_name,
                        'priority_label': q_a.get('priority_label', 'HIGH')
                    })
                    current_q_num += 1

            # If still need pairs, take any remaining from pool
            unused_pool = [q for q in sec_pool if re.sub(r'\s+', ' ', q['text'].lower().strip()) not in global_seen_texts]
            while len(picked_questions) < sec_count and len(unused_pool) >= 2:
                q_a = unused_pool.pop(0)
                q_b = unused_pool.pop(0)
                global_seen_texts.add(re.sub(r'\s+', ' ', q_a['text'].lower().strip()))
                global_seen_texts.add(re.sub(r'\s+', ' ', q_b['text'].lower().strip()))
                picked_questions.append({
                    'question_number': current_q_num,
                    'option_a_text': q_a['text'],
                    'option_b_text': q_b['text'],
                    'topic_name': q_a.get('topic_name', 'General Topic'),
                    'priority_label': q_a.get('priority_label', 'MEDIUM')
                })
                current_q_num += 1

        else:
            # Sequential single questions (1., 2., 3., etc.)
            # Pick from topics in priority order
            for q in sec_pool:
                if len(picked_questions) >= sec_count:
                    break
                norm = re.sub(r'\s+', ' ', q['text'].lower().strip())
                if norm not in global_seen_texts:
                    global_seen_texts.add(norm)
                    picked_questions.append({
                        'question_number': current_q_num,
                        'text': q['text'],
                        'topic_name': q.get('topic_name', 'General Topic'),
                        'priority_label': q.get('priority_label', 'MEDIUM')
                    })
                    current_q_num += 1

            # Fallback if not enough distinct candidates in filtered pool: fill from any unused
            if len(picked_questions) < sec_count:
                for q in all_q_objects:
                    if len(picked_questions) >= sec_count:
                        break
                    norm = re.sub(r'\s+', ' ', q['text'].lower().strip())
                    if norm not in global_seen_texts:
                        global_seen_texts.add(norm)
                        picked_questions.append({
                            'question_number': current_q_num,
                            'text': q['text'],
                            'topic_name': q.get('topic_name', 'General Topic'),
                            'priority_label': q.get('priority_label', 'LOW')
                        })
                        current_q_num += 1

        sections_output.append({
            'name': sec_display_name,
            'instructions': instructions,
            'marks_summary': marks_summary,
            'questions': picked_questions
        })

    # Build final response object
    part_a = sections_output[0] if len(sections_output) > 0 else {'instructions': '', 'questions': [], 'marks_summary': ''}
    part_b = sections_output[1] if len(sections_output) > 1 else {'instructions': '', 'questions': [], 'marks_summary': ''}

    return {
        'header': {
            'title': 'PREDICTED QUESTION PAPER',
            'subject': subject_name.upper() if subject_name else 'GENERAL',
            'time': '3 Hours',
            'max_marks': total_paper_marks
        },
        'sections': sections_output,
        'part_a': {
            'instructions': part_a['instructions'],
            'questions': part_a['questions'],
            'marks_summary': part_a['marks_summary']
        },
        'part_b': {
            'instructions': part_b['instructions'],
            'questions': part_b['questions'],
            'marks_summary': part_b['marks_summary']
        },
        'total_marks': total_paper_marks
    }


def generate_predicted_paper_data(all_questions, subject_name=''):
    """Fallback simple predicted paper generator for direct raw question list input."""
    return generate_predicted_paper(
        [{'topic_name': 'General', 'questions': all_questions}],
        subject_name=subject_name
    )