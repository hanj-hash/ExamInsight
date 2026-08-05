import re

# Keyword tiers based on Bloom's Taxonomy-style complexity
EASY_KEYWORDS = ['define', 'what is', 'list', 'state', 'give', 'name']
MEDIUM_KEYWORDS = ['explain', 'describe', 'discuss', 'illustrate', 'write a note']
HARD_KEYWORDS = ['differentiate', 'distinguish', 'compare', 'analyze', 'design',
                  'solve', 'prove', 'derive', 'evaluate', 'construct', 'reduce']


def score_question_difficulty(question_text, marks=None):
    """
    Assigns a difficulty label (Easy/Medium/Hard) to a question using rule-based heuristics.

    Signals used:
    - Marks weight (higher marks = generally more complex)
    - Text length (longer = more comprehensive answer expected)
    - Keyword complexity tier (recall vs understanding vs higher-order thinking)
    - Presence of sub-parts (i), ii), a), b) etc. = compound question)

    Returns: dict with 'difficulty' label and 'score' (for transparency/debugging)
    """
    text_lower = question_text.lower()
    score = 0

    # --- Signal 1: Marks ---
    if marks:
        if marks <= 3:
            score += 1
        elif marks <= 6:
            score += 2
        else:
            score += 3

    # --- Signal 2: Text length ---
    word_count = len(question_text.split())
    if word_count <= 10:
        score += 1
    elif word_count <= 25:
        score += 2
    else:
        score += 3

    # --- Signal 3: Keyword complexity tier ---
    if any(kw in text_lower for kw in HARD_KEYWORDS):
        score += 3
    elif any(kw in text_lower for kw in MEDIUM_KEYWORDS):
        score += 2
    elif any(kw in text_lower for kw in EASY_KEYWORDS):
        score += 1

    # --- Signal 4: Sub-parts (compound question) ---
    subpart_pattern = r'\b(i|ii|iii|iv|v)\)|\b[a-d]\)'
    subpart_matches = len(re.findall(subpart_pattern, text_lower))
    if subpart_matches >= 2:
        score += 2
    elif subpart_matches == 1:
        score += 1

    # --- Final classification based on total score ---
    # Max possible score: 3 (marks) + 3 (length) + 3 (keyword) + 2 (subparts) = 11
    if score <= 4:
        difficulty = 'Easy'
    elif score <= 7:
        difficulty = 'Medium'
    else:
        difficulty = 'Hard'

    return {
        'difficulty': difficulty,
        'score': score
    }