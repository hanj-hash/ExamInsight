import re
from django.db import IntegrityError
from rest_framework.exceptions import ValidationError
from django.http import FileResponse, HttpResponse, JsonResponse
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view, permission_classes,authentication_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.authentication import JWTAuthentication


from .models import Paper, Question, Topic, StudyProgress, SavedReport, StudyNote
from .serializers import (
    PaperSerializer, QuestionSerializer, TopicSerializer,
    StudyProgressSerializer, SavedReportSerializer, StudyNoteSerializer
)
from .extraction import extract_text_from_pdf, split_into_questions, clean_text, extract_answer_count
from .clustering import cluster_questions, get_top_terms_per_cluster, evaluate_clustering
from .priority import calculate_topic_priority
from .difficulty import score_question_difficulty
from .similarity import find_similar_questions
from .topic_naming import generate_topic_name
from .predicted_paper import generate_predicted_paper
from .study_planner import generate_study_plan
from .export import (
    generate_predicted_paper_pdf, generate_predicted_paper_docx,
    generate_priority_report_pdf, generate_priority_report_docx
)


class PaperViewSet(viewsets.ModelViewSet):
    queryset = Paper.objects.all()
    serializer_class = PaperSerializer

    def _get_owner_identity(self, request):
        """Returns (user, session_key) - supports header auth, token query param, and session key fallback."""
        if request.user and request.user.is_authenticated:
            return request.user, None

        token = request.query_params.get('token')
        if token:
            try:
                jwt_auth = JWTAuthentication()
                validated_token = jwt_auth.get_validated_token(token)
                user = jwt_auth.get_user(validated_token)
                if user:
                    return user, None
            except Exception:
                pass

        if not request.session.session_key:
            request.session.create()
        return None, request.session.session_key

    def perform_create(self, serializer):
        user, session_key = self._get_owner_identity(self.request)

        if user:
            duplicate = Paper.objects.filter(
                user=user, subject=serializer.validated_data['subject'],
                title=serializer.validated_data['title'], year=serializer.validated_data['year']
            ).exists()
            if duplicate:
                raise ValidationError({'error': 'You already uploaded this exact paper.'})

        serializer.save(user=user, session_key=session_key if not user else None)

    def _get_owned_papers(self, request):
        """Papers visible to the CURRENT identity only - guests and users never see each other's data."""
        user, session_key = self._get_owner_identity(request)
        if user:
            return Paper.objects.filter(user=user)
        return Paper.objects.filter(session_key=session_key)

    def _get_filtered_questions(self, request, subject_filter):
        owned_papers = self._get_owned_papers(request)
        if subject_filter:
            sub_clean = subject_filter.strip()
            # Primary: match questions from owned papers for this subject
            filtered = owned_papers.filter(subject__icontains=sub_clean)
            qs = Question.objects.filter(paper__in=filtered)
            if qs.exists():
                return qs

            # Fallback 1: match questions from ANY paper in database for this subject
            subject_papers = Paper.objects.filter(subject__icontains=sub_clean)
            qs = Question.objects.filter(paper__in=subject_papers)
            if qs.exists():
                return qs

        qs = Question.objects.filter(paper__in=owned_papers)
        if qs.exists():
            return qs

        # Fallback 2: return all available questions in system
        return Question.objects.all()

    @action(detail=False, methods=['get'])
    def check_existing_report(self, request):
        """
        GET /api/papers/check_existing_report/?subject=Digital Logic
        For logged-in users: checks if they already have a saved priority report for this subject.
        """
        if not request.user.is_authenticated:
            return Response({'exists': False})

        subject = request.query_params.get('subject', '').strip()
        existing = SavedReport.objects.filter(
            user=request.user, subject__icontains=subject, report_type='priority'
        ).first()

        if existing:
            return Response({'exists': True, 'report_id': existing.id, 'created_at': existing.created_at})
        return Response({'exists': False})

    @action(detail=True, methods=['post'])
    def extract_questions(self, request, pk=None):
        """
        Custom endpoint: POST /api/papers/{id}/extract_questions/
        Reads the uploaded PDF, extracts questions, saves them to DB.
        Reuses existing extracted data if an identical paper was already processed.
        """
        paper = self.get_object()

        if not paper.file:
            return Response({'error': 'No file attached to this paper'}, status=status.HTTP_400_BAD_REQUEST)

       
        try:
            text = extract_text_from_pdf(paper.file.path)
            text = clean_text(text)
            questions_data = split_into_questions(text)

            paper.part_a_answer_count = extract_answer_count(text)
            part_a_section = re.split(r'Part\s*B', text, maxsplit=1, flags=re.IGNORECASE)[0]
            part_a_marks_match = re.search(r'carries\s+(\d+)\s+marks?', part_a_section, re.IGNORECASE)
            paper.part_a_marks = int(part_a_marks_match.group(1)) if part_a_marks_match else None
            paper.save()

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
        all_questions = Question.objects.select_related('paper').all()
        if not all_questions.exists():
            return Response({'error': 'No questions available to cluster'}, status=400)

        questions_data = [{'id': q.id, 'text': q.text} for q in all_questions]
        cluster_assignments = cluster_questions(questions_data)
        cluster_terms = get_top_terms_per_cluster(questions_data, cluster_assignments)
        silhouette = evaluate_clustering(questions_data, cluster_assignments)

        questions_by_id = {q.id: q for q in all_questions}
        clusters_output = {}
        for assignment in cluster_assignments:
            cluster_id = assignment['cluster']
            question_obj = questions_by_id.get(assignment['id'])
            if not question_obj:
                continue

            if cluster_id not in clusters_output:
                clusters_output[cluster_id] = {
                    'cluster_id': cluster_id,
                    'top_terms': cluster_terms.get(cluster_id, []),
                    'questions': []
                }
            clusters_output[cluster_id]['questions'].append({
                'id': question_obj.id,
                'text': question_obj.text,
                'paper': f"{question_obj.paper.title} ({question_obj.paper.year})",
                'question_number': question_obj.question_number
            })

        return Response({
            'total_questions': len(questions_data),
            'num_clusters': len(clusters_output),
            'silhouette_score': silhouette,
            'clusters': list(clusters_output.values())
        })

    def _build_clusters(self, all_questions, subject_filter, include_marks=True, include_difficulty=False):
        """Shared helper: runs clustering + topic naming for a queryset of questions."""
        questions_by_id = {q.id: q for q in all_questions.select_related('paper')}
        questions_data = [{'id': q.id, 'text': q.text} for q in questions_by_id.values()]
        cluster_assignments = cluster_questions(questions_data, subject_name=subject_filter or '')
        cluster_terms = get_top_terms_per_cluster(questions_data, cluster_assignments, subject_name=subject_filter or '')

        clusters_output = {}
        for assignment in cluster_assignments:
            cluster_id = assignment['cluster']
            question_obj = questions_by_id.get(assignment['id'])
            if not question_obj:
                continue

            if cluster_id not in clusters_output:
                clusters_output[cluster_id] = {
                    'cluster_id': cluster_id,
                    'topic_name': generate_topic_name(cluster_terms.get(cluster_id, [])),
                    'top_terms': cluster_terms.get(cluster_id, []),
                    'questions': []
                }

            entry = {
                'id': question_obj.id,
                'text': question_obj.text,
                'paper': f"{question_obj.paper.title} ({question_obj.paper.year})",
                'question_number': question_obj.question_number,
            }
            if include_marks:
                entry['marks'] = question_obj.marks
            if include_difficulty:
                entry['difficulty'] = question_obj.difficulty

            clusters_output[cluster_id]['questions'].append(entry)

        return clusters_output

    @action(detail=False, methods=['get'])
    def priority_report(self, request):
        """
        GET /api/papers/priority_report/?subject=Digital Logic
        Clusters questions WITHIN a subject, then ranks topics by priority.
        """
        subject_filter = request.query_params.get('subject', None)
        all_questions = self._get_filtered_questions(request, subject_filter)

        if not all_questions.exists():
            return Response({'error': 'No questions available for this subject'}, status=400)

        clusters_output = self._build_clusters(all_questions, subject_filter, include_marks=True)
        priority_ranked = calculate_topic_priority(list(clusters_output.values()))

        return Response({
            'subject_filter': subject_filter or 'All subjects (mixed - not recommended)',
            'total_questions': all_questions.count(),
            'num_topics': len(priority_ranked),
            'priority_ranked_topics': priority_ranked
        })

    @action(detail=False, methods=['post'])
    def score_all_difficulty(self, request):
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

        return Response({'message': f'{updated_count} questions scored for difficulty', 'results': results})

    @action(detail=False, methods=['get'])
    def repeated_questions(self, request):
        """
        GET /api/papers/repeated_questions/?subject=Digital Logic
        """
        subject_filter = request.query_params.get('subject', None)
        all_questions = self._get_filtered_questions(request, subject_filter)

        if not all_questions.exists():
            return Response({'error': 'No questions available'}, status=400)

        questions_data = [
            {
                'id': q.id,
                'text': q.text,
                # 'paper': q.paper.subject,
                'paper': f"{q.paper.title} ({q.paper.year})",
                'year': q.paper.year,
                'marks' : q.marks,
                'question_number': q.question_number
            }
            for q in all_questions
        ]

        matches = find_similar_questions(questions_data, threshold=0.6, subject_name=subject_filter or '')

        return Response({
            'subject_filter': subject_filter or 'All subjects',
            'total_questions_checked': len(questions_data),
            'repeated_pairs_found': len(matches),
            'matches': matches
        })

    @action(detail=False, methods=['get'])
    def predicted_paper(self, request):
        """
        GET /api/papers/predicted_paper/?subject=Digital Logic
        """
        subject_filter = request.query_params.get('subject', None)
        all_questions = self._get_filtered_questions(request, subject_filter)

        if not all_questions.exists():
            return Response({'error': 'No questions available for this subject'}, status=400)

        clusters_output = self._build_clusters(all_questions, subject_filter, include_marks=True)
        priority_ranked = calculate_topic_priority(list(clusters_output.values()))

        papers_metadata = list(all_questions.values(
            'paper__part_a_answer_count', 'paper__part_a_marks', 'paper__part_b_marks'
        ).distinct())
        papers_metadata = [
            {
                'part_a_answer_count': p['paper__part_a_answer_count'],
                'part_a_marks': p['paper__part_a_marks'],
                'part_b_marks': p['paper__part_b_marks']
            }
            for p in papers_metadata
        ]

        predicted = generate_predicted_paper(
            priority_ranked, subject_name=subject_filter or 'All Subjects', papers_metadata=papers_metadata
        )

        return Response({'predicted_paper': predicted})

    @action(detail=False, methods=['get'])
    def study_plan(self, request):
        """
        GET /api/papers/study_plan/?subject=Digital Logic
        """
        subject_filter = request.query_params.get('subject', None)
        all_questions = self._get_filtered_questions(request, subject_filter)

        if not all_questions.exists():
            return Response({'error': 'No questions available for this subject'}, status=400)

        clusters_output = self._build_clusters(all_questions, subject_filter, include_marks=False, include_difficulty=True)
        priority_ranked = calculate_topic_priority(list(clusters_output.values()))
        plan = generate_study_plan(priority_ranked)

        return Response(plan)

    # def _build_priority_data(self, request, subject_filter):
    #     """Shared helper for export endpoints: builds priority-ranked topic data for a subject."""
    #     all_questions = self._get_filtered_questions(request, subject_filter)
    #     if not all_questions.exists():
    #         return None, None

    #     clusters_output = self._build_clusters(all_questions, subject_filter, include_marks=True, include_difficulty=True)
    #     priority_ranked = calculate_topic_priority(list(clusters_output.values()))
    #     return priority_ranked, all_questions


    def _build_priority_data(self, request, subject_filter):
        all_questions = self._get_filtered_questions(
            request, subject_filter
        )

        if not all_questions.exists():
            return None, None

        clusters_output = self._build_clusters(
            all_questions,
            subject_filter,
            include_marks=True,
            include_difficulty=True
        )

        priority_ranked = calculate_topic_priority(
            list(clusters_output.values())
        )

        return priority_ranked, all_questions


    @action(detail=False, methods=['get'])
    def export_priority_report(self, request):
        """
        GET /api/papers/export_priority_report/?subject=Digital Logic&format=pdf
        """
        subject_filter = request.query_params.get('subject', None)
        file_format = request.query_params.get('format', 'pdf')

        priority_ranked, all_questions = self._build_priority_data(request, subject_filter)
        if priority_ranked is None:
            return Response({'error': 'No questions available'}, status=400)

        report_data = {
            'subject_filter': subject_filter or 'All Subjects',
            'total_questions': sum(t['total_questions'] for t in priority_ranked),
            'num_topics': len(priority_ranked),
            'priority_ranked_topics': priority_ranked
        }

        filename_subject = (subject_filter or 'all_subjects').replace(' ', '_')

        if file_format == 'docx':
            buffer = generate_priority_report_docx(report_data)
            response = HttpResponse(
                buffer.getvalue(),
                content_type='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            )
            response['Content-Disposition'] = f'attachment; filename="priority_report_{filename_subject}.docx"'
            return response
        else:
            buffer = generate_priority_report_pdf(report_data)
            response = HttpResponse(
                buffer.getvalue(),
                content_type='application/pdf'
            )
            response['Content-Disposition'] = f'attachment; filename="priority_report_{filename_subject}.pdf"'
            return response

    @action(detail=False, methods=['get'])
    def export_predicted_paper(self, request):
        """
        GET /api/papers/export_predicted_paper/?subject=Digital Logic&format=pdf
        """
        subject_filter = request.query_params.get('subject', None)
        file_format = request.query_params.get('format', 'pdf')

        priority_ranked, all_questions = self._build_priority_data(
            request, subject_filter
        )

        if priority_ranked is None:
            return Response({'error': 'No questions available'}, status=400)

        papers_metadata = list(all_questions.values(
            'paper__part_a_answer_count', 'paper__part_a_marks', 'paper__part_b_marks'
        ).distinct())
        papers_metadata = [
            {
                'part_a_answer_count': p['paper__part_a_answer_count'],
                'part_a_marks': p['paper__part_a_marks'],
                'part_b_marks': p['paper__part_b_marks']
            }
            for p in papers_metadata
        ]

        predicted = generate_predicted_paper(
            priority_ranked, subject_name=subject_filter or 'All Subjects', papers_metadata=papers_metadata
        )
        filename_subject = (subject_filter or 'all_subjects').replace(' ', '_')

        if file_format == 'docx':
            buffer = generate_predicted_paper_docx(predicted)
            response = HttpResponse(
                buffer.getvalue(),
                content_type='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            )
            response['Content-Disposition'] = f'attachment; filename="predicted_paper_{filename_subject}.docx"'
            return response
        else:
            buffer = generate_predicted_paper_pdf(predicted)
            response = HttpResponse(
                buffer.getvalue(),
                content_type='application/pdf'
            )
            response['Content-Disposition'] = f'attachment; filename="predicted_paper_{filename_subject}.pdf"'
            return response

    @action(detail=False, methods=['get'])
    def my_papers(self, request):
        """
        GET /api/papers/my_papers/
        """
        if not request.user.is_authenticated:
            return Response([])
        papers = Paper.objects.filter(user=request.user)
        return Response(PaperSerializer(papers, many=True).data)


class QuestionViewSet(viewsets.ModelViewSet):
    queryset = Question.objects.all()
    serializer_class = QuestionSerializer


class TopicViewSet(viewsets.ModelViewSet):
    queryset = Topic.objects.all()
    serializer_class = TopicSerializer


class StudyProgressViewSet(viewsets.ViewSet):

    def _get_identity(self, request):
        if request.user.is_authenticated:
            return request.user, None
        if not request.session.session_key:
            request.session.create()
        return None, request.session.session_key

    @action(detail=False, methods=['post'])
    def toggle(self, request):
        subject = request.data.get('subject')
        topic_name = request.data.get('topic_name')

        if not subject or not topic_name:
            return Response({'error': 'subject and topic_name are required'}, status=400)

        user, session_key = self._get_identity(request)

        progress, created = StudyProgress.objects.get_or_create(
            user=user, session_key=session_key, subject=subject, topic_name=topic_name,
            defaults={'studied': True, 'studied_at': timezone.now()}
        )

        if not created:
            progress.studied = not progress.studied
            progress.studied_at = timezone.now() if progress.studied else None
            progress.save()

        return Response(StudyProgressSerializer(progress).data)

    @action(detail=False, methods=['get'])
    def list_progress(self, request):
        subject = request.query_params.get('subject')
        user, session_key = self._get_identity(request)

        qs = StudyProgress.objects.filter(subject=subject) if subject else StudyProgress.objects.all()
        qs = qs.filter(user=user) if user else qs.filter(session_key=session_key)

        return Response(StudyProgressSerializer(qs, many=True).data)


class SavedReportViewSet(viewsets.ModelViewSet):
    serializer_class = SavedReportSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return SavedReport.objects.filter(user=self.request.user).order_by('-created_at')

    def perform_create(self, serializer):
        subject = serializer.validated_data.get('subject')
        report_type = serializer.validated_data.get('report_type')
        report_data = serializer.validated_data.get('report_data')

        obj, created = SavedReport.objects.update_or_create(
            user=self.request.user,
            subject=subject,
            report_type=report_type,
            defaults={'report_data': report_data}
        )
        serializer.instance = obj


class StudyNoteViewSet(viewsets.ModelViewSet):
    serializer_class = StudyNoteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = StudyNote.objects.filter(user=self.request.user)
        subject = self.request.query_params.get('subject')
        if subject:
            qs = qs.filter(subject__icontains=subject)
        return qs.order_by('-updated_at')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# def _get_export_questions_and_user(request):
#     subject_filter = (request.query_params.get('subject') if hasattr(request, 'query_params') else request.GET.get('subject'))
#     file_format = ((request.query_params.get('format') if hasattr(request, 'query_params') else request.GET.get('format')) or 'pdf').lower()

#     user = None
#     if hasattr(request, 'user') and request.user and request.user.is_authenticated:
#         user = request.user
#     else:
#         token = request.query_params.get('token') if hasattr(request, 'query_params') else request.GET.get('token')
#         if token:
#             try:
#                 jwt_auth = JWTAuthentication()
#                 validated_token = jwt_auth.get_validated_token(token)
#                 user = jwt_auth.get_user(validated_token)
#             except Exception:
#                 pass

#     if user:
#         owned_papers = Paper.objects.filter(user=user)
#     else:
#         if not request.session.session_key:
#             request.session.create()
#         owned_papers = Paper.objects.filter(session_key=request.session.session_key)

#     all_questions = None
#     if subject_filter:
#         sub_clean = subject_filter.strip()
#         filtered = owned_papers.filter(subject__icontains=sub_clean)
#         qs = Question.objects.filter(paper__in=filtered)
#         if qs.exists():
#             all_questions = qs
#         else:
#             subject_papers = Paper.objects.filter(subject__icontains=sub_clean)
#             qs = Question.objects.filter(paper__in=subject_papers)
#             if qs.exists():
#                 all_questions = qs

#     if not all_questions:
#         qs = Question.objects.filter(paper__in=owned_papers)
#         if qs.exists():
#             all_questions = qs
#         else:
#             all_questions = Question.objects.all()

#     return all_questions, subject_filter, file_format

def _get_export_questions_and_user(request):
    subject_filter = (
        request.query_params.get('subject') 
        if hasattr(request, 'query_params') else request.GET.get('subject')
    )
    file_format = (
        (request.query_params.get('format') if hasattr(request, 'query_params') else request.GET.get('format')) or 'pdf'
    ).lower()

    user = None
    if hasattr(request, 'user') and request.user and request.user.is_authenticated:
        user = request.user
    else:
        token = request.query_params.get('token') if hasattr(request, 'query_params') else request.GET.get('token')
        if token:
            try:
                jwt_auth = JWTAuthentication()
                validated_token = jwt_auth.get_validated_token(token)
                user = jwt_auth.get_user(validated_token)
            except Exception:
                pass

    all_questions = None

    # 1. Try matching user's owned papers
    if user:
        owned_papers = Paper.objects.filter(user=user)
        if subject_filter:
            filtered = owned_papers.filter(subject__icontains=subject_filter.strip())
            qs = Question.objects.filter(paper__in=filtered)
            if qs.exists():
                all_questions = qs

    # 2. Fallback: Query ALL papers by subject (handles curl/guest requests)
    if not all_questions and subject_filter:
        sub_clean = subject_filter.strip()
        subject_papers = Paper.objects.filter(subject__icontains=sub_clean)
        qs = Question.objects.filter(paper__in=subject_papers)
        if qs.exists():
            all_questions = qs

    # 3. Final fallback: Return all questions in the entire database
    if not all_questions:
        all_questions = Question.objects.all()

    return all_questions, subject_filter, file_format

# @api_view(['GET'])
# @authentication_classes([])
# @permission_classes([AllowAny])
# def download_predicted_paper_plain(request):
#     all_questions, subject_filter, file_format = _get_export_questions_and_user(request)
    
#     if not all_questions or not all_questions.exists():
#         return JsonResponse({'error': 'No questions available for this subject'}, status=400)

#     questions_by_id = {q.id: q for q in all_questions.select_related('paper')}
#     questions_data = [{'id': q.id, 'text': q.text} for q in questions_by_id.values()]
#     cluster_assignments = cluster_questions(questions_data, subject_name=subject_filter or '')
#     cluster_terms = get_top_terms_per_cluster(questions_data, cluster_assignments, subject_name=subject_filter or '')

#     clusters_output = {}
#     for assignment in cluster_assignments:
#         cluster_id = assignment['cluster']
#         question_obj = questions_by_id.get(assignment['id'])
#         if not question_obj:
#             continue

#         if cluster_id not in clusters_output:
#             clusters_output[cluster_id] = {
#                 'cluster_id': cluster_id,
#                 'topic_name': generate_topic_name(cluster_terms.get(cluster_id, [])),
#                 'top_terms': cluster_terms.get(cluster_id, []),
#                 'questions': []
#             }

#         clusters_output[cluster_id]['questions'].append({
#             'id': question_obj.id,
#             'text': question_obj.text,
#             'paper': f"{question_obj.paper.title} ({question_obj.paper.year})",
#             'question_number': question_obj.question_number,
#             'marks': question_obj.marks,
#             'difficulty': question_obj.difficulty
#         })

#     priority_ranked = calculate_topic_priority(list(clusters_output.values()))

#     papers_metadata = list(all_questions.values(
#         'paper__part_a_answer_count', 'paper__part_a_marks', 'paper__part_b_marks'
#     ).distinct())
#     papers_metadata = [
#         {'part_a_answer_count': p['paper__part_a_answer_count'],
#          'part_a_marks': p['paper__part_a_marks'],
#          'part_b_marks': p['paper__part_b_marks']}
#         for p in papers_metadata
#     ]

#     predicted = generate_predicted_paper(
#         priority_ranked, subject_name=subject_filter or 'All Subjects', papers_metadata=papers_metadata
#     )
#     filename_subject = (subject_filter or 'all_subjects').replace(' ', '_')

#     if file_format == 'docx':
#         buffer = generate_predicted_paper_docx(predicted)
#         response = HttpResponse(
#             buffer.getvalue(),
#             content_type='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
#         )
#         response['Content-Disposition'] = f'attachment; filename="predicted_paper_{filename_subject}.docx"'
#         return response
#     else:
#         buffer = generate_predicted_paper_pdf(predicted)
#         response = HttpResponse(
#             buffer.getvalue(),
#             content_type='application/pdf'
#         )
#         response['Content-Disposition'] = f'attachment; filename="predicted_paper_{filename_subject}.pdf"'
#         return response


# @api_view(['GET'])
# @authentication_classes([])
# @permission_classes([AllowAny])
# def download_priority_report_plain(request):
#     all_questions, subject_filter, file_format = _get_export_questions_and_user(request)
#     if not all_questions or not all_questions.exists():
#         return JsonResponse({'error': 'No questions available for this subject'}, status=400)

#     questions_by_id = {q.id: q for q in all_questions.select_related('paper')}
#     questions_data = [{'id': q.id, 'text': q.text} for q in questions_by_id.values()]
#     cluster_assignments = cluster_questions(questions_data, subject_name=subject_filter or '')
#     cluster_terms = get_top_terms_per_cluster(questions_data, cluster_assignments, subject_name=subject_filter or '')

#     clusters_output = {}
#     for assignment in cluster_assignments:
#         cluster_id = assignment['cluster']
#         question_obj = questions_by_id.get(assignment['id'])
#         if not question_obj:
#             continue

#         if cluster_id not in clusters_output:
#             clusters_output[cluster_id] = {
#                 'cluster_id': cluster_id,
#                 'topic_name': generate_topic_name(cluster_terms.get(cluster_id, [])),
#                 'top_terms': cluster_terms.get(cluster_id, []),
#                 'questions': []
#             }

#         clusters_output[cluster_id]['questions'].append({
#             'id': question_obj.id,
#             'text': question_obj.text,
#             'paper': f"{question_obj.paper.title} ({question_obj.paper.year})",
#             'question_number': question_obj.question_number,
#             'marks': question_obj.marks,
#             'difficulty': question_obj.difficulty
#         })

#     priority_ranked = calculate_topic_priority(list(clusters_output.values()))

#     report_data = {
#         'subject_filter': subject_filter or 'All Subjects',
#         'total_questions': sum(t['total_questions'] for t in priority_ranked),
#         'num_topics': len(priority_ranked),
#         'priority_ranked_topics': priority_ranked
#     }
#     filename_subject = (subject_filter or 'all_subjects').replace(' ', '_')

#     if file_format == 'docx':
#         buffer = generate_priority_report_docx(report_data)
#         response = HttpResponse(
#             buffer.getvalue(),
#             content_type='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
#         )
#         response['Content-Disposition'] = f'attachment; filename="priority_report_{filename_subject}.docx"'
#         return response
#     else:
#         buffer = generate_priority_report_pdf(report_data)
#         response = HttpResponse(
#             buffer.getvalue(),
#             content_type='application/pdf'
#         )
#         response['Content-Disposition'] = f'attachment; filename="priority_report_{filename_subject}.pdf"'
#         return response


@csrf_exempt
def download_predicted_paper_plain(request):
    all_questions, subject_filter, file_format = _get_export_questions_and_user(request)

    if not all_questions or not all_questions.exists():
        return JsonResponse({'error': 'No questions available for this subject'}, status=400)

    try:
        questions_by_id = {q.id: q for q in all_questions.select_related('paper')}
        questions_data = [{'id': q.id, 'text': q.text} for q in questions_by_id.values()]
        cluster_assignments = cluster_questions(questions_data, subject_name=subject_filter or '')
        cluster_terms = get_top_terms_per_cluster(questions_data, cluster_assignments, subject_name=subject_filter or '')

        clusters_output = {}
        for assignment in cluster_assignments:
            cluster_id = assignment['cluster']
            question_obj = questions_by_id.get(assignment['id'])
            if not question_obj:
                continue

            if cluster_id not in clusters_output:
                clusters_output[cluster_id] = {
                    'cluster_id': cluster_id,
                    'topic_name': generate_topic_name(cluster_terms.get(cluster_id, [])),
                    'top_terms': cluster_terms.get(cluster_id, []),
                    'questions': []
                }

            clusters_output[cluster_id]['questions'].append({
                'id': question_obj.id,
                'text': question_obj.text,
                'paper': f"{question_obj.paper.title} ({question_obj.paper.year})",
                'question_number': question_obj.question_number,
                'marks': question_obj.marks,
                'difficulty': question_obj.difficulty
            })

        priority_ranked = calculate_topic_priority(list(clusters_output.values()))

        papers_metadata = list(all_questions.values(
            'paper__part_a_answer_count', 'paper__part_a_marks', 'paper__part_b_marks'
        ).distinct())
        papers_metadata = [
            {'part_a_answer_count': p['paper__part_a_answer_count'],
             'part_a_marks': p['paper__part_a_marks'],
             'part_b_marks': p['paper__part_b_marks']}
            for p in papers_metadata
        ]

        predicted = generate_predicted_paper(
            priority_ranked, subject_name=subject_filter or 'All Subjects', papers_metadata=papers_metadata
        )
        filename_subject = (subject_filter or 'all_subjects').replace(' ', '_')

        if file_format == 'docx':
            buffer = generate_predicted_paper_docx(predicted)
            response = HttpResponse(
                buffer.getvalue(),
                content_type='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            )
            response['Content-Disposition'] = f'attachment; filename="predicted_paper_{filename_subject}.docx"'
            return response
        else:
            buffer = generate_predicted_paper_pdf(predicted)
            response = HttpResponse(
                buffer.getvalue(),
                content_type='application/pdf'
            )
            response['Content-Disposition'] = f'attachment; filename="predicted_paper_{filename_subject}.pdf"'
            return response
            
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
def download_priority_report_plain(request):
    all_questions, subject_filter, file_format = _get_export_questions_and_user(request)

    if not all_questions or not all_questions.exists():
        return JsonResponse({'error': 'No questions available for this subject'}, status=400)

    try:
        questions_by_id = {q.id: q for q in all_questions.select_related('paper')}
        questions_data = [{'id': q.id, 'text': q.text} for q in questions_by_id.values()]
        cluster_assignments = cluster_questions(questions_data, subject_name=subject_filter or '')
        cluster_terms = get_top_terms_per_cluster(questions_data, cluster_assignments, subject_name=subject_filter or '')

        clusters_output = {}
        for assignment in cluster_assignments:
            cluster_id = assignment['cluster']
            question_obj = questions_by_id.get(assignment['id'])
            if not question_obj:
                continue

            if cluster_id not in clusters_output:
                clusters_output[cluster_id] = {
                    'cluster_id': cluster_id,
                    'topic_name': generate_topic_name(cluster_terms.get(cluster_id, [])),
                    'top_terms': cluster_terms.get(cluster_id, []),
                    'questions': []
                }

            clusters_output[cluster_id]['questions'].append({
                'id': question_obj.id,
                'text': question_obj.text,
                'paper': f"{question_obj.paper.title} ({question_obj.paper.year})",
                'question_number': question_obj.question_number,
                'marks': question_obj.marks,
                'difficulty': question_obj.difficulty
            })

        priority_ranked = calculate_topic_priority(list(clusters_output.values()))

        report_data = {
            'subject_filter': subject_filter or 'All Subjects',
            'total_questions': sum(t['total_questions'] for t in priority_ranked),
            'num_topics': len(priority_ranked),
            'priority_ranked_topics': priority_ranked
        }
        filename_subject = (subject_filter or 'all_subjects').replace(' ', '_')

        if file_format == 'docx':
            buffer = generate_priority_report_docx(report_data)
            response = HttpResponse(
                buffer.getvalue(),
                content_type='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            )
            response['Content-Disposition'] = f'attachment; filename="priority_report_{filename_subject}.docx"'
            return response
        else:
            buffer = generate_priority_report_pdf(report_data)
            response = HttpResponse(
                buffer.getvalue(),
                content_type='application/pdf'
            )
            response['Content-Disposition'] = f'attachment; filename="priority_report_{filename_subject}.pdf"'
            return response
            
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)