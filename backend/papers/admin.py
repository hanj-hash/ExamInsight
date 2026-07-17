from django.contrib import admin
from .models import Paper, Question, Topic

admin.site.register(Paper)
admin.site.register(Question)
admin.site.register(Topic)