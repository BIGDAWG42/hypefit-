from flask import Flask, render_template, jsonify, request
import sqlite3

app = Flask(__name__)

# Database setup
def get_db_connection():
    conn = sqlite3.connect('fitness_tracker.db')
    conn.row_factory = sqlite3.Row
    return conn

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/track', methods=['POST'])
def track():
    data = request.json
    conn = get_db_connection()
    conn.execute('INSERT INTO workouts (latitude, longitude, distance, duration) VALUES (?, ?, ?, ?)',
                 (data['latitude'], data['longitude'], data['distance'], data['duration']))
    conn.commit()
    conn.close()
    return jsonify({'status': 'success'})

if __name__ == '__main__':
    app.run(debug=True)
