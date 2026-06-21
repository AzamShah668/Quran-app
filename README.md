# Quran App

A family-friendly web application for reading, learning, and listening to the Quran with synchronized audio playback. Built with Flask, PostgreSQL, and modern web technologies.

## Features

- **Bilingual Quran Text**: Full Arabic and English translations (6,236 verses)
- **Audio Synchronization**: Alafasy recitation with verse-by-verse sync
- **Random Verse**: Daily verse feature for spiritual reflection
- **Surah Navigation**: Browse complete chapters with verse-level detail
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile
- **Web-based Access**: No installation required—open in any modern browser

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Flask 2.x (Python) |
| **Database** | PostgreSQL (Postgres) |
| **Frontend** | HTML5, JavaScript, CSS3 |
| **Audio API** | EveryAyah (Alafasy 128kbps) |
| **Data** | JSON (Quran translations) |

## Architecture Overview

```
┌─────────────────────────────────────────────┐
│         Flask Web Application               │
│  ┌─────────────────────────────────────┐    │
│  │   Routes & API Endpoints            │    │
│  │  • index() → index.html             │    │
│  │  • /pages/<page_name>               │    │
│  │  • /api/random-verse                │    │
│  │  • /api/surah/<surah_no>            │    │
│  │  • /components/sidebar              │    │
│  └─────────────────────────────────────┘    │
└─────────────────────┬───────────────────────┘
                      │
         ┌────────────┴────────────┐
         │                         │
    ┌────▼─────┐         ┌────────▼──────┐
    │PostgreSQL│         │Static Assets  │
    │ Database │         │ (HTML, JS,    │
    │(verses)  │         │  CSS, Audio)  │
    └──────────┘         └───────────────┘
```

## Getting Started

### Prerequisites

- Python 3.8+
- PostgreSQL 12+
- pip (Python package manager)
- Modern web browser (Chrome, Firefox, Safari, Edge)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/AzamShah668/Quran-app.git
   cd Quran-app
   ```

2. **Set up Python environment**
   ```bash
   python -m venv myenv
   # On Windows:
   myenv\Scripts\activate
   # On macOS/Linux:
   source myenv/bin/activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure PostgreSQL**
   - Ensure PostgreSQL is running locally (port 5432)
   - Create a database named `quran_db`:
     ```sql
     createdb quran_db
     ```
   - Create the verses table:
     ```sql
     psql quran_db
     CREATE TABLE verses (
         id SERIAL PRIMARY KEY,
         surah_no INTEGER,
         surah_name VARCHAR(255),
         ayah_number INTEGER,
         text_arabic TEXT,
         text_english TEXT,
         audio_url VARCHAR(500)
     );
     ```

5. **Load Quran data**
   ```bash
   # The repository includes JSON files with all verses
   python seed_quran.py    # Populates database from quran_ar.json and quran_en.json
   ```

6. **Sync audio files** (optional, downloads ~150 MB)
   ```bash
   python sync_audio.py    # Downloads audio from EveryAyah API
   # OR
   python final_sync.py    # Alternative sync script
   ```

7. **Configure environment**
   - Copy `.env.example` to `.env` and update credentials:
     ```bash
     cp .env.example .env
     ```

### Running the Application

```bash
python app.py
```

The application will be available at `http://localhost:5000`

## Configuration

Database credentials are configured in `app.py`, `sync_audio.py`, and `seed_quran.py`:

```python
DB_CONFIG = {
    'dbname': 'quran_db',
    'user': 'azam',              # Update with your PostgreSQL user
    'password': 'passkey',       # Update with your PostgreSQL password
    'host': 'localhost',
    'port': '5432'
}
```

Update these values in each Python file to match your PostgreSQL setup, or use the `.env` file if configured.

## Usage Guide

### Viewing the Quran

1. **Home Page** (`/`)
   - Shows the main interface
   - Navigate to different pages via sidebar

2. **Random Verse** (`/api/random-verse`)
   - Returns a random verse with:
     - Surah name
     - Ayah (verse) number
     - Arabic text
     - English translation
     - Audio URL (if synced)

3. **Full Surah** (`/api/surah/<surah_no>`)
   - Retrieve all verses in a chapter
   - Example: `/api/surah/1` → Al-Fatiha (Chapter 1)
   - Returns array of verses with audio URLs

4. **Audio Playback**
   - Click on any verse to play synchronized recitation
   - Audio comes from local files (if synced) or EveryAyah API

## API Reference

### GET `/api/random-verse`

Returns a single random verse from the database.

**Response:**
```json
{
  "surah_name": "Al-Fatiha",
  "ayah_number": 1,
  "text_arabic": "الحمد لله رب العالمين",
  "text_english": "All praise is due to Allah, the Lord of the worlds",
  "audio_url": "/static/audio/1/1.mp3"
}
```

### GET `/api/surah/<surah_no>`

Returns all verses from a specific Surah (chapter).

**Parameters:**
- `surah_no` (integer): Surah number (1-114)

**Response:**
```json
[
  {
    "ayah_number": 1,
    "text_arabic": "...",
    "text_english": "...",
    "audio_url": "..."
  },
  ...
]
```

## Data Files

- **quran_ar.json** (4.7 MB): Arabic Quran text with 114 Surahs and 6,236 verses
- **quran_en.json** (1.6 MB): English translation (multiple translators supported)
- **seed_quran.py**: Loads JSON data into PostgreSQL
- **sync_audio.py**: Downloads MP3 files from EveryAyah API (Alafasy recitation)

## Project Structure

```
Quran-app/
├── app.py                 # Flask main application
├── seed_quran.py          # Database seeding script
├── sync_audio.py          # Audio sync (EveryAyah API)
├── final_sync.py          # Alternative audio sync
├── requirements.txt       # Python dependencies
├── .env.example           # Environment template
├── quran_ar.json          # Arabic Quran data
├── quran_en.json          # English translation
├── static/                # Web assets
│   ├── audio/             # Downloaded MP3 files (after sync)
│   ├── css/               # Stylesheets
│   └── js/                # JavaScript files
├── templates/             # HTML templates
│   ├── index.html         # Main page
│   ├── pages/             # Dynamic pages
│   └── components/        # Reusable components
├── docs/                  # Documentation
└── README.md              # This file
```

## Development Notes

### Adding Features

1. **New API Endpoint**: Add to `app.py` with `@app.route()`
2. **Database Schema**: Modify `CREATE TABLE` in setup; update `seed_quran.py`
3. **Frontend Page**: Add HTML to `templates/` and route to `app.py`

### Database Schema

**verses table:**
| Column | Type | Notes |
|--------|------|-------|
| id | SERIAL PRIMARY KEY | Auto-increment |
| surah_no | INTEGER | Chapter number (1-114) |
| surah_name | VARCHAR(255) | English chapter name |
| ayah_number | INTEGER | Verse number within surah |
| text_arabic | TEXT | Arabic verse text |
| text_english | TEXT | English translation |
| audio_url | VARCHAR(500) | Path to MP3 file or API URL |

## License

This project is created for family use. Quran text is publicly available through open APIs and JSON data files.

## Contributing

To contribute:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## Support

For issues or questions, please open a GitHub issue at:
https://github.com/AzamShah668/Quran-app/issues

## References

- [EveryAyah API](https://everyayah.com/) - Quran audio recitations
- [Flask Documentation](https://flask.palletsprojects.com/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- Quran Data: Islamic Network's Quran API dataset
