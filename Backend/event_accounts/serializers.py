
from rest_framework import serializers
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from rest_framework.authtoken.models import Token

from .models import (
    UserProfile,
    Event,
    EventCategory,
    EventRegistration,
    Certificate,
    Notification
)


class UserRegistrationSerializer(serializers.ModelSerializer):

    fullname = serializers.CharField(write_only=True)

    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    student_id = serializers.CharField(
        required=False,
        allow_blank=True
    )

    class Meta:
        model = User
        fields = [
            'fullname',
            'email',
            'password',
            'student_id'
        ]

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "This email is already registered."
            )
        return value

    def validate_student_id(self, value):
        if value and UserProfile.objects.filter(
            student_id=value
        ).exists():
            raise serializers.ValidationError(
                "This Student ID is already registered."
            )
        return value

    def create(self, validated_data):

        fullname = validated_data.pop('fullname').strip()
        password = validated_data.pop('password')
        student_id = validated_data.pop('student_id', None)

        name_parts = fullname.split()

        first_name = name_parts[0] if name_parts else ""
        last_name = " ".join(name_parts[1:])

        base_username = validated_data['email'].split('@')[0][:150]
        username = base_username
        counter = 1

        while User.objects.filter(username=username).exists():
            suffix = str(counter)
            username = base_username[:150 - len(suffix)] + suffix
            counter += 1

        user = User.objects.create_user(
            username=username,
            first_name=first_name,
            last_name=last_name,
            password=password,
            email=validated_data['email']
        )

        UserProfile.objects.create(
            user=user,
            role='student',
            student_id=student_id or None
        )

        return user


class UserLoginSerializer(serializers.Serializer):

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):

        user = User.objects.filter(
            email__iexact=data['email']
        ).first()

        if user:
            user = authenticate(
                username=user.username,
                password=data['password']
            )

        if not user:
            raise serializers.ValidationError(
                "Invalid email or password."
            )

        if not user.is_active:
            raise serializers.ValidationError(
                "This account is inactive."
            )

        if not hasattr(user, 'profile'):
            raise serializers.ValidationError(
                "User profile is not configured."
            )

        token, created = Token.objects.get_or_create(user=user)

        data['user'] = user
        data['token'] = token.key

        return data


class EventSerializer(serializers.ModelSerializer):

    organizer_name = serializers.CharField(
        source='organizer.get_full_name',
        read_only=True
    )

    registered_count = serializers.SerializerMethodField()

    class Meta:
        model = Event

        fields = [
            'id',
            'name',
            'category',
            'description',
            'date',
            'location',
            'start_time',
            'end_time',
            'capacity',
            'registration_deadline',
            'cancellation_deadline',
            'status',
            'organizer',
            'organizer_name',
            'registered_count',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'id',
            'status',
            'organizer',
            'organizer_name',
            'registered_count',
            'created_at',
            'updated_at'
        ]

    def get_registered_count(self, obj):
        return obj.registrations.filter(status='registered').count()

    def validate_capacity(self, value):
        if value < 1:
            raise serializers.ValidationError(
                "Event capacity must be at least 1."
            )
        return value

    def validate(self, attrs):

        start_time = attrs.get(
            'start_time',
            getattr(self.instance, 'start_time', None)
        )

        end_time = attrs.get(
            'end_time',
            getattr(self.instance, 'end_time', None)
        )

        if start_time and end_time and end_time <= start_time:
            raise serializers.ValidationError({
                'end_time': 'End time must be after start time.'
            })

        return attrs


class EventRegistrationSerializer(serializers.ModelSerializer):

    student_name = serializers.CharField(
        source='student.get_full_name',
        read_only=True
    )

    student_email = serializers.EmailField(
        source='student.email',
        read_only=True
    )

    event_name = serializers.CharField(
        source='event.name',
        read_only=True
    )

    class Meta:
        model = EventRegistration

        fields = [
            'id',
            'event',
            'event_name',
            'student',
            'student_name',
            'student_email',
            'status',
            'reference_code',
            'registered_at',
            'cancelled_at',
            'attended',
            'marked_by',
            'marked_at'
        ]

        read_only_fields = fields


class EventCategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = EventCategory
        fields = [
            'id',
            'name',
            'is_active',
            'created_at'
        ]

        read_only_fields = [
            'id',
            'created_at'
        ]


class CertificateSerializer(serializers.ModelSerializer):

    student_name = serializers.CharField(
        source='registration.student.get_full_name',
        read_only=True
    )

    event_name = serializers.CharField(
        source='registration.event.name',
        read_only=True
    )

    student_email = serializers.EmailField(
        source='registration.student.email',
        read_only=True
    )

    class Meta:
        model = Certificate

        fields = [
            'id',
            'certificate_number',
            'registration',
            'student_name',
            'student_email',
            'event_name',
            'issued_by',
            'issued_at'
        ]

        read_only_fields = fields


class NotificationSerializer(serializers.ModelSerializer):

    class Meta:
        model = Notification

        fields = [
            'id',
            'event',
            'title',
            'message',
            'is_read',
            'created_at'
        ]

        read_only_fields = fields


class AdminUserSerializer(serializers.ModelSerializer):

    role = serializers.ChoiceField(
        choices=UserProfile.ROLE_CHOICES,
        source='profile.role'
    )

    student_id = serializers.CharField(
        source='profile.student_id',
        required=False,
        allow_null=True,
        allow_blank=True
    )

    class Meta:
        model = User

        fields = [
            'id',
            'username',
            'first_name',
            'last_name',
            'email',
            'is_active',
            'role',
            'student_id'
        ]

        read_only_fields = [
            'id',
            'username'
        ]

    def update(self, instance, validated_data):

        profile_data = validated_data.pop('profile', {})

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.save()

        profile = instance.profile

        for attr, value in profile_data.items():
            setattr(profile, attr, value)

        profile.save()

        return instance
