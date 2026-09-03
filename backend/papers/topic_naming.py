# Maps common technical keywords/phrases to clean, human-readable topic names.
# Matched against a cluster's top_terms (checked in order - first match wins).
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
]


def generate_topic_name(top_terms):
    terms_lower = [t.lower() for t in top_terms]

    for keywords, label in TOPIC_NAME_MAP:
        # Exact word match only - split each term into words, compare directly
        # (prevents 'class' from matching inside 'classification', etc.)
        for term in terms_lower:
            term_words = term.split()
            if any(kw == w for w in term_words for kw in keywords):
                return label

    if not top_terms:
        return 'General Topic'

    cleaned_terms = [t.title() for t in top_terms[:2] if len(t) > 2]
    return ' & '.join(cleaned_terms) if cleaned_terms else 'General Topic'