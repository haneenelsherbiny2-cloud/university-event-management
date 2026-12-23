
from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone

from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated, BasePermission
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Event,
    EventCategory,
    EventRegistration,
    Certificate,
    Notification
)

from .serializers import (
    UserRegistrationSerializer,
    UserLoginSerializer,
    EventSerializer,
    EventRegistrationSerializer,
    EventCategorySerializer,
    CertificateSerializer,
    NotificationSerializer,
    AdminUserSerializer
)


# =========================
# Permissions
# =========================

class IsOrganizer(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and hasattr(request.user, 'profile')
            and request.user.profile.role == 'organizer'
        )


class IsAdminUser(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and (
                request.user.is_superuser
                or (
                    hasattr(request.user, 'profile')
                    and request.user.profile.role == 'admin'
                )
            )
        )


class IsStudent(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and hasattr(request.user, 'profile')
            and request.user.profile.role == 'student'
        )


# =========================
# Notifications Helper
# =========================

def create_notification(recipient, title, message, event=None):

    Notification.objects.create(
        recipient=recipient,
        event=event,
        title=title,
        message=message
    )


# =========================
# Registration and Login
# =========================

class StudentRegistrationView(generics.CreateAPIView):

    serializer_class = UserRegistrationSerializer
    permission_classes = [AllowAny]


class UserLoginView(generics.GenericAPIView):

    serializer_class = UserLoginSerializer
    permission_classes = [AllowAny]

    def post(self, request):

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data['user']

        return Response({
            'message': 'Login successful.',
            'token': serializer.validated_data['token'],
            'user': {
                'id': user.id,
                'username': user.username,
                'fullname': f"{user.first_name} {user.last_name}".strip(),
                'email': user.email,
                'role': user.profile.role,
                'student_id': user.profile.student_id
            }
        }, status=status.HTTP_200_OK)


# =========================
# Events
# =========================

class EventListCreateView(generics.ListCreateAPIView):

    serializer_class = EventSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        user = self.request.user

        if user.is_superuser:
            return Event.objects.all()

        if not hasattr(user, 'profile'):
            return Event.objects.none()

        role = user.profile.role

        if role == 'admin':
            return Event.objects.all()

        if role == 'organizer':
            return Event.objects.filter(organizer=user)

        return Event.objects.filter(status='approved')

    def get_permissions(self):

        if self.request.method == 'POST':
            return [IsAuthenticated(), IsOrganizer()]

        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(organizer=self.request.user)


class EventDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = EventSerializer
    permission_classes = [IsAuthenticated]
    queryset = Event.objects.all()

    def get_object(self):

        event = super().get_object()
        user = self.request.user

        if user.is_superuser:
            return event

        if not hasattr(user, 'profile'):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("You do not have permission.")

        role = user.profile.role

        if role == 'admin':
            return event

        if role == 'organizer' and event.organizer_id == user.id:
            return event

        if role == 'student' and event.status == 'approved':
            return event

        from rest_framework.exceptions import PermissionDenied
        raise PermissionDenied("You do not have permission.")

    def update(self, request, *args, **kwargs):

        event = self.get_object()
        user = request.user

        if not user.is_superuser and user.profile.role != 'organizer':
            return Response(
                {'error': 'Only the event organizer can edit this event.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if event.organizer_id != user.id:
            return Response(
                {'error': 'You can only edit your own events.'},
                status=status.HTTP_403_FORBIDDEN
            )

        response = super().update(request, *args, **kwargs)

        if response.status_code < 400:
            event.refresh_from_db()

            if event.status == 'approved':
                event.status = 'pending'
                event.approved_by = None
                event.approved_at = None
                event.save()

        return response

    def destroy(self, request, *args, **kwargs):

        event = self.get_object()
        user = request.user

        if not user.is_superuser and user.profile.role != 'organizer':
            return Response(
                {'error': 'Only the event organizer can cancel this event.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if event.organizer_id != user.id:
            return Response(
                {'error': 'You can only cancel your own events.'},
                status=status.HTTP_403_FORBIDDEN
            )

        event.status = 'cancelled'
        event.save()

        registrations = EventRegistration.objects.filter(
            event=event,
            status='registered'
        ).select_related('student')

        for registration in registrations:
            create_notification(
                registration.student,
                'Event Cancelled',
                f'The event "{event.name}" has been cancelled.',
                event
            )

        return Response(
            {'message': 'Event cancelled successfully.'},
            status=status.HTTP_200_OK
        )


class EventApprovalView(APIView):

    permission_classes = [IsAuthenticated, IsAdminUser]

    def post(self, request, pk):

        try:
            event = Event.objects.get(pk=pk)
        except Event.DoesNotExist:
            return Response(
                {'error': 'Event not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        action = request.data.get('action')

        if action == 'approve':

            event.status = 'approved'
            event.approved_by = request.user
            event.approved_at = timezone.now()
            event.rejection_reason = ''
            event.save()

            create_notification(
                event.organizer,
                'Event Approved',
                f'Your event "{event.name}" has been approved.',
                event
            )

            return Response({
                'message': 'Event approved successfully.'
            })

        if action == 'reject':

            reason = request.data.get('reason', '').strip()

            event.status = 'rejected'
            event.approved_by = request.user
            event.approved_at = timezone.now()
            event.rejection_reason = reason
            event.save()

            create_notification(
                event.organizer,
                'Event Rejected',
                f'Your event "{event.name}" was rejected. {reason}',
                event
            )

            return Response({
                'message': 'Event rejected successfully.'
            })

        return Response(
            {'error': 'Action must be approve or reject.'},
            status=status.HTTP_400_BAD_REQUEST
        )


# =========================
# Event Registrations
# =========================

class EventRegistrationListCreateView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        user = request.user

        if user.is_superuser or (
            hasattr(user, 'profile') and user.profile.role == 'admin'
        ):
            registrations = EventRegistration.objects.all()

        elif hasattr(user, 'profile') and user.profile.role == 'organizer':
            registrations = EventRegistration.objects.filter(
                event__organizer=user
            )

        else:
            registrations = EventRegistration.objects.filter(
                student=user
            )

        registrations = registrations.select_related(
            'event', 'student'
        )

        serializer = EventRegistrationSerializer(
            registrations,
            many=True
        )

        return Response(serializer.data)

    @transaction.atomic
    def post(self, request):

        if not hasattr(request.user, 'profile') or (
            request.user.profile.role != 'student'
        ):
            return Response(
                {'error': 'Only students can register for events.'},
                status=status.HTTP_403_FORBIDDEN
            )

        event_id = request.data.get('event')

        try:
            event = Event.objects.select_for_update().get(
                pk=event_id,
                status='approved'
            )
        except (Event.DoesNotExist, ValueError, TypeError):
            return Response(
                {'error': 'Approved event not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        now = timezone.now()

        if event.registration_deadline and now > event.registration_deadline:
            return Response(
                {'error': 'Registration deadline has passed.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if event.date < now.date():
            return Response(
                {'error': 'This event has already passed.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        existing = EventRegistration.objects.filter(
            event=event,
            student=request.user
        ).first()

        if existing and existing.status == 'registered':
            return Response(
                {'error': 'You are already registered for this event.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        registered_count = EventRegistration.objects.filter(
            event=event,
            status='registered'
        ).count()

        if registered_count >= event.capacity:
            return Response(
                {'error': 'This event is full.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if existing:
            existing.status = 'registered'
            existing.cancelled_at = None
            existing.attended = False
            existing.marked_by = None
            existing.marked_at = None
            existing.reference_code = __import__('uuid').uuid4()
            existing.save()
            registration = existing

        else:
            registration = EventRegistration.objects.create(
                event=event,
                student=request.user
            )

        create_notification(
            request.user,
            'Registration Successful',
            f'You have successfully registered for "{event.name}".',
            event
        )

        serializer = EventRegistrationSerializer(registration)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


class EventRegistrationCancelView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):

        try:
            registration = EventRegistration.objects.select_related(
                'event'
            ).get(
                pk=pk,
                student=request.user,
                status='registered'
            )
        except EventRegistration.DoesNotExist:
            return Response(
                {'error': 'Active registration not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        event = registration.event

        if event.cancellation_deadline and (
            timezone.now() > event.cancellation_deadline
        ):
            return Response(
                {'error': 'The cancellation deadline has passed.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        registration.status = 'cancelled'
        registration.cancelled_at = timezone.now()
        registration.save()

        create_notification(
            event.organizer,
            'Registration Cancelled',
            f'{request.user.get_full_name() or request.user.username} cancelled registration for "{event.name}".',
            event
        )

        return Response({
            'message': 'Registration cancelled successfully.'
        })


# =========================
# Attendance
# =========================

class EventAttendanceView(APIView):

    permission_classes = [IsAuthenticated, IsOrganizer]

    def get(self, request, event_id):

        try:
            event = Event.objects.get(
                pk=event_id,
                organizer=request.user
            )
        except Event.DoesNotExist:
            return Response(
                {'error': 'Event not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        registrations = EventRegistration.objects.filter(
            event=event,
            status='registered'
        ).select_related('student')

        serializer = EventRegistrationSerializer(
            registrations,
            many=True
        )

        return Response(serializer.data)

    def post(self, request, event_id):

        try:
            event = Event.objects.get(
                pk=event_id,
                organizer=request.user
            )
        except Event.DoesNotExist:
            return Response(
                {'error': 'Event not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        registration_id = request.data.get('registration_id')
        reference_code = request.data.get('reference_code')

        # QR Attendance
        if reference_code:

            try:
                registration = EventRegistration.objects.get(
                    event=event,
                    status='registered',
                    reference_code=reference_code
                )
            except EventRegistration.DoesNotExist:
                return Response(
                    {'error': 'Invalid QR code or registration not found.'},
                    status=status.HTTP_404_NOT_FOUND
                )

            if registration.attended:
                return Response(
                    {'error': 'Attendance has already been recorded.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            attended = True

        # Manual Attendance
        elif registration_id:

            attended = request.data.get('attended')

            if not isinstance(attended, bool):
                return Response(
                    {'error': 'Attended must be true or false.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            try:
                registration = EventRegistration.objects.get(
                    pk=registration_id,
                    event=event,
                    status='registered'
                )
            except (EventRegistration.DoesNotExist, ValueError, TypeError):
                return Response(
                    {'error': 'Registration not found.'},
                    status=status.HTTP_404_NOT_FOUND
                )

        else:
            return Response(
                {'error': 'Registration ID or QR reference code is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        registration.attended = attended

        if attended:
            registration.marked_by = request.user
            registration.marked_at = timezone.now()
        else:
            registration.marked_by = None
            registration.marked_at = None

        registration.save()

        return Response({
            'message': 'Attendance recorded successfully.',
            'registration_id': registration.id,
            'student_name': registration.student.get_full_name(),
            'event_name': event.name,
            'attended': registration.attended
        })


# =========================
# Certificates
# =========================

class CertificateListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        user = request.user

        if user.is_superuser or (
            hasattr(user, 'profile') and user.profile.role == 'admin'
        ):
            certificates = Certificate.objects.all()

        else:
            certificates = Certificate.objects.filter(
                registration__student=user
            )

        certificates = certificates.select_related(
            'registration__student',
            'registration__event',
            'issued_by'
        )

        serializer = CertificateSerializer(
            certificates,
            many=True
        )

        return Response(serializer.data)


class CertificateIssueView(APIView):

    permission_classes = [IsAuthenticated, IsAdminUser]

    def post(self, request, registration_id):

        try:
            registration = EventRegistration.objects.select_related(
                'event', 'student'
            ).get(
                pk=registration_id,
                status='registered'
            )
        except EventRegistration.DoesNotExist:
            return Response(
                {'error': 'Active registration not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        if not registration.attended:
            return Response(
                {'error': 'Certificate can only be issued to students who attended.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        certificate, created = Certificate.objects.get_or_create(
            registration=registration,
            defaults={'issued_by': request.user}
        )

        if not created:
            return Response(
                {'error': 'A certificate has already been issued for this registration.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        create_notification(
            registration.student,
            'Certificate Issued',
            f'Your certificate for "{registration.event.name}" is now available.',
            registration.event
        )

        serializer = CertificateSerializer(certificate)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


# =========================
# Admin User Management
# =========================

class AdminUserListView(generics.ListAPIView):

    serializer_class = AdminUserSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get_queryset(self):
        return User.objects.select_related('profile').filter(is_superuser=False)


class AdminUserDetailView(generics.RetrieveUpdateAPIView):

    serializer_class = AdminUserSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get_queryset(self):
        return User.objects.select_related('profile').filter(is_superuser=False)


# =========================
# Event Categories
# =========================

class EventCategoryListCreateView(generics.ListCreateAPIView):

    serializer_class = EventCategorySerializer
    queryset = EventCategory.objects.all()

    def get_permissions(self):

        if self.request.method == 'POST':
            return [IsAuthenticated(), IsAdminUser()]

        return [AllowAny()]

    def get_queryset(self):

        if self.request.user.is_authenticated and (
            self.request.user.is_superuser or (
                hasattr(self.request.user, 'profile')
                and self.request.user.profile.role == 'admin'
            )
        ):
            return EventCategory.objects.all()

        return EventCategory.objects.filter(is_active=True)


class EventCategoryDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = EventCategorySerializer
    queryset = EventCategory.objects.all()
    permission_classes = [IsAuthenticated, IsAdminUser]


# =========================
# Notifications
# =========================

class NotificationListView(generics.ListAPIView):

    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        return Notification.objects.filter(
            recipient=self.request.user
        ).order_by('-created_at')


class NotificationReadView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):

        try:
            notification = Notification.objects.get(
                pk=pk,
                recipient=request.user
            )
        except Notification.DoesNotExist:
            return Response(
                {'error': 'Notification not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        notification.is_read = True
        notification.save(update_fields=['is_read'])

        return Response({
            'message': 'Notification marked as read.'
        })
