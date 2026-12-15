import pytest
from backend.services.training_load import get_pb_speed, get_critical_speed, segment_intensity, get_segment_speed, segment_reserve_usage, task_density, task_load, training_load, load_denominator, decayed_sum, robust_peak, segment_rest, calculate_percentage_fatigue, external_coverage, get_training_loads
from backend.models.training import TaskSegmentsCreate, TrainingTaskCreate, TrainingCreate
from datetime import date, timedelta
import math

PERSONAL_BESTS = {50: 26.1, 100: 58.5, 200: 128.0, 400: 280.0}

PERSONAL_BESTS_WITHOUT_400_TIME = {50: 26.1, 100: 58.5, 200: 128.0}

PERSONAL_BESTS_HIGHER_200_THAN_400 = {50: 26.1, 100: 58.5, 200: 128.0, 400: 250.0}

def test_pb_speed_exact_distance():
    # Sprawdzamy poprawność danego warunku przy pomocy assert, porównójąc to co zwraca funkcja z tym co powinna zwrócić poprzez pytest.approx, z dokładnościa do 0.001
    assert get_pb_speed(100, PERSONAL_BESTS) == pytest.approx(1.709, abs=0.001)

def test_pb_speed_below_range():
    assert get_pb_speed(25, PERSONAL_BESTS) == pytest.approx(1.916, abs=0.001)
                        
def test_pb_speed_above_range():
    assert get_pb_speed(500, PERSONAL_BESTS) == pytest.approx(1.429, abs=0.001)

def test_pb_speed_interpolated():
    assert get_pb_speed(75, PERSONAL_BESTS) == pytest.approx(1.813, abs=0.001)

def test_critical_speed():
    assert get_critical_speed(PERSONAL_BESTS) == pytest.approx(1.316, abs=0.001)

def test_critical_speed_faster_400_than_200():
    result = get_critical_speed(PERSONAL_BESTS_HIGHER_200_THAN_400)
    assert result is None

def test_critical_speed_without_400_time():
    result = get_critical_speed(PERSONAL_BESTS_WITHOUT_400_TIME)
    assert result is None

SEGMENT = TaskSegmentsCreate(position=1, description="text", distance=100, average_time=68)

def test_segment_intensity():
    assert segment_intensity(SEGMENT, get_critical_speed(PERSONAL_BESTS)) == pytest.approx(1.117, abs=0.001)

SEGMENT_WITH_TIMES = TaskSegmentsCreate(position=1, description="text", distance=100, times=[67, 68, 69])

def test_segment_intensity_with_times():
    assert segment_intensity(SEGMENT_WITH_TIMES, get_critical_speed(PERSONAL_BESTS)) == pytest.approx(1.117, abs=0.001)

SEGMENT_WITH_EMPTY_TIMES_AND_WITHOUT_AVERAGE_TIME = TaskSegmentsCreate(position=1, description="text", distance=100, times=[])

def test_segment_intensity_with_empty_times_and_without_average_time():
    result = segment_intensity(SEGMENT_WITH_EMPTY_TIMES_AND_WITHOUT_AVERAGE_TIME, get_critical_speed(PERSONAL_BESTS))
    assert result is None

SEGMENT_WITHOUT_TIMES = TaskSegmentsCreate(position=1, description="text", distance=100)

def test_segment_intensity_without_times():
    result = segment_intensity(SEGMENT_WITHOUT_TIMES, get_critical_speed(PERSONAL_BESTS))
    assert result is None

def test_segment_intensity_with_none_critical_speed():
    result = segment_intensity(SEGMENT, critical_speed=None)
    assert result is None

def test_get_segment_speed():
    assert get_segment_speed(SEGMENT) == pytest.approx(1.471, abs=0.001)

# construct, pozwala stworzyć dane z błędami (świadomie tutaj)
SEGMENT_WITHOUT_DISTANCE = TaskSegmentsCreate.construct(position=1, description="text", distance=0, average_time=68)

