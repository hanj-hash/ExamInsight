from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PaperViewSet, QuestionViewSet, TopicViewSet, StudyProgressViewSet, SavedReportViewSet, StudyNoteViewSet

router = DefaultRouter()
router.register(r'papers', PaperViewSet)
router.register(r'questions', QuestionViewSet)
router.register(r'topics', TopicViewSet)
router.register(r'progress', StudyProgressViewSet, basename='progress')
router.register(r'saved-reports', SavedReportViewSet, basename='saved-reports')
router.register(r'notes', StudyNoteViewSet, basename='notes')

urlpatterns = [
    path('', include(router.urls)),
]