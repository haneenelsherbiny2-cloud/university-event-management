from django.urls import path

from .views import (
    StudentRegistrationView,
    UserLoginView,
    EventListCreateView,
    EventDetailView,
    EventApprovalView,
    EventRegistrationListCreateView,
    EventRegistrationCancelView,
    EventAttendanceView,
    CertificateListView,
    CertificateIssueView,
    AdminUserListView,
    AdminUserDetailView,
    EventCategoryListCreateView,
    EventCategoryDetailView,
    NotificationListView,
    NotificationReadView,
)


urlpatterns = [

    # Authentication
    path('register/', StudentRegistrationView.as_view(), name='student-register'),
    path('login/', UserLoginView.as_view(), name='user-login'),

    # Events
    path('events/', EventListCreateView.as_view(), name='event-list-create'),
    path('events/<int:pk>/', EventDetailView.as_view(), name='event-detail'),
    path('events/<int:pk>/approval/', EventApprovalView.as_view(), name='event-approval'),

    # Event Registrations
    path('registrations/', EventRegistrationListCreateView.as_view(), name='registration-list-create'),
    path('registrations/<int:pk>/cancel/', EventRegistrationCancelView.as_view(), name='registration-cancel'),

    # Attendance
    path('events/<int:event_id>/attendance/', EventAttendanceView.as_view(), name='event-attendance'),

    # Certificates
    path('certificates/', CertificateListView.as_view(), name='certificate-list'),
    path('registrations/<int:registration_id>/certificate/', CertificateIssueView.as_view(), name='certificate-issue'),

    # Admin User Management
    path('admin/users/', AdminUserListView.as_view(), name='admin-user-list'),
    path('admin/users/<int:pk>/', AdminUserDetailView.as_view(), name='admin-user-detail'),

    # Event Categories
    path('categories/', EventCategoryListCreateView.as_view(), name='category-list-create'),
    path('categories/<int:pk>/', EventCategoryDetailView.as_view(), name='category-detail'),

    # Notifications
    path('notifications/', NotificationListView.as_view(), name='notification-list'),
    path('notifications/<int:pk>/read/', NotificationReadView.as_view(), name='notification-read'),

]
