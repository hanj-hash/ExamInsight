from rest_framework import serializers
from .models import Paper, Question, Topic
from .models import StudyProgress

class QuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Question
        fields = ['id', 'text', 'question_number', 'part', 'option', 'marks', 'difficulty', 'topic']

class PaperSerializer(serializers.ModelSerializer):
    questions = QuestionSerializer(many=True, read_only=True)

    class Meta:
        model = Paper
        fields = ['id', 'title', 'file', 'subject', 'year', 'uploaded_at', 'questions']
        read_only_fields = ['uploaded_at']

class TopicSerializer(serializers.ModelSerializer):
    class Meta:
        model = Topic
        fields = ['id', 'name', 'category']

class StudyProgressSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudyProgress
        fields = ['id', 'subject', 'topic_name', 'studied', 'studied_at']