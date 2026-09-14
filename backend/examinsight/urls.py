from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from papers.auth_views import RegisterView, MeView
from papers.views import download_predicted_paper_plain, download_priority_report_plain

urlpatterns = [
    path('admin/', admin.site.urls),
    
    # Isolated export endpoints to avoid router primary-key collisions
    path('api/exports/predicted-paper/', download_predicted_paper_plain, name='download-predicted'),
    path('api/exports/priority-report/', download_priority_report_plain, name='download-priority'),
    
    # Auth endpoints
    path('api/auth/register/', RegisterView.as_view(), name='register'),
    path('api/auth/login/', TokenObtainPairView.as_view(), name='login'),
    path('api/auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/auth/me/', MeView.as_view(), name='me'),
    
    # DRF Router endpoints
    path('api/', include('papers.urls')),
]