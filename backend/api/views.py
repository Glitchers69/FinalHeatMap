from django.http import JsonResponse


def hello(_request):
    return JsonResponse({"message": "Hello from Django API"})
from django.shortcuts import render

# Create your views here.
