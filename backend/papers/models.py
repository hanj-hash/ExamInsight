from django.db import models
from django.contrib.auth.models import User

class Paper(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='papers', null=True, blank=True)
    session_key = models.CharField(max_length=100, null=True, blank=True)
    title = models.CharField(max_length=200)
    file = models.FileField(upload_to='papers/')
    subject = models.CharField(max_length=100)
    year = models.IntegerField()
    uploaded_at = models.DateTimeField(auto_now_add=True)
    part_a_answer_count = models.IntegerField(null=True, blank=True)
    part_a_marks = models.IntegerField(null=True, blank=True)
    part_b_marks = models.IntegerField(null=True, blank=True)

    def __str__(self):
        return f"{self.subject} - {self.year}"

class Topic(models.Model):
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return self.name


class Question(models.Model):
    PART_CHOICES=[('A', 'Part A'), ('B', 'Part B')]
    OPTION_CHOICES=[('a', 'a'), ('b', 'b')]
   
    paper = models.ForeignKey(Paper, on_delete=models.CASCADE, related_name='questions')
    text = models.TextField()
    question_number = models.IntegerField()
    part=models.CharField(max_length=1, choices=PART_CHOICES, blank=True)
    option=models.CharField(max_length=1, choices=OPTION_CHOICES, blank=True, null=True)
    marks=models.IntegerField(null=True, blank=True)
    difficulty = models.CharField(
        max_length=10,
        choices=[('EASY', 'Easy'), ('MEDIUM', 'Medium'), ('HARD', 'Hard')],
        blank=True
    )
    topic = models.ForeignKey(Topic, on_delete=models.SET_NULL, null=True, blank=True, related_name='questions')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        opt=f"{self.option}" if self.option else ""
        return f"Q{self.question_number}{opt} - {self.paper.subject}"
    
class StudyProgress(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, related_name='study_progress')
    session_key = models.CharField(max_length=100, blank=True, null=True)  # for guest tracking
    subject = models.CharField(max_length=200)
    topic_name = models.CharField(max_length=200)
    studied = models.BooleanField(default=False)
    studied_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ('user', 'session_key', 'subject', 'topic_name')

    def __str__(self):
        return f"{self.topic_name} - {'Studied' if self.studied else 'Not studied'}"
    

class SavedReport(models.Model):
    REPORT_TYPE_CHOICES = [
        ('priority', 'Priority Report'),
        ('predicted_paper', 'Predicted Paper'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='saved_reports')
    subject = models.CharField(max_length=200)
    report_type = models.CharField(max_length=20, choices=REPORT_TYPE_CHOICES)
    report_data = models.JSONField()  # stores the full report response for later retrieval
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.subject} - {self.report_type}"


class StudyNote(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='study_notes')
    subject = models.CharField(max_length=200)
    topic_name = models.CharField(max_length=200)
    note_text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('user', 'subject', 'topic_name')

    def __str__(self):
        return f"{self.user.username} - {self.topic_name}"