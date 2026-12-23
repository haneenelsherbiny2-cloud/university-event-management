from datetime import date, timedelta

from django.test import TestCase
from django.contrib.auth.models import User
from django.db import IntegrityError, transaction

from .models import (
    UserProfile,
    EventCategory,
    Event,
    EventRegistration,
    Certificate,
    Notification,
)


class UniEventsUnitTests(TestCase):

    @classmethod
    def setUpTestData(cls):

        cls.organizer = User.objects.create_user(
            username="organizer_test",
            email="organizer@test.com",
            password="TestPass123!"
        )

        cls.student = User.objects.create_user(
            username="student_test",
            email="student@test.com",
            password="TestPass123!"
        )

        cls.admin = User.objects.create_user(
            username="admin_test",
            email="admin@test.com",
            password="TestPass123!"
        )

        UserProfile.objects.update_or_create(
            user=cls.organizer,
            defaults={"role": "organizer"}
        )

        UserProfile.objects.update_or_create(
            user=cls.student,
            defaults={"role": "student"}
        )

        UserProfile.objects.update_or_create(
            user=cls.admin,
            defaults={"role": "admin"}
        )

        cls.category = EventCategory.objects.create(
            name="Technology"
        )

        cls.event = Event.objects.create(
            name="Unit Testing Event",
            category="Technology",
            description="Testing event functionality",
            date=date.today() + timedelta(days=10),
            location="Computer Lab",
            capacity=50,
            organizer=cls.organizer
        )

        cls.registration = EventRegistration.objects.create(
            event=cls.event,
            student=cls.student
        )

    # 1. User Profile Tests

    def test_user_profile_creation(self):

        profile = UserProfile.objects.get(
            user=self.student
        )

        self.assertEqual(profile.role, "student")

    def test_user_profile_role_assignment(self):

        profile = UserProfile.objects.get(
            user=self.organizer
        )

        self.assertEqual(profile.role, "organizer")

    # 2. Event Category Tests

    def test_event_category_creation(self):

        self.assertEqual(
            self.category.name,
            "Technology"
        )

    def test_event_category_unique_name(self):

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                EventCategory.objects.create(
                    name="Technology"
                )

    # 3. Event Tests

    def test_event_creation(self):

        self.assertEqual(
            self.event.name,
            "Unit Testing Event"
        )

        self.assertEqual(
            self.event.organizer,
            self.organizer
        )

    def test_event_initial_status(self):

        self.assertEqual(
            self.event.status,
            "pending"
        )

    def test_event_approval(self):

        self.event.status = "approved"
        self.event.approved_by = self.admin
        self.event.save()

        self.event.refresh_from_db()

        self.assertEqual(
            self.event.status,
            "approved"
        )

        self.assertEqual(
            self.event.approved_by,
            self.admin
        )

    # 4. Event Registration Tests

    def test_student_registration_creation(self):

        self.assertEqual(
            self.registration.student,
            self.student
        )

        self.assertEqual(
            self.registration.event,
            self.event
        )

        self.assertEqual(
            self.registration.status,
            "registered"
        )

    def test_registration_reference_code_exists(self):

        self.assertIsNotNone(
            self.registration.reference_code
        )

    def test_duplicate_registration_prevention(self):

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                EventRegistration.objects.create(
                    event=self.event,
                    student=self.student
                )

    def test_registration_cancellation(self):

        self.registration.status = "cancelled"
        self.registration.save()

        self.registration.refresh_from_db()

        self.assertEqual(
            self.registration.status,
            "cancelled"
        )

    # 5. Attendance Tests

    def test_student_attendance_marking(self):

        self.registration.attended = True
        self.registration.marked_by = self.organizer
        self.registration.save()

        self.registration.refresh_from_db()

        self.assertTrue(
            self.registration.attended
        )

        self.assertEqual(
            self.registration.marked_by,
            self.organizer
        )

    def test_student_attendance_removal(self):

        self.registration.attended = True
        self.registration.save()

        self.registration.attended = False
        self.registration.marked_by = None
        self.registration.marked_at = None
        self.registration.save()

        self.registration.refresh_from_db()

        self.assertFalse(
            self.registration.attended
        )

    # 6. Certificate Tests

    def test_certificate_creation(self):

        self.registration.attended = True
        self.registration.save()

        certificate = Certificate.objects.create(
            registration=self.registration,
            issued_by=self.admin
        )

        self.assertEqual(
            certificate.registration,
            self.registration
        )

        self.assertEqual(
            certificate.issued_by,
            self.admin
        )

    def test_certificate_number_exists(self):

        self.registration.attended = True
        self.registration.save()

        certificate = Certificate.objects.create(
            registration=self.registration,
            issued_by=self.admin
        )

        self.assertIsNotNone(
            certificate.certificate_number
        )

    def test_duplicate_certificate_prevention(self):

        self.registration.attended = True
        self.registration.save()

        Certificate.objects.create(
            registration=self.registration,
            issued_by=self.admin
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Certificate.objects.create(
                    registration=self.registration,
                    issued_by=self.admin
                )

    # 7. Notification Tests

    def test_notification_creation(self):

        notification = Notification.objects.create(
            recipient=self.student,
            title="Event Approved",
            message="Your event registration is available."
        )

        self.assertEqual(
            notification.recipient,
            self.student
        )

        self.assertFalse(
            notification.is_read
        )

    def test_notification_mark_as_read(self):

        notification = Notification.objects.create(
            recipient=self.student,
            title="Test Notification",
            message="Testing notification."
        )

        notification.is_read = True
        notification.save()

        notification.refresh_from_db()

        self.assertTrue(
            notification.is_read
        )