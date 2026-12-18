from datetime import date, timedelta
from pydantic import BaseModel, Field, confloat, root_validator, conlist, validator
from typing import Optional

class TaskSegmentsCreate(BaseModel):
    position: int = Field(ge=1)
    description: str = Field(max_length=400)
    distance: float = Field(gt=0, le=10000)
    target_time: Optional[float] = Field(None, gt=0, le=3600)
    average_time: Optional[float] = Field(None, gt=0, le=3600)
    times: Optional[conlist(confloat(gt=0, le=3600), max_items=200)] = None
    rest_after: Optional[float] = Field(None, ge=0, le=1800)
    send_off: Optional[float] = Field(None, gt=0, le=3600)

    @root_validator
    def check_rest_after_and_send_off(cls, values):
        rest_after = values.get("rest_after")
        send_off = values.get("send_off")
        average_time = values.get("average_time")

        if rest_after is not None and send_off is not None:
            raise ValueError("Provide either rest_after or send_off, not both")

        if send_off is None:
            return values

        if average_time is None:
            return values

        if average_time > send_off:
            raise ValueError("Send_off must be at least average_time")

        return values

class TrainingSegments(TaskSegmentsCreate):
    id: int
    task_id: int

class TrainingTaskCreate(BaseModel):
    description: str = Field(max_length=400)
    task_reps: int = Field(ge=1, le=200)
    task_break: int = Field(ge=0, le=1800)
    segments: list[TaskSegmentsCreate] = Field(min_items=1, max_items=50)

class TrainingTask(TrainingTaskCreate):
    segments: list[TrainingSegments]
    id: int

class TrainingCreate(BaseModel):
    date: date
    # Dodajemy sprawdzenie czy time to liczba całkowita, poza zero
    time: int = Field(gt=0, le=600)
    distance: int = Field(ge=0, le=30000)
    RPE: int = Field(ge=1, le=10)
    tasks: list[TrainingTaskCreate] = Field(max_items=100)

    @validator("date")
    def validate_date(cls, value):
        if value > date.today() + timedelta(days=1):
            raise ValueError("Date is from the future")
        return value

# Dodajemy klasę dziedziczącą, aby uniknąć potrzeby wysyłania id przez backend
class Training(TrainingCreate):
    tasks: list[TrainingTask]
    id: int