def test_get_segment_speed_without_distance():
    result = get_segment_speed(SEGMENT_WITHOUT_DISTANCE)
    assert result is None

def test_segment_reserve_usage():
    assert segment_reserve_usage(SEGMENT, get_critical_speed(PERSONAL_BESTS), PERSONAL_BESTS) == pytest.approx(0.393, abs=0.001)

SEGMENT_WITH_AVERAGE_TIME_85_S = TaskSegmentsCreate(position=1, description="text", distance=100, average_time=85)

def test_segment_reserve_usage_with_average_time_85_seconds():
    assert segment_reserve_usage(SEGMENT_WITH_AVERAGE_TIME_85_S, get_critical_speed(PERSONAL_BESTS), PERSONAL_BESTS) == 0

SEGMENT_WITH_AVERAGE_TIME_55_S = TaskSegmentsCreate(position=1, description="text", distance=100, average_time=55)

def test_segment_reserve_usage_with_average_time_55_seconds():
    assert segment_reserve_usage(SEGMENT_WITH_AVERAGE_TIME_55_S, get_critical_speed(PERSONAL_BESTS), PERSONAL_BESTS) == 1

SEGMENT_WITH_50_M_DISTANCE = TaskSegmentsCreate(position=1, description="text", distance=50, average_time=26.5)

def test_segment_reserve_usage_with_50_m_distance():
    assert segment_reserve_usage(SEGMENT_WITH_50_M_DISTANCE, get_critical_speed(PERSONAL_BESTS), PERSONAL_BESTS) == pytest.approx(0.951, abs=0.001)

def test_segment_reserve_usage_without_times():
    result = segment_reserve_usage(SEGMENT_WITHOUT_TIMES, get_critical_speed(PERSONAL_BESTS), PERSONAL_BESTS)
    assert result is None

TASK = TrainingTaskCreate(description="text", task_reps=15, task_break=20, segments=[SEGMENT])

def test_task_density():
    assert task_density(TASK) == pytest.approx(0.785, abs=0.001)

TASK_WITH_60_SECONDS_BREAK = TrainingTaskCreate(description="text", task_reps=15, task_break=60, segments=[SEGMENT])

def test_task_density_with_60_seconds_break():
    assert task_density(TASK_WITH_60_SECONDS_BREAK) == pytest.approx(0.548, abs=0.001)

TASK_WITH_1_REP = TrainingTaskCreate(description="text", task_reps=1, task_break=20, segments=[SEGMENT])

def test_task_density_with_1_rep():
    assert task_density(TASK_WITH_1_REP) == pytest.approx(1)

TASK_WITH_SEGMENT_WITHOUT_TIMES = TrainingTaskCreate(description="text", task_reps=1, task_break=20, segments=[SEGMENT_WITHOUT_TIMES])

def test_task_density_with_segment_without_times():
    result = task_density(TASK_WITH_SEGMENT_WITHOUT_TIMES)
    assert result is None

SECOND_SEGMENT = TaskSegmentsCreate(position=1, description="text", distance=50, average_time=28)

THIRD_SEGMENT = TaskSegmentsCreate(position=2, description="text", distance=100, average_time=85)

TASK_WITH_2_SEGMENTS = TrainingTaskCreate(description="text", task_reps=4, task_break=30, segments=[SECOND_SEGMENT, THIRD_SEGMENT])

def test_task_density_with_2_segments():
    assert task_density(TASK_WITH_2_SEGMENTS) == pytest.approx(0.834, abs=0.001)

TASK_WITHOUT_REPS = TrainingTaskCreate.construct(description="text", task_reps=0, task_break=20, segments=[SEGMENT])

def test_task_density_with_task_without_reps():
    result = task_density(TASK_WITHOUT_REPS)
    assert result is None

TASK_FOR_TESTING_TASK_LOAD = TrainingTaskCreate(description="text", task_reps=15, task_break=20, segments=[SEGMENT])

def test_task_load():
    assert task_load(TASK_FOR_TESTING_TASK_LOAD, get_critical_speed(PERSONAL_BESTS), PERSONAL_BESTS) == pytest.approx(4108, abs=1)

