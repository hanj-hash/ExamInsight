def generate_study_plan(priority_ranked_topics):
    """
    Generates a recommended study order by combining:
    - Priority (how often a topic recurs across papers)
    - Difficulty (dominant difficulty level of questions in that topic)

    Order logic: High priority + Hard difficulty studied first (biggest risk if skipped),
    then High priority + Easy/Medium, then Medium priority, then Low priority last.
    """
    plan = []

    for topic in priority_ranked_topics:
        questions = topic['questions']

        # Determine dominant difficulty for this topic (most common label among its questions)
        difficulty_counts = {'Easy': 0, 'Medium': 0, 'Hard': 0}
        for q in questions:
            diff = q.get('difficulty')
            if diff in difficulty_counts:
                difficulty_counts[diff] += 1

        dominant_difficulty = max(difficulty_counts, key=difficulty_counts.get) \
            if any(difficulty_counts.values()) else 'Unknown'

        # Weight: priority matters most, difficulty breaks ties (harder = study sooner)
        difficulty_weight = {'Hard': 3, 'Medium': 2, 'Easy': 1, 'Unknown': 0}
        study_urgency = topic['priority_score'] + difficulty_weight.get(dominant_difficulty, 0)

        # Rough time estimate: harder + more questions = more study time needed
        base_minutes = {'Hard': 40, 'Medium': 25, 'Easy': 15, 'Unknown': 20}
        estimated_minutes = base_minutes.get(dominant_difficulty, 20) + (len(questions) * 2)

        plan.append({
            'topic_name': topic.get('topic_name', 'General Topic'),
            'priority_label': topic['priority_label'],
            'dominant_difficulty': dominant_difficulty,
            'total_questions': topic['total_questions'],
            'appeared_in_papers': topic['appeared_in_papers'],
            'study_urgency_score': study_urgency,
            'estimated_minutes': estimated_minutes,
            'sample_questions': [q['text'] for q in questions[:2]]  # just 2 examples per topic
        })

    # Sort by urgency - highest first
    plan.sort(key=lambda x: x['study_urgency_score'], reverse=True)

    # Add explicit study order numbers and running total time
    running_total = 0
    for i, item in enumerate(plan):
        item['study_order'] = i + 1
        running_total += item['estimated_minutes']
        item['cumulative_minutes'] = running_total

    return {
        'total_topics': len(plan),
        'total_estimated_minutes': running_total,
        'total_estimated_hours': round(running_total / 60, 1),
        'study_plan': plan
    }