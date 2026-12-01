const ShelfApp = (() => {
  let rooms = [];
  let books = [];
  let decor = [];
  let activeRoomId = 'room-main';
  let editMode = false;
  let libFilter = 'all';
  let libQuery = '';

  const STARTER_DECOR = {
    monstera: {
      name: 'Monstera Plant',
      svg: `<svg viewBox="0 0 80 110" width="64" height="88"><ellipse cx="40" cy="95" rx="18" ry="12" fill="#b86b4b"/><path d="M24 85h32l-4 20H28z" fill="#9c5236"/><path d="M40 85C38 62 24 52 14 44c12-6 26 2 26 20" fill="#3a6b4c"/><path d="M40 85c2-26 18-38 28-46-12-6-26 4-28 24" fill="#4a825d"/><path d="M40 85V34c-10-12-22-8-24 2 8 6 18 12 24 22" fill="#2e573d"/><path d="M40 60c8-12 20-16 26-8-6 8-16 12-26 16" fill="#58966d"/></svg>`
    },
    globe: {
      name: 'Vintage Globe',
      svg: `<svg viewBox="0 0 80 110" width="62" height="86"><path d="M26 102h28l-6-10H32z" fill="#5c3a21"/><rect x="38" y="76" width="4" height="16" fill="#8c6239"/><path d="M40 16a30 30 0 0 1 0 60" fill="none" stroke="#c89d54" stroke-width="4"/><circle cx="40" cy="46" r="24" fill="#2b4c65"/><path d="M26 36c6-4 14-2 18 4s12 6 16 2c-2 10-10 18-20 18-10 0-16-10-14-24z" fill="#6b8e6e"/><circle cx="40" cy="46" r="24" fill="none" stroke="#d4a373" stroke-width="1.5"/></svg>`
    },
    gramophone: {
      name: 'Retro Gramophone',
      svg: `<svg viewBox="0 0 90 110" width="70" height="86"><rect x="16" y="78" width="54" height="22" rx="4" fill="#4a2c18"/><ellipse cx="43" cy="76" rx="22" ry="5" fill="#1c1c1c"/><path d="M58 76V52c0-10-10-16-22-22L22 14c16-6 36 4 42 22v40z" fill="#d4a373"/><ellipse cx="22" cy="24" rx="8" ry="15" transform="rotate(-28 22 24)" fill="#8c5828"/></svg>`
    },
    bookend: {
      name: 'Obsidian Bookend',
      svg: `<svg viewBox="0 0 60 110" width="46" height="84"><path d="M12 102h38v-8H20V28h-8z" fill="#232528"/><circle cx="34" cy="48" r="10" fill="#d4a373"/><path d="M24 94c0-14 8-24 18-24s12 10 12 24z" fill="#3a3d42"/></svg>`
    },
    candle: {
      name: 'Scented Candle',
      svg: `<svg viewBox="0 0 60 110" width="44" height="82"><rect x="16" y="54" width="28" height="48" rx="4" fill="#efe6d8"/><rect x="16" y="54" width="28" height="8" fill="#d8cbb8"/><path d="M30 34c5 8 6 14 0 18-6-4-5-10 0-18z" fill="#f4a261"/><path d="M30 40c2 4 3 7 0 9-3-2-2-5 0-9z" fill="#fff3b0"/></svg>`
    }
  };

  async function init() {
    await DB.seedIfEmpty();
    await reloadData();
    bindUI();
    renderAll();
  }

  async function reloadData() {
    rooms = await DB.getAll('rooms');
    books = await DB.getAll('books');
    decor = await DB.getAll('decor');
    if (!rooms.find((r) => r.id === activeRoomId) && rooms.length) {
      activeRoomId = rooms[0].id;
    }
  }

  function getActiveRoom() {
    return rooms.find((r) => r.id === activeRoomId) || rooms[0];
  }

  function bindUI() {
    // Bottom nav
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${view}`));
        if (view === 'library') renderLibrary();
        if (view === 'notebook' && window.StatsApp) StatsApp.renderNotebook();
        if (view === 'stats' && window.StatsApp) StatsApp.renderStats();
      });
    });

    // Edit Mode
    document.getElementById('btnEditMode').addEventListener('click', (e) => {
      editMode = !editMode;
      document.body.classList.toggle('editing', editMode);
      e.target.classList.toggle('active', editMode);
      e.target.textContent = editMode ? 'Done' : 'Edit';
    });

    // Room Studio
    document.getElementById('btnRoomStudio').addEventListener('click', openRoomStudio);

    // Shelf footer buttons
    document.getElementById('btnAddShelf').addEventListener('click', async () => {
      const room = getActiveRoom();
      room.shelfCount = (room.shelfCount || 3) + 1;
      await DB.put('rooms', room);
      renderShelves();
      showToast('Added new shelf row');
    });

    document.getElementById('btnAddDecor').addEventListener('click', openDecorModal);
    document.getElementById('btnQuickImport').addEventListener('click', openImportModal);

    // File Inputs
    document.getElementById('bookFileInput').addEventListener('change', handleBookFileImport);
    document.getElementById('decorFileInput').addEventListener('change', handleCustomDecorUpload);

    // Modal backdrop close
    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') closeModal();
    });

    // Library search & filters
    document.getElementById('libSearch').addEventListener('input', (e) => {
      libQuery = e.target.value.toLowerCase();
      renderLibrary();
    });
    document.getElementById('libFilters').addEventListener('click', (e) => {
      if (!e.target.classList.contains('chip')) return;
      document.querySelectorAll('#libFilters .chip').forEach((c) => c.classList.remove('active'));
      e.target.classList.add('active');
      libFilter = e.target.dataset.filter;
      renderLibrary();
    });
  }

  function renderAll() {
    renderRoomBar();
    renderShelves();
    renderLibrary();
  }

  function renderRoomBar() {
    const bar = document.getElementById('roomBar');
    bar.innerHTML = rooms.map((r) =>
      `<button class="room-pill ${r.id === activeRoomId ? 'active' : ''}" data-room="${r.id}">${escapeHtml(r.name)}</button>`
    ).join('') + `<button class="room-pill" id="btnNewRoom">+ Room</button>`;

    bar.querySelectorAll('[data-room]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeRoomId = btn.dataset.room;
        renderRoomBar();
        renderShelves();
      });
    });

    document.getElementById('btnNewRoom').addEventListener('click', () => {
      openModal(`
        <div class="modal-title"><span>Create New Bookcase Room</span><button onclick="ShelfApp.closeModal()">✕</button></div>
        <div class="field"><label>Room Name</label><input type="text" id="newRoomName" placeholder="e.g. Manga & Comics" /></div>
        <div class="field"><label>Shelf Material</label>
          <select id="newRoomMat">
            <option value="mat-walnut">Walnut Wood</option>
            <option value="mat-white">Matte White</option>
            <option value="mat-glass">Smoked Glass</option>
            <option value="mat-metal">Dark Metal</option>
          </select>
        </div>
        <button class="accent-btn" style="width:100%" id="saveNewRoomBtn">Create Room</button>
      `);
      document.getElementById('saveNewRoomBtn').addEventListener('click', async () => {
        const name = document.getElementById('newRoomName').value.trim() || 'Cozy Corner';
        const material = document.getElementById('newRoomMat').value;
        const newRoom = {
          id: 'room-' + Date.now(),
          name,
          material,
          led: true,
          ledColor: 'rgba(255,196,120,0.4)',
          shelfCount: 3,
          wallpaper: ''
        };
        await DB.put('rooms', newRoom);
        rooms.push(newRoom);
        activeRoomId = newRoom.id;
        closeModal();
        renderRoomBar();
        renderShelves();
        showToast(`Created "${name}"`);
      });
    });
  }

  function renderShelves() {
    const room = getActiveRoom();
    if (!room) return;

    // Apply room material to body
    document.body.classList.remove('mat-walnut', 'mat-white', 'mat-glass', 'mat-metal');
    document.body.classList.add(room.material || 'mat-walnut');

    // LED & Wallpaper
    document.documentElement.style.setProperty('--led-color', room.ledColor || 'rgba(255,196,120,0.4)');
    document.documentElement.style.setProperty('--led-opacity', room.led ? (room.ledIntensity ?? 1) : 0);

    const wp = document.getElementById('wallpaperLayer');
    wp.style.backgroundImage = room.wallpaper ? `url("${room.wallpaper}")` : 'none'; wp.style.opacity = room.wallpaperOpacity ?? 0.35;  const container = document.getElementById('shelvesContainer'); container.innerHTML = ''; const count = room.shelfCount \vert{}\vert{} 3;  for (let i = 0; i < count; i++) { const unit = document.createElement('div'); unit.className = 'shelf-unit';  const led = document.createElement('div'); led.className = 'shelf-led'; unit.appendChild(led);  const row = document.createElement('div'); row.className = 'shelf-items';  const rowItems = [ ...books.filter((b) => b.roomId === room.id && (b.shelfIndex \vert{}\vert{} 0) === i).map((b) => ({ kind: 'book', data: b })), ...decor.filter((d) => d.roomId === room.id && (d.shelfIndex \vert{}\vert{} 0) === i).map((d) => ({ kind: 'decor', data: d })) ].sort((a, b) => (a.data.order \vert{}\vert{} 0) - (b.data.order \vert{}\vert{} 0));  rowItems.forEach((item, idx) => { if (item.kind === 'book') { row.appendChild(createBookElement(item.data, idx, rowItems)); } else { row.appendChild(createDecorElement(item.data, idx, rowItems)); } });  const plank = document.createElement('div'); plank.className = 'shelf-plank';  unit.appendChild(row); unit.appendChild(plank); container.appendChild(unit); } }  function createBookElement(book, idx, rowItems) { const el = document.createElement('div'); const pose = book.pose \vert{}\vert{} 'pose-spine'; el.className = `book-item ${pose}`;

    // Edit bar
    const editBar = `<div class="edit-controls">
      <button data-act="left">◀</button>
      <button data-act="down">⇅</button>
      <button data-act="right">▶</button>
    </div>`;

    const ribbon = book.status === 'reading' ? `<div class="ribbon-mark"></div>` : '';
    const star = book.status === 'finished' ? `<div class="star-mark">★</div>` : '';

    if (pose === 'pose-front') {
      const bg = book.coverData
        ? `background-image:url('${book.coverData}')` : `background:linear-gradient(145deg, ${book.spineColor || '#334'}, #141414)`;
      el.innerHTML = `${editBar}${ribbon}
        <div class="book-front" style="${bg}">
          <div class="front-label">${escapeHtml(book.title)}</div>
        </div>`;
    } else if (pose === 'pose-stack') {
      el.style.margin = '0 4px';
      el.innerHTML = `${editBar}
        <div class="book-spine ${book.texture \vert{}\vert{} ''}${book.foil || ''}"
          style="width:118px;height:${Math.max(24, book.width || 32)}px;background-color:${book.spineColor \vert{}\vert{} '#3a2e28'};color:${book.textColor || '#f3ece4'};flex-direction:row;padding:0 10px;border-radius:4px;">
          <span style="writing-mode:horizontal-tb;font-size:10px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml
      
