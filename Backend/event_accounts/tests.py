from datetime import date, timedelta

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework import status

from .models import UserProfile, Event, EventRegistration, Certificate


class UniEventsRoleAndWorkflowTests(APITestCase):
    def setUp(self):
        self.student = self.make_user("student", "student")
        self.organizer = self.make_user("organizer", "organizer")
        self.admin = self.make_user("admin", "admin", is_staff=True)

    def make_user(self, username, role, is_staff=False):
        user = User.objects.create_user(
            username=username,
            email=f"{username}@example.test",
            password="TestPass@12345",
            first_name=username.title(),
        )
        UserProfile.objects.create(user=user, role=role)
        if is_staff:
            user.is_staff = True
            user.save(update_fields=["is_staff"])
        return user

    def authenticate(self, user):
        self.client.force_authenticate(user=user)

    def create_event(self, status_value="pending"):
        return Event.objects.create(
            name="Test University Event",
            category="Academic",
            description="API workflow test event.",
            date=date.today() + timedelta(days=10),
            location="Lecture Hall 1",
            start_time="10:00",
            end_time="12:00",
            capacity=10,
            registration_deadline=timezone.now() + timedelta(days=5),
            organizer=self.organizer,
            status=status_value,
        )

    def test_student_cannot_create_event(self):
        self.authenticate(self.student)
        response = self.client.post("/api/accounts/events/", {
            "name": "Not Allowed",
            "category": "Academic",
            "description": "Student should not create this.",
            "date": str(date.today() + timedelta(days=5)),
            "location": "Hall",
            "capacity": 10,
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_organizer_creates_pending_event_and_student_cannot_see_it(self):
        self.authenticate(self.organizer)
        response = self.client.post("/api/accounts/events/", {
            "name": "Pending Event",
            "category": "Academic",
            "description": "Waiting for approval.",
            "date": str(date.today() + timedelta(days=5)),
            "location": "Hall",
            "capacity": 10,
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["status"], "pending")

        self.authenticate(self.student)
        response = self.client.get("/api/accounts/events/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

    def test_admin_approval_then_student_registration_and_certificate_view(self):
        event = self.create_event()

        self.authenticate(self.admin)
        response = self.client.post(
            f"/api/accounts/events/{event.id}/approval/",
            {"action": "approve"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.authenticate(self.student)
        response = self.client.get("/api/accounts/events/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

        response = self.client.post(
            "/api/accounts/registrations/", {"event": event.id}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        registration_id = response.data["id"]

        registration = EventRegistration.objects.get(pk=registration_id)
        registration.attended = True
        registration.save(update_fields=["attended"])

        self.authenticate(self.admin)
        response = self.client.post(
            f"/api/accounts/registrations/{registration_id}/certificate/",
            {}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(Certificate.objects.filter(registration=registration).exists())

        self.authenticate(self.student)
        response = self.client.get("/api/accounts/certificates/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_organizer_can_view_own_attendance_but_student_cannot(self):
        event = self.create_event(status_value="approved")
        EventRegistration.objects.create(event=event, student=self.student)

        self.authenticate(self.organizer)
        response = self.client.get(f"/api/accounts/events/{event.id}/attendance/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.authenticate(self.student)
        response = self.client.get(f"/api/accounts/events/{event.id}/attendance/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_manage_users_but_organizer_cannot(self):
        self.authenticate(self.organizer)
        response = self.client.get("/api/accounts/admin/users/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        self.authenticate(self.admin)
        response = self.client.get("/api/accounts/admin/users/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
