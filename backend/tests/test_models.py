import pytest
from pydantic import ValidationError
from backend.models.training import TaskSegmentsCreate, TrainingCreate
from datetime import date, timedelta

BASE = {"position": 1, "description": "100", "distance": 100}

def test_task_segment_create_with_both_rest_after_and_send_off():
    with pytest.raises(ValidationError):
        TaskSegmentsCreate(**BASE, rest_after=20, send_off=105)

def test_task_segment_create_with_rest_after_0():
    segment = TaskSegmentsCreate(**BASE, rest_after=0)

    assert segment.rest_after == 0

def test_task_segment_create_with_send_off_lower_than_0():
    with pytest.raises(ValidationError):
        TaskSegmentsCreate(**BASE, send_off=-1)

def test_task_segment_create_without_send_off_and_rest_after():
    segment = TaskSegmentsCreate(**BASE)

    assert segment.rest_after is None
    assert segment.send_off is None

def test_task_segment_create_with_distance_over_limit():
    with pytest.raises(ValidationError):
        TaskSegmentsCreate(position=1, description="100", distance=10001)

def test_task_segment_create_with_description_over_limit():
    with pytest.raises(ValidationError):
        TaskSegmentsCreate(position=1, description="a" * 401, distance=100)

def test_task_segment_create_with_times_over_limit():
    with pytest.raises(ValidationError):
        TaskSegmentsCreate(position=1, description="100", distance=100, times=[60] * 201)

def test_training_create_with_tomorrow_date():
    assert TrainingCreate(date=date.today() + timedelta(days=1), time=90, distance=2000, RPE=8, tasks=[])

def test_training_create_with_future_date():
    with pytest.raises(ValidationError):
        TrainingCreate(date=date.today() + timedelta(days=2), time=90, distance=2000, RPE=8, tasks=[])