TASK_FOR_TESTING_TASK_LOAD_WITH_LONGER_BREAK = TrainingTaskCreate(description="text", task_reps=15, task_break=60, segments=[SEGMENT])

def test_task_load_with_longer_break():
    assert task_load(TASK_FOR_TESTING_TASK_LOAD_WITH_LONGER_BREAK, get_critical_speed(PERSONAL_BESTS), PERSONAL_BESTS) == pytest.approx(2165, abs=1)

SEGMENT_WITH_100_HARD = TaskSegmentsCreate(position=1, description="text", distance=100, average_time=63)

TASK_WITH_100_HARD = TrainingTaskCreate(description="text", task_reps=1, task_break=0, segments=[SEGMENT_WITH_100_HARD])

SEGMENT_WITH_100_UNDER_CRITICAL_SPEED = TaskSegmentsCreate(position=1, description="text", distance=100, average_time=79)

TASK_WITH_100_UNDER_CRITICAL_SPEED = TrainingTaskCreate(description="text", task_reps=1, task_break=0, segments=[SEGMENT_WITH_100_UNDER_CRITICAL_SPEED])

def test_single_max_effort_costs_much_more_than_easy_rep():
    task_load_a = task_load(TASK_WITH_100_HARD, get_critical_speed(PERSONAL_BESTS), PERSONAL_BESTS)

    task_load_b = task_load(TASK_WITH_100_UNDER_CRITICAL_SPEED, get_critical_speed(PERSONAL_BESTS), PERSONAL_BESTS)

    assert task_load_a >= 2 * task_load_b

SEGMENT_FOR_TESTING_TASK_LOAD_20_TIMES_100_M = TaskSegmentsCreate(position=1, description="text", distance=100, average_time=85)

TASK_FOR_TESTING_TASK_LOAD_20_TIMES_100_M = TrainingTaskCreate(description="text", task_reps=20, task_break=10, segments=[SEGMENT_FOR_TESTING_TASK_LOAD_20_TIMES_100_M])

def test_task_load_with_task_20_times_100_m():
    assert task_load(TASK_FOR_TESTING_TASK_LOAD_20_TIMES_100_M, get_critical_speed(PERSONAL_BESTS), PERSONAL_BESTS) == pytest.approx(1215, abs=1)

TASK_FOR_TESTING_TASK_LOAD_WITH_1_REP = TrainingTaskCreate(description="text", task_reps=1, task_break=20, segments=[SEGMENT])

def test_task_load_with_1_rep():
    assert task_load(TASK_FOR_TESTING_TASK_LOAD_WITH_1_REP, get_critical_speed(PERSONAL_BESTS), PERSONAL_BESTS) == pytest.approx(118.4, abs=1)

def test_task_load_with_segment_without_times():
    assert task_load(TASK_WITH_SEGMENT_WITHOUT_TIMES, get_critical_speed(PERSONAL_BESTS), PERSONAL_BESTS) == pytest.approx(0)

TRAINING = TrainingCreate(date=date(2026, 10, 23), time=90, distance=2000, RPE=8, tasks=[TASK_FOR_TESTING_TASK_LOAD, TASK_FOR_TESTING_TASK_LOAD_20_TIMES_100_M])

def test_training_load():
    assert training_load(TRAINING, PERSONAL_BESTS) == pytest.approx(5323, abs=1)

def test_load_denominator_without_history_returns_constant():
    assert load_denominator([], date(2026, 11, 18), 25000) == 25000

def test_decayed_sum_skips_future_trainings():
    assert decayed_sum([(date(2026, 11, 20), 1000)], date(2026, 11, 18)) == 0

TODAY = date(2026, 11, 19)

def test_load_denominator_with_low_peak():
    assert load_denominator([(date(2026, 10, 19), 100)], TODAY, 25000) == 5000

def test_load_denominator_with_high_peak():
    assert load_denominator([(date(2026, 10, 19), 30000)], TODAY, 25000) == pytest.approx(robust_peak([(date(2026, 10, 19), 30000)], TODAY))

