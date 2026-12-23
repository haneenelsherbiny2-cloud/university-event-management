from django.contrib import admin
from .models import UserProfile, Event, EventCategory, EventRegistration, Certificate, Notification

admin.site.register(UserProfile)
admin.site.register(Event)
admin.site.register(EventCategory)
admin.site.register(EventRegistration)
admin.site.register(Certificate)
admin.site.register(Notification)
