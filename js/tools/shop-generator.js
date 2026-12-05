// ══════════════════════════════════════════════════════════════════════════════
// ── ABA 8: MONTADOR VISUAL DE LOJAS NPC (player.shop + player.shop_item)
// ══════════════════════════════════════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
    const panel = document.getElementById("panel-shop");
    const api = window.Metin2Codex;
    if (!panel || !api) return;

    const { searchCatalog, catalogById, copyToClipboard, showToast, downloadTextFile, escapeHtml, normalizeText, setHeaderStatus, onTabActivate } = api;

    const SHOP_COLS = 5;
    const SHOP_ROWS = 8;
    const SHOP_TOTAL_SLOTS = SHOP_COLS * SHOP_ROWS; // 40

    let nextUid = 1;

    function inferItemSize(item) {
        if (!item) return 1;
        // type 1 = WEAPON (subtype 3 = TWO_HANDED -> 3 slots; outros -> 2 slots; flechas subtype 6 -> 1)
        if (item.type === 1) {
            if (item.subtype === 6) return 1;
            if (item.subtype === 3) return 3;
            const norm = normalizeText(item.itemName || '');
            if (/(lanca|alabarda|glaive|foice|espad[aã]o|partisan|l[aâ]mina magn|l[aâ]mina eletro|l[aâ]mina solar|guisarme)/i.test(norm)) {
                return 3;
            }
            return 2;
        }
        // type 2 = ARMOR (subtype 0 = BODY -> 2 slots; elmo/escudo/bracelete/bota/colar/brinco -> 1 slot)
        if (item.type === 2) {
            return item.subtype === 0 || item.subtype === null ? 2 : 1;
        }
        // Trajes (type 28, subtype 0 = body) -> 2 slots
        if (item.type === 28 && item.subtype === 0) return 2;
        return 1;
    }

    const state = {
        shopVnum: 3,
        npcVnum: 9003,
        shopName: 'Vendedora Geral',
        includeDelete: true,
        includeShopHeader: false,
        includeComments: true,
        selectedUid: null,
        draggingUid: null,
        items: [], // { uid, vnum, count, size, col, row }
    };

    const PRESETS = {
        general: {
            shopVnum: 3,
            npcVnum: 9003,
            shopName: 'Vendedora Geral',
            items: [
                { vnum: 27001, count: 200, size: 1 },
                { vnum: 27002, count: 200, size: 1 },
                { vnum: 27003, count: 200, size: 1 },
                { vnum: 27004, count: 200, size: 1 },
                { vnum: 27005, count: 200, size: 1 },
                { vnum: 27006, count: 200, size: 1 },
                { vnum: 71084, count: 10, size: 1 },
                { vnum: 71085, count: 10, size: 1 },
                { vnum: 25040, count: 1, size: 1 },
                { vnum: 70038, count: 20, size: 1 },
            ],
        },
        weapons: {
            shopVnum: 1,
            npcVnum: 9001,
            shopName: 'Mercador de Armas',
            items: [
                { vnum: 19, count: 1, size: 2 },
                { vnum: 29, count: 1, size: 2 },
                { vnum: 1009, count: 1, size: 1 },
                { vnum: 2009, count: 1, size: 2 },
                { vnum: 3009, count: 1, size: 3 },
                { vnum: 5009, count: 1, size: 1 },
                { vnum: 7009, count: 1, size: 1 },
            ],
        },
        armors: {
            shopVnum: 4,
            npcVnum: 9002,
            shopName: 'Mercador de Armaduras',
            items: [
                { vnum: 11209, count: 1, size: 2 },
                { vnum: 11409, count: 1, size: 2 },
                { vnum: 11609, count: 1, size: 2 },
                { vnum: 11809, count: 1, size: 2 },
                { vnum: 12209, count: 1, size: 1 },
                { vnum: 12349, count: 1, size: 1 },
                { vnum: 12489, count: 1, size: 1 },
                { vnum: 12629, count: 1, size: 1 },
                { vnum: 13009, count: 1, size: 1 },
            ],
        },
    };

    panel.innerHTML = `
        <div class="gm-hero creator-hero">
            <div class="gm-hero-text">
                <h2>Montador Visual de Lojas NPC (<code>player.shop_item</code>)</h2>
                <p>Monte a grade real de <strong>40 slots (5×8)</strong> respeitando itens de 1, 2 e 3 slots verticais, arraste para reposicionar e gere o SQL pronto.</p>
            </div>
            <div class="flags-hero-actions">
                <button type="button" id="shop-preset-general" class="flags-action-btn">🧪 Vendedora Geral</button>
                <button type="button" id="shop-preset-weapons" class="flags-action-btn">⚔️ Armas</button>
                <button type="button" id="shop-preset-armors" class="flags-action-btn">🛡️ Armaduras</button>
                <button type="button" id="shop-clear-all" class="flags-action-btn flags-action-danger">✕ Limpar Grade</button>
            </div>
        </div>

        <div class="shop-builder-layout">
            <!-- Coluna Esquerda: Grade 5x8 + Editor do Item Selecionado -->
            <div class="shop-left-col">
                <!-- Dados da Loja -->
                <div class="creator-card">
                    <div class="creator-card-header">
                        <h3>1. Identificação da Loja</h3>
                        <span id="shop-slots-badge" class="flag-active-badge">0 / 40 slots</span>
                    </div>
                    <div class="devtool-grid-3">
                        <div class="creator-field">
                            <label class="flag-io-label" for="shop-vnum"><code>shop_vnum</code> (ID da loja)</label>
                            <input type="number" min="1" step="1" id="shop-vnum" class="flag-num-input" value="${state.shopVnum}">
                        </div>
                        <div class="creator-field">
                            <label class="flag-io-label" for="shop-npc-vnum"><code>npc_vnum</code> (opcional)</label>
                            <input type="number" min="1" step="1" id="shop-npc-vnum" class="flag-num-input" value="${state.npcVnum}">
                        </div>
                        <div class="creator-field">
                            <label class="flag-io-label" for="shop-name">Nome da Loja (<code>shop.name</code>)</label>
                            <input type="text" id="shop-name" class="flag-text-input" value="${escapeHtml(state.shopName)}">
                        </div>
                    </div>
                </div>

                <!-- Adicionar Item + Grade Visual 5x8 -->
                <div class="creator-card">
                    <div class="creator-card-header">
                        <div>
                            <h3>2. Grade Visual da Loja (5 × 8 = 40 slots)</h3>
                            <p class="flag-col-sub">Busque um item abaixo para encaixar automaticamente. Arraste um item na grade ou clique nele e depois em um slot vazio para mover.</p>
                        </div>
                    </div>

                    <div class="devtool-picker-row">
                        <div class="devtool-autocomplete-wrap devtool-picker-search">
                            <input type="text" id="shop-item-search" class="flag-text-input" autocomplete="off" spellcheck="false" placeholder="Adicionar item à loja (nome ou VNUM, ex.: Poção, Espada, 71084)...">
                            <div id="shop-item-suggest" class="creator-suggest-list hidden" role="listbox"></div>
                        </div>
                    </div>

                    <div class="shop-stage">
                        <!-- Moldura da Loja Metin2 -->
                        <div class="m2-shop-frame">
                            <div class="m2-shop-titlebar">
                                <span id="shop-frame-title">${escapeHtml(state.shopName)}</span>
                                <span class="m2-shop-vnum-tag">#${state.shopVnum}</span>
                            </div>
                            <div id="shop-grid" class="m2-shop-grid" aria-label="Grade visual de 40 slots da loja"></div>
                        </div>

                        <!-- Inspetor do Item Selecionado -->
                        <div class="shop-inspector" id="shop-inspector">
                            <div class="shop-inspector-empty">
                                <span>👆</span>
                                <p>Clique em qualquer item na grade ao lado para editar <strong>quantidade</strong>, <strong>tamanho (1–3 slots)</strong> ou remover.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Coluna Direita (Sticky): SQL Output -->
            <aside class="creator-right">
                <div class="creator-card creator-sql-card">
                    <div class="creator-card-header">
                        <h3>SQL (<code>player.shop_item</code>)</h3>
                        <span id="shop-items-count-badge" class="flag-active-badge">0 itens</span>
                    </div>

                    <div class="shop-sql-opts">
                        <label class="creator-check-inline">
                            <input type="checkbox" id="shop-opt-delete" class="flag-checkbox" checked>
                            <span>Incluir <code>DELETE</code> antes de inserir (evita duplicatas)</span>
                        </label>
                        <label class="creator-check-inline">
                            <input type="checkbox" id="shop-opt-header" class="flag-checkbox">
                            <span>Incluir <code>REPLACE INTO player.shop</code> (cabeçalho NPC)</span>
                        </label>
                        <label class="creator-check-inline">
                            <input type="checkbox" id="shop-opt-comments" class="flag-checkbox" checked>
                            <span>Comentários com nome e slot</span>
                        </label>
                    </div>

                    <div class="creator-warning">
                        <span>ℹ</span>
                        <span>O Metin2 posiciona os itens da loja automaticamente em ordem de leitura (linha por linha) usando o <code>size</code> de cada item no <code>item_proto</code>. Após rodar o SQL, use <code>/reload</code> ou reinicie o servidor.</span>
                    </div>

                    <div class="creator-sql-output-wrap">
                        <pre id="shop-sql-output" class="creator-sql-output devtool-code-output"></pre>
                    </div>

                    <div class="devtool-actions-row">
                        <button type="button" id="shop-copy-btn" class="empty-state-reset creator-copy-sql-btn">📋 Copiar SQL</button>
                        <button type="button" id="shop-download-btn" class="flags-action-btn devtool-dl-btn">⬇ Baixar .sql</button>
                    </div>
                </div>
            </aside>
        </div>
    `;

    // Referências
    const shopVnumInput = document.getElementById("shop-vnum");
    const npcVnumInput = document.getElementById("shop-npc-vnum");
    const shopNameInput = document.getElementById("shop-name");
    const shopFrameTitle = document.getElementById("shop-frame-title");
    const shopFrameTag = panel.querySelector(".m2-shop-vnum-tag");
    const slotsBadge = document.getElementById("shop-slots-badge");
    const itemsCountBadge = document.getElementById("shop-items-count-badge");
    const shopGrid = document.getElementById("shop-grid");
    const inspector = document.getElementById("shop-inspector");
    const itemSearchInput = document.getElementById("shop-item-search");
    const itemSuggest = document.getElementById("shop-item-suggest");
    const optDelete = document.getElementById("shop-opt-delete");
    const optHeader = document.getElementById("shop-opt-header");
    const optComments = document.getElementById("shop-opt-comments");
    const sqlOutputEl = document.getElementById("shop-sql-output");

    function getOccupiedMatrix(ignoreUid = null) {
        const grid = Array.from({ length: SHOP_ROWS }, () => Array(SHOP_COLS).fill(null));
        state.items.forEach(it => {
            if (it.uid === ignoreUid) return;
            for (let r = it.row; r < it.row + it.size; r++) {
                if (r >= 0 && r < SHOP_ROWS && it.col >= 0 && it.col < SHOP_COLS) {
                    grid[r][it.col] = it.uid;
                }
            }
        });
        return grid;
    }

    function canPlace(col, row, size, ignoreUid = null) {
        if (col < 0 || col >= SHOP_COLS || row < 0 || row + size > SHOP_ROWS) return false;
        const grid = getOccupiedMatrix(ignoreUid);
        for (let r = row; r < row + size; r++) {
            if (grid[r][col] !== null) return false;
        }
        return true;
    }

    function findFirstFreeSlot(size, ignoreUid = null) {
        for (let r = 0; r < SHOP_ROWS; r++) {
            for (let c = 0; c < SHOP_COLS; c++) {
                if (canPlace(c, r, size, ignoreUid)) {
                    return { col: c, row: r };
                }
            }
        }
        return null;
    }

    function getUsedSlotsCount() {
        return state.items.reduce((acc, it) => acc + it.size, 0);
    }

    function updateHeader() {
        const used = getUsedSlotsCount();
        setHeaderStatus('shop', `Loja #${state.shopVnum}  ·  ${state.items.length} itens (${used}/${SHOP_TOTAL_SLOTS} slots)`);
    }

    function addItemToShop(vnum, count = 1, forcedSize = null) {
        const cat = catalogById.get(String(vnum));
        const size = forcedSize || inferItemSize(cat);
        const pos = findFirstFreeSlot(size);
        if (!pos) {
            showToast('Sem espaço na grade ', `(${size} slot${size > 1 ? 's' : ''})`, '!');
            return false;
        }
        const entry = {
            uid: nextUid++,
            vnum: Number(vnum),
            count: Math.max(1, Math.min(200, Number(count) || 1)),
            size,
            col: pos.col,
            row: pos.row,
        };
        state.items.push(entry);
        state.selectedUid = entry.uid;
        return true;
    }

    function renderGrid() {
        shopGrid.replaceChildren();

        // 40 células de fundo (slots vazios clicáveis / drop targets)
        for (let r = 0; r < SHOP_ROWS; r++) {
            for (let c = 0; c < SHOP_COLS; c++) {
                const slotIdx = r * SHOP_COLS + c;
                const cell = document.createElement('div');
                cell.className = 'm2-shop-cell';
                cell.style.gridColumn = `${c + 1}`;
                cell.style.gridRow = `${r + 1}`;
                cell.dataset.col = c;
                cell.dataset.row = r;
                cell.title = `Slot ${slotIdx} (Col ${c + 1}, Lin ${r + 1})`;
                cell.innerHTML = `<span class="m2-slot-num">${slotIdx}</span>`;

                cell.addEventListener('click', () => {
                    if (state.selectedUid === null) return;
                    const sel = state.items.find(it => it.uid === state.selectedUid);
                    if (!sel) return;
                    if (canPlace(c, r, sel.size, sel.uid)) {
                        sel.col = c;
                        sel.row = r;
                        renderAll();
                    } else {
                        showToast('Não cabe no slot ', String(slotIdx), ` (precisa de ${sel.size} slot${sel.size > 1 ? 's' : ''} livres na vertical)`);
                    }
                });

                cell.addEventListener('dragover', (ev) => {
                    ev.preventDefault();
                    const dragItem = state.items.find(it => it.uid === state.draggingUid);
                    if (!dragItem) return;
                    const fits = canPlace(c, r, dragItem.size, dragItem.uid);
                    cell.classList.toggle('drag-ok', fits);
                    cell.classList.toggle('drag-bad', !fits);
                });

                cell.addEventListener('dragleave', () => {
                    cell.classList.remove('drag-ok', 'drag-bad');
                });

                cell.addEventListener('drop', (ev) => {
                    ev.preventDefault();
                    cell.classList.remove('drag-ok', 'drag-bad');
                    const dragItem = state.items.find(it => it.uid === state.draggingUid);
                    if (!dragItem) return;
                    if (canPlace(c, r, dragItem.size, dragItem.uid)) {
                        dragItem.col = c;
                        dragItem.row = r;
                        state.selectedUid = dragItem.uid;
                        renderAll();
                    }
                });

                shopGrid.appendChild(cell);
            }
        }

        // Itens posicionados sobre a grade
        state.items.forEach(item => {
            const cat = catalogById.get(String(item.vnum));
            const el = document.createElement('div');
            el.className = 'm2-shop-item' + (state.selectedUid === item.uid ? ' selected' : '');
            el.draggable = true;
            el.style.gridColumn = `${item.col + 1} / span 1`;
            el.style.gridRow = `${item.row + 1} / span ${item.size}`;
            const label = cat && cat.itemName ? cat.itemName : `Item #${item.vnum}`;
            el.title = `${label} (ID: ${item.vnum}) · x${item.count} · ${item.size} slot(s)`;

            const iconHtml = cat && cat.iconFile
                ? `<img src="assets/img/${escapeHtml(cat.iconFile)}" alt="${escapeHtml(label)}" loading="lazy" decoding="async">`
                : '<span class="devtool-mini-icon-fallback">📦</span>';

            el.innerHTML = `
                ${iconHtml}
                ${item.count > 1 ? `<span class="m2-shop-item-count">${item.count}</span>` : ''}
                ${item.size > 1 ? `<span class="m2-shop-item-size">${item.size}s</span>` : ''}
            `;

            el.addEventListener('click', (ev) => {
                ev.stopPropagation();
                state.selectedUid = state.selectedUid === item.uid ? null : item.uid;
                renderAll();
            });

            el.addEventListener('dragstart', (ev) => {
                state.draggingUid = item.uid;
                state.selectedUid = item.uid;
                el.classList.add('dragging');
                ev.dataTransfer.effectAllowed = 'move';
                ev.dataTransfer.setData('text/plain', String(item.uid));
            });

            el.addEventListener('dragend', () => {
                state.draggingUid = null;
                el.classList.remove('dragging');
                shopGrid.querySelectorAll('.drag-ok, .drag-bad').forEach(c => c.classList.remove('drag-ok', 'drag-bad'));
            });

            shopGrid.appendChild(el);
        });
    }

    function renderInspector() {
        const sel = state.items.find(it => it.uid === state.selectedUid);
        if (!sel) {
            inspector.innerHTML = `
                <div class="shop-inspector-empty">
                    <span>👆</span>
                    <p>Clique em qualquer item na grade ao lado para editar <strong>quantidade</strong>, <strong>tamanho (1–3 slots)</strong> ou remover.</p>
                </div>
            `;
            return;
        }

        const cat = catalogById.get(String(sel.vnum));
        const name = cat && cat.itemName ? cat.itemName : `Item #${sel.vnum}`;
        const slotIdx = sel.row * SHOP_COLS + sel.col;
        const iconHtml = cat && cat.iconFile
            ? `<img src="assets/img/${escapeHtml(cat.iconFile)}" width="44" height="44" alt="">`
            : '<span class="devtool-mini-icon-fallback">📦</span>';

        inspector.innerHTML = `
            <div class="shop-insp-head">
                <div class="shop-insp-icon">${iconHtml}</div>
                <div class="shop-insp-meta">
                    <strong>${escapeHtml(name)}</strong>
                    <span>VNUM: <code>${sel.vnum}</code> · Slot <code>${slotIdx}</code></span>
                </div>
            </div>

            <div class="creator-field">
                <label class="flag-io-label" for="shop-insp-count">Quantidade (<code>count</code> — 1 a 200)</label>
                <input type="number" min="1" max="200" step="1" id="shop-insp-count" class="flag-num-input" value="${sel.count}">
            </div>

            <div class="creator-field">
                <label class="flag-io-label" for="shop-insp-size">Tamanho Vertical (<code>size</code>)</label>
                <select id="shop-insp-size" class="creator-select">
                    <option value="1" ${sel.size === 1 ? 'selected' : ''}>1 slot (Poções, Acessórios, Materiais)</option>
                    <option value="2" ${sel.size === 2 ? 'selected' : ''}>2 slots (Espadas, Arcos, Armaduras)</option>
                    <option value="3" ${sel.size === 3 ? 'selected' : ''}>3 slots (Lanças / Armas 2 Mãos)</option>
                </select>
            </div>

            <div class="shop-insp-actions">
                <button type="button" id="shop-insp-dup" class="flags-action-btn">⧉ Duplicar</button>
                <button type="button" id="shop-insp-rm" class="flags-action-btn flags-action-danger">✕ Remover</button>
            </div>
        `;

        document.getElementById("shop-insp-count").addEventListener('input', (e) => {
            sel.count = Math.max(1, Math.min(200, parseInt(e.target.value, 10) || 1));
            renderGrid();
            renderSql();
        });

        document.getElementById("shop-insp-size").addEventListener('change', (e) => {
            const newSize = Math.max(1, Math.min(3, parseInt(e.target.value, 10) || 1));
            if (canPlace(sel.col, sel.row, newSize, sel.uid)) {
                sel.size = newSize;
            } else {
                const newPos = findFirstFreeSlot(newSize, sel.uid);
                if (newPos) {
                    sel.size = newSize;
                    sel.col = newPos.col;
                    sel.row = newPos.row;
                } else {
                    showToast('Sem espaço vertical para ', `${newSize} slots`, '!');
                    e.target.value = String(sel.size);
                    return;
                }
            }
            renderAll();
        });

        document.getElementById("shop-insp-dup").addEventListener('click', () => {
            if (addItemToShop(sel.vnum, sel.count, sel.size)) {
                renderAll();
            }
        });

        document.getElementById("shop-insp-rm").addEventListener('click', () => {
            state.items = state.items.filter(it => it.uid !== sel.uid);
            state.selectedUid = null;
            renderAll();
        });
    }

    function buildSql() {
        const shopId = Math.max(1, parseInt(state.shopVnum, 10) || 1);
        const npcId = Math.max(1, parseInt(state.npcVnum, 10) || 9001);
        const safeName = String(state.shopName || 'Loja NPC').replace(/'/g, "''");

        const sorted = [...state.items].sort((a, b) => (a.row * SHOP_COLS + a.col) - (b.row * SHOP_COLS + b.col));
        const lines = [];

        if (state.includeShopHeader) {
            lines.push(`-- Cabeçalho da loja em player.shop`);
            lines.push(`REPLACE INTO player.shop (vnum, name, npc_vnum) VALUES (${shopId}, '${safeName}', ${npcId});`);
            lines.push('');
        }

        if (state.includeDelete) {
            lines.push(`-- Limpar itens anteriores da loja #${shopId}`);
            lines.push(`DELETE FROM player.shop_item WHERE shop_vnum = ${shopId};`);
            lines.push('');
        }

        if (sorted.length === 0) {
            lines.push(`-- Adicione itens na grade 5x8 para gerar os INSERTs em player.shop_item`);
            return lines.join('\n');
        }

        lines.push(`-- Itens da loja #${shopId} (${sorted.length} itens, ${getUsedSlotsCount()}/${SHOP_TOTAL_SLOTS} slots)`);
        sorted.forEach(it => {
            const cat = catalogById.get(String(it.vnum));
            const slotIdx = it.row * SHOP_COLS + it.col;
            const cmt = state.includeComments
                ? ` -- ${cat && cat.itemName ? cat.itemName : `Item #${it.vnum}`} (slot ${slotIdx}, ${it.size}s)`
                : '';
            lines.push(`INSERT INTO player.shop_item (shop_vnum, item_vnum, count) VALUES (${shopId}, ${it.vnum}, ${it.count});${cmt}`);
        });

        return lines.join('\n');
    }

    function renderSql() {
        const used = getUsedSlotsCount();
        slotsBadge.textContent = `${used} / ${SHOP_TOTAL_SLOTS} slots`;
        itemsCountBadge.textContent = `${state.items.length} ${state.items.length === 1 ? 'item' : 'itens'}`;
        shopFrameTitle.textContent = state.shopName || 'Loja NPC';
        shopFrameTag.textContent = `#${state.shopVnum}`;
        sqlOutputEl.textContent = buildSql();
        updateHeader();
    }

    function renderAll() {
        renderGrid();
        renderInspector();
        renderSql();
    }

    // Autocomplete do catálogo
    function updateSuggest() {
        const results = searchCatalog(itemSearchInput.value, 10);
        itemSuggest.replaceChildren();
        if (!results.length) { itemSuggest.classList.add('hidden'); return; }
        results.forEach(it => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'creator-suggest-item';
            const icon = it.iconFile
                ? `<img src="assets/img/${escapeHtml(it.iconFile)}" alt="" width="24" height="24" loading="lazy" decoding="async">`
                : '<span class="devtool-mini-icon-fallback">📦</span>';
            const sz = inferItemSize(it);
            btn.innerHTML = `${icon}<span class="creator-suggest-name">${escapeHtml(it.itemName || `#${it.displayId}`)}</span><span class="creator-suggest-id">#${it.displayId} · ${sz}s</span>`;
            btn.addEventListener('mousedown', (ev) => {
                ev.preventDefault();
                if (addItemToShop(it.displayId, 1, sz)) {
                    itemSearchInput.value = '';
                    renderAll();
                    showToast('Adicionado: ', it.itemName || `#${it.displayId}`, '');
                }
                itemSuggest.classList.add('hidden');
            });
            itemSuggest.appendChild(btn);
        });
        itemSuggest.classList.remove('hidden');
    }

    itemSearchInput.addEventListener('input', updateSuggest);
    itemSearchInput.addEventListener('focus', updateSuggest);
    itemSearchInput.addEventListener('blur', () => setTimeout(() => itemSuggest.classList.add('hidden'), 150));

    function applyPreset(key) {
        const p = PRESETS[key];
        if (!p) return;
        state.shopVnum = p.shopVnum;
        state.npcVnum = p.npcVnum;
        state.shopName = p.shopName;
        state.items = [];
        state.selectedUid = null;
        shopVnumInput.value = p.shopVnum;
        npcVnumInput.value = p.npcVnum;
        shopNameInput.value = p.shopName;
        p.items.forEach(it => addItemToShop(it.vnum, it.count, it.size));
        state.selectedUid = null;
        renderAll();
        showToast('Loja preset ', p.shopName, ' carregada!');
    }

    // Eventos
    shopVnumInput.addEventListener('input', () => { state.shopVnum = Math.max(1, parseInt(shopVnumInput.value, 10) || 1); renderSql(); });
    npcVnumInput.addEventListener('input', () => { state.npcVnum = Math.max(1, parseInt(npcVnumInput.value, 10) || 9001); renderSql(); });
    shopNameInput.addEventListener('input', () => { state.shopName = shopNameInput.value; renderSql(); });
    optDelete.addEventListener('change', () => { state.includeDelete = optDelete.checked; renderSql(); });
    optHeader.addEventListener('change', () => { state.includeShopHeader = optHeader.checked; renderSql(); });
    optComments.addEventListener('change', () => { state.includeComments = optComments.checked; renderSql(); });

    document.getElementById("shop-preset-general").addEventListener('click', () => applyPreset('general'));
    document.getElementById("shop-preset-weapons").addEventListener('click', () => applyPreset('weapons'));
    document.getElementById("shop-preset-armors").addEventListener('click', () => applyPreset('armors'));
    document.getElementById("shop-clear-all").addEventListener('click', () => {
        state.items = [];
        state.selectedUid = null;
        renderAll();
        showToast('Grade da loja ', 'limpa', '!');
    });

    document.getElementById("shop-copy-btn").addEventListener('click', async () => {
        const ok = await copyToClipboard(buildSql());
        if (ok) showToast('SQL da loja ', `#${state.shopVnum}`, ' copiado!');
    });

    document.getElementById("shop-download-btn").addEventListener('click', () => {
        const fname = `shop_item_${state.shopVnum}.sql`;
        downloadTextFile(fname, buildSql());
        showToast('Arquivo ', fname, ' baixado!');
    });

    onTabActivate('shop', updateHeader);
    applyPreset('general');
});
