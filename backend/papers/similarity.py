from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

CUSTOM_STOPWORDS = [
    'explain', 'describe', 'define', 'discuss', 'write', 'note', 'notes',
    'various', 'different', 'detail', 'example', 'examples', 'following',
    'give', 'list', 'basic', 'brief', 'briefly' , 'use', 'using'
]


def find_similar_questions(questions, threshold=0.6, subject_name=''):
    if len(questions) < 2:
        return []

    subject_words = [w.lower() for w in subject_name.split() if len(w) > 2]
    extra_stopwords = CUSTOM_STOPWORDS + subject_words

    texts = [q['text'] for q in questions]

    all_stopwords = list(TfidfVectorizer(stop_words='english').get_stop_words()) + extra_stopwords
    vectorizer = TfidfVectorizer(stop_words=all_stopwords, max_features=200, ngram_range=(1, 2), min_df=1)
    vectors = vectorizer.fit_transform(texts)

    similarity_matrix = cosine_similarity(vectors)

    matches = []
    seen_pairs = set()

    for i in range(len(questions)):
        for j in range(i + 1, len(questions)):
            score = similarity_matrix[i][j]

            if score >= threshold:
                # Avoid flagging a question as "duplicate" of itself across identical re-uploads
                # (same paper name + same question number = likely literal duplicate, still valid to show)
                pair_key = tuple(sorted([questions[i]['id'], questions[j]['id']]))
                if pair_key in seen_pairs:
                    continue
                seen_pairs.add(pair_key)

                matches.append({
                    'question_1': {
                        'id': questions[i]['id'],
                        'text': questions[i]['text'],
                        'paper': questions[i]['paper'],
                        'year': questions[i].get('year'),
                        'marks': questions[i].get('marks'),
                        'question_number': questions[i]['question_number']
                    },
                    'question_2': {
                        'id': questions[j]['id'],
                        'text': questions[j]['text'],
                        'paper': questions[j]['paper'],
                        'year': questions[j].get('year'),
                        'marks': questions[i].get('marks'),
                        'question_number': questions[j]['question_number']
                    },
                    'similarity_score': round(float(score), 3)
                })

    # Sort by highest similarity first (most confident matches at top)
    matches.sort(key=lambda x: x['similarity_score'], reverse=True)

    return matches
