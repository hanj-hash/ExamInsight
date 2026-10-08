import re
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import AgglomerativeClustering
from sklearn.metrics import silhouette_score
from sklearn.metrics.pairwise import cosine_similarity

# Extended Domain-Specific Stopwords for Data Structures & Algorithms
DS_ALGO_STOPWORDS = [
    # Command & Interrogative Words
    'explain', 'describe', 'define', 'discuss', 'write', 'note', 'notes',
    'various', 'different', 'detail', 'example', 'examples', 'following',
    'give', 'list', 'basic', 'brief', 'briefly', 'what', 'how', 'why',
    'compare', 'differentiate', 'distinguish', 'state', 'illustrate', 'construct',
    'find', 'evaluate', 'represent', 'show', 'perform', 'analyze', 'calculate',
    
    # Generic Computer Science & Exam Verbiage (stops mega-cluster formation)
    'algorithm', 'algorithms', 'method', 'methods', 'approach', 'technique',
    'techniques', 'solution', 'procedure', 'process', 'program', 'implementation',
    'code', 'pseudocode', 'psuedocode', 'problem', 'problems', 'concept',
    'concepts', 'type', 'types', 'case', 'cases', 'used', 'using', 'use', 'uses',
    'operation', 'operations', 'time', 'complexity', 'complexities', 'general',
    'strategy', 'abstraction', 'control', 'suitable', 'given', 'element', 'elements'
]

def clean_question_text(text):
    """
    Fixes smashed text (e.g., 'examples4. a) Explain...') and normalizes whitespace.
    """
    if not text:
        return ""
    # Separate numbers attached directly to words like 'examples4' -> 'examples 4'
    text = re.sub(r'([a-zA-Z])(\d+[\.\)])', r'\1 \2', text)
    # Remove inline sub-question markers like '4. a)' embedded in text
    text = re.sub(r'\b\d+[\.\)]\s*[a-b][\.\)]', '', text, flags=re.IGNORECASE)
    # Remove extra whitespace
    return ' '.join(text.split())

def cluster_questions(questions, n_clusters=None, subject_name='', similarity_threshold=0.20):
    """
    Clusters questions using Agglomerative Clustering with Cosine Distance.
    Prevents artificial catch-all clusters by using distance thresholding.
    """
    if len(questions) < 2:
        return [{'id': q['id'], 'cluster': 0, 'relevance_score': 1.0} for q in questions]

    texts = [clean_question_text(q['text']) for q in questions]

    subject_words = [w.lower() for w in subject_name.split() if len(w) > 2]
    all_stopwords = list(TfidfVectorizer(stop_words='english').get_stop_words()) + DS_ALGO_STOPWORDS + subject_words

    # TF-IDF Vectorization with sublinear scaling
    vectorizer = TfidfVectorizer(
        stop_words=all_stopwords,
        max_features=500,
        ngram_range=(1, 2),
        min_df=1,
        sublinear_tf=True
    )
    
    try:
        vectors = vectorizer.fit_transform(texts).toarray()
    except ValueError:
        # Guard: Triggers if vocabulary is completely empty after stopwords
        return [{'id': q['id'], 'cluster': 0, 'relevance_score': 1.0} for q in questions]

    # Guard: Find any questions that became all zeros after stopword filtering
    zero_rows = np.where(~vectors.any(axis=1))[0]
    if len(zero_rows) > 0:
        # Inject a tiny invisible fraction so Cosine calculation doesn't divide by zero
        vectors[zero_rows, 0] = 1e-5

    # Agglomerative Clustering using Cosine Distance
    try:
        clustering_model = AgglomerativeClustering(
            n_clusters=None,
            distance_threshold=0.75,
            metric='cosine',
            linkage='average'
        )
        cluster_labels = clustering_model.fit_predict(vectors)
    except Exception:
        # Guard: Safe fallback if clustering fails mathematically
        cluster_labels = np.zeros(len(questions), dtype=int)

    # Calculate cluster centroids
    unique_clusters = set(cluster_labels)
    centroids = {}
    for c_id in unique_clusters:
        member_indices = [i for i, lbl in enumerate(cluster_labels) if lbl == c_id]
        centroids[c_id] = vectors[member_indices].mean(axis=0).reshape(1, -1)

    # Compute similarity score for each question relative to its cluster centroid
    raw_assignments = []
    for i, q in enumerate(questions):
        c_id = int(cluster_labels[i])
        question_vec = vectors[i].reshape(1, -1)
        sim_score = float(cosine_similarity(question_vec, centroids[c_id])[0][0])
        
        raw_assignments.append({
            'id': q['id'],
            'cluster': c_id,
            'relevance_score': round(sim_score, 3)
        })

    # Filter out weak outlier questions below the similarity threshold
    filtered_assignments = [
        item for item in raw_assignments if item['relevance_score'] >= similarity_threshold
    ]

    return filtered_assignments if filtered_assignments else raw_assignments

def get_top_terms_per_cluster(questions, cluster_assignments, n_terms=3, subject_name=''):
    """
    Extracts high-value representative topic titles for each cluster.
    """
    if not questions or not cluster_assignments:
        return {}
        
    texts = [clean_question_text(q['text']) for q in questions]

    subject_words = [w.lower() for w in subject_name.split() if len(w) > 2]
    all_stopwords = list(TfidfVectorizer(stop_words='english').get_stop_words()) + DS_ALGO_STOPWORDS + subject_words

    vectorizer = TfidfVectorizer(
        stop_words=all_stopwords,
        max_features=500,
        ngram_range=(1, 2),
        min_df=1,
        sublinear_tf=True
    )
    
    try:
        vectors = vectorizer.fit_transform(texts)
        feature_names = vectorizer.get_feature_names_out()
    except ValueError:
        # Guard: Triggers if vocabulary is completely empty after stopwords
        return {c['cluster']: ["Core Concepts"] for c in cluster_assignments}

    cluster_ids = sorted(set(c['cluster'] for c in cluster_assignments))
    cluster_terms = {}

    for cluster_id in cluster_ids:
        indices = [i for i, c in enumerate(cluster_assignments) if c['cluster'] == cluster_id]
        if not indices:
            continue

        cluster_vector = vectors[indices].mean(axis=0)
        cluster_vector = np.ravel(np.asarray(cluster_vector))

        top_indices = cluster_vector.argsort()[-n_terms:][::-1]
        top_terms = [feature_names[i].title() for i in top_indices if cluster_vector[i] > 0]
        
        cluster_terms[cluster_id] = top_terms if top_terms else ["Core Concepts"]

    return cluster_terms

def evaluate_clustering(questions, cluster_assignments):
    """
    Calculates silhouette score to evaluate cluster quality.
    """
    if len(questions) < 3:
        return None

    texts = [clean_question_text(q['text']) for q in questions]

    all_stopwords = list(TfidfVectorizer(stop_words='english').get_stop_words()) + DS_ALGO_STOPWORDS
    
    try:
        vectorizer = TfidfVectorizer(stop_words=all_stopwords, max_features=300, ngram_range=(1, 2), min_df=1)
        vectors = vectorizer.fit_transform(texts)

        labels = [c['cluster'] for c in cluster_assignments]

        if len(set(labels)) < 2 or len(set(labels)) >= len(questions):
            return None

        score = silhouette_score(vectors, labels)
        return round(float(score), 3)
    except Exception:
        return None