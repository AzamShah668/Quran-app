window.ayahData = [];

window.initSurahViewer = function() {
    var id = localStorage.getItem('currentSurahId');
    var name = localStorage.getItem('currentSurahName');
    var container = document.getElementById('quran-container');
    var fullPlayer = document.getElementById('full-surah-player');

    if (!id || !container) return;

    document.getElementById('view-surah-name').innerText = name;

    // --- FETCH FROM YOUR DATABASE INSTEAD OF EXTERNAL API ---
    fetch(`/api/surah/${id}`) 
        .then(res => res.json())
        .then(data => {
            container.innerHTML = "";
            // data is now the rows from your PostgreSQL 'verses' table
            window.ayahData = data; 

            window.ayahData.forEach((ayah, index) => {
                var verseDiv = document.createElement('div');
                verseDiv.className = "display-card";
                verseDiv.id = `verse-${index}`;
                verseDiv.style.cssText = "background: white; padding: 30px; border-radius: 15px; box-shadow: 0 4px 15px rgba(0,0,0,0.03); margin-bottom: 20px; width: 100%; box-sizing: border-box; display: flex; flex-direction: column; align-items: center;";

                verseDiv.innerHTML = `
                    <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                        <span style="background: var(--primary-green); color: white; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border-radius: 50%; font-size: 0.85rem; font-weight: bold;">${ayah.ayah_number}</span>

                        <button onclick="window.playSingleAyahOnly('${ayah.audio_url}', ${index})"
                                style="background: #f0fdf4; border: 1px solid var(--primary-green); color: var(--primary-green); padding: 6px 15px; border-radius: 20px; cursor: pointer; font-size: 0.8rem;">
                            Listen Once
                        </button>

                        <button onclick="window.startFullRecitalFrom(${index})"
                                style="background: var(--primary-green); color: white; border: none; padding: 6px 15px; border-radius: 20px; cursor: pointer; font-size: 0.8rem;">
                            Play Full Surah →
                        </button>
                    </div>
                    <p class="arabic-text" style="direction: rtl; font-size: 2.2rem; line-height: 2.2; text-align: center; width: 100%; font-family: 'Amiri', serif;">
                        ${ayah.text_arabic}
                    </p>
                    <p style="direction: ltr; font-size: 1.1rem; color: #636e72; text-align: center; width: 100%; font-style: italic; border-top: 1px solid #f1f2f6; padding-top: 20px;">
                        ${ayah.text_english}
                    </p>
                `;
                container.appendChild(verseDiv);
            });

            if (fullPlayer) {
                fullPlayer.onended = function() {
                    var nextIndex = parseInt(fullPlayer.dataset.currentIdx) + 1;
                    if (nextIndex < window.ayahData.length) {
                        window.startFullRecitalFrom(nextIndex);
                    }
                };
            }
        });
};

// --- REST OF THE FUNCTIONS REMAIN THE SAME ---
window.playSingleAyahOnly = function(audioUrl, index) {
    document.getElementById('full-surah-player').pause();
    var tempAudio = new Audio(audioUrl);
    window.highlightAndScroll(index);
    tempAudio.play();
};

window.startFullRecitalFrom = function(index) {
    var fullPlayer = document.getElementById('full-surah-player');
    if (!fullPlayer || !window.ayahData[index]) return;

    fullPlayer.dataset.currentIdx = index;
    fullPlayer.src = window.ayahData[index].audio_url; // uses column from DB

    window.highlightAndScroll(index);
    fullPlayer.play();
};

window.highlightAndScroll = function(index) {
    document.querySelectorAll('.display-card').forEach(c => c.classList.remove('active-verse'));
    var card = document.getElementById(`verse-${index}`);
    if (card) {
        card.classList.add('active-verse');
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
};
window.openSurah = function(id, name) {
    // Save current as "previous" before changing
    const previousId = localStorage.getItem('currentSurahId');

    if (previousId === id) {
        // If it's the same Surah, use replace so it doesn't
        // add an extra "back" step in the browser
        localStorage.setItem('currentSurahId', id);
        localStorage.setItem('currentSurahName', name);
        window.location.replace("/pages/surah_view");
    } else {
        localStorage.setItem('currentSurahId', id);
        localStorage.setItem('currentSurahName', name);
        window.location.href = "/pages/surah_view";
    }
};
