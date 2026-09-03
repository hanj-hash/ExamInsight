from django.contrib import admin
from .models import Paper, Question, Topic
from .models import SavedReport, StudyNote, StudyProgress



@admin.register(Paper)
class PaperAdmin(admin.ModelAdmin):
    list_display = ['title', 'subject', 'year', 'uploaded_at']
    list_filter = ['subject', 'year']
    search_fields = ['title', 'subject']


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ['question_number', 'part', 'option', 'paper', 'marks']
    list_filter = ['paper', 'part']
    search_fields = ['text']
    ordering = ['paper', 'question_number', 'option']


admin.site.register(Topic)
admin.site.register(SavedReport)
admin.site.register(StudyNote)
admin.site.register(StudyProgress)