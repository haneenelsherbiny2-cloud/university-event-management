from datetime import date, timedelta

from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework.authtoken.models import Token

from event_accounts.models import (
    UserProfile,
    Event,
    EventRegistration,
    Certificate,
    Notification
)

class UniEventsIntegrationTests(APITestCase):

    def setUp(self):

        # Create Organizer
        self.organizer = User.objects.create_user(
            username="integration_organizer",
            email="organizer@test.com",
            password="TestPass123"
        )

        UserProfile.objects.get_or_create(
            user=self.organizer,
            defaults={"role": "organizer"}
        )

        # Create Student
        self.student = User.objects.create_user(
            username="integration_student",
            email="student@test.com",
            password="TestPass123"
        )

        UserProfile.objects.get_or_create(
            user=self.student,
            defaults={"role": "student"}
        )

        # Create Admin
        self.admin = User.objects.create_user(
            username="integration_admin",
            email="admin@test.com",
            password="TestPass123"
        )

        UserProfile.objects.get_or_create(
            user=self.admin,
            defaults={"role": "admin"}
        )

        # Create Authentication Tokens
        self.organizer_token = Token.objects.create(
            user=self.organizer
        )

        self.student_token = Token.objects.create(
            user=self.student
        )

        self.admin_token = Token.objects.create(
            user=self.admin
        )

        # API URLs
        self.events_url = reverse("event-list-create")
        self.registrations_url = reverse(
            "registration-list-create"
        )

        # Event Data
        self.event_data = {
            "name": "Integration Testing Event",
            "category": "Technology",
            "description": "Testing the complete event workflow.",
            "date": (date.today() + timedelta(days=10)).isoformat(),
            "location": "Computer Lab",
            "capacity": 50
        }

        self.event = None
        self.registration = None

    def authenticate_as(self, token):

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Token {token.key}"
        )

    # =====================================
    # Test 1: Complete Event Workflow
    # =====================================

    def test_complete_event_workflow(self):

        # Step 1: Organizer creates an event
        self.authenticate_as(self.organizer_token)

        response = self.client.post(
            self.events_url,
            self.event_data,
            format="json"
        )

        self.assertEqual(response.status_code, 201)

        event_id = response.data["id"]

        self.event = Event.objects.get(id=event_id)

        self.assertEqual(
            self.event.organizer,
            self.organizer
        )

        self.assertEqual(
            self.event.status,
            "pending"
        )

        # Step 2: Admin approves the event
        self.authenticate_as(self.admin_token)

        response = self.client.post(
            reverse(
                "event-approval",
                kwargs={"pk": event_id}
            ),
            {"action": "approve"},
            format="json"
        )

        self.assertEqual(response.status_code, 200)

        self.event.refresh_from_db()

        self.assertEqual(
            self.event.status,
            "approved"
        )

        self.assertEqual(
            self.event.approved_by,
            self.admin
        )

        # Step 3: Student views approved events
        self.authenticate_as(self.student_token)

        response = self.client.get(self.events_url)

        self.assertEqual(response.status_code, 200)

        event_ids = [
            item["id"] for item in response.data
        ]

        self.assertIn(event_id, event_ids)

        # Step 4: Student registers for the event
        response = self.client.post(
            self.registrations_url,
            {"event": event_id},
            format="json"
        )

        self.assertEqual(response.status_code, 201)

        registration_id = response.data["id"]

        self.registration = EventRegistration.objects.get(
            id=registration_id
        )

        self.assertEqual(
            self.registration.student,
            self.student
        )

        self.assertEqual(
            self.registration.event,
            self.event
        )

        # Step 5: Organizer records attendance using QR reference
        self.authenticate_as(self.organizer_token)

        response = self.client.post(
            reverse(
                "event-attendance",
                kwargs={"event_id": event_id}
            ),
            {
                "reference_code": str(
                    self.registration.reference_code
                )
            },
            format="json"
        )

        self.assertEqual(response.status_code, 200)

        self.registration.refresh_from_db()

        self.assertTrue(self.registration.attended)

        # Step 6: Admin issues the certificate
        self.authenticate_as(self.admin_token)

        response = self.client.post(
            reverse(
                "certificate-issue",
                kwargs={
                    "registration_id": registration_id
                }
            ),
            format="json"
        )

        self.assertEqual(response.status_code, 201)

        self.assertTrue(
            Certificate.objects.filter(
                registration=self.registration
            ).exists()
        )

        # Step 7: Student views the certificate
        self.authenticate_as(self.student_token)

        response = self.client.get(
            reverse("certificate-list")
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(len(response.data), 1)

        self.assertEqual(
            response.data[0]["registration"],
            registration_id
        )

    # =====================================
    # Test 2: Student Cannot Create Events
    # =====================================

    def test_student_cannot_create_event(self):

        self.authenticate_as(self.student_token)

        response = self.client.post(
            self.events_url,
            self.event_data,
            format="json"
        )

        self.assertEqual(response.status_code, 403)

    # =====================================
    # Test 3: Organizer Cannot Approve Events
    # =====================================

    def test_organizer_cannot_approve_event(self):

        self.authenticate_as(self.organizer_token)

        response = self.client.post(
            self.events_url,
            self.event_data,
            format="json"
        )

        self.assertEqual(response.status_code, 201)

        event_id = response.data["id"]

        response = self.client.post(
            reverse(
                "event-approval",
                kwargs={"pk": event_id}
            ),
            {"action": "approve"},
            format="json"
        )

        self.assertEqual(response.status_code, 403)

    # =====================================
    # Test 4: Student Cannot Register Twice
    # =====================================

    def test_student_cannot_register_twice(self):

        # Organizer creates event
        self.authenticate_as(self.organizer_token)

        response = self.client.post(
            self.events_url,
            self.event_data,
            format="json"
        )

        self.assertEqual(response.status_code, 201)

        event_id = response.data["id"]

        # Admin approves event
        self.authenticate_as(self.admin_token)

        self.client.post(
            reverse(
                "event-approval",
                kwargs={"pk": event_id}
            ),
            {"action": "approve"},
            format="json"
        )

        # Student registers
        self.authenticate_as(self.student_token)

        first_response = self.client.post(
            self.registrations_url,
            {"event": event_id},
            format="json"
        )

        self.assertEqual(
            first_response.status_code,
            201
        )

        # Student tries to register again
        second_response = self.client.post(
            self.registrations_url,
            {"event": event_id},
            format="json"
        )

        self.assertEqual(
            second_response.status_code,
            400
        )

    # =====================================
    # Test 5: Certificate Requires Attendance
    # =====================================

    def test_certificate_requires_attendance(self):

        # Organizer creates event
        self.authenticate_as(self.organizer_token)

        response = self.client.post(
            self.events_url,
            self.event_data,
            format="json"
        )

        self.assertEqual(response.status_code, 201)

        event_id = response.data["id"]

        # Admin approves event
        self.authenticate_as(self.admin_token)

        self.client.post(
            reverse(
                "event-approval",
                kwargs={"pk": event_id}
            ),
            {"action": "approve"},
            format="json"
        )

        # Student registers
        self.authenticate_as(self.student_token)

        response = self.client.post(
            self.registrations_url,
            {"event": event_id},
            format="json"
        )

        self.assertEqual(response.status_code, 201)

        registration_id = response.data["id"]

        # Admin tries to issue certificate without attendance
        self.authenticate_as(self.admin_token)

        response = self.client.post(
            reverse(
                "certificate-issue",
                kwargs={
                    "registration_id": registration_id
                }
            ),
            format="json"
        )

        self.assertEqual(response.status_code, 400)

        self.assertFalse(
            Certificate.objects.filter(
                registration_id=registration_id
            ).exists()
        )