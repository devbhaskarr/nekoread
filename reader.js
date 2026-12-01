const ReaderApp = (() => {
  let currentBook = null;
  let highlights = [];
  let settings = {
    theme: 'rt-paper',
    fontSize: 18,
    lineHeight: 1.7,
    margin: 20,
    fontFamily: 'Georgia, serif',
    bionic: false,
    ruler: false,
    mangaRtl: true
  };
  let sessionStart = null;
  let autoScrollTimer = null;
  let ttsActive = false;
  let audioCtx = null;
  let soundNodes = {};

  async function init() {
    highlights = await DB.getAll('highlights');
    await loadSavedFonts();
    bindReaderUI();
  }

  async function loadSavedFonts() {
    const fonts = await DB.getAll('fonts');
    for (const f of fonts) {
      try {
        const face = new FontFace(f.name, `url(${f.dataUrl})`);
        await face.load();
        document.fonts.add(face);
      } catch (e) {}
    }
  }

  function bindReaderUI() {
    document.getElementById('btnCloseReader').addEventListener('click', closeReader);

    // Center tap toggles bars
    document.getElementById('readerContent').addEventListener('click', (e) => {
      if (e.target.closest('mark')) return;
      const sel = window.getSelection()?.toString().trim();
      if (sel) return;
      document.getElementById('readerOverlay').classList.toggle('bars-hidden');
      document.getElementById('readerDrawer').classList.remove('open');
    });

    // Left-edge brightness drag
    const zone = document.getElementById('brightnessGestureZone');
    const dimmer = document.getElementById('brightnessDimmer');
    const bToast = document.getElementById('brightnessToast');
    let brightness = 1;

    zone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const y = e.touches[0].clientY;
      const pct = Math.max(0.15, Math.min(1, 1 - y / window.innerHeight));
      brightness = pct;
      dimmer.style.opacity = (1 - brightness) * 0.85;
      bToast.textContent = `Brightness ${Math.round(brightness * 100)}%`;
      bToast.style.display = 'block';
    }, { passive: false });

    zone.addEventListener('touchend', () => {
      setTimeout(() => { bToast.style.display = 'none'; }, 700);
    });

    // Scrubber
    const content = document.getElementById('readerContent');
    const scrubber = document.getElementById('readerScrubber');
    content.addEventListener('scroll', () => {
      const max = content.scrollHeight - content.clientHeight;
      const pct = max > 0 ? Math.round((content.scrollTop / max) * 100) : 100;
      scrubber.value = pct;
      document.getElementById('readerProgressLabel').textContent = `${pct}%`;
      if (currentBook) {
        currentBook.progress = pct;
        if (pct >= 98 && currentBook.status !== 'finished') currentBook.status = 'finished';
      }
    });

    scrubber.addEventListener('input', () => {
      const max = content.scrollHeight - content.clientHeight;
      content.scrollTop = (scrubber.value / 100) * max;
    });

    // Ruler toggle & drag
    document.getElementById('btnToggleRuler').addEventListener('click', () => {
      settings.ruler = !settings.ruler;
      document.getElementById('readingRuler').classList.toggle('open', settings.ruler);
    });

    const handle = document.getElementById('rulerHandle');
    const rulerTop = document.querySelector('.ruler-top');
    const moveRuler = (clientY) => {
      const pct = Math.max(5, Math.min(82, (clientY / window.innerHeight) * 100));
      rulerTop.style.height = `${pct}%`;
    };
    handle.addEventListener('touchmove', (e) => { e.preventDefault(); moveRuler(e.touches[0].clientY); }, { passive: false });
    handle.addEventListener('mousemove', (e) => { if (e.buttons === 1) moveRuler(e.clientY); });

    // Settings, Soundscapes, Highlight, AutoScroll, TTS
    document.getElementById('btnReaderSettings').addEventListener('click', openDisplayDrawer);
    document.getElementById('btnSoundscapes').addEventListener('click', openSoundDrawer);
    document.getElementById('btnReaderHighlight').addEventListener('click', triggerHighlightModal);
    document.getElementById('btnAutoScroll').addEventListener('click', toggleAutoScroll);
    document.getElementById('btnTTS').addEventListener('click', toggleTTS);

    document.getElementById('fontFileInput').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const name = file.name.replace(/\.[^/.]+$/, '');
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const fontRec = { id: 'font-' + Date.now(), name, dataUrl: ev.target.result };
        await DB.put('fonts', fontRec);
        await loadSavedFonts();
        settings.fontFamily = `'${name}', serif`;
        applyDisplaySettings();
        showToast(`Loaded font "${name}"`);
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });
  }

  async function openBook(bookId) {
    const all = ShelfApp.getBooks();
    currentBook = all.find((b) => b.id === bookId);
    if (!currentBook) return;

    if (currentBook.status === 'tbr') currentBook.status = 'reading';
    sessionStart = Date.now();

    document.getElementById('readerBookTitle').textContent = currentBook.title;
    document.getElementById('readerOverlay').classList.add('open');
    document.getElementById('readerOverlay').classList.remove('bars-hidden');

    renderBookBody();
    applyDisplaySettings();

    const content = document.getElementById('readerContent');
    setTimeout(() => {
      const max = content.scrollHeight - content.clientHeight;
      content.scrollTop = ((currentBook.progress || 0) / 100) * max;
    }, 50);
  }

  function renderBookBody() {
    const content = document.getElementById('readerContent');
    if (currentBook.comicPages && currentBook.comicPages.length) {
      content.innerHTML = currentBook.comicPages.map((src, i) =>
        `<img src="${src}" alt="Page ${i + 1}" style="width:100%;display:block;margin-bottom:8px;border-radius:4px;" />`
      ).join('');
      return;
    }

    const raw = currentBook.textContent || 'Empty book.';
    const paras = raw.split(/\n+/).filter((p) => p.trim());
    const bookHls = highlights.filter((h) => h.bookId === currentBook.id);

    content.innerHTML = paras.map((p, idx) => {
      let html = ShelfApp.escapeHtml(p);
      if (settings.bionic) {
        html = html.replace(/\b([A-Za-z]{2,})\b/g, (word) => {
          const split = Math.ceil(word.length * 0.42);
          return `<b>${word.slice(0, split)}</b>${word.slice(split)}`;
        });
      }
      const matched = bookHls.find((h) => p.includes(h.quote));
      if (matched) {
        html = `<mark class="hl-${matched.color}">${html}</mark>`;
      }
      return `<p data-pidx="${idx}">${html}</p>`;
    }).join('');
  }

  function applyDisplaySettings() {
    const overlay = document.getElementById('readerOverlay');
    overlay.classList.remove('rt-paper', 'rt-sepia', 'rt-slate', 'rt-amoled');
    if (settings.theme !== 'rt-paper') overlay.classList.add(settings.theme);

    const content = document.getElementById('readerContent');
    content.style.fontSize = `${settings.fontSize}px`;
    content.style.lineHeight = settings.lineHeight;
    content.style.paddingLeft = `${settings.margin}px`;
    content.style.paddingRight = `${settings.margin}px`;
    content.style.fontFamily = settings.fontFamily;
  }

  function openDisplayDrawer() {
    const drawer = document.getElementById('readerDrawer');
    drawer.classList.toggle('open');
    drawer.innerHTML = `
      <div class="field"><label>Reader Theme</label>
        <div class="row-btns">
          <button class="pill-btn ${settings.theme === 'rt-paper' ? 'active' : ''}" data-rt="rt-paper">Paper</button>
          <button class="pill-btn ${settings.theme === 'rt-sepia' ? 'active' : ''}" data-rt="rt-sepia">Sepia</button>
          <button class="pill-btn ${settings.theme === 'rt-slate' ? 'active' : ''}" data-rt="rt-slate">Slate</button>
          <button class="pill-btn ${settings.theme === 'rt-amoled' ? 'active' : ''}" data-rt="rt-amoled">AMOLED</button>
        </div>
      </div>
      <div class="field"><label>Font Size (${settings.fontSize}px)</label>
        <input type="range" id="rngFont" min="14" max="28" value="${settings.fontSize}" style="width:100%;" />
      </div>
      <div class="field"><label>Line Spacing (${settings.lineHeight})</label>
        <input type="range" id="rngLine" min="1.3" max="2.2" step="0.1" value="${settings.lineHeight}" style="width:100%;" />
      </div>
      <div class="row-btns">
        <button class="pill-btn ${settings.bionic ? 'active' : ''}" id="btnBionic">Bionic Reading</button>
        <button class="pill-btn" id="btnImportFont">+ Import .TTF/.OTF</button>
      </div>
    `;

    drawer.querySelectorAll('[data-rt]').forEach((b) => {
      b.addEventListener('click', () => {
        settings.theme = b.dataset.rt;
        applyDisplaySettings();
        openDisplayDrawer();
      });
    });

    document.getElementById('rngFont').addEventListener('input', (e) => {
      settings.fontSize = Number(e.target.value);
      applyDisplaySettings();
    });

    document.getElementById('rngLine').addEventListener('input', (e) => {
      settings.lineHeight = Number(e.target.value);
      applyDisplaySettings();
    });

    document.getElementById('btnBionic').addEventListener('click', () => {
      settings.bionic = !settings.bionic;
      renderBookBody();
      openDisplayDrawer();
    });

    document.getElementById('btnImportFont').addEventListener('click', () => {
      document.getElementById('fontFileInput').click();
    });
  }

  function triggerHighlightModal() {
    let quote = window.getSelection()?.toString().trim();
    if (!quote) {
      // Mobile fallback: grab visible paragraph
      const content = document.getElementById('readerContent');
      const paras = Array.from(content.querySelectorAll('p'));
      const vis = paras.find((p) => p.offsetTop >= content.scrollTop) || paras[0];
      quote = vis ? vis.innerText.trim() : '';
    }
    if (!quote) return showToast('Select text or scroll to a paragraph first');

    let pickedColor = 'gold';
    ShelfApp.openModal(`
      <div class="modal-title"><span>Save Highlight</span><button onclick="ShelfApp.closeModal()">✕</button></div>
      <div style="font-size:13px;background:var(--surface-2);padding:10px;border-radius:10px;margin-bottom:12px;max-height:110px;overflow-y:auto;">"${ShelfApp.escapeHtml(quote)}"</div>
      <div class="field"><label>Highlight Color</label>
        <div class="row-btns" id="hlColorPick">
          <button class="pill-btn active" data-c="gold">Gold</button>
          <button class="pill-btn" data-c="sage">Sage</button>
          <button class="pill-btn" data-c="rose">Rose</button>
          <button class="pill-btn" data-c="sky">Sky</button>
        </div>
      </div>
      <div class="field"><label>Margin Note (Optional)</label><textarea id="hlNoteInput" rows="2" placeholder="Write a thought..."></textarea></div>
      <div class="row-btns">
        <button class="accent-btn" style="flex:1;" id="btnSaveHl">Save Highlight</button>
        <button class="ghost-btn" style="flex:1;" id="btnHlQuoteCard">Quote Card</button>
      </div>
    `);

    document.querySelectorAll('#hlColorPick .pill-btn').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('#hlColorPick .pill-btn').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        pickedColor = b.dataset.c;
      });
    });

    document.getElementById('btnSaveHl').addEventListener('click', async () => {
      const rec = {
        id: 'hl-' + Date.now(),
        bookId: currentBook.id,
        bookTitle: currentBook.title,
        author: currentBook.author || '',
        quote,
        color: pickedColor,
        note: document.getElementById('hlNoteInput').value.trim(),
        createdAt: Date.now()
      };
      await DB.put('highlights', rec);
      highlights.push(rec);
      ShelfApp.closeModal();
      renderBookBody();
      showToast('Saved to Notebook');
    });

    document.getElementById('btnHlQuoteCard').addEventListener('click', () => {
      ShelfApp.closeModal();
      if (window.StatsApp) StatsApp.openQuoteStudio(quote, currentBook.title, currentBook.author);
    });
  }

  function toggleAutoScroll() {
    const btn = document.getElementById('btnAutoScroll');
    if (autoScrollTimer) {
      clearInterval(autoScrollTimer);
      autoScrollTimer = null;
      btn.classList.remove('active');
      return;
    }
    btn.classList.add('active');
    const content = document.getElementById('readerContent');
    autoScrollTimer = setInterval(() => {
      content.scrollTop += 1;
    }, 30);
  }

  function toggleTTS() {
    const btn = document.getElementById('btnTTS');
    if (!('speechSynthesis' in window)) return showToast('TTS not supported on this browser');
    if (ttsActive) {
      speechSynthesis.cancel();
      ttsActive = false;
      btn.classList.remove('active');
      return;
    }
    const utter = new SpeechSynthesisUtterance(currentBook.textContent || '');
    utter.onend = () => { ttsActive = false; btn.classList.remove('active'); };
    speechSynthesis.speak(utter);
    ttsActive = true;
    btn.classList.add('active');
  }

  function openSoundDrawer() {
    const drawer = document.getElementById('readerDrawer');
    drawer.classList.toggle('open');
    const tracks = [
      { id: 'rain', label: 'Rain on Window' },
      { id: 'fire', label: 'Cozy Fireplace' },
      { id: 'brown', label: 'Soft Brown Noise' }
    ];
    drawer.innerHTML = `
      <div class="modal-title"><span>Ambient Soundscapes</span><button id="stopAllSounds" class="pill-btn">Stop All</button></div>
      ${tracks.map((t) => `
        <div class="field" style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <span style="font-size:13px;">${t.label}</span>
          <input type="range" min="0" max="1" step="0.05" value="${soundNodes[t.id]?.vol || 0}" data-sound="${t.id}" style="width:55%;" />
        </div>
      `).join('')}
    `;

    drawer.querySelectorAll('[data-sound]').forEach((sl) => {
      sl.addEventListener('input', (e) => setSoundVolume(sl.dataset.sound, Number(e.target.value)));
    });

    document.getElementById('stopAllSounds').addEventListener('click', () => {
      Object.keys(soundNodes).forEach((k) => setSoundVolume(k, 0));
      openSoundDrawer();
    });
  }

  function setSoundVolume(type, vol) {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    if (vol <= 0) {
      if (soundNodes[type]) {
        try { soundNodes[type].src.stop(); } catch (e) {}
        delete soundNodes[type];
      }
      return;
    }

    if (!soundNodes[type]) {
      const bufSize = audioCtx.sampleRate * 2;
      const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        if (type === 'brown') {
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 3.2;
        } else if (type === 'fire') {
          data[i] = Math.random() > 0.997 ? (Math.random() * 2 - 1) * 0.9 : white * 0.15;
        } else {
          data[i] = white * 0.35;
        }
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = type === 'rain' ? 1100 : type === 'fire' ? 650 : 320;

      const gain = audioCtx.createGain();
      gain.gain.value = vol * 0.4;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      src.start();
      soundNodes[type] = { src, gain, vol };
    } else {
      soundNodes[type].gain.gain.value = vol * 0.4;
      soundNodes[type].vol = vol;
    }
  }

  async function closeReader() {
    if (autoScrollTimer) { clearInterval(autoScrollTimer); autoScrollTimer = null; }
    if (ttsActive) { speechSynthesis.cancel(); ttsActive = false; }
    document.getElementById('btnAutoScroll').classList.remove('active');
    document.getElementById('btnTTS').classList.remove('active');

    if (currentBook && sessionStart) {
      const mins = Math.max(1, Math.round((Date.now() - sessionStart) / 60000));
      const today = new Date().toISOString().slice(0, 10);
      await DB.put('sessions', {
        id: 'sess-' + Date.now(),
        date: today,
        minutes: mins,
        bookId: currentBook.id
      });
      await ShelfApp.updateBook(currentBook);
    }

    document.getElementById('readerOverlay').classList.remove('open');
    currentBook = null;
  }

  function getHighlights() { return highlights; }
  async function deleteHighlight(id) {
    await DB.remove('highlights', id);
    highlights = highlights.filter((h) => h.id !== id);
  }

  document.addEventListener('DOMContentLoaded', init);

  return { openBook, getHighlights, deleteHighlight };
})();
