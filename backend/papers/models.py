from django.db import models
from django.contrib.auth.models import User

class Paper(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='papers')
    title = models.CharField(max_length=200)
    file = models.FileField(upload_to='papers/')
    subject = models.CharField(max_length=100)
    year = models.IntegerField()
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.subject} - {self.year}"


class Topic(models.Model):
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return self.name


class Question(models.Model):
    paper = models.ForeignKey(Paper, on_delete=models.CASCADE, related_name='questions')
    text = models.TextField()
    question_number = models.IntegerField()
    difficulty = models.CharField(
        max_length=10,
        choices=[('EASY', 'Easy'), ('MEDIUM', 'Medium'), ('HARD', 'Hard')],
        blank=True
    )
    topic = models.ForeignKey(Topic, on_delete=models.SET_NULL, null=True, blank=True, related_name='questions')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Q{self.question_number} - {self.paper.subject}"