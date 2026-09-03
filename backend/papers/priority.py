def calculate_topic_priority(clusters_output):
    """
    Calculates priority per topic, merging same-named clusters, and generates
    a human-readable explanation for why each topic is ranked where it is.
    """
    merged = {}

    for cluster in clusters_output:
        name = cluster.get('topic_name', 'General Topic')
        if name not in merged:
            merged[name] = {
                'topic_name': name,
                'top_terms': cluster['top_terms'],
                'questions': []
            }
        merged[name]['questions'].extend(cluster['questions'])

    enriched_clusters = []
    for name, data in merged.items():
        questions = data['questions']
        total_questions = len(questions)
        distinct_papers = set(q['paper'] for q in questions)
        paper_count = len(distinct_papers)

        # Marks breakdown (how many times this topic appeared at each mark value)
        marks_seen = [q.get('marks') for q in questions if q.get('marks')]
        high_marks_count = len([m for m in marks_seen if m >= 9])

        priority_score = (paper_count * 10) + total_questions

        if paper_count >= 3:
            priority_label = 'High'
        elif paper_count == 2:
            priority_label = 'Medium'
        else:
            priority_label = 'Low'

        enriched_clusters.append({
            'topic_name': name,
            'top_terms': data['top_terms'],
            'total_questions': total_questions,
            'appeared_in_papers': paper_count,
            'paper_names': list(distinct_papers),
            'high_marks_count': high_marks_count,
            'priority_score': priority_score,
            'priority_label': priority_label,
            'questions': questions
        })

    enriched_clusters.sort(key=lambda x: x['priority_score'], reverse=True)

    # Normalize to 0-100 scale using the actual max score in THIS dataset,
    # and attach a plain-language explanation to each topic
    if enriched_clusters:
        max_score = enriched_clusters[0]['priority_score']
        for topic in enriched_clusters:
            topic['confidence_score'] = round((topic['priority_score'] / max_score) * 100) if max_score > 0 else 0

            reasons = []
            reasons.append(f"Appeared in {topic['appeared_in_papers']} of the uploaded papers")
            reasons.append(f"{topic['total_questions']} total questions across those papers")
            if topic['high_marks_count'] > 0:
                reasons.append(f"Asked as a high-value (9-mark) question {topic['high_marks_count']} time{'s' if topic['high_marks_count'] != 1 else ''}")
            topic['priority_reasons'] = reasons

    return enriched_clusters