import psycopg2
import requests
import os

# Your Database Info
DB_CONFIG = {
    'dbname': 'quran_db',
    'user': 'azam',
    'password': 'passkey',
    'host': 'localhost'
}

def sync_all_audio():
    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()

    # Create base directory if it doesn't exist
    if not os.path.exists('static/audio'):
        os.makedirs('static/audio')

    print("--- Starting Massive Audio Sync ---")

    # Get all unique surahs from your database
    cur.execute("SELECT DISTINCT surah_no FROM verses ORDER BY surah_no ASC")
    surahs = [row[0] for row in cur.fetchall()]

    for s_no in surahs:
        surah_folder = f"static/audio/{s_no}"
        if not os.path.exists(surah_folder):
            os.makedirs(surah_folder)

        # Get all ayahs for this surah
        cur.execute("SELECT ayah_number FROM verses WHERE surah_no = %s ORDER BY ayah_number", (s_no,))
        ayahs = [row[0] for row in cur.fetchall()]

        print(f"Processing Surah {s_no}...")

        for a_no in ayahs:
            # EveryAyah API expects 3-digit strings (e.g., 001005.mp3)
            file_name = f"{str(s_no).zfill(3)}{str(a_no).zfill(3)}.mp3"
            url = f"https://everyayah.com/data/Alafasy_128kbps/{file_name}"
            
            local_path = f"{surah_folder}/{a_no}.mp3"
            web_url = f"/static/audio/{s_no}/{a_no}.mp3"

            # 1. Download only if we don't have it
            if not os.path.exists(local_path):
                try:
                    r = requests.get(url, timeout=10)
                    if r.status_code == 200:
                        with open(local_path, 'wb') as f:
                            f.write(r.content)
                    else:
                        print(f"Failed to download {file_name}")
                        continue
                except Exception as e:
                    print(f"Error downloading {file_name}: {e}")
                    continue

            # 2. Update PostgreSQL with the local path
            cur.execute("""
                UPDATE verses 
                SET audio_url = %s 
                WHERE surah_no = %s AND ayah_number = %s
            """, (web_url, s_no, a_no))

        conn.commit() # Save progress after each Surah
        print(f"Surah {s_no} complete.")

    cur.close()
    conn.close()
    print("--- FULL SYNC COMPLETE ---")

if __name__ == "__main__":
    sync_all_audio()
