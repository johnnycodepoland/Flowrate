import sqlite3
import os

class Database:
    def __init__(self):
        # Ustawiamy zmienną środowiskową, którą można wybrać przy starcie serwera
        db_name = os.environ.get("FLOWRATE_DB", default="flowrate_dev.db")

        # Sprawdzamy czy ścieżka jest absolutna, czy względna, w zależności od tego czy odpalamy bazę lokalnie, czy przez Railway
        if os.path.isabs(db_name):
            db_path = db_name
        else:
            db_path = os.path.join(os.path.dirname(__file__), f"../{db_name}")

        # Umożlwiamy odpalenie bazy danych z dowolnego miejsca
        self.connection = sqlite3.connect(db_path, check_same_thread=False)

        # Teraz każdy wiersz zwrócony preze fetchall(), będzie obiektem podobnym do słownika
        self.connection.row_factory = sqlite3.Row

        self.cursor = self.connection.cursor()

        # Ten tryb pozwala na jednoczesne odczyty i zapisy bez blokowania się nawzajem tak mocno jak domyślny tryb
        self.cursor.execute("PRAGMA journal_mode=WAL")

        # Ten tryb włączy pilnowanie kluczy obcych, czyli jeżeli warunek klucza nie zostanie spełniony to wiersz nie zostanie zapisany
        self.cursor.execute("PRAGMA foreign_keys=ON")

        self.cursor.execute("""
            CREATE TABLE IF NOT EXISTS trainings (
                id INTEGER PRIMARY KEY,
                date TEXT,
                time INTEGER,
                distance INTEGER,
                RPE INTEGER,
                user_id INTEGER REFERENCES users(id))
                """)

        self.cursor.execute("""
            CREATE TABLE IF NOT EXISTS training_tasks (
                id INTEGER PRIMARY KEY,
                training_id INTEGER REFERENCES trainings(id),
                description TEXT,
                task_reps INTEGER,
                task_break INTEGER)
                """)

        self.cursor.execute("""
            CREATE TABLE IF NOT EXISTS task_segments (
                id INTEGER PRIMARY KEY,
                task_id INTEGER,
                position INTEGER,
                description TEXT,
                distance REAL,
                target_time REAL,
                average_time REAL,
                times TEXT,
                rest_after REAL,
                send_off REAL,
                FOREIGN KEY (task_id) REFERENCES training_tasks (id))
                """)
        
        self.cursor.execute("""
            CREATE TABLE IF NOT EXISTS personal_bests (
                user_id INTEGER REFERENCES users(id),
                distance INTEGER,
                time REAL,
                PRIMARY KEY (user_id, distance))
                """)

        self.cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL)
            """)
        
        self.connection.commit()

    def get_cursor(self):
        return self.connection.cursor()