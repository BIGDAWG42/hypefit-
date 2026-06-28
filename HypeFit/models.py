import sqlite3

class Workout:
    def __init__(self, latitude, longitude, distance, duration):
        self.latitude = latitude
        self.longitude = longitude
        self.distance = distance
        self.duration = duration

    @staticmethod
    def create_table():
        conn = sqlite3.connect('fitness_tracker.db')
        c = conn.cursor()
        c.execute('''CREATE TABLE IF NOT EXISTS workouts
                     (id INTEGER PRIMARY KEY AUTOINCREMENT,
                      latitude REAL,
                      longitude REAL,
                      distance REAL,
                      duration INTEGER)''')
        conn.commit()
        conn.close()

Workout.create_table()
