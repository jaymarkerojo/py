from flask import Flask, request, g, jsonify, send_file, render_template
import sqlite3
import os
import base64
from io import BytesIO

DB_PATH = 'school.db'
UPLOAD_FOLDER = 'uploads'

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 5 * 1024 * 1024  # 5MB
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

def get_db():
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(DB_PATH)
        db.row_factory = sqlite3.Row
    return db

@app.teardown_appcontext
def close_connection(exception):
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()

def init_db():
    db = get_db()
    db.executescript("""
    CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        idno TEXT UNIQUE,
        lastname TEXT,
        firstname TEXT,
        course TEXT,
        level TEXT,
        image_blob BLOB,
        image_mime TEXT
    );
    """)
    db.commit()

@app.route('/')
def add_student_page():
    return render_template('addStudent.html')

@app.route('/students')
def students_page():
    return render_template('index.html')
# API routes
@app.route('/api/students', methods=['GET'])
def list_students():
    db = get_db()
    rows = db.execute('SELECT id, idno, lastname, firstname, course, level FROM students ORDER BY id DESC').fetchall()
    students = [dict(r) for r in rows]
    return jsonify(students)

@app.route('/api/students', methods=['POST'])
def add_student():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'Invalid JSON'}), 400

    idno = data.get('idno') or ''
    lastname = data.get('lastname') or ''
    firstname = data.get('firstname') or ''
    course = data.get('course') or ''
    level = data.get('level') or ''
    image_dataurl = data.get('image')

    image_blob = None
    image_mime = None

    if image_dataurl:
        try:
            header, b64 = image_dataurl.split(',', 1)
            if ';base64' in header:
                mime = header.split(':')[1].split(';')[0]
                image_blob = base64.b64decode(b64)
                image_mime = mime
        except:
            return jsonify({'error': 'Invalid image data'}), 400

    db = get_db()
    try:
        cur = db.execute(
            'INSERT INTO students (idno, lastname, firstname, course, level, image_blob, image_mime) VALUES (?, ?, ?, ?, ?, ?, ?)',
            (idno, lastname, firstname, course, level, image_blob, image_mime)
        )
        db.commit()
        new_id = cur.lastrowid
    except sqlite3.IntegrityError:
        return jsonify({'error': 'ID number must be unique'}), 400

    return jsonify({'success': True, 'id': new_id}), 201

@app.route('/api/students/<int:student_id>', methods=['GET'])
def get_student(student_id):
    db = get_db()
    r = db.execute('SELECT id, idno, lastname, firstname, course, level FROM students WHERE id = ?', (student_id,)).fetchone()
    if not r:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(dict(r))

@app.route('/api/students/<int:student_id>', methods=['PUT'])
def update_student(student_id):
    data = request.get_json()
    if not data:
        return jsonify({'error': 'Invalid JSON'}), 400

    idno = data.get('idno') or ''
    lastname = data.get('lastname') or ''
    firstname = data.get('firstname') or ''
    course = data.get('course') or ''
    level = data.get('level') or ''
    image_dataurl = data.get('image')

    image_blob = None
    image_mime = None

    if image_dataurl:
        try:
            header, b64 = image_dataurl.split(',', 1)
            if ';base64' in header:
                mime = header.split(':')[1].split(';')[0]
                image_blob = base64.b64decode(b64)
                image_mime = mime
        except:
            return jsonify({'error': 'Invalid image data'}), 400

    db = get_db()
    try:
        db.execute(
            '''UPDATE students SET idno=?, lastname=?, firstname=?, course=?, level=?, image_blob=?, image_mime=? WHERE id=?''',
            (idno, lastname, firstname, course, level, image_blob, image_mime, student_id)
        )
        db.commit()
    except sqlite3.IntegrityError:
        return jsonify({'error': 'ID number must be unique'}), 400

    return jsonify({'success': True})

@app.route('/api/students/<int:student_id>', methods=['DELETE'])
def delete_student(student_id):
    db = get_db()
    cur = db.execute('DELETE FROM students WHERE id = ?', (student_id,))
    db.commit()
    if cur.rowcount == 0:
        return jsonify({'error': 'Not found'}), 404
    return jsonify({'success': True})

@app.route('/api/students/<int:student_id>/photo')
def student_photo(student_id):
    db = get_db()
    r = db.execute('SELECT image_blob, image_mime FROM students WHERE id = ?', (student_id,)).fetchone()
    if not r or r['image_blob'] is None:
        return '', 204
    blob = r['image_blob']
    mime = r['image_mime'] or 'image/png'
    return send_file(BytesIO(blob), mimetype=mime)

if __name__ == '__main__':
    with app.app_context():
        init_db()
    app.run(debug=True)
