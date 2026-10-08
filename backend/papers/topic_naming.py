# Maps common technical & domain keywords/phrases to clean, human-readable topic names.
TOPIC_NAME_MAP = [
    (['memory', 'cache', 'ram', 'rom', 'access'], 'Memory Systems'),
    (['boolean', 'expression', 'kmap', 'k-map', 'algebra'], 'Boolean Algebra & K-Map'),
    (['code', 'ebcdic', 'ascii', 'hamming', 'bcd', 'parity'], 'Data Codes & Error Detection'),
    (['shift', 'register', 'registers', 'flipflop', 'flip-flop'], 'Shift Registers & Flip-Flops'),
    (['parallel', 'processor', 'processors', 'vector', 'simd'], 'Parallel Processing'),
    (['interconnection', 'multiprocessor', 'multiprocessors'], 'Multiprocessor Architecture'),
    (['pipelining', 'pipeline', 'hazards'], 'Pipelining'),
    (['diagram', 'uml', 'class', 'activity', 'interaction'], 'UML & System Diagrams'),
    (['testing', 'unit testing', 'integration'], 'Software Testing'),
    (['oriented', 'design', 'object'], 'Object-Oriented Design'),
    (['agile', 'process', 'software', 'requirement', 'requirements'], 'Software Process & Requirements'),
    (['addressing', 'addressing modes'], 'Addressing Modes'),
    (['interrupt', 'interrupts', 'service routine'], 'Interrupts & I/O'),
    (['risc', 'functional units', 'computer organi'], 'Computer Architecture Basics'),
    # Psychology topics
    (['personality', 'traits', 'type', 'id', 'ego', 'superego'], 'Personality Theory & Structure'),
    (['projective', 'inkblot', 'tat', 'assessment', 'tests'], 'Projective Personality Tests'),
    (['bandura', 'observational', 'modelling', 'vicarious'], 'Social Learning Theory (Bandura)'),
    (['freud', 'psychoanalytic', 'freudian', 'unconscious'], 'Freudian Psychoanalysis'),
    (['erikson', 'psychosocial', 'stages', 'identity'], 'Erikson Psychosocial Stages'),
    (['cattell', 'factor', '16pf', 'source'], 'Cattell Trait Theory'),
    (['rogers', 'unconditional', 'self-actualization', 'congruence'], 'Carl Rogers Self Theory'),
    (['maslow', 'hierarchy', 'needs', 'actualizing'], 'Maslow Needs Hierarchy'),
    (['reinforcement', 'schedules', 'skinner', 'operant', 'conditioning'], 'Reinforcement & Conditioning'),
    (['locus', 'control', 'internal', 'external'], 'Locus of Control'),
    (['objective', 'questionnaire', 'mmpi', 'inventory'], 'Objective Personality Tests'),
    (['big five', 'openness', 'conscientiousness', 'agreeableness'], 'Big Five Personality'),
    (['environment', 'nurture', 'nature', 'heredity', 'biological'], 'Nature vs Nurture'),
    (['developmental', 'stage', 'growth', 'development'], 'Developmental Psychology'),
]


def generate_topic_name(top_terms):
    """
    Convert a list of top TF-IDF terms into a human-readable topic label.
    Uses a keyword map first, then falls back to deduplicating the raw terms.
    """
    if not top_terms:
        return 'General Topic'

    terms_lower = [t.lower().strip() for t in top_terms if t]

    # Step 1: Try keyword map first
    for keywords, label in TOPIC_NAME_MAP:
        for term in terms_lower:
            term_words = term.split()
            if any(kw == w for w in term_words for kw in keywords):
                return label

    # Step 2: Sort terms by length DESCENDING so longer phrases absorb shorter ones
    sorted_terms = sorted(top_terms, key=lambda t: len(t), reverse=True)

    # Step 3: Deduplicate overlapping terms
    unique_terms = []
    for term in sorted_terms:
        t_clean = term.strip().title()
        if not t_clean or len(t_clean) <= 2:
            continue

        # Check if this term is a substring of an already-kept term (skip it)
        is_absorbed = any(t_clean.lower() in kept.lower() for kept in unique_terms)
        if not is_absorbed:
            unique_terms.append(t_clean)

    if not unique_terms:
        return 'General Topic'

    if len(unique_terms) == 1:
        return unique_terms[0]

    # Return two best unique terms joined
    return f"{unique_terms[0]} & {unique_terms[1]}"