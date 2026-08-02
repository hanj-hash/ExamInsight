from sklearn.metrics import silhouette_score
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import KMeans
import numpy as np


CUSTOM_STOPWORDS = [
    'explain', 'describe', 'define', 'discuss', 'write', 'note', 'notes',
    'various', 'different', 'detail', 'example', 'examples', 'following',
    'give', 'list', 'basic', 'brief', 'briefly'
]


def cluster_questions(questions, n_clusters=None):
    """
    Groups questions into topic clusters based on text similarity.

    questions: list of dicts with at least 'id' and 'text' keys
    n_clusters: number of clusters to form (auto-calculated if None)

    Returns: list of dicts with 'id' and 'cluster' (cluster number)
    """
    if len(questions) < 2:
        return [{'id': q['id'], 'cluster': 0} for q in questions]

    texts = [q['text'] for q in questions]

    all_stopwords = list(TfidfVectorizer(stop_words='english').get_stop_words()) + CUSTOM_STOPWORDS
    vectorizer = TfidfVectorizer(stop_words=all_stopwords, max_features=200, ngram_range=(1, 2), min_df=1)
    vectors = vectorizer.fit_transform(texts)

    if n_clusters is None:
        n_clusters = max(2, min(10, int(np.sqrt(len(questions) / 2))))

    n_clusters = min(n_clusters, len(questions))

    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    cluster_labels = kmeans.fit_predict(vectors)

    results = []
    for i, q in enumerate(questions):
        results.append({
            'id': q['id'],
            'cluster': int(cluster_labels[i])
        })

    return results


def get_top_terms_per_cluster(questions, cluster_assignments, n_terms=5):
    """
    For each cluster, find the most representative words/terms.
    """
    texts = [q['text'] for q in questions]

    all_stopwords = list(TfidfVectorizer(stop_words='english').get_stop_words()) + CUSTOM_STOPWORDS
    vectorizer = TfidfVectorizer(stop_words=all_stopwords, max_features=200, ngram_range=(1, 2), min_df=1)
    vectors = vectorizer.fit_transform(texts)
    feature_names = vectorizer.get_feature_names_out()

    cluster_ids = sorted(set(c['cluster'] for c in cluster_assignments))
    cluster_terms = {}

    for cluster_id in cluster_ids:
        indices = [i for i, c in enumerate(cluster_assignments) if c['cluster'] == cluster_id]
        if not indices:
            continue

        cluster_vector = vectors[indices].mean(axis=0)
        cluster_vector = np.ravel(np.asarray(cluster_vector))

        top_indices = cluster_vector.argsort()[-n_terms:][::-1]
        top_terms = [feature_names[i] for i in top_indices]
        cluster_terms[cluster_id] = top_terms

    return cluster_terms


def evaluate_clustering(questions, cluster_assignments):
    """
    Calculates silhouette score to measure cluster quality.
    Score ranges from -1 (bad) to +1 (well-separated clusters).
    """
    if len(questions) < 3:
        return None

    texts = [q['text'] for q in questions]

    all_stopwords = list(TfidfVectorizer(stop_words='english').get_stop_words()) + CUSTOM_STOPWORDS
    vectorizer = TfidfVectorizer(stop_words=all_stopwords, max_features=200, ngram_range=(1, 2), min_df=1)
    vectors = vectorizer.fit_transform(texts)

    labels = [c['cluster'] for c in cluster_assignments]

    if len(set(labels)) < 2 or len(set(labels)) >= len(questions):
        return None

    score = silhouette_score(vectors, labels)
    return round(float(score), 3)