def test_load_denominator_14_days_of_history():
    assert load_denominator([(date(2026, 11, 5), 30000)], TODAY, 25000) == pytest.approx(0.5 * robust_peak([(date(2026, 11, 5), 30000)], TODAY) + 0.5 * 25000)

def test_robust_peak_averages_top_five_days():
    training = [(date(2026, 11, 10), 100000)]

    assert robust_peak(training, TODAY) == pytest.approx(100000 * sum(math.exp(-k / 7) for k in range(5)) / 5)

PERSONAL_BESTS_WITH_TIME_0 = {50: 0, 100: 58.5, 200: 128.0, 400: 280.0}

def test_get_pb_speed_with_zero_pb():
    assert get_pb_speed(50, PERSONAL_BESTS_WITH_TIME_0) is None

PERSONAL_BESTS_WITH_100_SAME_AS_CS = {50: 26.1, 100: 76, 200: 128.0, 400: 280.0}

def test_segment_reserve_usage_if_pb_is_same_as_cs():
    assert segment_reserve_usage(SEGMENT, get_critical_speed(PERSONAL_BESTS_WITH_100_SAME_AS_CS), PERSONAL_BESTS_WITH_100_SAME_AS_CS) == 0

PERSONAL_BESTS_WITH_100_SLOWER_THAN_CS = {50: 26.1, 100: 80, 200: 128.0, 400: 280.0}

def test_segment_reserve_usage_if_pb_is_slower_than_cs():
    assert segment_reserve_usage(SEGMENT, get_critical_speed(PERSONAL_BESTS_WITH_100_SLOWER_THAN_CS), PERSONAL_BESTS_WITH_100_SLOWER_THAN_CS) == 0

def test_segment_rest_clips_late_rep_to_zero():
    segment_with_times_included = TaskSegmentsCreate(position=1, description="100", distance=100, send_off=105, times=[80, 82, 85, 108])

    assert segment_rest(segment_with_times_included, 4) == 68

def test_segment_rest_with_rest_after():
    segment_with_rest_after = TaskSegmentsCreate(position=1, description="100", distance=100, rest_after=20, times=[80, 82, 85, 108])

    assert segment_rest(segment_with_rest_after, 4) == 80

def test_segment_rest_with_send_off_and_with_average_time():
    segment_with_send_off_and_with_average_time = TaskSegmentsCreate(position=1, description="100", distance=100, send_off=105, average_time=90)

    assert segment_rest(segment_with_send_off_and_with_average_time, 3) == 45

def test_segment_rest_without_time():
    segment_with_send_off_and_without_time = TaskSegmentsCreate(position=1, description="100", distance=100, send_off=105)

    assert segment_rest(segment_with_send_off_and_without_time, 3) == 0

def test_segment_rest_without_time_and_without_between_segment_break():
    segment_without_between_segment_break_and_without_time = TaskSegmentsCreate(position=1, description="100", distance=100)

    assert segment_rest(segment_without_between_segment_break_and_without_time, 3) == 0

def test_task_denisty_ignore_last_segment_break():
    segment_1_task_1 = TaskSegmentsCreate(position=1, description="text", distance=100, average_time=68)

    segment_2_task_1 = TaskSegmentsCreate(position=2, description="text", distance=100, average_time=68)

    task_1 = TrainingTaskCreate(description="text", task_reps=4, task_break=30, segments=[segment_1_task_1, segment_2_task_1])

    segment_1_task_2 = TaskSegmentsCreate(position=1, description="text", distance=100, average_time=68)

    segment_2_task_2 = TaskSegmentsCreate(position=2, description="text", distance=100, average_time=68, rest_after=20)

    task_2 = TrainingTaskCreate(description="text", task_reps=4, task_break=30, segments=[segment_1_task_2, segment_2_task_2])

    assert task_density(task_1) == pytest.approx(task_density(task_2))

