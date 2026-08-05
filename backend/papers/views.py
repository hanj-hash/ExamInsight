from .similarity import find_similar_questions
from .difficulty import score_question_difficulty
from .priority import calculate_topic_priority
from .clustering import cluster_questions, get_top_terms_per_cluster, evaluate_clustering
from .extraction import extract_text_from_pdf, split_into_questions, clean_text
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Paper, Question, Topic
from .serializers import PaperSerializer, QuestionSerializer, TopicSerializer
from .extraction import extract_text_from_pdf, split_into_questions


class PaperViewSet(viewsets.ModelViewSet):
    queryset = Paper.objects.all()
    serializer_class = PaperSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user if self.request.user.is_authenticated else None)

    @action(detail=True, methods=['post'])
    def extract_questions(self, request, pk=None):
        """
        Custom endpoint: POST /api/papers/{id}/extract_questions/
        Reads the uploaded PDF, extracts questions, saves them to DB.
        """
        paper = self.get_object()

        if not paper.file:
            return Response({'error': 'No file attached to this paper'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            text = extract_text_from_pdf(paper.file.path)
            text = clean_text(text)
            questions_data = split_into_questions(text)

            # Clear existing questions for this paper (avoid duplicates on re-run)
            paper.questions.all().delete()

            created_questions = []
            for q in questions_data:
                question = Question.objects.create(
                    paper=paper,
                    text=q['text'],
                    question_number=q['question_number'],
                    part=q.get('part', ''),
                    option=q.get('option'),
                    marks=q.get('marks')
                )
                created_questions.append(question)

            serializer = QuestionSerializer(created_questions, many=True)
            return Response({
                'message': f'{len(created_questions)} questions extracted successfully',
                'questions': serializer.data
            }, status=status.HTTP_200_OK)

        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
    @action(detail=False, methods=['get'])
    def cluster_all_questions(self, request):
        """
        GET /api/papers/cluster_all_questions/
        CLusters ALL  across ALL papers by topic similarity.
        """
        all_questions = Question.objects.all()

        if not all_questions.exists():
            return Response({'error': 'No questions available to cluster'}, status=400)
        
        questions_data = [{'id': q.id, 'text': q.text} for q in all_questions]

        cluster_assignments = cluster_questions(questions_data)
        cluster_terms = get_top_terms_per_cluster(questions_data, cluster_assignments)
        silhouette = evaluate_clustering(questions_data, cluster_assignments)

        clusters_output = {}
        for assignment in cluster_assignments:
            cluster_id = assignment['cluster']
            question_obj = all_questions.get(id=assignment['id'])

            if cluster_id not in clusters_output:
                clusters_output[cluster_id] = {
                    'cluster_id' : cluster_id,
                    'top_terms': cluster_terms.get(cluster_id, []),
                    'questions' : []
                }

            clusters_output[cluster_id]['questions'].append({
                'id' : question_obj.id,
                'text' : question_obj.text,
                'paper' : question_obj.paper.subject,
                'question_number' : question_obj.question_number
            })

        return Response({
            'total_questions': len(questions_data),
            'num_clusters': len(clusters_output),
            'silhouette_score': silhouette,
            'clusters': list(clusters_output.values())
        })
    
    @action(detail=False, methods=['get'])
    def priority_report(self, request):
        """
        GET /api/papers/priority_report/?subject=Digital Logic
        Clusters questions WITHIN a subject, then ranks topics by priority.
        """
        subject_filter = request.query_params.get('subject', None)

        if subject_filter:
            all_questions = Question.objects.filter(paper__subject__icontains=subject_filter)
        else:
            all_questions = Question.objects.all()

        if not all_questions.exists():
            return Response({'error': 'No questions available for this subject'}, status=400)

        questions_data = [{'id': q.id, 'text': q.text} for q in all_questions]

        cluster_assignments = cluster_questions(questions_data)
        cluster_terms = get_top_terms_per_cluster(questions_data, cluster_assignments)

        clusters_output = {}
        for assignment in cluster_assignments:
            cluster_id = assignment['cluster']
            question_obj = all_questions.get(id=assignment['id'])

            if cluster_id not in clusters_output:
                clusters_output[cluster_id] = {
                    'cluster_id': cluster_id,
                    'top_terms': cluster_terms.get(cluster_id, []),
                    'questions': []
                }

            clusters_output[cluster_id]['questions'].append({
                'id': question_obj.id,
                'text': question_obj.text,
                'paper': question_obj.paper.subject,
                'question_number': question_obj.question_number
            })

        priority_ranked = calculate_topic_priority(list(clusters_output.values()))

        return Response({
            'subject_filter': subject_filter or 'All subjects (mixed - not recommended)',
            'total_questions': len(questions_data),
            'num_topics': len(priority_ranked),
            'priority_ranked_topics': priority_ranked
        })
    
    @action(detail=False, methods=['post'])
    def score_all_difficulty(self, request):
        """
        POST /api/papers/score_all_difficulty/
        Calculates and saves difficulty (Easy/Medium/Hard) for every question in the database.
        """
        all_questions = Question.objects.all()

        if not all_questions.exists():
            return Response({'error': 'No questions available'}, status=400)

        updated_count = 0
        results = []

        for question in all_questions:
            result = score_question_difficulty(question.text, question.marks)
            question.difficulty = result['difficulty']
            question.save()
            updated_count += 1

            results.append({
                'id': question.id,
                'text': question.text[:60] + ('...' if len(question.text) > 60 else ''),
                'marks': question.marks,
                'difficulty': result['difficulty'],
                'score': result['score']
            })

        return Response({
            'message': f'{updated_count} questions scored for difficulty',
            'results': results
        })
    
    @action(detail=False, methods=['get'])
    def repeated_questions(self, request):
        """
        GET /api/papers/repeated_questions/?subject=Digital Logic
        Detects near-duplicate questions across papers using cosine similarity on TF-IDF vectors.
        Directly strengthens priority: a question repeated across years is a very strong signal.
        """
        subject_filter = request.query_params.get('subject', None)

        if subject_filter:
            all_questions = Question.objects.filter(paper__subject__icontains=subject_filter)
        else:
            all_questions = Question.objects.all()

        if not all_questions.exists():
            return Response({'error': 'No questions available'}, status=400)

        questions_data = [
            {
                'id': q.id,
                'text': q.text,
                'paper': q.paper.subject,
                'question_number': q.question_number
            }
            for q in all_questions
        ]

        matches = find_similar_questions(questions_data, threshold=0.6)

        return Response({
            'subject_filter': subject_filter or 'All subjects',
            'total_questions_checked': len(questions_data),
            'repeated_pairs_found': len(matches),
            'matches': matches
        })

class QuestionViewSet(viewsets.ModelViewSet):
    queryset = Question.objects.all()
    serializer_class = QuestionSerializer


class TopicViewSet(viewsets.ModelViewSet):
    queryset = Topic.objects.all()
    serializer_class = TopicSerializer