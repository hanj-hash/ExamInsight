def calculate_topic_priority(clusters_output):
    """
    Takes the clustering output and calculates a priority score per topic/cluster.

    Priority is based on:
    - How many distinct papers/years the topic appeared in (spread)
    - Total number of questions for that topic (repetition)

    Returns clusters enriched with priority info, sorted by priority (high to low).
    """
    enriched_clusters = []

    for cluster in clusters_output:
        questions = cluster['questions']
        total_questions = len(questions)

        # Count distinct papers this topic appeared in
        distinct_papers = set(q['paper'] for q in questions)
        paper_count = len(distinct_papers)

        # Simple priority score: papers appeared in matters most (recurrence across years),
        # question count is a secondary signal (some years ask more on same topic)
        priority_score = (paper_count * 10) + total_questions

        # Human-readable priority label
        if paper_count >= 3:
            priority_label = 'High'
        elif paper_count == 2:
            priority_label = 'Medium'
        else:
            priority_label = 'Low'

        enriched_clusters.append({
            'cluster_id': cluster['cluster_id'],
            'topic_name': cluster.get('topic_name', 'General Topic'),
            'top_terms': cluster['top_terms'],
            'total_questions': total_questions,
            'appeared_in_papers': paper_count,
            'paper_names': list(distinct_papers),
            'priority_score': priority_score,
            'priority_label': priority_label,
            'questions': questions
        })

    # Sort by priority score, highest first
    enriched_clusters.sort(key=lambda x: x['priority_score'], reverse=True)

    return enriched_clusters