def test_task_density_break_on_the_first_segment_makes_density_lower():
    segment_1_task_1 = TaskSegmentsCreate(position=1, description="text", distance=100, average_time=68)

    segment_2_task_1 = TaskSegmentsCreate(position=2, description="text", distance=100, average_time=68)

    task_1 = TrainingTaskCreate(description="text", task_reps=4, task_break=30, segments=[segment_1_task_1, segment_2_task_1])

    segment_1_task_2 = TaskSegmentsCreate(position=1, description="text", distance=100, average_time=68, rest_after=20)

    segment_2_task_2 = TaskSegmentsCreate(position=2, description="text", distance=100, average_time=68)

    task_2 = TrainingTaskCreate(description="text", task_reps=4, task_break=30, segments=[segment_1_task_2, segment_2_task_2])

    assert task_density(task_1) > task_density(task_2)

def test_percentage_fatigue_without_external_load():
    trainings_with_tasks = [{"id": 1, "date": date.today(), "time": 60, "distance": 2000, "RPE": 6, "tasks": []}]

    personal_bests = {}

    ring, external_load, internal_load = calculate_percentage_fatigue(trainings_with_tasks, personal_bests)

    assert external_load == 0
    assert ring == internal_load
    assert internal_load > 0

def test_external_coverage_without_external_load():
    today = date.today()

    loads = [(today, 0, 360, 60), (today, 0, 420, 60)]

    assert external_coverage(loads, today) == 0

def test_external_coverage_only_trainings_with_external_load():
    today = date.today()

    loads = [(today, 500, 360, 60), (today, 700, 420, 60)]

    assert external_coverage(loads, today) == 1

def test_external_coverage_with_mixed_trainings():
    today = date.today()

    loads = [(today, 500, 360, 60), (today, 0, 420, 60), (today, 0, 420, 60), (today, 0, 420, 60)]

    assert external_coverage(loads, today) == pytest.approx(0.25)

def test_external_coverage_with_training_older_than_42_days():
    today = date.today()

    loads = [(today - timedelta(days=60), 500, 360, 60), (today, 0, 420, 60), (today, 0, 420, 60), (today, 0, 420, 60)]

    assert external_coverage(loads, today) == 0

def test_external_coverage_without_trainings():
    today = date.today()

    loads = []

    assert external_coverage(loads, today) == 0

def test_external_coverage_with_training_with_external_load_from_future():
    today = date.today()

    loads = [(today, 0, 420, 60), (today, 0, 420, 60), (today + timedelta(days=1), 1000, 420, 60)]

    assert external_coverage(loads, today) == 0

def test_external_coverage_with_trainings_41_days_ago():
    today = date.today()

    loads = [(today - timedelta(days=41), 500, 420, 60), (today - timedelta(days=41), 0, 420, 60)]

    assert external_coverage(loads, today) == 0.5

def test_external_coverage_with_trainings_42_days_ago():
    today = date.today()

    loads = [(today - timedelta(days=42), 500, 420, 60), (today - timedelta(days=42), 0, 420, 60)]

    assert external_coverage(loads, today) == 0

def test_percentage_fatigue_old_series_training_does_not_lower_ring():
    today = date.today()

    trainings_with_tasks = [{"id": 1, "date": date.today() - timedelta(days=60), "time": 60, "distance": 2000, "RPE": 6, "tasks": [{"id": 1, "description": "8x100", "task_reps": 8, "task_break": 20, 
    "segments": [{"id": 1, "task_id": 1, "position": 1, "description": "100",
    "distance": 100, "target_time": None, "average_time": 80,
    "times": None, "rest_after": None, "send_off": None}]}]}, {"id": 2, "date": today - timedelta(days=3), "time": 60, "distance": 2000, "RPE": 6, "tasks":[]}]

    personal_bests = {50: 26.5, 100: 58.5, 200: 128, 400: 280}

    ring, external_percentage, internal_percentage = calculate_percentage_fatigue(trainings_with_tasks, personal_bests)

    assert internal_percentage > 0

    assert ring == internal_percentage