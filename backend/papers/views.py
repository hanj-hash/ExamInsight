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


class QuestionViewSet(viewsets.ModelViewSet):
    queryset = Question.objects.all()
    serializer_class = QuestionSerializer


class TopicViewSet(viewsets.ModelViewSet):
    queryset = Topic.objects.all()
    serializer_class = TopicSerializer