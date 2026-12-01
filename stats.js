const StatsApp = (() => {
  let calDate = new Date();
  let noteFilter = 'all';
  let noteQuery = '';

  function init() {
    document.getElementById('calPrev').addEventListener('click', () => {
      calDate.setMonth(calDate.getMonth() - 1);
      renderStats();
    });
    document.getElementById('calNext').addEventListener('click', () => {
      calDate.setMonth(calDate.getMonth() + 1);
      renderStats();
    });

    document.getElementById('noteSearch').addEventListener('input', (e) => {
      noteQuery = e.target.value.toLowerCase();
      renderNotebook();
    });

    document.getElementById('noteFilters').addEventListener('click', (e) => {
      if (!e.target.classList.contains('chip')) return;
      document.querySelectorAll('#noteFilters .chip').forEach((c) => c.classList.remove('active'));
      e.target.classList.add('active');
      noteFilter = e.target.dataset.color;
      renderNotebook();
    });
  }

  async function renderStats() {
    const sessions = await DB.getAll('sessions');
    const books = ShelfApp.getBooks();

    const totalMins = sessions.reduce((sum, s) => sum + (s.minutes || 0), 0);
    const finishedCount = books.filter((b) => b.status === 'finished').length;
    const uniqueDays = new Set(sessions.map((s) => s.date));

    // Calculate streak
    let streak = 0;
    const cursor = new Date();
    while (true) {
      const iso = cursor.toISOString().slice(0, 10);
      if (uniqueDays.has(iso)) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      } else if (streak === 0) {
        cursor.setDate(cursor.getDate() - 1);
        if (!uniqueDays.has(cursor.toISOString().slice(0, 10))) break;
      } else {
        break;
      }
    }

    document.getElementById('statsCards').innerHTML = `
      <div class="stat-box"><div class="stat-num">${streak}</div><div class="stat-lbl">Day Streak</div></div>
      <div class="stat-box"><div class="stat-num">${finishedCount}</div><div class="stat-lbl">Finished</div></div>
      <div class="stat-box"><div class="stat-num">${totalMins}</div><div class="stat-lbl">Mins Read</div></div>
    `;

    // Calendar grid
    const year = calDate.getFullYear();
    const month = calDate.getMonth();
    document.getElementById('calMonthLabel').textContent = calDate.toLocaleString('default', { month: 'long', year: 'numeric' });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const grid = document.getElementById('calGrid');
    let html = '';

    for (let i = 0; i < firstDay; i++) html += `<div></div>`;
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const logged = uniqueDays.has(iso);
      html += `<div class="cal-day ${logged ? 'logged' : ''}">${d}</div>`;
    }
    grid.innerHTML = html;
  }

  async function renderNotebook() {
    const list = document.getElementById('notebookList');
    const all = await DB.getAll('highlights');
    const filtered = all.filter((h) => {
      const matchC = noteFilter === 'all' || h.color === noteFilter;
      const matchQ = !noteQuery || h.quote.toLowerCase().includes(noteQuery) || (h.note || '').toLowerCase().includes(noteQuery) || h.bookTitle.toLowerCase().includes(noteQuery);
      return matchC && matchQ;
    }).reverse();

    if (!filtered.length) {
      list.innerHTML = `<div style="text-align:center;color:var(--muted);padding:32px 12px;font-size:13px;">No highlights yet. Open any book and tap <b>Highlight</b> while reading!</div>`;
      return;
    }

    list.innerHTML = filtered.map((h) => `
      <div class="note-card c-${h.color || 'gold'}">
        <div class="note-quote">"${ShelfApp.escapeHtml(h.quote)}"</div>
        ${h.note ? `<div class="note-reflection">${ShelfApp.escapeHtml(h.note)}</div>` : ''}
        <div class="note-actions">
          <span>${ShelfApp.escapeHtml(h.bookTitle)}</span>
          <div class="row-btns">
            <button class="pill-btn" data-qcard="${h.id}">Card</button>
            <button class="pill-btn" data-openb="${h.bookId}">Open</button>
            <button class="pill-btn" data-delh="${h.id}">✕</button>
          </div>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('[data-qcard]').forEach((b) => {
      b.addEventListener('click', () => {
        const h = filtered.find((x) => x.id === b.dataset.qcard);
        if (h) openQuoteStudio(h.quote, h.bookTitle, h.author);
      });
    });

    list.querySelectorAll('[data-openb]').forEach((b) => {
      b.addEventListener('click', () => ReaderApp.openBook(b.dataset.openb));
    });

    list.querySelectorAll('[data-delh]').forEach((b) => {
      b.addEventListener('click', async () => {
        await ReaderApp.deleteHighlight(b.dataset.delh);
        renderNotebook();
        showToast('Highlight deleted');
      });
    });
  }

  function openQuoteStudio(quote, bookTitle, author) {
    let preset = 'midnight';
    let ratio = 'square';

    const presets = {
      midnight: { bg: '#101c30', fg: '#f5efe6', accent: '#d4a373' },
      paper: { bg: '#f5efe6', fg: '#231d18', accent: '#8c5828' },
      academia: { bg: '#1b1714', fg: '#e8dfd3', accent: '#c89d54' },
      noir: { bg: '#0a0a0a', fg: '#ffffff', accent: '#a3a3a3' }
    };

    ShelfApp.openModal(`
      <div class="modal-title"><span>Quote Card Studio</span><button onclick="ShelfApp.closeModal()">✕</button></div>
      <canvas id="quoteCanvas" width="720" height="720" style="width:100%;border-radius:12px;margin-bottom:12px;display:block;"></canvas>
      <div class="field"><label>Card Theme</label>
        <div class="row-btns" id="qcThemes">
          <button class="pill-btn active" data-p="midnight">Midnight Neko</button>
          <button class="pill-btn" data-p="paper">Warm Paper</button>
          <button class="pill-btn" data-p="academia">Dark Academia</button>
          <button class="pill-btn" data-p="noir">AMOLED Noir</button>
        </div>
      </div>
      <div class="field"><label>Aspect Ratio</label>
        <div class="row-btns" id="qcRatios">
          <button class="pill-btn active" data-r="square">1:1 Square</button>
          <button class="pill-btn" data-r="story">9:16 Story</button>
        </div>
      </div>
      <button class="accent-btn" style="width:100%;" id="btnDownloadQuote">Download PNG Card</button>
    `);

    const draw = () => {
      const canvas = document.getElementById('quoteCanvas');
      const p = presets[preset];
      canvas.width = 1080;
      canvas.height = ratio === 'story' ? 1920 : 1080;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Decorative border
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(64, 64, canvas.width - 128, canvas.height - 128);

      // Quote text wrapping
      ctx.fillStyle = p.fg;
      ctx.font = 'italic 48px Georgia, serif';
      const maxWidth = canvas.width - 200;
      const words = `"${quote}"`.split(' ');
      const lines = [];
      let line = '';
      for (const w of words) {
        const test = line + w + ' ';
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line.trim());
          line = w + ' ';
        } else {
          line = test;
        }
      }
      lines.push(line.trim());

      const lineH = 68;
      const startY = (canvas.height - lines.length * lineH) / 2;
      lines.forEach((ln, i) => ctx.fillText(ln, 100, startY + i * lineH));

      // Footer
      ctx.fillStyle = p.accent;
      ctx.font = 'bold 32px sans-serif';
      ctx.fillText(`— ${bookTitle}${author ? ` (${author})` : ''}`, 100, canvas.height - 150);
      ctx.font = '24px sans-serif';
      ctx.fillText('NekoRead', 100, canvas.height - 105);
    };

    draw();

    document.querySelectorAll('#qcThemes .pill-btn').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('#qcThemes .pill-btn').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        preset = b.dataset.p;
        draw();
      });
    });

    document.querySelectorAll('#qcRatios .pill-btn').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('#qcRatios .pill-btn').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        ratio = b.dataset.r;
        draw();
      });
    });

    document.getElementById('btnDownloadQuote').addEventListener('click', () => {
      const link = document.createElement('a');
      link.download = `nekoread-quote-${Date.now()}.png`;
      link.href = document.getElementById('quoteCanvas').toDataURL('image/png');
      link.click();
      showToast('Quote Card saved!');
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  return { renderStats, renderNotebook, openQuoteStudio };
})();
