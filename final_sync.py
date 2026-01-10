import psycopg2
import requests
import os

DB_CONFIG = {
    'dbname': 'quran_db',
    'user': 'azam',
    'password': 'passkey',
    'host': 'localhost'
}

def download_everything():
    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()
    
    # Get all surah numbers you have in your DB
    cur.execute("SELECT DISTINCT surah_no FROM verses ORDER BY surah_no ASC")
    surahs = [row[0] for row in cur.fetchall()]

    for s_no in surahs:
        # Create folder: static/audio/1, static/audio/2, etc.
        folder = f"static/audio/{s_no}"
        os.makedirs(folder, exist_ok=True)

        cur.execute("SELECT ayah_number FROM verses WHERE surah_no = %s ORDER BY ayah_number", (s_no,))
        ayahs = [row[0] for row in cur.fetchall()]

        print(f"Downloading Surah {s_no}...")

        for a_no in ayahs:
            # Format for EveryAyah API: {surah_3_digits}{ayah_3_digits}.mp3
            api_file = f"{str(s_no).zfill(3)}{str(a_no).zfill(3)}.mp3"
            url = f"https://everyayah.com/data/Alafasy_128kbps/{api_file}"
            
            local_path = f"{folder}/{a_no}.mp3"
            
            if not os.path.exists(local_path):
                r = requests.get(url)
                if r.status_code == 200:
                    with open(local_path, 'wb') as f:
                        f.write(r.content)
                else:
                    print(f"  Error downloading Ayah {a_no}")

        print(f"Surah {s_no} Finished.")

    conn.close()
    print("ALL DOWNLOADS COMPLETE!")

if __name__ == "__main__":
    download_everything()
