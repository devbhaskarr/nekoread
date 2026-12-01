const DB = (() => {
  const DB_NAME = 'NekoReadDB';
  const DB_VER = 1;
  let db = null;

  function open() {
    return new Promise((resolve, reject) => {
      if (db) return resolve(db);
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = (e) => {
        const d = e.target.result;
        ['rooms', 'books', 'decor', 'highlights', 'sessions', 'fonts'].forEach((store) => {
          if (!d.objectStoreNames.contains(store)) {
            d.createObjectStore(store, { keyPath: 'id' });
          }
        });
      };
      req.onsuccess = (e) => { db = e.target.result; resolve(db); };
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function getAll(store) {
    const d = await open();
    return new Promise((resolve, reject) => {
      const tx = d.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function put(store, item) {
    const d = await open();
    return new Promise((resolve, reject) => {
      const tx = d.transaction(store, 'readwrite');
      tx.objectStore(store).put(item);
      tx.oncomplete = () => resolve(item);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function remove(store, id) {
    const d = await open();
    return new Promise((resolve, reject) => {
      const tx = d.transaction(store, 'readwrite');
      tx.objectStore(store).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function seedIfEmpty() {
    const rooms = await getAll('rooms');
    if (rooms.length > 0) return;

    const starterRooms = [
      { id: 'room-main', name: 'Main Library', material: 'mat-walnut', led: true, ledColor: 'rgba(255,196,120,0.42)', shelfCount: 3, wallpaper: '' },
      { id: 'room-fantasy', name: 'Dark Fantasy', material: 'mat-metal', led: true, ledColor: 'rgba(180,140,255,0.35)', shelfCount: 2, wallpaper: '' },
      { id: 'room-2026', name: '2026 Reads', material: 'mat-white', led: false, ledColor: 'rgba(255,255,255,0.3)', shelfCount: 2, wallpaper: '' }
    ];
    for (const r of starterRooms) await put('rooms', r);

    const sampleText = (title) =>
      `Chapter 1: ${title}\n\nThe library was quiet except for the steady rain tapping against the tall glass windows. Every spine along the walnut shelves carried a different memory—some worn soft at the edges, others still crisp and waiting.\n\nShe pulled the volume free. The pages smelled faintly of cedar and old ink. Reading was never just about finishing chapters; it was about building a quiet room inside your own head where time moved slower.\n\nChapter 2: Lantern Light\n\nBy midnight, the amber glow under the shelves cast long shadows across the floorboards. A single silk ribbon marked her place, holding the night open until tomorrow.`;

    const starterBooks = [
      { id: 'b1', roomId: 'room-main', shelfIndex: 0, order: 0, title: 'The Secret History', author: 'Donna Tartt', spineColor: '#2c3e35', textColor: '#f3ece4', texture: 'tex-linen', foil: 'foil-gold', width: 38, height: 150, pose: 'pose-spine', status: 'reading', progress: 42, format: 'txt', textContent: sampleText('The Secret History') },
      { id: 'b2', roomId: 'room-main', shelfIndex: 0, order: 1, title: 'Piranesi', author: 'Susanna Clarke', spineColor: '#22334a', textColor: '#e2e8f0', texture: 'tex-matte', foil: 'foil-silver', width: 30, height: 136, pose: 'pose-spine', status: 'finished', progress: 100, format: 'txt', textContent: sampleText('Piranesi') },
      { id: 'b3', roomId: 'room-main', shelfIndex: 0, order: 2, title: 'Babel', author: 'R.F. Kuang', spineColor: '#5b2323', textColor: '#f6d58e', texture: 'tex-leather', foil: 'foil-gold', width: 44, height: 156, pose: 'pose-lean-right', status: 'reading', progress: 18, format: 'txt', textContent: sampleText('Babel') },
      { id: 'b4', roomId: 'room-main', shelfIndex: 1, order: 0, title: 'Atomic Habits', author: 'James Clear', spineColor: '#d9cbb8', textColor: '#231f1d', texture: 'tex-glossy', foil: '', width: 34, height: 142, pose: 'pose-front', status: 'tbr', progress: 0, format: 'txt', textContent: sampleText('Atomic Habits') },
      { id: 'b5', roomId: 'room-fantasy', shelfIndex: 0, order: 0, title: 'Fourth Wing', author: 'Rebecca Yarros', spineColor: '#1f1d24', textColor: '#f6d58e', texture: 'tex-leather', foil: 'foil-gold', width: 42, height: 152, pose: 'pose-spine', status: 'reading', progress: 65, format: 'txt', textContent: sampleText('Fourth Wing') }
    ];
    for (const b of starterBooks) await put('books', b);
  }

  return { open, getAll, put, remove, seedIfEmpty };
})();

function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
