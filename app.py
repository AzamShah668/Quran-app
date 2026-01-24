from flask import Flask, render_template, jsonify  # Added jsonify
import psycopg2                                    # Added for Database
import psycopg2.extras                             # Added for Dictionary support
import os
app = Flask(__name__)

# --- DATABASE CONFIG ---
DB_CONFIG = {
    'dbname': 'quran_db',
    'user': 'azam',
    'password': 'passkey',
    'host': 'localhost',
    'port': '5432'
}

def get_db_connection():
    return psycopg2.connect(**DB_CONFIG, cursor_factory=psycopg2.extras.RealDictCursor)

# --- PAGE ROUTES (The part that is working now) ---

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/pages/<page_name>')
def get_page(page_name):
    template_path = f'pages/{page_name}.html'
    # Check if the file actually exists before trying to render it
    if os.path.exists(os.path.join(app.template_folder, template_path)):
        return render_template(template_path)
    else:
        return f"Page {page_name} not found on server", 404
# --- DATABASE API ROUTE (The new part) ---

@app.route('/api/random-verse')
def get_random_verse():
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        # Ensure audio_url is included
        cur.execute('SELECT surah_name, ayah_number, text_arabic, text_english, audio_url FROM verses ORDER BY RANDOM() LIMIT 1;')
        verse = cur.fetchone()
        cur.close()
        conn.close()
        return jsonify(verse)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/surah/<int:surah_no>')
def get_full_surah(surah_no):
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        # ADDED audio_url here so the highlight/recital logic works
        cur.execute('''
            SELECT ayah_number, text_arabic, text_english, audio_url
            FROM verses
            WHERE surah_no = %s
            ORDER BY ayah_number ASC;
        ''', (surah_no,))
        verses = cur.fetchall()
        cur.close()
        conn.close()
        return jsonify(verses)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/components/sidebar')
def get_sidebar():
    # This looks for templates/components/sidebar.html
    return render_template('components/sidebar.html')

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
