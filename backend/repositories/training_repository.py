from sqlite3 import IntegrityError
from backend.database import Database
import json

database = Database()

class TrainingRepository:
    def __init__(self, database):
        self.connection = database.connection

        self.database = database

    def create_training(self, training, user_id):
        cursor = self.database.get_cursor()

        try:
            cursor.execute(
                """INSERT INTO trainings (user_id, date, time, distance, RPE) VALUES (?, ?, ?, ?, ?)""",
                (user_id, training.date, training.time, training.distance, training.RPE)
            )

            # self.cursor.lastrowid zwraca id ostatnio wstawionego wiersza
            new_training_id = cursor.lastrowid

            for task in training.tasks:
                cursor.execute(
                    """INSERT INTO training_tasks (training_id, description, task_reps, task_break) VALUES (?, ?, ?, ?)""",
                    (new_training_id, task.description, task.task_reps, task.task_break)
                )

                new_task_id = cursor.lastrowid

                for segment in task.segments:
                    cursor.execute(
                        """INSERT INTO task_segments (task_id, position, description, distance, target_time, average_time, times, rest_after, send_off) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                        (new_task_id, segment.position, segment.description, segment.distance, segment.target_time, segment.average_time, json.dumps(segment.times) if segment.times else None, segment.rest_after, segment.send_off)
                    )

        except Exception as e:
            # Cofamy wszystkie dokonane, niezapisane zmiany w bazie dancyh
            self.connection.rollback()

            # Sprawdziamy czy błąd który wystąpił to IntegrityError
            if isinstance(e, IntegrityError):
                raise ValueError(f"Training with id {new_training_id} already exists")
            # Przepusczamy błąd do warstwy która go wywyołała
            raise

        self.connection.commit()

        return new_training_id

    def get_all_trainings(self, user_id):
        cursor = self.database.get_cursor()

        cursor.execute(
            """SELECT * from trainings where user_id = ? order by date desc""",
            (user_id,)
        )

        trainings = cursor.fetchall()

        return trainings

    def get_training_by_id(self, training_id, user_id):
        cursor = self.database.get_cursor()

        training = cursor.execute("""SELECT * from trainings where id = ? and user_id = ?""", (training_id, user_id)).fetchone()

        if training is None: 
            return None, [], []

        tasks = cursor.execute("""SELECT * from training_tasks where training_id = ?""", (training_id,)).fetchall()

        segments = []

        for task in tasks:
            segment = cursor.execute("""SELECT * from task_segments where task_id = ?""", (task["id"],)).fetchall()

            segments.append(segment)

        return training, tasks, segments

    def delete_training(self, training_id):
        cursor = self.database.get_cursor()

        tasks = cursor.execute("""SELECT * from training_tasks where training_id = ?""", (training_id,)).fetchall()

        try:
            for task in tasks:
                cursor.execute("""DELETE from task_segments where task_id = ?""",
                (task["id"],)
            )

            cursor.execute(
                """DELETE from training_tasks where training_id = ?""",
                (training_id,)
            )

            cursor.execute(
                """DELETE from trainings where id = ?""",
                (training_id,)
            )

        except Exception:
            # Cofamy wszystkie dokonane, niezapisane zmiany w bazie dancyh
            self.connection.rollback()

            # Przepusczamy błąd do warstwy która go wywyołała
            raise

        self.connection.commit()

    def update_training(self, training_id, training):
        cursor = self.database.get_cursor()

        try:
            cursor.execute(
                """UPDATE trainings SET date = ?, time = ?, distance = ?, RPE = ? WHERE id = ?""",
                (training.date, training.time, training.distance, training.RPE, training_id)
            )

            tasks = cursor.execute("""SELECT * from training_tasks where training_id = ?""", (training_id,)).fetchall()

            for old_task in tasks:
                cursor.execute(
                    """DELETE from task_segments where task_id = ?""",
                    (old_task["id"],)
                )

                cursor.execute(
                    """DELETE from training_tasks where id = ?""",
                    (old_task["id"],)
                )

            for task in training.tasks:
                cursor.execute(
                    """INSERT INTO training_tasks (training_id, description, task_reps, task_break) VALUES (?, ?, ?, ?)""",
                    (training_id, task.description, task.task_reps, task.task_break)
                )

                new_task_id = cursor.lastrowid

                for segment in task.segments:
                    cursor.execute(
                        """INSERT INTO task_segments (task_id, position, description, distance, target_time, average_time, times, rest_after, send_off) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                        (new_task_id, segment.position, segment.description, segment.distance, segment.target_time, segment.average_time, json.dumps(segment.times) if segment.times else None, segment.rest_after, segment.send_off)
                    )

        except Exception:
            # Cofamy wszystkie dokonane, niezapisane zmiany w bazie dancyh
            self.connection.rollback()

            # Przepusczamy błąd do warstwy która go wywyołała
            raise

        self.connection.commit()

    def get_all_trainings_with_tasks(self, user_id):
        cursor = self.database.get_cursor()

        cursor.execute(
            """SELECT * from trainings where user_id = ?""",
            (user_id,)
        )

        trainings = cursor.fetchall()

        cursor.execute(
            """SELECT * from training_tasks"""
        )

        tasks = cursor.fetchall()

        cursor.execute(
            """SELECT * from task_segments"""
        )

        task_segments = cursor.fetchall()

        segments_by_task_id = {}

        tasks_by_training_id = {}

        for segment in task_segments:
            segment = dict(segment)

            if segment["times"]:
                segment["times"] = json.loads(segment["times"])

            if segment["task_id"] in segments_by_task_id:
                segments_by_task_id[segment["task_id"]].append(segment)
            else:
                segments_by_task_id[segment["task_id"]] = [segment]

        for task in tasks:
            task = dict(task)
            task["segments"] = segments_by_task_id.get(task["id"], [])
            if task["training_id"] in tasks_by_training_id:
                tasks_by_training_id[task["training_id"]].append(task)
            else:
                tasks_by_training_id[task["training_id"]] = [task]

        trainings_with_tasks = []

        for training in trainings:
            training = dict(training)
            training["tasks"] = tasks_by_training_id.get(training["id"], [])
            trainings_with_tasks.append(training)

        return trainings_with_tasks

training_repository = TrainingRepository(database)