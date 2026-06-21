# Architecture Documentation

## System Overview

The Quran App is a three-tier web application designed to serve Islamic scripture with synchronized audio playback. The system prioritizes data integrity, offline audio support, and responsive performance.

## Architectural Layers

### 1. Presentation Layer (Frontend)

**Technology:** HTML5, JavaScript (Vanilla), CSS3

**Components:**
- **index.html** — Main entry point with responsive layout
- **templates/pages/** — Dynamic page templates
- **templates/components/sidebar.html** — Navigation sidebar
- **static/css/** — Stylesheets for responsive design
- **static/js/** — Client-side verse rendering and audio control

**Responsibilities:**
- Render verses and UI controls
- Manage audio player state
- Handle user navigation
- Display sidebar and verse selection

**Key Features:**
- Responsive design (mobile, tablet, desktop)
- Audio playback controls
- Verse selection and navigation
- Sidebar for Surah browsing

---

### 2. Application Layer (Backend)

**Technology:** Flask 2.x, Python 3.8+

**Main Application File:** `app.py`

**Routing Structure:**

```python
┌─────────────────────────────────────┐
│       Flask Application             │
├─────────────────────────────────────┤
│ Routes:                             │
│  • GET /                    (Home)  │
│  • GET /pages/<page_name>   (Dyn)  │
│  • GET /api/random-verse    (API)  │
│  • GET /api/surah/<id>      (API)  │
│  • GET /components/sidebar  (Comp) │
└─────────────────────────────────────┘
```

**Request Flow:**

1. Client requests a URL
2. Flask router matches the request
3. If API endpoint:
   - Fetch from PostgreSQL
   - Return JSON response
4. If template route:
   - Render HTML with Jinja2
   - Return HTML response

**Database Connection:**
- Uses `psycopg2` with connection pooling via `RealDictCursor`
- Establishes fresh connection per request
- Returns structured data as Python dictionaries

---

### 3. Data Layer (Backend)

**Technology:** PostgreSQL 12+, JSON files

**Primary Storage:** PostgreSQL `quran_db` database

**Tables:**

**verses table**
```sql
CREATE TABLE verses (
    id SERIAL PRIMARY KEY,
    surah_no INTEGER,               -- Chapter number (1-114)
    surah_name VARCHAR(255),        -- English chapter name
    ayah_number INTEGER,            -- Verse number within chapter
    text_arabic TEXT,               -- Arabic verse
    text_english TEXT,              -- English translation
    audio_url VARCHAR(500)          -- MP3 file path or API URL
);
```

**Indexes (recommended):**
```sql
CREATE INDEX idx_surah_no ON verses(surah_no);
CREATE INDEX idx_surah_ayah ON verses(surah_no, ayah_number);
```

**Data Sources:**

1. **quran_ar.json** (4.7 MB)
   - 114 Surahs with 6,236 verses
   - Arabic text
   - Surah metadata (names, meanings)
   - Loaded by `seed_quran.py`

2. **quran_en.json** (1.6 MB)
   - English translation
   - Verse-by-verse alignment
   - Loaded by `seed_quran.py`

3. **EveryAyah API**
   - Source: https://everyayah.com/data/Alafasy_128kbps/
   - Format: {surah_3digits}{ayah_3digits}.mp3
   - Downloaded by `sync_audio.py` or `final_sync.py`
   - Stored in `static/audio/{surah_no}/{ayah_no}.mp3`

---

## Data Flow

### 1. Initialization (One-time Setup)

```
┌─────────────────────┐
│ seed_quran.py       │
│ Reads: JSON files   │
│ Output: SQL INSERT  │
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│ PostgreSQL Database │
│ (quran_db)          │
│ (6,236 verses)      │
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│ sync_audio.py       │
│ Query: DB verses    │
│ Download: MP3 files │
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│ static/audio/       │
│ (150 MB MP3s)       │
└─────────────────────┘
```

### 2. Request Flow (Runtime)

```
Client Browser
    │
    ├─ GET / ─────────────────────────┐
    │                                 ▼
    │                         Flask index()
    │                              │
    │                              ▼
    │                    Render index.html
    │                              │
    │◀─────────────────────────────┘
    │
    ├─ GET /api/random-verse ──────┐
    │                              ▼
    │                      Flask route
    │                              │
    │                              ▼
    │                    psycopg2 query
    │                              │
    │                              ▼
    │                       PostgreSQL
    │                              │
    │                              ▼
    │                    Fetch 1 random
    │                              │
    │                              ▼
    │                      jsonify() response
    │◀─────────────────────────────┘
    │
    ├─ GET /api/surah/1 ───────────┐
    │                              ▼
    │                      Flask route
    │                              │
    │                              ▼
    │                    psycopg2 query
    │                   WHERE surah_no = 1
    │                              │
    │                              ▼
    │                       PostgreSQL
    │                              │
    │                              ▼
    │                   Fetch all verses
    │                              │
    │                              ▼
    │                      jsonify() response
    │◀─────────────────────────────┘
    │
    └─ Play Audio
         │
         ▼
       HTML5 <audio>
       src=/static/audio/1/1.mp3
```

---

## Key Design Decisions

### 1. Database-Driven Content

**Decision:** Store all Quran text in PostgreSQL rather than JSON files alone.

**Rationale:**
- Enables fast random-verse queries
- Supports filtering by Surah
- Audio URLs updated atomically with verses
- Better performance for large datasets

### 2. Audio Synchronization Pattern

**Decision:** Download audio files to `static/` during setup; update database URLs after download.

**Process:**
```
sync_audio.py:
  For each (surah, ayah):
    1. Download from EveryAyah API
    2. Save to static/audio/{surah}/{ayah}.mp3
    3. Update DB with local path: /static/audio/{surah}/{ayah}.mp3
```

**Rationale:**
- Local hosting = fast playback, no dependency on EveryAyah availability
- Consistent URL structure for frontend
- Can fallback to remote URL if local file missing

### 3. Flask Routing for Dynamic Pages

**Decision:** Use Flask's `get_page()` route with file existence check.

```python
@app.route('/pages/<page_name>')
def get_page(page_name):
    template_path = f'pages/{page_name}.html'
    if os.path.exists(os.path.join(app.template_folder, template_path)):
        return render_template(template_path)
    else:
        return f"Page {page_name} not found on server", 404
```

**Rationale:**
- Avoids hardcoding every page route
- Add new pages without modifying Flask code
- 404 handling for missing pages

### 4. JSON Cursor Factory

**Decision:** Use `psycopg2.extras.RealDictCursor` for JSON-serializable results.

**Benefit:**
- Rows returned as dictionaries (not tuples)
- Direct `jsonify()` compatibility
- Cleaner API responses

---

## Security Considerations

### Database Access

**Current:** Credentials hardcoded in Python files.

**Recommended:** Use environment variables.

```python
import os

DB_CONFIG = {
    'dbname': os.getenv('DB_NAME', 'quran_db'),
    'user': os.getenv('DB_USER', 'azam'),
    'password': os.getenv('DB_PASSWORD', 'passkey'),
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': os.getenv('DB_PORT', '5432')
}
```

### Input Validation

**SQL Injection Prevention:**
- All queries use parameterized statements (`%s` placeholders)
- User input never concatenated into SQL
- Safe for production use

**Example (Safe):**
```python
cur.execute(
    "SELECT * FROM verses WHERE surah_no = %s",
    (surah_no,)  # Parameterized
)
```

### Audio File Security

**Risk:** Malicious files uploaded or served from `static/audio/`.

**Mitigation:**
- Audio files sourced from trusted EveryAyah API only
- No user upload functionality
- Static files served by Flask (can upgrade to Nginx in production)

---

## Performance Characteristics

### Database Queries

| Query | Cost | Notes |
|-------|------|-------|
| `SELECT * FROM verses ORDER BY RANDOM() LIMIT 1` | O(n) | Full table scan; consider indexed approach for scale |
| `SELECT * FROM verses WHERE surah_no = 1` | O(log n) | With index on surah_no |
| `SELECT DISTINCT surah_no FROM verses` | O(n log n) | Used by sync scripts |

### Optimization Recommendations

1. **Add indexes:**
   ```sql
   CREATE INDEX idx_surah_no ON verses(surah_no);
   CREATE INDEX idx_random ON verses(id); -- For better random selection
   ```

2. **Random verse optimization:**
   ```python
   -- Current (slow)
   SELECT * FROM verses ORDER BY RANDOM() LIMIT 1;

   -- Better (with statistics)
   SELECT * FROM verses
   WHERE id >= FLOOR(RANDOM() * (SELECT MAX(id) FROM verses))
   LIMIT 1;
   ```

3. **Audio sync parallelization:**
   - Current: Sequential downloads (slow for 6,236 files)
   - Consider: `concurrent.futures.ThreadPoolExecutor` for parallel downloads

### Load Characteristics

**Typical Usage:**
- Random verse: 1-2 requests/minute (lightweight)
- Surah load: 5-10 verses/Surah = ~114 queries at startup
- Audio playback: Streamed from `static/` (CDN-friendly in production)

---

## Deployment Architecture

### Local Development
```
Machine:
  ├─ Python venv
  ├─ Flask (localhost:5000)
  ├─ PostgreSQL (localhost:5432)
  └─ Static files (flask serve)
```

### Production (Recommended)

```
┌─────────────────┐
│   Client        │
│  (Browser)      │
└────────┬────────┘
         │ HTTPS
         ▼
┌──────────────────────┐
│  Reverse Proxy       │
│  (Nginx/Apache)      │
│  - TLS/SSL           │
│  - Gzip              │
│  - Static caching    │
└─────────┬────────────┘
          │
    ┌─────┴──────┐
    │            │
    ▼            ▼
┌────────┐  ┌─────────────┐
│ Gunicorn│  │ PostgreSQL  │
│ (WSGI)  │  │ (Postgres)  │
│ Workers │  │ Database    │
└────────┘  └─────────────┘
    │
    ├─→ static/ (CDN or S3)
    └─→ templates/ (in-app)
```

### Docker Deployment (Example)

```dockerfile
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 5000
CMD ["gunicorn", "-w 4", "-b 0.0.0.0:5000", "app:app"]
```

---

## Future Enhancements

1. **Caching Layer**
   - Redis for frequently accessed Surahs
   - Browser caching headers for static assets

2. **Search Functionality**
   - Full-text search on Arabic/English text
   - PostgreSQL full-text search (FTS)

3. **User Features**
   - Bookmarks/favorites (user table)
   - Reading history (sessions)
   - Notes/commentary (user_notes table)

4. **API Expansion**
   - Pagination for Surahs
   - Advanced search filters
   - Verse-of-the-day endpoint

5. **Internationalization (i18n)**
   - Multiple language UI
   - Support for other Quran translations
   - Multilingual audio recitations

---

## Maintenance & Operations

### Database Backups

```bash
# Backup
pg_dump quran_db > quran_backup.sql

# Restore
psql quran_db < quran_backup.sql
```

### Audio Re-sync

If audio files corrupted:
```bash
# Delete old audio
rm -rf static/audio/

# Re-download
python sync_audio.py
```

### Monitoring

**Recommended metrics:**
- Database connection count
- Query response time
- Audio file availability
- Disk usage (static/audio)

---

## Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| "No module named psycopg2" | Missing dependency | `pip install psycopg2-binary` |
| PostgreSQL connection refused | DB not running | `pg_ctl start` or ensure service running |
| Audio 404 errors | Files not synced | Run `python sync_audio.py` |
| Slow random-verse | No indexes | Add `CREATE INDEX idx_random ON verses(id)` |
| CORS errors | API calls from different domain | Add `Flask-CORS` and configure allowed origins |
