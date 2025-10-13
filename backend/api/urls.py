from django.urls import path
from .views import hello, process_crowd_density, get_analysis_status, get_crowd_data

urlpatterns = [
    path('hello/', hello, name='hello'),
    path('crowd-data/', get_crowd_data, name='crowd_data'),
    path('process_crowd_density/', process_crowd_density, name='process_crowd_density'),
    path('analysis_status/', get_analysis_status, name='analysis_status'),
]

