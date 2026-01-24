/**
 * SURAH_VIEWER.JS - Full Implementation
 * Features: Auto-advance, Bismillah Header (Text-only), and Dynamic Highlighting
 */

window.ayahData = [];

window.initSurahViewer = function() {
    var id = localStorage.getItem('currentSurahId');
    var name = localStorage.getItem('currentSurahName');
    var container = document.getElementById('quran-container');
    var fullPlayer = document.getElementById('full-surah-player');

    if (!id || !container) return;

    document.getElementById('view-surah-name').innerText = name;

    fetch(`/api/surah/${id}`)
        .then(res => res.json())
        .then(data => {
            container.innerHTML = "";
            window.ayahData = data;

            // --- 1. THE BISMILLAH HEADER (Text Only) ---
            // Shown for all surahs except Fatiha (1) and Tawbah (9)
            if (id != 1 && id != 9) {
                var bismillahHeader = document.createElement('div');
                bismillahHeader.id = "verse-header"; 
                bismillahHeader.style.cssText = "text-align: center; padding: 50px 10px; margin-bottom: 20px; width: 100%; border-bottom: 1px solid #eee;";
                
                bismillahHeader.innerHTML = `
                    <p style="font-family: 'Amiri', serif; font-size: 3.8rem; color: #004445; margin: 0; direction: rtl; line-height: 1.2;">
                        بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </p>
                    <p style="color: #636e72; font-style: italic; font-size: 1.1rem; margin-top: 15px;">
                        In the name of Allah, the Entirely Merciful, the Especially Merciful
                    </p>
                `;
                container.appendChild(bismillahHeader);
            }

            // --- 2. GENERATE AYAH CARDS ---
            window.ayahData.forEach((ayah, index) => {
                const audioUrl = `/static/audio/${id}/${ayah.ayah_number}.mp3`;
                var verseDiv = document.createElement('div');
                
                let cleanArabic = ayah.text_arabic;

                // Strip Bismillah from the first verse text so it doesn't repeat if already in header
                if (index === 0 && id != 1 && id != 9) {
                    // This regex accounts for standard Arabic and the specific Unicode variants in your JSON
                    const bismillahRegex = /^بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s?|^بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\s?|^\ufeffب\u0650\u0633\u0652\u0645\u0650\s\u0671\u0644\u0644\u0651\u064e\u0647\u0650\s\u0671\u0644\u0631\u0651\u064e\u062d\u0652\u0645\u064e\u0670\u0646\u0650\s\u0671\u0644\u0631\u0651\u064e\u062d\u0650\u064a\u0645\u0650\s?/;
                    cleanArabic = cleanArabic.replace(bismillahRegex, "").trim();
                    if (cleanArabic === "") return; // Avoid empty cards
                }

                verseDiv.className = "display-card";
                verseDiv.id = `verse-${index}`;
                verseDiv.style.cssText = "background: white; padding: 30px; border-radius: 15px; box-shadow: 0 4px 15px rgba(0,0,0,0.03); margin-bottom: 20px; width: 100%; display: flex; flex-direction: column; align-items: center; border: 2px solid transparent; transition: 0.3s;";

                verseDiv.innerHTML = `
                    <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                        <span style="background: #27ae60; color: white; width: 35px; height: 35px; display: flex; align-items: center; justify-content: center; border-radius: 50%; font-weight: bold;">
                            ${ayah.ayah_number}
                        </span>
                        
                        <div style="display: flex; gap: 8px;">
                            <button onclick="window.playSingleAyahOnly('${audioUrl}', ${index})"
                                    style="background: #f0fdf4; border: 1px solid #27ae60; color: #27ae60; padding: 6px 14px; border-radius: 20px; cursor: pointer; font-size: 0.8rem; font-weight: 600;">
                                Listen
                            </button>
                            <button onclick="window.startFullRecitalFrom(${index})"
                                    style="background: #27ae60; border: none; color: white; padding: 6px 14px; border-radius: 20px; cursor: pointer; font-size: 0.8rem; font-weight: 600;">
                                Play From Here
                            </button>
                        </div>
                    </div>

                    <p class="arabic-text" style="direction: rtl; font-size: 2.4rem; text-align: center; width: 100%; font-family: 'Amiri', serif; line-height: 2.2; color: #2d3436; margin: 0;">
                        ${cleanArabic}
                    </p>
                    <p style="text-align: center; color: #636e72; margin-top: 20px; font-style: italic; border-top: 1px solid #f9f9f9; padding-top: 15px; width: 100%;">
                        ${ayah.text_english}
                    </p>
                `;
                container.appendChild(verseDiv);
            });

            // --- 3. AUTO-ADVANCE LOGIC ---
            if (fullPlayer) {
                fullPlayer.onended = function() {
                    var currentIndex = parseInt(fullPlayer.dataset.currentIdx);
                    var nextIndex = currentIndex + 1;

                    // If there is a next verse in the data, play it automatically
                    if (nextIndex < window.ayahData.length) {
                        window.startFullRecitalFrom(nextIndex);
                    }
                };
            }
        });
};

window.playSingleAyahOnly = function(audioUrl, index) {
    const fullPlayer = document.getElementById('full-surah-player');
    if (fullPlayer) fullPlayer.pause(); 
    
    const audio = new Audio(audioUrl);
    window.highlightAndScroll(index);
    audio.play();
};

window.startFullRecitalFrom = function(index) {
    const fullPlayer = document.getElementById('full-surah-player');
    const id = localStorage.getItem('currentSurahId');

    if (!fullPlayer || !window.ayahData[index]) return;

    // Update player source and current index tracking
    fullPlayer.src = `/static/audio/${id}/${window.ayahData[index].ayah_number}.mp3`;
    fullPlayer.dataset.currentIdx = index;

    window.highlightAndScroll(index);
    fullPlayer.play().catch(e => console.error("Playback failed:", e));
};

window.highlightAndScroll = function(index) {
    // Reset all cards
    document.querySelectorAll('.display-card').forEach(el => {
        el.style.background = "white";
        el.style.borderColor = "transparent";
    });
    
    // Highlight active card
    const active = document.getElementById(`verse-${index}`);
    if (active) {
        active.style.background = "#f0fdf4";
        active.style.borderColor = "#27ae60";
        active.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
};
