const ShelfApp = (() => {
  const sampleText = (title) =>
    `Chapter 1: ${title}\n\nThe library was quiet except for the steady rain tapping against the tall glass windows. Every spine along the walnut shelves carried a different memory—some worn soft at the edges, others still crisp and waiting.\n\nShe pulled the volume free. The pages smelled faintly of cedar and old ink. Reading was never just about finishing chapters; it was about building a quiet room inside your own head where time moved slower.\n\nChapter 2: Lantern Light\n\nBy midnight, the amber glow under the shelves cast long shadows across the floorboards. A single silk ribbon marked her place, holding the night open until tomorrow.`;

  let rooms = [
    { id: 'room-main', name: 'Main Library', material: 'mat-walnut', led: true, ledColor: 'rgba(255,196,120,0.42)', shelfCount: 3, wallpaper: '' },
    { id: 'room-fantasy', name: 'Dark Fantasy', material: 'mat-metal', led: true, ledColor: 'rgba(180,140,255,0.35)', shelfCount: 2, wallpaper: '' },
    { id: 'room-2026', name: '2026 Reads', material: 'mat-white', led: false, ledColor: 'rgba(255,255,255,0.3)', shelfCount: 2, wallpaper: '' }
  ];

  let books = [
    { id: 'b1', roomId: 'room-main', shelfIndex: 0, order: 0, title: 'The Secret History', author: 'Donna Tartt', spineColor: '#2c3e35', textColor: '#f3ece4', texture: 'tex-linen', foil: 'foil-gold', width: 38, height: 150, pose: 'pose-spine', status: 'reading', progress: 42, format: 'txt', textContent: sampleText('The Secret History') },
    { id: 'b2', roomId: 'room-main', shelfIndex: 0, order: 1, title: 'Piranesi', author: 'Susanna Clarke', spineColor: '#22334a', textColor: '#e2e8f0', texture: 'tex-matte', foil: 'foil-silver', width: 30, height: 136, pose: 'pose-spine', status: 'finished', progress: 100, format: 'txt', textContent: sampleText('Piranesi') },
    { id: 'b3', roomId: 'room-main', shelfIndex: 0, order: 2, title: 'Babel', author: 'R.F. Kuang', spineColor: '#5b2323', textColor: '#f6d58e', texture: 'tex-leather', foil: 'foil-gold', width: 44, height: 156, pose: 'pose-lean-right', status: 'reading', progress: 18, format: 'txt', textContent: sampleText('Babel') },
    { id: 'b4', roomId: 'room-main', shelfIndex: 1, order: 0, title: 'Atomic Habits', author: 'James Clear', spineColor: '#d9cbb8', textColor: '#231f1d', texture: 'tex-glossy', foil: '', width: 34, height: 142, pose: 'pose-front', status: 'tbr', progress: 0, format: 'txt', textContent: sampleText('Atomic Habits') },
    { id: 'b5', roomId: 'room-fantasy', shelfIndex: 0, order: 0, title: 'Fourth Wing', author: 'Rebecca Yarros', spineColor: '#1f1d24', textColor: '#f6d58e', texture: 'tex-leather', foil: 'foil-gold', width: 42, height: 152, pose: 'pose-spine', status: 'reading', progress: 65, format: 'txt', textContent: sampleText('Fourth Wing') }
  ];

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

  function init() {
    bindUI();
    renderAll();
    syncWithDB();
  }

  async function syncWithDB() {
    try {
      if (typeof DB === 'undefined') return;
      await DB.seedIfEmpty();
      const dbRooms = await DB.getAll('rooms');
      const dbBooks = await DB.getAll('books');
      const dbDecor = await DB.getAll('decor');
      if (dbRooms.length) rooms = dbRooms;
      if (dbBooks.length) books = dbBooks;
      decor = dbDecor;
      if (!rooms.find((r) => r.id === activeRoomId) && rooms.length) {
        activeRoomId = rooms[0].id;
      }
      renderAll();
    } catch (e) {}
  }

  async function safePut(store, item) {
    try { if (typeof DB !== 'undefined') await DB.put(store, item); } catch (e) {}
  }

  async function safeRemove(store, id) {
    try { if (typeof DB !== 'undefined') await DB.remove(store, id); } catch (e) {}
  }

  function getActiveRoom() {
    return rooms.find((r) => r.id === activeRoomId) || rooms[0];
  }

  function bindUI() {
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

    document.getElementById('btnEditMode').addEventListener('click', (e) => {
      editMode = !editMode;
      document.body.classList.toggle('editing', editMode);
      e.target.classList.toggle('active', editMode);
      e.target.textContent = editMode ? 'Done' : 'Edit';
    });

    document.getElementById('btnRoomStudio').addEventListener('click', openRoomStudio);

    document.getElementById('btnAddShelf').addEventListener('click', async () => {
      const room = getActiveRoom();
      room.shelfCount = (room.shelfCount || 3) + 1;
      await safePut('rooms', room);
      renderShelves();
      showToast('Added new shelf row');
    });

    document.getElementById('btnAddDecor').addEventListener('click', openDecorModal);
    document.getElementById('btnQuickImport').addEventListener('click', openImportModal);

    document.getElementById('bookFileInput').addEventListener('change', handleBookFileImport);
    document.getElementById('decorFileInput').addEventListener('change', handleCustomDecorUpload);

    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') closeModal();
    });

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
        rooms.push(newRoom);
        await safePut('rooms', newRoom);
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

    document.body.classList.remove('mat-walnut', 'mat-white', 'mat-glass', 'mat-metal');
    document.body.classList.add(room.material || 'mat-walnut');

    document.documentElement.style.setProperty('--led-color', room.ledColor || 'rgba(255,196,120,0.4)');
    document.documentElement.style.setProperty('--led-opacity', room.led ? (room.ledIntensity ?? 1) : 0);

    const wp = document.getElementById('wallpaperLayer');
    wp.style.backgroundImage = room.wallpaper ? `url("${room.wallpaper}")` : 'none';
    wp.style.opacity = room.wallpaperOpacity ?? 0.35;

    const container = document.getElementById('shelvesContainer');
    container.innerHTML = '';
    const count = room.shelfCount || 3;

    for (let i = 0; i < count; i++) {
      const unit = document.createElement('div');
      unit.className = 'shelf-unit';

      const led = document.createElement('div');
      led.className = 'shelf-led';
      unit.appendChild(led);

      const row = document.createElement('div');
      row.className = 'shelf-items';

      const rowItems = [
        ...books.filter((b) => b.roomId === room.id && (b.shelfIndex || 0) === i).map((b) => ({ kind: 'book', data: b })),
        ...decor.filter((d) => d.roomId === room.id && (d.shelfIndex || 0) === i).map((d) => ({ kind: 'decor', data: d }))
      ].sort((a, b) => (a.data.order || 0) - (b.data.order || 0));

      rowItems.forEach((item, idx) => {
        if (item.kind === 'book') {
          row.appendChild(createBookElement(item.data, idx, rowItems));
        } else {
          row.appendChild(createDecorElement(item.data, idx, rowItems));
        }
      });

      const plank = document.createElement('div');
      plank.className = 'shelf-plank';

      unit.appendChild(row);
      unit.appendChild(plank);
      container.appendChild(unit);
    }
  }

  function createBookElement(book, idx, rowItems) {
    const el = document.createElement('div');
    const pose = book.pose || 'pose-spine';
    el.className = `book-item ${pose}`;

    const editBar = `<div class="edit-controls">
      <button data-act="left">◀</button>
      <button data-act="down">⇅</button>
      <button data-act="right">▶</button>
    </div>`;

    const ribbon = book.status === 'reading' ? `<div class="ribbon-mark"></div>` : '';
    const star = book.status === 'finished' ? `<div class="star-mark">★</div>` : '';

    if (pose === 'pose-front') {
      const bg = book.coverData
        ? `background-image:url('${book.coverData}')`
        : `background:linear-gradient(145deg, ${book.spineColor || '#334'}, #141414)`;
      el.innerHTML = `${editBar}${ribbon}
        <div class="book-front" style="${bg}">
          <div class="front-label">${escapeHtml(book.title)}</div>
        </div>`;
    } else if (pose === 'pose-stack') {
      el.style.margin = '0 4px';
      el.innerHTML = `${editBar}
        <div class="book-spine ${book.texture || ''} ${book.foil || ''}"
          style="width:118px;height:${Math.max(24, book.width || 32)}px;background-color:${book.spineColor || '#3a2e28'};color:${book.textColor || '#f3ece4'};flex-direction:row;padding:0 10px;border-radius:4px;">
          <span style="writing-mode:horizontal-tb;font-size:10px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(book.title)}</span>
        </div>`;
    } else {
      const w = book.width || 36;
      const h = book.height || 146;
      const spineBg = book.spineImage
        ? `background-image:url('${book.spineImage}');`
        : `background-color:${book.spineColor || '#2c3e35'};`;
      el.innerHTML = `${editBar}${ribbon}
        <div class="book-spine ${book.texture || 'tex-linen'} ${book.foil || ''}"
          style="width:${w}px;height:${h}px;${spineBg}color:${book.textColor || '#f3ece4'};">
          ${star}
          <div class="spine-title">${escapeHtml(book.title)}</div>
          <div class="spine-author">${escapeHtml(book.author || '')}</div>
        </div>`;
    }

    el.addEventListener('click', (e) => {
      const act = e.target.dataset?.act;
      if (act) {
        e.stopPropagation();
        moveShelfItem('book', book, act, idx, rowItems);
        return;
      }
      if (!editMode) openBookInspect(book);
    });

    return el;
  }

  function createDecorElement(item, idx, rowItems) {
    const el = document.createElement('div');
    el.className = 'decor-item';
    const scale = item.scale || 1;
    el.style.transform = `scale(${scale})`;
    el.style.transformOrigin = 'bottom center';

    const editBar = `<div class="edit-controls">
      <button data-act="left">◀</button>
      <button data-act="del">✕</button>
      <button data-act="right">▶</button>
    </div>`;

    if (item.imageData) {
      el.innerHTML = `${editBar}<img src="${item.imageData}" alt="Decor" />`;
    } else {
      const preset = STARTER_DECOR[item.preset] || STARTER_DECOR.monstera;
      el.innerHTML = `${editBar}${preset.svg}`;
    }

    el.addEventListener('click', async (e) => {
      const act = e.target.dataset?.act;
      if (!act) return;
      e.stopPropagation();
      if (act === 'del') {
        decor = decor.filter((d) => d.id !== item.id);
        await safeRemove('decor', item.id);
        renderShelves();
        showToast('Removed decor');
      } else {
        moveShelfItem('decor', item, act, idx, rowItems);
      }
    });

    return el;
  }

  async function moveShelfItem(kind, item, act, idx, rowItems) {
    const room = getActiveRoom();
    if (act === 'down') {
      item.shelfIndex = ((item.shelfIndex || 0) + 1) % (room.shelfCount || 3);
      await safePut(kind === 'book' ? 'books' : 'decor', item);
      renderShelves();
      return;
    }
    const swapIdx = act === 'left' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= rowItems.length) return;

    rowItems.forEach((entry, i) => { entry.data.order = i * 10; });
    const temp = rowItems[idx].data.order;
    rowItems[idx].data.order = rowItems[swapIdx].data.order;
    rowItems[swapIdx].data.order = temp;

    for (const entry of rowItems) {
      await safePut(entry.kind === 'book' ? 'books' : 'decor', entry.data);
    }
    renderShelves();
  }

  function openBookInspect(book) {
    let flipped = book.pose === 'pose-front';
    const coverBg = book.coverData
      ? `background-image:url('${book.coverData}')`
      : `background:linear-gradient(145deg, ${book.spineColor || '#334'}, #121212)`;

    openModal(`
      <div class="modal-title">
        <span>${escapeHtml(book.title)}</span>
        <button onclick="ShelfApp.closeModal()">✕</button>
      </div>

      <div style="display:flex;gap:16px;align-items:center;margin-bottom:14px;">
        <div id="inspectPreview" style="width:94px;height:142px;border-radius:6px;flex-shrink:0;display:flex;align-items:flex-end;padding:8px;${coverBg};background-size:cover;background-position:center;box-shadow:0 8px 20px rgba(0,0,0,0.6);transition:transform 0.35s;">
          <span style="font-size:11px;font-weight:700;background:rgba(0,0,0,0.62);color:#fff;padding:3px 6px;border-radius:4px;">${escapeHtml(book.title)}</span>
        </div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:13px;color:var(--muted);margin-bottom:6px;">${escapeHtml(book.author || 'Unknown Author')}</div>
          <div style="font-size:12px;color:var(--accent);margin-bottom:10px;">Progress: ${book.progress || 0}% • ${(book.format || 'TXT').toUpperCase()}</div>
          <button class="accent-btn" style="width:100%;margin-bottom:8px;" id="btnReadNow">Open Reader</button>
          <button class="ghost-btn" style="width:100%;" id="btnFlipCard">Flip 3D View</button>
        </div>
      </div>

      <div class="field">
        <label>Shelf Display Pose</label>
        <select id="editPose">
          <option value="pose-spine" ${book.pose === 'pose-spine' ? 'selected' : ''}>Standing Spine</option>
          <option value="pose-front" ${book.pose === 'pose-front' ? 'selected' : ''}>Front Cover Facing Out</option>
          <option value="pose-lean-left" ${book.pose === 'pose-lean-left' ? 'selected' : ''}>Leaning Left</option>
          <option value="pose-lean-right" ${book.pose === 'pose-lean-right' ? 'selected' : ''}>Leaning Right</option>
          <option value="pose-stack" ${book.pose === 'pose-stack' ? 'selected' : ''}>Horizontal Stack</option>
        </select>
      </div>

      <div class="field">
        <label>Reading Status</label>
        <select id="editStatus">
          <option value="reading" ${book.status === 'reading' ? 'selected' : ''}>Currently Reading (Silk Ribbon)</option>
          <option value="tbr" ${book.status === 'tbr' ? 'selected' : ''}>Up Next (TBR)</option>
          <option value="finished" ${book.status === 'finished' ? 'selected' : ''}>Finished (Gold Star)</option>
        </select>
      </div>

      <div class="field">
        <label>Spine Texture & Foil</label>
        <div class="row-btns">
          <select id="editTexture" style="flex:1;">
            <option value="tex-linen" ${book.texture === 'tex-linen' ? 'selected' : ''}>Linen</option>
            <option value="tex-leather" ${book.texture === 'tex-leather' ? 'selected' : ''}>Ribbed Leather</option>
            <option value="tex-matte" ${book.texture === 'tex-matte' ? 'selected' : ''}>Matte Paper</option>
            <option value="tex-glossy" ${book.texture === 'tex-glossy' ? 'selected' : ''}>Glossy</option>
          </select>
          <select id="editFoil" style="flex:1;">
            <option value="" ${!book.foil ? 'selected' : ''}>Standard Ink</option>
            <option value="foil-gold" ${book.foil === 'foil-gold' ? 'selected' : ''}>Gold Foil</option>
            <option value="foil-silver" ${book.foil === 'foil-silver' ? 'selected' : ''}>Silver Foil</option>
          </select>
        </div>
      </div>

      <div class="field">
        <label>Spine Color & Custom Cover Image</label>
        <div class="row-btns" style="align-items:center;">
          <input type="color" id="editColor" value="${book.spineColor || '#2c3e35'}" style="width:48px;height:36px;border:none;background:none;" />
          <label class="ghost-btn" style="flex:1;text-align:center;margin:0;cursor:pointer;">
            Upload Cover Image
            <input type="file" id="uploadCoverInput" accept="image/*" hidden />
          </label>
        </div>
      </div>

      <div class="row-btns" style="margin-top:14px;">
        <button class="accent-btn" style="flex:2;" id="btnSaveBook">Save Changes</button>
        <button class="ghost-btn" style="flex:1;color:#e5989b;" id="btnDeleteBook">Delete</button>
      </div>
    `);

    document.getElementById('btnReadNow').addEventListener('click', () => {
      closeModal();
      if (window.ReaderApp) ReaderApp.openBook(book.id);
    });

    document.getElementById('btnFlipCard').addEventListener('click', () => {
      flipped = !flipped;
      const prev = document.getElementById('inspectPreview');
      prev.style.transform = flipped ? 'rotateY(180deg) scale(1.04)' : 'rotateY(0deg)';
      setTimeout(() => { prev.style.transform = 'none'; }, 350);
    });

    document.getElementById('uploadCoverInput').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        book.coverData = ev.target.result;
        const dominant = await extractDominantColor(book.coverData);
        if (dominant) {
          book.spineColor = dominant;
          document.getElementById('editColor').value = dominant;
        }
        document.getElementById('inspectPreview').style.backgroundImage = `url('${book.coverData}')`;
        showToast('Cover & spine color matched!');
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('btnSaveBook').addEventListener('click', async () => {
      book.pose = document.getElementById('editPose').value;
      book.status = document.getElementById('editStatus').value;
      book.texture = document.getElementById('editTexture').value;
      book.foil = document.getElementById('editFoil').value;
      book.spineColor = document.getElementById('editColor').value;
      await safePut('books', book);
      closeModal();
      renderShelves();
      renderLibrary();
      showToast('Book updated');
    });

    document.getElementById('btnDeleteBook').addEventListener('click', async () => {
      books = books.filter((b) => b.id !== book.id);
      await safeRemove('books', book.id);
      closeModal();
      renderShelves();
      renderLibrary();
      showToast('Book removed');
    });
  }

  function openRoomStudio() {
    const room = getActiveRoom();
    openModal(`
      <div class="modal-title"><span>Room Studio — ${escapeHtml(room.name)}</span><button onclick="ShelfApp.closeModal()">✕</button></div>
      <div class="field"><label>Room Name</label><input type="text" id="studioName" value="${escapeHtml(room.name)}" /></div>
      <div class="field"><label>Shelf Material</label>
        <select id="studioMat">
          <option value="mat-walnut" ${room.material === 'mat-walnut' ? 'selected' : ''}>Walnut Wood</option>
          <option value="mat-white" ${room.material === 'mat-white' ? 'selected' : ''}>Matte White</option>
          <option value="mat-glass" ${room.material === 'mat-glass' ? 'selected' : ''}>Smoked Glass</option>
          <option value="mat-metal" ${room.material === 'mat-metal' ? 'selected' : ''}>Industrial Metal</option>
        </select>
      </div>
      <div class="field"><label>Under-Shelf LED Glow</label>
        <div class="row-btns">
          <button class="pill-btn ${room.led ? 'active' : ''}" id="toggleLedBtn">${room.led ? 'LED On' : 'LED Off'}</button>
          <button class="pill-btn" data-led="rgba(255,196,120,0.45)">Amber</button>
          <button class="pill-btn" data-led="rgba(220,235,255,0.42)">Daylight</button>
          <button class="pill-btn" data-led="rgba(235,150,180,0.42)">Rose</button>
          <button class="pill-btn" data-led="rgba(165,140,255,0.42)">Moonlight</button>
        </div>
      </div>
      <div class="field"><label>Custom Bookcase Wallpaper</label>
        <div class="row-btns">
          <label class="ghost-btn" style="flex:1;text-align:center;margin:0;">
            Upload Wallpaper
            <input type="file" id="wpUpload" accept="image/*" hidden />
          </label>
          <button class="ghost-btn" id="wpClear">Clear</button>
        </div>
      </div>
      <button class="accent-btn" style="width:100%;margin-top:8px;" id="saveStudioBtn">Apply Room Style</button>
    `);

    document.getElementById('toggleLedBtn').addEventListener('click', (e) => {
      room.led = !room.led;
      e.target.classList.toggle('active', room.led);
      e.target.textContent = room.led ? 'LED On' : 'LED Off';
      renderShelves();
    });

    document.querySelectorAll('[data-led]').forEach((b) => {
      b.addEventListener('click', () => {
        room.led = true;
        room.ledColor = b.dataset.led;
        renderShelves();
      });
    });

    document.getElementById('wpUpload').addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = (ev) => { room.wallpaper = ev.target.result; renderShelves(); };
      r.readAsDataURL(f);
    });

    document.getElementById('wpClear').addEventListener('click', () => {
      room.wallpaper = '';
      renderShelves();
    });

    document.getElementById('saveStudioBtn').addEventListener('click', async () => {
      room.name = document.getElementById('studioName').value.trim() || room.name;
      room.material = document.getElementById('studioMat').value;
      await safePut('rooms', room);
      closeModal();
      renderRoomBar();
      renderShelves();
      showToast('Room updated');
    });
  }

  function openDecorModal() {
    const room = getActiveRoom();
    const shelfOpts = Array.from({ length: room.shelfCount || 3 }, (_, i) => `<option value="${i}">Shelf ${i + 1}</option>`).join('');
    const presetCards = Object.entries(STARTER_DECOR).map(([key, val]) =>
      `<button class="ghost-btn" data-preset="${key}" style="display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px;">
        ${val.svg}<span style="font-size:11px;">${val.name}</span>
      </button>`
    ).join('');

    openModal(`
      <div class="modal-title"><span>Add Shelf Decor</span><button onclick="ShelfApp.closeModal()">✕</button></div>
      <div class="field"><label>Target Shelf</label><select id="decorShelfIdx">${shelfOpts}</select></div>
      <div class="field"><label>Starter Aesthetic Props</label><div class="row-btns">${presetCards}</div></div>
      <div class="field" style="margin-top:12px;">
        <label>Or Upload Custom PNG Sticker / Prop</label>
        <button class="accent-btn" style="width:100%;" id="btnTriggerDecorUpload">Choose PNG from Phone</button>
      </div>
    `);

    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const shelfIndex = Number(document.getElementById('decorShelfIdx').value);
        const item = { id: 'dec-' + Date.now(), roomId: room.id, shelfIndex, order: 999, preset: btn.dataset.preset, scale: 1 };
        decor.push(item);
        await safePut('decor', item);
        closeModal();
        renderShelves();
        showToast('Decor placed on shelf');
      });
    });

    document.getElementById('btnTriggerDecorUpload').addEventListener('click', () => {
      window._pendingDecorShelf = Number(document.getElementById('decorShelfIdx').value);
      document.getElementById('decorFileInput').click();
    });
  }

  function handleCustomDecorUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const room = getActiveRoom();
      const item = {
        id: 'dec-' + Date.now(),
        roomId: room.id,
        shelfIndex: window._pendingDecorShelf || 0,
        order: 999,
        imageData: ev.target.result,
        scale: 1
      };
      decor.push(item);
      await safePut('decor', item);
      closeModal();
      renderShelves();
      showToast('Custom PNG placed!');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function openImportModal() {
    const room = getActiveRoom();
    const shelfOpts = Array.from({ length: room.shelfCount || 3 }, (_, i) => `<option value="${i}">Shelf ${i + 1}</option>`).join('');

    openModal(`
      <div class="modal-title"><span>Add Book to Shelf</span><button onclick="ShelfApp.closeModal()">✕</button></div>
      <div class="field"><label>Target Shelf</label><select id="importShelfIdx">${shelfOpts}</select></div>
      <button class="accent-btn" style="width:100%;margin-bottom:14px;" id="btnPickEbook">Import E-Book (.epub, .pdf, .cbz, .txt, .md)</button>
      <div style="text-align:center;font-size:12px;color:var(--muted);margin-bottom:10px;">— Or Log a Physical / Audiobook —</div>
      <div class="field"><label>Title</label><input type="text" id="manTitle" placeholder="Book Title" /></div>
      <div class="field"><label>Author</label><input type="text" id="manAuthor" placeholder="Author Name" /></div>
      <button class="ghost-btn" style="width:100%;" id="btnAddManualBook">Add to Shelf</button>
    `);

    document.getElementById('btnPickEbook').addEventListener('click', () => {
      window._pendingImportShelf = Number(document.getElementById('importShelfIdx').value);
      document.getElementById('bookFileInput').click();
    });

    document.getElementById('btnAddManualBook').addEventListener('click', async () => {
      const title = document.getElementById('manTitle').value.trim();
      if (!title) return showToast('Enter a book title');
      const author = document.getElementById('manAuthor').value.trim() || 'Unknown';
      const shelfIndex = Number(document.getElementById('importShelfIdx').value);
      const colors = ['#2c3e35', '#4a2525', '#243447', '#3b2d4a', '#5c4328'];
      const book = {
        id: 'book-' + Date.now(),
        roomId: room.id,
        shelfIndex,
        order: 999,
        title,
        author,
        spineColor: colors[Math.floor(Math.random() * colors.length)],
        textColor: '#f3ece4',
        texture: 'tex-linen',
        foil: 'foil-gold',
        width: 36,
        height: 146,
        pose: 'pose-spine',
        status: 'tbr',
        progress: 0,
        format: 'physical',
        textContent: `${title}\nby ${author}\n\nPhysical / Tracked Edition on NekoRead.`
      };
      books.push(book);
      await safePut('books', book);
      closeModal();
      renderShelves();
      renderLibrary();
      showToast(`Added "${title}"`);
    });
  }

  async function handleBookFileImport(e) {
    const file = e.target.files[0];
    if (!file) return;
    closeModal();
    showToast('Importing book...');

    const ext = file.name.split('.').pop().toLowerCase();
    const baseTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
    const room = getActiveRoom();
    const shelfIndex = window._pendingImportShelf || 0;

    let textContent = '';
    let comicPages = null;
    let coverData = '';
    let author = 'Imported';

    try {
      if (ext === 'txt' || ext === 'md') {
        textContent = await file.text();
      } else if (ext === 'epub' && window.JSZip) {
        const zip = await JSZip.loadAsync(file);
        const htmlFiles = Object.keys(zip.files).filter((f) => /\.(xhtml|html|htm)$/i.test(f)).sort();
        const parts = [];
        for (const hf of htmlFiles.slice(0, 60)) {
          const raw = await zip.files[hf].async('string');
          const doc = new DOMParser().parseFromString(raw, 'text/html');
          const txt = doc.body?.innerText?.trim();
          if (txt) parts.push(txt);
        }
        textContent = parts.join('\n\n') || 'Could not extract text from EPUB.';
        const imgFile = Object.keys(zip.files).find((f) => /cover.*\.(jpg|jpeg|png|webp)$/i.test(f));
        if (imgFile) {
          const b64 = await zip.files[imgFile].async('base64');
          coverData = `data:image/jpeg;base64,${b64}`;
        }
      } else if (ext === 'cbz' && window.JSZip) {
        const zip = await JSZip.loadAsync(file);
        const imgs = Object.keys(zip.files).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f) && !f.startsWith('__MACOSX')).sort();
        comicPages = [];
        for (const im of imgs.slice(0, 80)) {
          const b64 = await zip.files[im].async('base64');
          const mime = im.endsWith('.png') ? 'image/png' : 'image/jpeg';
          comicPages.push(`data:${mime};base64,${b64}`);
        }
        if (comicPages.length) coverData = comicPages[0];
      } else if (ext === 'pdf' && window.pdfjsLib) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        const buf = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
        const maxP = Math.min(pdf.numPages, 60);
        const pagesTxt = [];
        for (let p = 1; p <= maxP; p++) {
          const page = await pdf.getPage(p);
          if (p === 1) {
            const vp = page.getViewport({ scale: 0.6 });
            const canvas = document.createElement('canvas');
            canvas.width = vp.width; canvas.height = vp.height;
            await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
            coverData = canvas.toDataURL('image/jpeg', 0.8);
          }
          const content = await page.getTextContent();
          pagesTxt.push(content.items.map((it) => it.str).join(' '));
        }
        textContent = pagesTxt.join('\n\n');
      } else {
        textContent = await file.text();
      }
    } catch (err) {
      textContent = textContent || `Imported ${file.name}.`;
    }

    const spineColor = coverData ? (await extractDominantColor(coverData)) || '#2b3a4a' : '#2b3a4a';
    const book = {
      id: 'book-' + Date.now(),
      roomId: room.id,
      shelfIndex,
      order: 999,
      title: baseTitle,
      author,
      coverData,
      spineColor,
      textColor: '#f3ece4',
      texture: 'tex-linen',
      foil: 'foil-gold',
      width: 38,
      height: 148,
      pose: 'pose-spine',
      status: 'reading',
      progress: 0,
      format: ext,
      textContent,
      comicPages
    };

    books.push(book);
    await safePut('books', book);
    renderShelves();
    renderLibrary();
    showToast(`Imported "${baseTitle}"`);
    e.target.value = '';
  }

  function extractDominantColor(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 12; c.height = 12;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, 12, 12);
        const d = ctx.getImageData(4, 4, 4, 4).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
        const hex = '#' + [r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('');
        resolve(hex);
      };
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
  }

  function renderLibrary() {
    const grid = document.getElementById('libraryGrid');
    const filtered = books.filter((b) => {
      const matchFilter = libFilter === 'all' || b.status === libFilter;
      const matchQ = !libQuery || b.title.toLowerCase().includes(libQuery) || (b.author || '').toLowerCase().includes(libQuery);
      return matchFilter && matchQ;
    });

    grid.innerHTML = filtered.map((b) => {
      const bg = b.coverData
        ? `background-image:url('${b.coverData}')`
        : `background:linear-gradient(150deg, ${b.spineColor || '#334'}, #141414)`;
      return `<div class="lib-card" data-bid="${b.id}">
        <div class="lib-cover" style="${bg}">
          <span style="background:rgba(0,0,0,0.62);color:#fff;padding:2px 5px;border-radius:4px;">${escapeHtml(b.title)}</span>
        </div>
        <div class="lib-meta">${escapeHtml(b.author || 'Unknown')} • ${b.progress || 0}%</div>
      </div>`;
    }).join('');

    grid.querySelectorAll('[data-bid]').forEach((card) => {
      card.addEventListener('click', () => {
        const book = books.find((b) => b.id === card.dataset.bid);
        if (book) openBookInspect(book);
      });
    });
  }

  function openModal(html) {
    const sheet = document.getElementById('modalSheet');
    sheet.innerHTML = html;
    document.getElementById('modalBackdrop').classList.add('open');
  }

  function closeModal() {
    document.getElementById('modalBackdrop').classList.remove('open');
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function getBooks() { return books; }
  async function updateBook(book) {
    await safePut('books', book);
    renderShelves();
    renderLibrary();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { openModal, closeModal, getBooks, updateBook, escapeHtml, renderAll };
})();
