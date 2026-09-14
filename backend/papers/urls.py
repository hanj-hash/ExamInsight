# from django.urls import path, include
# from rest_framework.routers import DefaultRouter
# from .views import (
#     PaperViewSet, QuestionViewSet, TopicViewSet,
#     StudyProgressViewSet, SavedReportViewSet, StudyNoteViewSet,
#     download_predicted_paper_plain, download_priority_report_plain
# )

# router = DefaultRouter()
# router.register(r'papers', PaperViewSet, basename='paper')
# router.register(r'questions', QuestionViewSet, basename='question')
# router.register(r'topics', TopicViewSet, basename='topic')
# router.register(r'progress', StudyProgressViewSet, basename='progress')
# router.register(r'saved-reports', SavedReportViewSet, basename='saved-reports')
# router.register(r'notes', StudyNoteViewSet, basename='notes')

# urlpatterns = [
#     # Static routes MUST be declared before router.urls to override default {pk} lookups
#     path('papers/export_predicted_paper/', download_predicted_paper_plain, name='export-predicted-paper'),
#     path('papers/export_priority_report/', download_priority_report_plain, name='export-priority-report'),
    
#     path('', include(router.urls)),
# ]

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    PaperViewSet, QuestionViewSet, TopicViewSet, 
    StudyProgressViewSet, SavedReportViewSet, StudyNoteViewSet
)

router = DefaultRouter()
router.register(r'papers', PaperViewSet, basename='paper')
router.register(r'questions', QuestionViewSet, basename='question')
router.register(r'topics', TopicViewSet, basename='topic')
router.register(r'progress', StudyProgressViewSet, basename='progress')
router.register(r'saved-reports', SavedReportViewSet, basename='saved-reports')
router.register(r'notes', StudyNoteViewSet, basename='notes')

urlpatterns = [
    path('', include(router.urls)),
]