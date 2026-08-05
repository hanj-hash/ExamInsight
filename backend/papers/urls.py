from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PaperViewSet, QuestionViewSet, TopicViewSet, StudyProgressViewSet

router = DefaultRouter()
router.register(r'papers', PaperViewSet)
router.register(r'questions', QuestionViewSet)
router.register(r'topics', TopicViewSet)
router.register(r'progress', StudyProgressViewSet, basename='progress')

urlpatterns = [
    path('', include(router.urls)),
]