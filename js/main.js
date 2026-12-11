document.addEventListener("DOMContentLoaded", () => {
    const gallery = document.getElementById("gallery");
    const gallerySentinel = document.getElementById("gallery-sentinel");
    const gallerySentinelText = document.getElementById("gallery-sentinel-text");
    const galleryLoadMoreBtn = document.getElementById("gallery-load-more");
    const imageCount = document.getElementById("image-count");
    const tooltip = document.getElementById("custom-tooltip");
    const copyToast = document.getElementById("copy-toast");
    const backToTopBtn = document.getElementById("back-to-top");
    const filterBar = document.getElementById("filter-bar");
    const searchInput = document.getElementById("search-input");
    const searchClear = document.getElementById("search-clear");
    const emptyState = document.getElementById("empty-state");
    const emptyStateMessage = document.getElementById("empty-state-message");
    const emptyStateHint = document.getElementById("empty-state-hint");
    const emptyStateReset = document.getElementById("empty-state-reset");

    // Elementos das abas principais, painel de Comandos GM, Calc. Flags, Criador e Ferramentas Dev
    const tabItemsBtn = document.getElementById("tab-items");
    const tabMobsBtn = document.getElementById("tab-mobs");
    const tabGmBtn = document.getElementById("tab-gm");
    const tabFlagsBtn = document.getElementById("tab-flags");
    const tabCreatorBtn = document.getElementById("tab-creator");
    const tabDropsBtn = document.getElementById("tab-drops");
    const tabQuestsBtn = document.getElementById("tab-quests");
    const tabRefineBtn = document.getElementById("tab-refine");
    const tabShopBtn = document.getElementById("tab-shop");
    const tabItemsBadge = document.getElementById("tab-items-badge");
    const tabMobsBadge = document.getElementById("tab-mobs-badge");
    const tabGmBadge = document.getElementById("tab-gm-badge");
    const panelItems = document.getElementById("panel-items");
    const panelMobs = document.getElementById("panel-mobs");
    const panelGm = document.getElementById("panel-gm");
    const panelFlags = document.getElementById("panel-flags");
    const panelCreator = document.getElementById("panel-creator");
    const panelDrops = document.getElementById("panel-drops");
    const panelQuests = document.getElementById("panel-quests");
    const panelRefine = document.getElementById("panel-refine");
    const panelShop = document.getElementById("panel-shop");
    const gmQuickChips = document.getElementById("gm-quick-chips");
    const gmSearchInput = document.getElementById("gm-search-input");
    const gmSearchClear = document.getElementById("gm-search-clear");
    const gmFilterBar = document.getElementById("gm-filter-bar");
    const gmGrid = document.getElementById("gm-grid");
    const gmEmptyState = document.getElementById("gm-empty-state");
    const gmEmptyMessage = document.getElementById("gm-empty-message");
    const gmEmptyReset = document.getElementById("gm-empty-reset");
    const flagsGrid = document.getElementById("flags-grid");
    const flagsPresets = document.getElementById("flags-presets");
    const flagsCopyLinkBtn = document.getElementById("flags-copy-link");
    const flagsResetAllBtn = document.getElementById("flags-reset-all");
    const flagsGuideToggle = document.getElementById("flags-guide-toggle");
    const flagsGuide = document.getElementById("flags-guide");
    const flagsGuideClose = document.getElementById("flags-guide-close");
    const flagsGuideOk = document.getElementById("flags-guide-ok");
    const flagsGuideDemo = document.getElementById("flags-guide-demo");

    let activeMainTab = 'items';
    let lastItemsVisibleCount = 0;

    if (typeof images === "undefined") {
        imageCount.textContent = "Erro ao carregar lista de imagens.";
        return;
    }

    function normalizeText(str) {
        return str
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    // ── Definição das categorias ──────────────────────────────────────────────
    const CATEGORIES = [
        { id: 'all', label: 'Todos', icon: '🗂️', types: null },
        { id: 'weapon', label: 'Armas', icon: '⚔️', types: [1, 19] },
        { id: 'armor', label: 'Armaduras', icon: '🛡️', types: [2, 20] },
        { id: 'hair', label: 'Cabelos', icon: '💇', types: [28], subtype: 1 },
        { id: 'use', label: 'Usáveis', icon: '🧪', types: [3, 4, 16] },
        { id: 'material', label: 'Materiais', icon: '🪨', types: [5, 14] },
        { id: 'quest', label: 'Missão', icon: '📜', types: [18, 24] },
        { id: 'pet', label: 'Pets', icon: '🐾', types: [28, 27, 29], excludeTypeSubtype: { 28: 1 } },
        { id: 'special', label: 'Especial', icon: '✨', types: [6, 23, 34, 35, 36, 37] },
        { id: 'other', label: 'Outros', icon: '📦', types: [0, 8, 10, 12, 13, 15, 21, 22] },
    ];

    const CATEGORY_MAP = Object.fromEntries(
        CATEGORIES.map(cat => [cat.id, { ...cat, typeSet: cat.types ? new Set(cat.types) : null }])
    );

    // ── Gerar botões da barra de filtro ───────────────────────────────────────
    let activeFilter = 'all';
    let activeRawQuery = '';
    let activeNormQuery = '';
    const filterButtons = [];

    CATEGORIES.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = 'filter-btn' + (cat.id === 'all' ? ' active' : '');
        btn.dataset.filter = cat.id;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', cat.id === 'all' ? 'true' : 'false');
        btn.setAttribute('id', `filter-${cat.id}`);
        btn.innerHTML = `<span class="filter-icon">${cat.icon}</span><span class="filter-label">${cat.label}</span>`;

        btn.addEventListener('click', () => applyFilter(cat.id));
        filterBar.appendChild(btn);
        filterButtons.push(btn);
    });

    // ── Montar catálogo unificado a partir de imageList.js ────────────────────
    const catalogEntries = [];
    const seenNumericIds = new Set();

    images.forEach(entry => {
        if (typeof entry === 'string') {
            if (!entry.match(/\.(png|jpe?g|webp|gif)$/i)) return;

            const id = entry.substring(0, entry.lastIndexOf('.'));
            const isNum = !isNaN(id) && id.trim() !== '';
            let displayId = isNum ? parseInt(id, 10) : id;

            let itemName = (typeof itemNames !== 'undefined' && itemNames[displayId])
                ? itemNames[displayId]
                : null;
            const itemType = (typeof itemTypes !== 'undefined' && itemTypes[displayId] !== undefined)
                ? itemTypes[displayId]
                : null;
            const itemSubtype = (typeof itemSubtypes !== 'undefined' && itemSubtypes[displayId] !== undefined)
                ? itemSubtypes[displayId]
                : null;

            // Promove equipamentos +0 para +9 quando houver dados +9 em itemBaseStats
            if (isNum && itemName && /\+0$/.test(itemName) && typeof itemBaseStats !== 'undefined' && itemBaseStats[displayId + 9]) {
                displayId = displayId + 9;
                itemName = itemName.replace(/\+0$/, '+9');
            }

            if (isNum) seenNumericIds.add(displayId);

            catalogEntries.push({
                displayId,
                rawId: String(displayId),
                isNum,
                iconFile: entry,
                itemName,
                itemType,
                itemSubtype,
                meta: '',
            });
            return;
        }

        if (entry && typeof entry === 'object' && entry.id !== undefined) {
            const displayId = entry.id;
            if (seenNumericIds.has(displayId)) return;
            seenNumericIds.add(displayId);

            const itemName = (typeof itemNames !== 'undefined' && itemNames[displayId])
                ? itemNames[displayId]
                : (entry.name || null);
            const itemType = (typeof itemTypes !== 'undefined' && itemTypes[displayId] !== undefined)
                ? itemTypes[displayId]
                : 28;
            const itemSubtype = (typeof itemSubtypes !== 'undefined' && itemSubtypes[displayId] !== undefined)
                ? itemSubtypes[displayId]
                : 1;

            const metaParts = [];
            if (entry.cls) metaParts.push(entry.cls);
            if (entry.gender) metaParts.push(entry.gender === 'M' ? 'Masculino' : 'Feminino');
            if (entry.dur) metaParts.push(entry.dur);

            catalogEntries.push({
                displayId,
                rawId: String(displayId),
                isNum: true,
                iconFile: entry.icon || null,
                itemName,
                itemType,
                itemSubtype,
                meta: metaParts.join(' · '),
            });
        }
    });

    catalogEntries.sort((a, b) => {
        if (a.isNum && b.isNum) return a.displayId - b.displayId;
        if (a.isNum) return -1;
        if (b.isNum) return 1;
        return String(a.displayId).localeCompare(String(b.displayId));
    });

    // Template SVG reutilizável para cabelos sem ícone extraído em img/
    const hairPlaceholderTpl = document.createElement('div');
    hairPlaceholderTpl.className = 'item-placeholder-icon';
    hairPlaceholderTpl.setAttribute('aria-hidden', 'true');
    hairPlaceholderTpl.innerHTML = `
        <svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10 31c0-9 5.5-17 14-17s14 8 14 17"/>
            <path d="M8 31h32l-3 7H11l-3-7z"/>
            <path d="M17 16l7-7 7 7"/>
            <circle cx="24" cy="24" r="2.2" fill="currentColor"/>
        </svg>
    `;

    // ── Índice pré-computado em memória + renderização incremental em lotes ───
    const GALLERY_BATCH_SIZE = 80;
    const ABOVE_FOLD_COUNT = 24;
    let namedCount = 0;
    const indexedItems = [];

    catalogEntries.forEach((entry, idx) => {
        const { displayId, rawId, iconFile, itemName, itemType, itemSubtype, meta } = entry;

        if (itemName) namedCount++;

        indexedItems.push({
            idx,
            displayId,
            rawId,
            iconFile,
            itemName,
            meta,
            cardLabel: itemName || `#${displayId}`,
            idStr: String(displayId).toLowerCase(),
            rawIdStr: rawId.toLowerCase(),
            searchName: itemName ? normalizeText(itemName) : '',
            type: itemType,
            subtype: itemSubtype,
            tooltipHtml: null,
        });
    });

    let filteredItems = indexedItems;
    let renderedCount = 0;
    let itemsTabInitialized = false;
    let hoveredItemEl = null;
    let galleryObserver = null;

    function buildBaseStatsTooltipHtml(vnum) {
        if (typeof itemBaseStats === 'undefined' || !vnum) return '';
        const baseStats = itemBaseStats[vnum];
        if (!baseStats) return '';

        const lines = [];
        if (baseStats.l) {
            lines.push(`<span class="ingame-base-level">A partir do Nv. ${baseStats.l}</span>`);
        }
        if (baseStats.a) {
            lines.push(`<span class="ingame-base-stat">Valor de Ataque: ${baseStats.a[0]} - ${baseStats.a[1]}</span>`);
        }
        if (baseStats.m) {
            lines.push(`<span class="ingame-base-stat">Valor de Ataque Mágico: ${baseStats.m[0]} - ${baseStats.m[1]}</span>`);
        }
        if (baseStats.d) {
            lines.push(`<span class="ingame-base-stat">Defesa: ${baseStats.d}</span>`);
        }
        if (baseStats.p && baseStats.p.length > 0) {
            baseStats.p.forEach(([apType, apVal]) => {
                const def = ALL_ATTRS_BY_ID.get(apType) || NATIVE_APPLY_FALLBACK[apType];
                const name = def ? def.label : `Atributo #${apType}`;
                const unit = def ? def.unit : '';
                const sign = apVal >= 0 ? '+' : '';
                const negCls = apVal < 0 ? ' is-negative' : '';
                lines.push(`<span class="ingame-base-apply${negCls}">${escapeHtml(name)} ${sign}${apVal}${unit}</span>`);
            });
        }

        let html = '';
        if (lines.length > 0) {
            html += `<div class="tooltip-stats">${lines.join('')}</div>`;
        }
        if (baseStats.c) {
            const clsText = formatEquipableClasses(baseStats.c);
            if (clsText) {
                html += `<div class="tooltip-equip"><span class="ingame-equip-label">[Equipável]</span><span class="ingame-equip-classes">${escapeHtml(clsText)}</span></div>`;
            }
        }
        return html;
    }

    function getItemTooltipHtml(item) {
        if (item.tooltipHtml === null) {
            const safeName = item.itemName ? escapeHtml(item.itemName) : '';
            const safeMeta = item.meta ? `<span class="tooltip-meta">${escapeHtml(item.meta)}</span>` : '';
            const statsHtml = buildBaseStatsTooltipHtml(item.displayId);
            item.tooltipHtml = item.itemName
                ? `<span class="tooltip-name">${safeName}</span>${safeMeta}${statsHtml}<span class="tooltip-id">ID: ${item.displayId}</span><span class="tooltip-hint">Clique para copiar o ID</span>`
                : `${statsHtml}<span class="tooltip-id">ID: ${item.displayId}</span><span class="tooltip-hint">Clique para copiar o ID</span>`;
        }
        return item.tooltipHtml;
    }

    function createItemCard(item, isAboveFold) {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'gallery-item';
        itemDiv.dataset.idx = item.idx;
        itemDiv.dataset.id = item.displayId;
        itemDiv.dataset.name = item.itemName || '';
        itemDiv.dataset.type = item.type !== null ? item.type : 'unknown';
        if (item.subtype !== null) itemDiv.dataset.subtype = item.subtype;
        itemDiv.tabIndex = 0;
        itemDiv.setAttribute('role', 'button');
        itemDiv.setAttribute('aria-label', item.itemName ? `Copiar ID ${item.displayId} (${item.itemName})` : `Copiar ID ${item.displayId}`);
        if (!item.itemName) itemDiv.classList.add('no-name');

        if (item.iconFile) {
            const img = document.createElement('img');
            img.width = 64;
            img.height = 64;
            img.decoding = 'async';
            img.loading = isAboveFold ? 'eager' : 'lazy';
            img.alt = item.itemName ? `${item.itemName} (ID: ${item.displayId})` : `Item ${item.displayId}`;
            img.src = `assets/img/${item.iconFile}`;
            itemDiv.appendChild(img);
        } else {
            itemDiv.classList.add('has-placeholder');
            itemDiv.appendChild(hairPlaceholderTpl.cloneNode(true));
        }

        const nameLabel = document.createElement('span');
        nameLabel.className = 'item-label';
        nameLabel.textContent = item.cardLabel;

        itemDiv.appendChild(nameLabel);
        return itemDiv;
    }

    function updateSentinel() {
        if (!gallerySentinel) return;
        const total = filteredItems.length;
        const hasMore = renderedCount < total;
        gallerySentinel.classList.toggle('hidden', !hasMore);
        if (hasMore && gallerySentinelText) {
            gallerySentinelText.textContent = `Exibindo ${renderedCount.toLocaleString('pt-BR')} de ${total.toLocaleString('pt-BR')} itens`;
        }
    }

    function renderNextBatch() {
        if (renderedCount >= filteredItems.length) {
            updateSentinel();
            return;
        }

        const start = renderedCount;
        const end = Math.min(start + GALLERY_BATCH_SIZE, filteredItems.length);
        const frag = document.createDocumentFragment();

        for (let i = start; i < end; i++) {
            const isAboveFold = start === 0 && i < ABOVE_FOLD_COUNT;
            frag.appendChild(createItemCard(filteredItems[i], isAboveFold));
        }

        gallery.appendChild(frag);
        renderedCount = end;
        updateSentinel();

        // Re-observa o sentinela para telas muito altas onde o 1º lote ainda deixa o sentinela visível
        if (galleryObserver && gallerySentinel && renderedCount < filteredItems.length) {
            galleryObserver.unobserve(gallerySentinel);
            galleryObserver.observe(gallerySentinel);
        }
    }

    function resetAndRenderGallery(isSearchUpdate = false) {
        hoveredItemEl = null;
        tooltip.classList.add('hidden');
        gallery.classList.toggle('is-searching', isSearchUpdate || activeNormQuery.length > 0);
        gallery.replaceChildren();
        renderedCount = 0;
        itemsTabInitialized = true;

        if (filteredItems.length > 0) {
            renderNextBatch();
        } else {
            updateSentinel();
        }
    }

    if ('IntersectionObserver' in window && gallerySentinel) {
        galleryObserver = new IntersectionObserver((entries) => {
            for (let i = 0; i < entries.length; i++) {
                if (entries[i].isIntersecting && activeMainTab === 'items' && itemsTabInitialized) {
                    renderNextBatch();
                }
            }
        }, { rootMargin: '400px 0px' });
        galleryObserver.observe(gallerySentinel);
    }

    if (galleryLoadMoreBtn) {
        galleryLoadMoreBtn.addEventListener('click', () => {
            renderNextBatch();
        });
    }

    function positionTooltip(clientX, clientY) {
        const pad = 14;
        const w = tooltip.offsetWidth || 220;
        const h = tooltip.offsetHeight || 90;
        let x = clientX + pad;
        let y = clientY + pad;
        if (x + w > window.innerWidth - 10) x = Math.max(10, clientX - w - pad);
        if (y + h > window.innerHeight - 10) y = Math.max(10, clientY - h - pad);
        tooltip.style.left = `${x}px`;
        tooltip.style.top = `${y}px`;
    }

    // Event delegation para tooltips (substitui ~10.000 listeners individuais)
    gallery.addEventListener('mouseover', (e) => {
        const itemEl = e.target.closest('.gallery-item');
        if (!itemEl || !gallery.contains(itemEl)) return;
        if (itemEl === hoveredItemEl) return;
        hoveredItemEl = itemEl;
        const item = indexedItems[Number(itemEl.dataset.idx)];
        if (!item) return;
        tooltip.innerHTML = getItemTooltipHtml(item);
        tooltip.classList.remove('hidden');
        positionTooltip(e.clientX, e.clientY);
    });

    gallery.addEventListener('mousemove', (e) => {
        if (!hoveredItemEl) return;
        positionTooltip(e.clientX, e.clientY);
    });

    gallery.addEventListener('mouseout', (e) => {
        if (!hoveredItemEl) return;
        const related = e.relatedTarget;
        if (related && hoveredItemEl.contains(related)) return;
        hoveredItemEl = null;
        tooltip.classList.add('hidden');
    });

    // ── Copiar ID ao clicar no item ───────────────────────────────────────────
    let toastTimer = null;

    function fallbackCopyToClipboard(text) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        textarea.style.pointerEvents = 'none';
        document.body.appendChild(textarea);
        textarea.select();
        let success = false;
        try {
            success = document.execCommand('copy');
        } catch {
            success = false;
        }
        document.body.removeChild(textarea);
        return success;
    }

    async function copyToClipboard(text) {
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch {
                return fallbackCopyToClipboard(text);
            }
        }
        return fallbackCopyToClipboard(text);
    }

    function showToast(prefixText, highlightText, suffixText) {
        if (!copyToast) return;
        copyToast.replaceChildren();

        const iconSpan = document.createElement('span');
        iconSpan.className = 'copy-toast-icon';
        iconSpan.textContent = '✓';
        iconSpan.setAttribute('aria-hidden', 'true');

        const msgSpan = document.createElement('span');
        msgSpan.className = 'copy-toast-text';

        const prefix = document.createTextNode(prefixText);
        const idStrong = document.createElement('strong');
        idStrong.className = 'copy-toast-id';
        idStrong.textContent = highlightText;
        const suffix = document.createTextNode(suffixText);

        msgSpan.append(prefix, idStrong, suffix);
        copyToast.append(iconSpan, msgSpan);

        copyToast.classList.remove('hidden');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            copyToast.classList.add('hidden');
        }, 1800);
    }

    function flashCopiedElement(el) {
        if (!el) return;
        el.classList.remove('copied');
        void el.offsetWidth;
        el.classList.add('copied');

        clearTimeout(el._copiedTimer);
        el._copiedTimer = setTimeout(() => {
            el.classList.remove('copied');
        }, 650);
    }

    function showCopyFeedback(itemEl, id, itemName) {
        flashCopiedElement(itemEl);
        showToast('ID ', id, itemName ? ` (${itemName}) copiado!` : ' copiado!');
    }

    async function handleItemSelect(itemEl) {
        const id = itemEl.dataset.id;
        if (!id) return;
        const copied = await copyToClipboard(id);
        if (copied) {
            showCopyFeedback(itemEl, id, itemEl.dataset.name);
        }
    }

    gallery.addEventListener('click', (e) => {
        const itemEl = e.target.closest('.gallery-item');
        if (!itemEl || !gallery.contains(itemEl)) return;
        handleItemSelect(itemEl);
    });

    gallery.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const itemEl = e.target.closest('.gallery-item');
        if (!itemEl || !gallery.contains(itemEl)) return;
        e.preventDefault();
        handleItemSelect(itemEl);
    });

    // ── Lógica de filtro + busca performática ─────────────────────────────────
    function matchesCategory(item, category) {
        if (!category || category.typeSet === null) return true;
        if (item.type === null || !category.typeSet.has(item.type)) return false;
        if (category.subtype !== undefined && item.subtype !== category.subtype) return false;
        if (category.excludeTypeSubtype && category.excludeTypeSubtype[item.type] === item.subtype) return false;
        return true;
    }

    function updateVisibility(isSearchUpdate = false) {
        const category = CATEGORY_MAP[activeFilter];
        const query = activeNormQuery;
        const hasQuery = query.length > 0;

        if (activeFilter === 'all' && !hasQuery) {
            filteredItems = indexedItems;
        } else {
            const nextFiltered = [];
            for (let i = 0; i < indexedItems.length; i++) {
                const item = indexedItems[i];
                const matchesCat = matchesCategory(item, category);
                if (!matchesCat) continue;
                const matchesQuery = !hasQuery
                    || item.idStr.includes(query)
                    || item.rawIdStr.includes(query)
                    || (item.searchName !== '' && item.searchName.includes(query));
                if (matchesQuery) nextFiltered.push(item);
            }
            filteredItems = nextFiltered;
        }

        resetAndRenderGallery(isSearchUpdate);
        updateCount(activeFilter, filteredItems.length);
        updateEmptyState(filteredItems.length);
    }

    function ensureItemsRendered() {
        if (itemsTabInitialized) return;
        updateVisibility(false);
    }

    function updateEmptyState(visibleCount) {
        if (!emptyState) return;

        const isEmpty = visibleCount === 0;
        emptyState.classList.toggle('hidden', !isEmpty);
        gallery.classList.toggle('is-empty', isEmpty);

        if (!isEmpty) return;

        const cat = CATEGORY_MAP[activeFilter];
        if (activeRawQuery) {
            emptyStateMessage.textContent = `Nenhum item encontrado para "${activeRawQuery}".`;
            if (activeFilter !== 'all' && cat) {
                emptyStateHint.textContent = `Sem resultados na categoria ${cat.label}. Tente limpar o filtro para buscar em todos os itens.`;
                emptyStateReset.textContent = 'Limpar busca e filtro';
            } else {
                emptyStateHint.textContent = 'Verifique a ortografia ou tente buscar por outro nome ou ID.';
                emptyStateReset.textContent = 'Limpar busca';
            }
        } else {
            emptyStateMessage.textContent = 'Nenhum item encontrado nesta categoria.';
            emptyStateHint.textContent = '';
            emptyStateReset.textContent = 'Mostrar todos';
        }
    }

    function applyFilter(categoryId) {
        if (categoryId === activeFilter || !CATEGORY_MAP[categoryId]) return;
        activeFilter = categoryId;

        // Atualizar estado dos botões
        for (let i = 0; i < filterButtons.length; i++) {
            const btn = filterButtons[i];
            const isActive = btn.dataset.filter === categoryId;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        }

        updateVisibility(false);

        // Persistir filtro na URL (hash)
        history.replaceState(null, '', categoryId === 'all' ? ' ' : `#${categoryId}`);
    }

    function applySearch(rawValue) {
        const trimmed = rawValue.trim();
        const normalized = normalizeText(trimmed);

        if (normalized === activeNormQuery && trimmed === activeRawQuery) return;
        activeRawQuery = trimmed;
        activeNormQuery = normalized;

        updateVisibility(true);
    }

    function updateCount(categoryId, visibleCount) {
        lastItemsVisibleCount = visibleCount;
        if (activeMainTab !== 'items') return;

        const total = indexedItems.length;
        const cat = CATEGORY_MAP[categoryId];

        if (activeRawQuery) {
            const label = visibleCount === 1 ? 'Item encontrado' : 'Itens encontrados';
            if (categoryId === 'all') {
                imageCount.textContent = `${visibleCount} ${label}`;
            } else {
                imageCount.textContent = `${visibleCount} ${label}  ·  ${cat.icon} ${cat.label}`;
            }
            return;
        }

        if (categoryId === 'all') {
            imageCount.textContent = `${total} Itens  ·  ${namedCount} nomeados`;
        } else {
            imageCount.textContent = `${visibleCount} Itens  ·  ${cat.icon} ${cat.label}`;
        }
    }

    // ── Eventos da barra de busca (debounce + requestAnimationFrame) ──────────
    let searchDebounceTimer = null;
    let searchRafId = null;

    function scheduleSearch(value, immediate = false) {
        clearTimeout(searchDebounceTimer);
        if (searchRafId !== null) {
            cancelAnimationFrame(searchRafId);
            searchRafId = null;
        }

        const run = () => {
            searchRafId = requestAnimationFrame(() => {
                searchRafId = null;
                applySearch(value);
            });
        };

        if (immediate) {
            run();
        } else {
            searchDebounceTimer = setTimeout(run, 120);
        }
    }

    function clearSearch(focusInput = true) {
        if (searchInput) {
            searchInput.value = '';
            if (focusInput) searchInput.focus();
        }
        if (searchClear) searchClear.classList.add('hidden');
        scheduleSearch('', true);
    }

    if (searchInput) {
        searchInput.addEventListener('input', () => {
            const val = searchInput.value;
            if (searchClear) searchClear.classList.toggle('hidden', val === '');
            scheduleSearch(val, val.trim() === '');
        });

        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && searchInput.value !== '') {
                e.preventDefault();
                clearSearch(true);
            }
        });
    }

    if (searchClear) {
        searchClear.addEventListener('click', () => clearSearch(true));
    }

    if (emptyStateReset) {
        emptyStateReset.addEventListener('click', () => {
            const hadCategory = activeFilter !== 'all';
            if (searchInput) searchInput.value = '';
            if (searchClear) searchClear.classList.add('hidden');
            activeRawQuery = '';
            activeNormQuery = '';

            if (hadCategory) {
                applyFilter('all');
            } else {
                updateVisibility(true);
            }
            if (searchInput) searchInput.focus();
        });
    }

    // ══════════════════════════════════════════════════════════════════════════
    // ── ABA 2: COMANDOS DE GM (METIN2) ───────────────────────────────────────
    // ══════════════════════════════════════════════════════════════════════════
    const GM_CATEGORIES = [
        { id: 'all',        label: 'Todos',              icon: '📜' },
        { id: 'items',      label: 'Itens & Inventário', icon: '🎒' },
        { id: 'character',  label: 'Personagem & Skills',icon: '👤' },
        { id: 'teleport',   label: 'Teleporte & Mapas',  icon: '🗺️' },
        { id: 'mobs',       label: 'Mobs, Bosses & Clima',icon: '🐉' },
        { id: 'moderation', label: 'Moderação & Avisos', icon: '🛡️' },
        { id: 'server',     label: 'Servidor & Guildas', icon: '⚙️' },
    ];

    const GM_CATEGORY_MAP = Object.fromEntries(GM_CATEGORIES.map(c => [c.id, c]));

    const GM_COMMANDS = [
        // ── Itens & Inventário ────────────────────────────────────────────────
        {
            cmd: '/i <id> [qtd]',
            copy: '/i ',
            aliases: ['/item'],
            cat: 'items',
            desc: 'Cria e envia o item do ID informado diretamente para o seu inventário. Se omitir a quantidade, cria 1 unidade.',
            example: '/i 19 1',
            exampleDesc: 'Cria 1 Espada+9',
        },
        {
            cmd: '/ip',
            copy: '/ip',
            aliases: ['/ipurge'],
            cat: 'items',
            desc: 'Apaga permanentemente todos os itens que estiverem no seu inventário atual.',
            danger: true,
            quick: true,
            quickLabel: 'Limpar inventário',
        },
        {
            cmd: '/set <nome> gold <valor>',
            copy: '/set ',
            cat: 'items',
            desc: 'Adiciona ou remove Yang (moeda do jogo) diretamente na carteira do jogador especificado.',
            example: '/set Guerreiro gold 10000000',
            exampleDesc: 'Adiciona 10kk de Yang',
        },
        {
            cmd: '/polyitem <id_mob>',
            copy: '/polyitem ',
            cat: 'items',
            desc: 'Cria um Mármore de Transformação no seu inventário correspondente ao ID do monstro escolhido.',
            example: '/polyitem 501',
            exampleDesc: 'Mármore de Soldado Juramento Branco',
        },
        {
            cmd: '/full_set',
            copy: '/full_set',
            aliases: ['/item_full_set'],
            cat: 'items',
            desc: 'Equipa automaticamente um conjunto completo de itens de alto nível para a sua classe.',
        },
        {
            cmd: '/add_attr <id_bônus> <valor>',
            copy: '/add_attr ',
            cat: 'items',
            desc: 'Adiciona um atributo/bônus específico diretamente no item equipado sem precisar rodar no ferreiro.',
            example: '/add_attr 1 2000',
            exampleDesc: 'Adiciona +2000 HP Máx.',
        },
        {
            cmd: '/add_rare_attr',
            copy: '/add_rare_attr',
            aliases: ['/change_rare_attr'],
            cat: 'items',
            desc: 'Insere (/add_rare_attr) ou altera (/change_rare_attr) os 6º e 7º bônus raros do item.',
        },

        // ── Personagem & Skills ───────────────────────────────────────────────
        {
            cmd: '/inv',
            copy: '/inv',
            aliases: ['/in', '/invisibility'],
            cat: 'character',
            desc: 'Ativa ou desativa a invisibilidade total de GM, impedindo que jogadores e monstros vejam ou selecionem você.',
            quick: true,
            quickLabel: 'Invisibilidade',
        },
        {
            cmd: '/cooltime',
            copy: '/cooltime',
            cat: 'character',
            desc: 'Remove o tempo de recarga (delay) de todas as habilidades e poções, permitindo usar skills sem intervalo de espera.',
        },
        {
            cmd: '/all_skill_master',
            copy: '/all_skill_master',
            cat: 'character',
            desc: 'Coloca todas as habilidades do seu personagem direto em Perfect Master (P) instantaneamente.',
        },
        {
            cmd: '/r',
            copy: '/r',
            cat: 'character',
            desc: 'Restaura instantaneamente 100% da sua Vida (HP), Mana (SP) e Estamina.',
            quick: true,
            quickLabel: 'Curar HP/SP',
        },
        {
            cmd: '/level <nível>',
            copy: '/level ',
            cat: 'character',
            desc: 'Define imediatamente o nível do seu próprio personagem.',
            example: '/level 99',
            exampleDesc: 'Sobe para o nível 99',
        },
        {
            cmd: '/a <nome> <nível>',
            copy: '/a ',
            cat: 'character',
            desc: 'Altera instantaneamente o nível de outro jogador online no servidor.',
            example: '/a Jogador 75',
            exampleDesc: 'Define nível 75 para o jogador',
        },
        {
            cmd: '/set <nome> exp <valor>',
            copy: '/set ',
            cat: 'character',
            desc: 'Concede pontos de experiência (EXP) ao personagem informado.',
            example: '/set Jogador exp 5000000',
        },
        {
            cmd: '/set <nome> align <valor>',
            copy: '/set ',
            cat: 'character',
            desc: 'Modifica os pontos de Karma/Rank (alinhamento positivo ou negativo) do jogador.',
            example: '/set Jogador align 20000',
            exampleDesc: 'Define rank Cavaleiro',
        },
        {
            cmd: '/set <nome> max_hp <valor>',
            copy: '/set ',
            aliases: ['/set <nome> max_sp <valor>'],
            cat: 'character',
            desc: 'Altera o HP máximo (ou SP máximo com max_sp) do jogador informado.',
            example: '/set Jogador max_hp 30000',
        },
        {
            cmd: '/setsk <id_skill> <nível>',
            copy: '/setsk ',
            cat: 'character',
            desc: 'Define o nível de uma habilidade sua (20 = M1, 30 = G1, 59 = Perfeita/P).',
            example: '/setsk 1 59',
            exampleDesc: 'Coloca Corte Triplo em P',
        },
        {
            cmd: '/setskillother <nome> <id_skill> <nível>',
            copy: '/setskillother ',
            cat: 'character',
            desc: 'Altera o nível de uma habilidade específica para outro jogador.',
            example: '/setskillother Jogador 4 59',
            exampleDesc: 'Aura da Espada em P',
        },
        {
            cmd: '/horse_level <nome> <nível>',
            copy: '/horse_level ',
            cat: 'character',
            desc: 'Define o nível do cavalo de um jogador (1 = Iniciante, 11 = Armado, 21 = Militar).',
            example: '/horse_level Jogador 21',
            exampleDesc: 'Ativa Cavalo Militar',
        },
        {
            cmd: '/horse_summon',
            copy: '/horse_summon',
            cat: 'character',
            desc: 'Invoca imediatamente o seu cavalo ao seu lado sem precisar do livro de chamada.',
        },
        {
            cmd: '/horse_ride',
            copy: '/horse_ride',
            cat: 'character',
            desc: 'Invoca e monta automaticamente no seu cavalo em um único comando.',
        },
        {
            cmd: '/poly <id_mob>',
            copy: '/poly ',
            cat: 'character',
            desc: 'Transforma seu personagem na aparência de um monstro ou NPC. Use /poly 0 ou /poly 1 para voltar ao normal.',
            example: '/poly 1093',
            exampleDesc: 'Transforma no Ceifador da Morte',
        },
        {
            cmd: '/mspd <0-1000>',
            copy: '/mspd ',
            cat: 'character',
            desc: 'Aumenta temporariamente a velocidade de movimento do seu personagem.',
            example: '/mspd 300',
        },

        // ── Teleporte & Mapas ─────────────────────────────────────────────────
        {
            cmd: '/warp <nome>',
            copy: '/warp ',
            cat: 'teleport',
            desc: 'Teletransporta você imediatamente para a posição atual de outro jogador.',
            example: '/warp Jogador',
        },
        {
            cmd: '/warp <coord_x> <coord_y>',
            copy: '/warp ',
            cat: 'teleport',
            desc: 'Teletransporta você para coordenadas globais (X e Y) exatas de qualquer mapa.',
            example: '/warp 4693 9642',
            exampleDesc: 'Vai para Vila 1 Shinsoo',
        },
        {
            cmd: '/transfer <nome>',
            copy: '/transfer ',
            aliases: ['/t', '/tra'],
            cat: 'teleport',
            desc: 'Puxa e teletransporta o jogador informado diretamente para o seu lado.',
            example: '/transfer Jogador',
        },
        {
            cmd: '/goto <mapa>',
            copy: '/goto ',
            cat: 'teleport',
            desc: 'Teletransporta para um mapa usando o nome interno ou índice do mapa.',
            example: '/goto oxevent',
        },
        {
            cmd: '/go a1',
            copy: '/go a1',
            aliases: ['/go a3'],
            cat: 'teleport',
            desc: 'Teleporta para a Vila 1 do Império Shinsoo (Vermelho). Use /go a3 para a Vila 2.',
        },
        {
            cmd: '/go b1',
            copy: '/go b1',
            aliases: ['/go b3'],
            cat: 'teleport',
            desc: 'Teleporta para a Vila 1 do Império Chunjo (Amarelo). Use /go b3 para a Vila 2.',
        },
        {
            cmd: '/go c1',
            copy: '/go c1',
            aliases: ['/go c3'],
            cat: 'teleport',
            desc: 'Teleporta para a Vila 1 do Império Jinno (Azul). Use /go c3 para a Vila 2.',
        },
        {
            cmd: '/go d',
            copy: '/go d',
            aliases: ['/go f', '/go s', '/go t'],
            cat: 'teleport',
            desc: 'Atalhos para mapas neutros: /go d (Deserto), /go f (Terra de Fogo), /go s (Montanha Sohan) e /go t (Vale dos Orcs).',
        },
        {
            cmd: '/go m',
            copy: '/go m',
            aliases: ['/go tr', '/go trent2', '/go ox'],
            cat: 'teleport',
            desc: 'Atalhos avançados: /go m (Templo Hwang), /go tr (Floresta), /go trent2 (Bosque Vermelho) e /go ox (Arena OX).',
        },

        // ── Mobs, Bosses & Clima ──────────────────────────────────────────────
        {
            cmd: '/m <id_mob> [qtd]',
            copy: '/m ',
            aliases: ['/mob'],
            cat: 'mobs',
            desc: 'Invoca um monstro, boss, Pedra Metin ou NPC na sua frente. Informe a quantidade para múltiplos spawns.',
            example: '/m 8027 3',
            exampleDesc: 'Invoca 3 Metins Jeon-Un',
        },
        {
            cmd: '/ma <id_mob> [qtd]',
            copy: '/ma ',
            cat: 'mobs',
            desc: 'Invoca uma versão agressiva do monstro que ataca jogadores automaticamente ao avistá-los.',
            example: '/ma 1093 1',
        },
        {
            cmd: '/mc <id_mob> [qtd]',
            copy: '/mc ',
            cat: 'mobs',
            desc: 'Invoca um monstro em modo passivo (não agressivo), útil para testes e eventos controlados.',
        },
        {
            cmd: '/mm <id_mob> [qtd]',
            copy: '/mm ',
            cat: 'mobs',
            desc: 'Espalha o monstro ou Pedra Metin em posições aleatórias pelo mapa atual (ideal para eventos de caça).',
            example: '/mm 8027 15',
            exampleDesc: 'Espalha 15 Metins no mapa',
        },
        {
            cmd: '/purge',
            copy: '/purge',
            aliases: ['/p'],
            cat: 'mobs',
            desc: 'Remove monstros e Metins nas proximidades do seu personagem sem conceder EXP ou drops.',
            quick: true,
            quickLabel: 'Limpar mobs perto',
        },
        {
            cmd: '/purge all',
            copy: '/purge all',
            cat: 'mobs',
            desc: 'Limpa todos os monstros e NPCs da área ampla do mapa atual de uma só vez.',
            danger: true,
        },
        {
            cmd: '/weak',
            copy: '/weak',
            aliases: ['/weak all'],
            cat: 'mobs',
            desc: 'Reduz o HP dos monstros ao seu redor para 1 ponto de vida (com "all", aplica no mapa inteiro).',
        },
        {
            cmd: '/pull all',
            copy: '/pull all',
            cat: 'mobs',
            desc: 'Atrai todos os monstros próximos diretamente até a sua posição atual.',
        },
        {
            cmd: '/aggregate',
            copy: '/aggregate',
            aliases: ['/pull_monster'],
            cat: 'mobs',
            desc: 'Super Capa de Bravura de GM: puxa instantaneamente todos os monstros do mapa para a sua posição.',
        },
        {
            cmd: '/regen',
            copy: '/regen',
            cat: 'mobs',
            desc: 'Força o respawn/regeneração imediata dos grupos de monstros configurados no mapa atual.',
        },
        {
            cmd: '/eclipse <0|1>',
            copy: '/eclipse 1',
            cat: 'mobs',
            desc: 'Liga (1) ou desliga (0) o Modo Noite no servidor inteiro instantaneamente.',
            example: '/eclipse 1',
            exampleDesc: 'Ativa Modo Noite',
        },
        {
            cmd: '/x <1|2>',
            copy: '/x 1',
            aliases: ['/x1', '/x2'],
            cat: 'mobs',
            desc: 'Altera o ciclo de iluminação do servidor: 1 ativa modo Noite e 2 retorna para Dia.',
            example: '/x 1',
            exampleDesc: 'Ativa modo Noite',
        },
        {
            cmd: '/xmas_snow <0|1>',
            copy: '/xmas_snow 1',
            cat: 'mobs',
            desc: 'Ativa (1) ou desativa (0) o efeito climático de neve caindo em todo o servidor.',
            example: '/xmas_snow 1',
            exampleDesc: 'Liga a neve no servidor',
        },
        {
            cmd: '/xmas_boom <0|1>',
            copy: '/xmas_boom 1',
            cat: 'mobs',
            desc: 'Solta fogos de artifício no céu para todos os jogadores (1 ativa, 0 desativa).',
            example: '/xmas_boom 1',
            exampleDesc: 'Ativa fogos de artifício',
        },

        // ── Moderação & Avisos ────────────────────────────────────────────────
        {
            cmd: '/n <mensagem>',
            copy: '/n ',
            aliases: ['/notice'],
            cat: 'moderation',
            desc: 'Envia um aviso global no chat/topo da tela visível para todos os jogadores online no servidor.',
            example: '/n Evento Metin começando no Deserto!',
        },
        {
            cmd: '/b <mensagem>',
            copy: '/b ',
            aliases: ['/big_notice'],
            cat: 'moderation',
            desc: 'Exibe um anúncio destacado em banner grande no centro da tela para todos os jogadores.',
            example: '/b Manutenção programada em 10 minutos.',
        },
        {
            cmd: '/notice_map <mensagem>',
            copy: '/notice_map ',
            cat: 'moderation',
            desc: 'Envia um aviso restrito apenas aos jogadores que estão no mesmo mapa que você.',
        },
        {
            cmd: '/who',
            copy: '/who',
            aliases: ['/w'],
            cat: 'moderation',
            desc: 'Mostra o total de jogadores online no servidor, dividido por Império (Shinsoo, Chunjo e Jinno).',
            quick: true,
            quickLabel: 'Jogadores online',
        },
        {
            cmd: '/u',
            copy: '/u',
            aliases: ['/user'],
            cat: 'moderation',
            desc: 'Lista os nomes e quantidade de jogadores online presentes especificamente no mapa atual.',
        },
        {
            cmd: '/block_chat <nome> <tempo>',
            copy: '/block_chat ',
            cat: 'moderation',
            desc: 'Silencia (muta) o chat de um jogador pelo período informado (use segundos ou sufixos como 30m, 1h).',
            example: '/block_chat Jogador 1h',
            exampleDesc: 'Silencia por 1 hora',
        },
        {
            cmd: '/block_chat_list',
            copy: '/block_chat_list',
            cat: 'moderation',
            desc: 'Exibe a lista de todos os jogadores que estão atualmente com o chat silenciado.',
        },
        {
            cmd: '/dc <nome>',
            copy: '/dc ',
            cat: 'moderation',
            desc: 'Desconecta (kicka) imediatamente o jogador especificado do servidor.',
            example: '/dc Jogador',
            danger: true,
        },
        {
            cmd: '/kill <nome>',
            copy: '/kill ',
            cat: 'moderation',
            desc: 'Mata instantaneamente o personagem do jogador informado.',
            example: '/kill Jogador',
            danger: true,
        },
        {
            cmd: '/stun <nome>',
            copy: '/stun ',
            aliases: ['/slow <nome>'],
            cat: 'moderation',
            desc: 'Aplica atordoamento (/stun) ou lentidão (/slow) no jogador alvo.',
            example: '/stun Jogador',
        },

        // ── Servidor & Guildas ────────────────────────────────────────────────
        {
            cmd: '/reload a',
            copy: '/reload a',
            cat: 'server',
            desc: 'Recarrega a tabela de contas/privilégios de GM em tempo real sem precisar reiniciar o servidor.',
            quick: true,
            quickLabel: 'Recarregar GMs',
        },
        {
            cmd: '/reload p',
            copy: '/reload p',
            cat: 'server',
            desc: 'Recarrega tabelas de banco de dados (item_proto, mob_proto e shops) dinamicamente.',
        },
        {
            cmd: '/reload q',
            copy: '/reload q',
            cat: 'server',
            desc: 'Recarrega todas as quests e scripts de NPCs sem desconectar os jogadores.',
        },
        {
            cmd: '/gwlist',
            copy: '/gwlist',
            cat: 'server',
            desc: 'Lista todas as guerras de guildas em andamento com seus respectivos IDs.',
        },
        {
            cmd: '/gwstop <id_guerra>',
            copy: '/gwstop ',
            aliases: ['/gwcancel'],
            cat: 'server',
            desc: 'Encerra uma guerra de guilda específica pelo ID (ou cancela todas com /gwcancel).',
        },
        {
            cmd: '/shutdown',
            copy: '/shutdown',
            cat: 'server',
            desc: 'Inicia o desligamento seguro do servidor (desconecta jogadores e salva dados antes de fechar os núcleos).',
            danger: true,
        },
    ];

    function formatCommandSyntax(cmd) {
        return escapeHtml(cmd)
            .replace(/&lt;[^&]+&gt;/g, m => `<span class="param-req">${m}</span>`)
            .replace(/\[[^\]]+\]/g, m => `<span class="param-opt">${m}</span>`);
    }

    let activeGmCategory = 'all';
    let activeGmQuery = '';
    let activeGmRawQuery = '';
    const gmFilterButtons = [];
    const indexedGmCards = [];

    // Preencher badges das abas principais
    if (tabItemsBadge) tabItemsBadge.textContent = indexedItems.length.toLocaleString('pt-BR');
    if (tabGmBadge) tabGmBadge.textContent = GM_COMMANDS.length;

    // 1. Renderizar barra de Acesso Rápido
    if (gmQuickChips) {
        const quickFrag = document.createDocumentFragment();
        GM_COMMANDS.filter(c => c.quick).forEach(c => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'gm-quick-chip';
            chip.dataset.copy = c.copy;
            chip.innerHTML = `<code>${escapeHtml(c.copy)}</code><span>${escapeHtml(c.quickLabel || '')}</span>`;
            quickFrag.appendChild(chip);
        });
        gmQuickChips.appendChild(quickFrag);

        gmQuickChips.addEventListener('click', async (e) => {
            const chip = e.target.closest('.gm-quick-chip');
            if (!chip) return;
            const text = chip.dataset.copy;
            if (await copyToClipboard(text)) {
                flashCopiedElement(chip);
                showToast('Comando ', text.trim(), ' copiado!');
            }
        });
    }

    // 2. Renderizar botões de filtro GM
    if (gmFilterBar) {
        GM_CATEGORIES.forEach(cat => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'filter-btn' + (cat.id === 'all' ? ' active' : '');
            btn.dataset.gmFilter = cat.id;
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', cat.id === 'all' ? 'true' : 'false');
            btn.innerHTML = `<span class="filter-icon">${cat.icon}</span><span class="filter-label">${cat.label}</span>`;
            btn.addEventListener('click', () => applyGmFilter(cat.id));
            gmFilterBar.appendChild(btn);
            gmFilterButtons.push(btn);
        });
    }

    // 3. Renderizar cards de comandos GM
    if (gmGrid) {
        const gmFrag = document.createDocumentFragment();

        GM_COMMANDS.forEach(item => {
            const catInfo = GM_CATEGORY_MAP[item.cat];
            const card = document.createElement('article');
            card.className = 'gm-card' + (item.danger ? ' gm-card-danger' : '');
            card.dataset.copy = item.copy;

            const aliasesHtml = item.aliases && item.aliases.length
                ? `<div class="gm-aliases"><span>Alternativa:</span> ${item.aliases.map(a => `<code>${escapeHtml(a)}</code>`).join(' ')}</div>`
                : '';

            const exampleHtml = item.example
                ? `<div class="gm-example">
                        <span class="gm-example-label">Exemplo:</span>
                        <button type="button" class="gm-example-code" data-copy-text="${escapeHtml(item.example)}" title="Clique para copiar este exemplo">
                            <code>${escapeHtml(item.example)}</code>
                        </button>
                        ${item.exampleDesc ? `<span class="gm-example-desc">— ${escapeHtml(item.exampleDesc)}</span>` : ''}
                   </div>`
                : '';

            const dangerBadge = item.danger
                ? `<span class="gm-danger-badge" title="Comando de alto impacto">⚠ Cuidado</span>`
                : '';

            card.innerHTML = `
                <div class="gm-card-top">
                    <span class="gm-cat-tag">${catInfo.icon} ${escapeHtml(catInfo.label)}</span>
                    ${dangerBadge}
                </div>
                <div class="gm-cmd-row">
                    <button type="button" class="gm-cmd-box" data-copy-text="${escapeHtml(item.copy)}" title="Clique para copiar o comando">
                        <code class="gm-cmd-syntax">${formatCommandSyntax(item.cmd)}</code>
                    </button>
                    <button type="button" class="gm-copy-btn" data-copy-text="${escapeHtml(item.copy)}" aria-label="Copiar comando ${escapeHtml(item.copy.trim())}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
                            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
                        </svg>
                        <span>Copiar</span>
                    </button>
                </div>
                <p class="gm-card-desc">${escapeHtml(item.desc)}</p>
                ${aliasesHtml}
                ${exampleHtml}
            `;

            gmFrag.appendChild(card);

            const searchBlob = normalizeText([
                item.cmd,
                item.copy,
                ...(item.aliases || []),
                item.desc,
                item.example || '',
                item.exampleDesc || '',
                catInfo.label,
            ].join(' '));

            indexedGmCards.push({
                el: card,
                cat: item.cat,
                searchBlob,
                isHidden: false,
            });
        });

        gmGrid.appendChild(gmFrag);

        // Delegação de clique para copiar comando ou exemplo
        gmGrid.addEventListener('click', async (e) => {
            const copyTrigger = e.target.closest('[data-copy-text]');
            if (!copyTrigger) return;
            const text = copyTrigger.dataset.copyText;
            const card = copyTrigger.closest('.gm-card');
            if (await copyToClipboard(text)) {
                flashCopiedElement(card);
                showToast('Comando ', text.trim(), ' copiado!');
            }
        });
    }

    function updateGmCount(visibleCount) {
        if (activeMainTab !== 'gm') return;
        const label = visibleCount === 1 ? 'Comando GM' : 'Comandos GM';
        if (activeGmCategory === 'all' && !activeGmRawQuery) {
            imageCount.textContent = `${visibleCount} ${label}  ·  Clique para copiar`;
        } else if (activeGmCategory !== 'all') {
            const cat = GM_CATEGORY_MAP[activeGmCategory];
            imageCount.textContent = `${visibleCount} ${label}  ·  ${cat.icon} ${cat.label}`;
        } else {
            imageCount.textContent = `${visibleCount} ${label} encontrados`;
        }
    }

    function updateGmVisibility() {
        let visibleCount = 0;
        const hasQuery = activeGmQuery.length > 0;

        for (let i = 0; i < indexedGmCards.length; i++) {
            const item = indexedGmCards[i];
            const matchesCat = activeGmCategory === 'all' || item.cat === activeGmCategory;
            const matchesQuery = !hasQuery || item.searchBlob.includes(activeGmQuery);
            const shouldHide = !(matchesCat && matchesQuery);

            if (item.isHidden !== shouldHide) {
                item.isHidden = shouldHide;
                item.el.classList.toggle('filtered-out', shouldHide);
            }
            if (!shouldHide) visibleCount++;
        }

        updateGmCount(visibleCount);

        if (gmEmptyState) {
            const isEmpty = visibleCount === 0;
            gmEmptyState.classList.toggle('hidden', !isEmpty);
            if (isEmpty && gmEmptyMessage) {
                gmEmptyMessage.textContent = activeGmRawQuery
                    ? `Nenhum comando encontrado para "${activeGmRawQuery}".`
                    : 'Nenhum comando encontrado nesta categoria.';
            }
        }
    }

    function applyGmFilter(catId) {
        if (catId === activeGmCategory || !GM_CATEGORY_MAP[catId]) return;
        activeGmCategory = catId;

        gmFilterButtons.forEach(btn => {
            const isActive = btn.dataset.gmFilter === catId;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });

        updateGmVisibility();
    }

    function clearGmSearch(resetCategory = false) {
        if (gmSearchInput) gmSearchInput.value = '';
        if (gmSearchClear) gmSearchClear.classList.add('hidden');
        activeGmRawQuery = '';
        activeGmQuery = '';
        if (resetCategory && activeGmCategory !== 'all') {
            applyGmFilter('all');
        } else {
            updateGmVisibility();
        }
        if (gmSearchInput) gmSearchInput.focus();
    }

    if (gmSearchInput) {
        gmSearchInput.addEventListener('input', () => {
            const raw = gmSearchInput.value;
            if (gmSearchClear) gmSearchClear.classList.toggle('hidden', raw === '');
            activeGmRawQuery = raw.trim();
            activeGmQuery = normalizeText(activeGmRawQuery);
            updateGmVisibility();
        });

        gmSearchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && gmSearchInput.value !== '') {
                e.preventDefault();
                clearGmSearch(false);
            }
        });
    }

    if (gmSearchClear) {
        gmSearchClear.addEventListener('click', () => clearGmSearch(false));
    }

    if (gmEmptyReset) {
        gmEmptyReset.addEventListener('click', () => clearGmSearch(true));
    }

    // ══════════════════════════════════════════════════════════════════════════
    // ── ABA 3: CALCULADORA DE FLAGS DE ITENS (M2 ITEM FLAGS CALCULATOR) ──────
    // ══════════════════════════════════════════════════════════════════════════
    const FLAG_GROUPS = [
        {
            key: 'antiflag',
            title: 'AntiFlag',
            subtitle: 'Restrições de uso, classe, gênero e negociação',
            icon: '🚫',
            defaultValue: 0,
            bits: [
                { bit: 0,  proto: 'ANTI_FEMALE',   aliases: ['ITEM_ANTIFLAG_FEMALE'],   label: 'Proibido para Femininos' },
                { bit: 1,  proto: 'ANTI_MALE',     aliases: ['ITEM_ANTIFLAG_MALE'],     label: 'Proibido para Masculinos' },
                { bit: 2,  proto: 'ANTI_WARRIOR',  aliases: ['ITEM_ANTIFLAG_WARRIOR', 'ANTI_MUSA'],  label: 'Proibido para Guerreiro' },
                { bit: 3,  proto: 'ANTI_ASSASSIN', aliases: ['ITEM_ANTIFLAG_ASSASSIN'], label: 'Proibido para Ninja' },
                { bit: 4,  proto: 'ANTI_SURA',     aliases: ['ITEM_ANTIFLAG_SURA'],     label: 'Proibido para Shura' },
                { bit: 5,  proto: 'ANTI_SHAMAN',   aliases: ['ITEM_ANTIFLAG_SHAMAN', 'ANTI_MUDANG'],   label: 'Proibido para Shaman' },
                { bit: 6,  proto: 'ANTI_GET',      aliases: ['ITEM_ANTIFLAG_GET'],      label: 'Não pode coletar do chão' },
                { bit: 7,  proto: 'ANTI_DROP',     aliases: ['ITEM_ANTIFLAG_DROP'],     label: 'Não pode dropar no chão' },
                { bit: 8,  proto: 'ANTI_SELL',     aliases: ['ITEM_ANTIFLAG_SELL'],     label: 'Não pode vender em NPC' },
                { bit: 9,  proto: 'ANTI_EMPIRE_A', aliases: ['ITEM_ANTIFLAG_EMPIRE_A'], label: 'Proibido para Shinsoo (Vermelho)' },
                { bit: 10, proto: 'ANTI_EMPIRE_B', aliases: ['ITEM_ANTIFLAG_EMPIRE_B'], label: 'Proibido para Chunjo (Amarelo)' },
                { bit: 11, proto: 'ANTI_EMPIRE_R', aliases: ['ITEM_ANTIFLAG_EMPIRE_R'], label: 'Proibido para Jinno (Azul)' },
                { bit: 12, proto: 'ANTI_SAVE',     aliases: ['ITEM_ANTIFLAG_SAVE'],     label: 'Não salva ao deslogar' },
                { bit: 13, proto: 'ANTI_GIVE',     aliases: ['ITEM_ANTIFLAG_GIVE'],     label: 'Não pode negociar (Trade)' },
                { bit: 14, proto: 'ANTI_PKDROP',   aliases: ['ITEM_ANTIFLAG_PKDROP'],   label: 'Não cai ao morrer com PK' },
                { bit: 15, proto: 'ANTI_STACK',    aliases: ['ITEM_ANTIFLAG_STACK'],    label: 'Não pode ser empilhado' },
                { bit: 16, proto: 'ANTI_MYSHOP',   aliases: ['ITEM_ANTIFLAG_MYSHOP'],   label: 'Proibido em Loja Privada' },
                { bit: 17, proto: 'ANTI_SAFEBOX',  aliases: ['ITEM_ANTIFLAG_SAFEBOX'],  label: 'Proibido no Armazém' },
                { bit: 18, proto: 'ANTI_WOLFMAN',  aliases: ['ITEM_ANTIFLAG_WOLFMAN'],  label: 'Proibido para Lycan (Wolfman)' },
            ],
        },
        {
            key: 'flag',
            title: 'Flag',
            subtitle: 'Propriedades e comportamento geral do item',
            icon: '⚙️',
            defaultValue: 0,
            bits: [
                { bit: 0,  proto: 'ITEM_TUNABLE',         aliases: ['ITEM_FLAG_REFINEABLE', 'REFINEABLE'],         label: 'Refinável (aprimorável)' },
                { bit: 1,  proto: 'ITEM_SAVE',            aliases: ['ITEM_FLAG_SAVE'],                             label: 'Salvar estado no banco' },
                { bit: 2,  proto: 'ITEM_STACKABLE',       aliases: ['ITEM_FLAG_STACKABLE'],                        label: 'Empilhável no mesmo slot' },
                { bit: 3,  proto: 'COUNT_PER_1GOLD',      aliases: ['ITEM_FLAG_COUNT_PER_1GOLD'],                  label: 'Preço por 1 Yang' },
                { bit: 4,  proto: 'ITEM_SLOW_QUERY',      aliases: ['ITEM_FLAG_SLOW_QUERY'],                       label: 'Salvamento lento (ao sair)' },
                { bit: 5,  proto: 'ITEM_UNUSED01',        aliases: ['ITEM_FLAG_UNUSED01', 'ITEM_RARE'],            label: 'Reservada (Unused01 / Raro)' },
                { bit: 6,  proto: 'ITEM_UNIQUE',          aliases: ['ITEM_FLAG_UNIQUE'],                           label: 'Item único' },
                { bit: 7,  proto: 'ITEM_MAKECOUNT',       aliases: ['ITEM_FLAG_MAKECOUNT'],                        label: 'Criar com quantidade padrão' },
                { bit: 8,  proto: 'ITEM_IRREMOVABLE',     aliases: ['ITEM_FLAG_IRREMOVABLE'],                      label: 'Não removível / Protegido' },
                { bit: 9,  proto: 'CONFIRM_WHEN_USE',     aliases: ['ITEM_FLAG_CONFIRM_WHEN_USE'],                 label: 'Pede confirmação ao usar' },
                { bit: 10, proto: 'QUEST_USE',            aliases: ['ITEM_FLAG_QUEST_USE'],                        label: 'Aciona Quest ao usar' },
                { bit: 11, proto: 'QUEST_USE_MULTIPLE',   aliases: ['ITEM_FLAG_QUEST_USE_MULTIPLE'],               label: 'Uso múltiplo em Quest' },
                { bit: 12, proto: 'QUEST_GIVE',           aliases: ['ITEM_FLAG_QUEST_GIVE', 'ITEM_UNUSED03'],      label: 'Entrega via Quest' },
                { bit: 13, proto: 'LOG',                  aliases: ['ITEM_FLAG_LOG'],                              label: 'Registrar log de uso' },
                { bit: 14, proto: 'ITEM_APPLICABLE',      aliases: ['ITEM_FLAG_APPLICABLE'],                       label: 'Aplicável sobre outro item' },
            ],
        },
        {
            key: 'wearflag',
            title: 'WearFlag',
            subtitle: 'Slots onde o item pode ser equipado',
            icon: '🛡️',
            defaultValue: 0,
            bits: [
                { bit: 0,  proto: 'WEAR_BODY',         aliases: ['WEARABLE_BODY'],         label: 'Armadura (Corpo)' },
                { bit: 1,  proto: 'WEAR_HEAD',         aliases: ['WEARABLE_HEAD'],         label: 'Elmo (Cabeça)' },
                { bit: 2,  proto: 'WEAR_FOOTS',        aliases: ['WEARABLE_FOOTS'],        label: 'Sapatos / Botas (Pés)' },
                { bit: 3,  proto: 'WEAR_WRIST',        aliases: ['WEARABLE_WRIST'],        label: 'Bracelete (Pulso)' },
                { bit: 4,  proto: 'WEAR_WEAPON',       aliases: ['WEARABLE_WEAPON'],       label: 'Arma' },
                { bit: 5,  proto: 'WEAR_NECK',         aliases: ['WEARABLE_NECK'],         label: 'Colar (Pescoço)' },
                { bit: 6,  proto: 'WEAR_EAR',          aliases: ['WEARABLE_EAR'],          label: 'Brincos (Orelhas)' },
                { bit: 7,  proto: 'WEAR_UNIQUE',       aliases: ['WEARABLE_UNIQUE'],       label: 'Slot Único (Anéis / Especiais)' },
                { bit: 8,  proto: 'WEAR_SHIELD',       aliases: ['WEARABLE_SHIELD'],       label: 'Escudo' },
                { bit: 9,  proto: 'WEAR_ARROW',        aliases: ['WEARABLE_ARROW'],        label: 'Flecha / Aljava' },
                { bit: 10, proto: 'WEAR_HAIR',         aliases: ['WEARABLE_HAIR'],         label: 'Cabelo' },
                { bit: 11, proto: 'WEAR_ABILITY',      aliases: ['WEARABLE_ABILITY'],      label: 'Habilidade / Cinto Especial' },
                { bit: 12, proto: 'WEAR_COSTUME_BODY', aliases: ['WEARABLE_COSTUME_BODY'], label: 'Traje (Armadura)' },
                { bit: 13, proto: 'WEAR_COSTUME_HAIR', aliases: ['WEARABLE_COSTUME_HAIR'], label: 'Traje (Cabelo)' },
                { bit: 14, proto: 'WEAR_PENDANT',      aliases: ['WEARABLE_PENDANT'],      label: 'Talismã / Pingente' },
            ],
        },
    ];

    const ANTIFLAG_PRESETS = [
        { label: 'Só Guerreiro',   value: (1 << 3) | (1 << 4) | (1 << 5) | (1 << 18) },
        { label: 'Só Ninja',       value: (1 << 2) | (1 << 4) | (1 << 5) | (1 << 18) },
        { label: 'Só Shura',       value: (1 << 2) | (1 << 3) | (1 << 5) | (1 << 18) },
        { label: 'Só Shaman',      value: (1 << 2) | (1 << 3) | (1 << 4) | (1 << 18) },
        { label: 'Só Lycan',       value: (1 << 2) | (1 << 3) | (1 << 4) | (1 << 5) },
        { label: 'Só Masculino',   value: (1 << 0) },
        { label: 'Só Feminino',    value: (1 << 1) },
        { label: 'Item Bloqueado', value: (1 << 7) | (1 << 8) | (1 << 13) | (1 << 16) | (1 << 17) },
    ];

    const FLAGS_STORAGE_KEY = 'metin2_codex_calc_flags';
    const FLAGS_GUIDE_SEEN_KEY = 'metin2_codex_flags_guide_seen';
    const flagState = { antiflag: 0, flag: 0, wearflag: 0 };
    const flagControllers = {};

    function setFlagsGuideOpen(isOpen, markSeen = false) {
        if (!flagsGuide) return;
        flagsGuide.classList.toggle('hidden', !isOpen);
        if (flagsGuideToggle) {
            flagsGuideToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        }
        if (markSeen) {
            try {
                sessionStorage.setItem(FLAGS_GUIDE_SEEN_KEY, '1');
            } catch {
                // Ignora erro de storage
            }
        }
    }

    function maybeAutoOpenFlagsGuide() {
        if (!flagsGuide) return;
        let alreadySeen = false;
        try {
            alreadySeen = sessionStorage.getItem(FLAGS_GUIDE_SEEN_KEY) === '1';
        } catch {
            alreadySeen = false;
        }
        if (!alreadySeen) {
            setFlagsGuideOpen(true, true);
        }
    }

    if (flagsGuideToggle) {
        flagsGuideToggle.addEventListener('click', () => {
            const isCurrentlyHidden = flagsGuide ? flagsGuide.classList.contains('hidden') : true;
            setFlagsGuideOpen(isCurrentlyHidden, true);
        });
    }

    if (flagsGuideClose) {
        flagsGuideClose.addEventListener('click', () => setFlagsGuideOpen(false, true));
    }

    if (flagsGuideOk) {
        flagsGuideOk.addEventListener('click', () => setFlagsGuideOpen(false, true));
    }

    if (flagsGuideDemo) {
        flagsGuideDemo.addEventListener('click', () => {
            // Exemplo: Arma refinável exclusiva para Guerreiro (AF=262200, F=1, W=16)
            setFlagGroupValue('antiflag', (1 << 3) | (1 << 4) | (1 << 5) | (1 << 18), 'demo');
            setFlagGroupValue('flag', 1, 'demo');
            setFlagGroupValue('wearflag', 16, 'demo');
            flashCopiedElement(flagsGuideDemo);
            showToast('Exemplo aplicado: ', 'Arma só p/ Guerreiro', ' (AF 262200 · F 1 · W 16)');
        });
    }

    function clearFlagsLocalStorage() {
        try {
            const keysToRemove = [FLAGS_STORAGE_KEY, 'antiflag', 'flag', 'wearflag'];
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && /calc[_-]?flags|item[_-]?flags/i.test(k)) {
                    keysToRemove.push(k);
                }
            }
            keysToRemove.forEach(k => localStorage.removeItem(k));
        } catch {
            // Ignora caso localStorage esteja indisponível
        }
    }

    function saveFlagsSession() {
        try {
            sessionStorage.setItem(FLAGS_STORAGE_KEY, JSON.stringify(flagState));
        } catch {
            // Ignora caso sessionStorage esteja indisponível
        }
    }

    function loadFlagsSession() {
        try {
            const raw = sessionStorage.getItem(FLAGS_STORAGE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === 'object' ? parsed : null;
        } catch {
            return null;
        }
    }

    // Garante que nenhuma chave da Calc. Flags permaneça no localStorage ao fechar o navegador
    clearFlagsLocalStorage();
    window.addEventListener('pagehide', clearFlagsLocalStorage);
    window.addEventListener('beforeunload', clearFlagsLocalStorage);

    function formatProtoString(group, numericVal) {
        const active = [];
        for (let i = 0; i < group.bits.length; i++) {
            const b = group.bits[i];
            if (((numericVal >>> 0) & (1 << b.bit)) !== 0) {
                active.push(b.proto);
            }
        }
        return active.length > 0 ? active.join(' | ') : 'NONE';
    }

    function parseProtoString(group, rawText) {
        const cleaned = rawText.trim().toUpperCase();
        if (!cleaned || cleaned === 'NONE' || cleaned === '0') return 0;

        const tokens = cleaned.split(/[\s|,;]+/).filter(Boolean);
        let mask = 0;

        for (const token of tokens) {
            for (let i = 0; i < group.bits.length; i++) {
                const b = group.bits[i];
                if (token === b.proto || (b.aliases && b.aliases.includes(token))) {
                    mask = (mask | (1 << b.bit)) >>> 0;
                    break;
                }
            }
        }
        return mask >>> 0;
    }

    function updateFlagsHeaderCount() {
        if (activeMainTab !== 'flags') return;
        imageCount.textContent = `AF: ${flagState.antiflag}  ·  F: ${flagState.flag}  ·  W: ${flagState.wearflag}`;
    }

    function syncFlagsUrl() {
        if (activeMainTab !== 'flags') return;
        try {
            history.replaceState(null, '', `${location.pathname}#flags`);
        } catch {
            // Ignora em contextos restritos
        }
    }

    function setFlagGroupValue(key, newVal, source = 'external') {
        const ctrl = flagControllers[key];
        if (!ctrl) return;

        const safeVal = (Number.isFinite(newVal) && newVal >= 0) ? (Math.floor(newVal) >>> 0) : 0;
        flagState[key] = safeVal;

        if (source !== 'number') {
            ctrl.numInput.value = String(safeVal);
        }
        if (source !== 'proto') {
            ctrl.protoInput.value = formatProtoString(ctrl.group, safeVal);
        }

        let activeCount = 0;
        ctrl.checkboxes.forEach(({ input, row, bit }) => {
            const checked = ((safeVal & (1 << bit)) !== 0);
            input.checked = checked;
            row.classList.toggle('is-active', checked);
            if (checked) activeCount++;
        });

        ctrl.activeBadge.textContent = activeCount === 1 ? '1 ativa' : `${activeCount} ativas`;
        updateFlagsHeaderCount();
        if (source !== 'init') {
            saveFlagsSession();
        }
        syncFlagsUrl();
    }

    // Renderizar presets rápidos de AntiFlag
    if (flagsPresets) {
        const presetFrag = document.createDocumentFragment();
        ANTIFLAG_PRESETS.forEach(p => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'gm-quick-chip';
            btn.dataset.presetValue = String(p.value);
            btn.innerHTML = `<span>${escapeHtml(p.label)}</span><code>${p.value}</code>`;
            presetFrag.appendChild(btn);
        });
        flagsPresets.appendChild(presetFrag);

        flagsPresets.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-preset-value]');
            if (!btn) return;
            const val = parseInt(btn.dataset.presetValue, 10);
            setFlagGroupValue('antiflag', val, 'preset');
            flashCopiedElement(btn);
        });
    }

    // Renderizar as 3 colunas (AntiFlag, Flag, WearFlag)
    if (flagsGrid) {
        const colsFrag = document.createDocumentFragment();

        FLAG_GROUPS.forEach(group => {
            const col = document.createElement('section');
            col.className = 'flag-col';
            col.dataset.flagKey = group.key;

            col.innerHTML = `
                <div class="flag-col-header">
                    <div>
                        <h3>${group.icon} ${escapeHtml(group.title)}</h3>
                        <p class="flag-col-sub">${escapeHtml(group.subtitle)}</p>
                    </div>
                    <span class="flag-active-badge" data-role="badge">0 ativas</span>
                </div>

                <div class="flag-io-group">
                    <label class="flag-io-label" for="flag-num-${group.key}">Valor Numérico (SQL)</label>
                    <div class="flag-io-row">
                        <input
                            type="number"
                            min="0"
                            step="1"
                            id="flag-num-${group.key}"
                            class="flag-num-input"
                            value="${group.defaultValue}"
                            aria-label="Valor numérico de ${escapeHtml(group.title)}"
                        >
                        <button type="button" class="gm-copy-btn flag-copy-num" title="Copiar valor numérico">Copiar</button>
                        <button type="button" class="flag-clear-btn" title="Zerar ${escapeHtml(group.title)}" aria-label="Zerar ${escapeHtml(group.title)}">0</button>
                    </div>

                    <label class="flag-io-label" for="flag-txt-${group.key}">item_proto.txt (separado por |)</label>
                    <div class="flag-io-row">
                        <input
                            type="text"
                            id="flag-txt-${group.key}"
                            class="flag-txt-input"
                            value="NONE"
                            spellcheck="false"
                            autocomplete="off"
                            aria-label="Texto item_proto.txt de ${escapeHtml(group.title)}"
                        >
                        <button type="button" class="gm-copy-btn flag-copy-txt" title="Copiar texto item_proto.txt">Copiar</button>
                    </div>
                </div>

                <div class="flag-list"></div>
            `;

            const listEl = col.querySelector('.flag-list');
            const numInput = col.querySelector('.flag-num-input');
            const protoInput = col.querySelector('.flag-txt-input');
            const activeBadge = col.querySelector('[data-role="badge"]');
            const copyNumBtn = col.querySelector('.flag-copy-num');
            const copyTxtBtn = col.querySelector('.flag-copy-txt');
            const clearBtn = col.querySelector('.flag-clear-btn');

            const checkboxes = [];

            group.bits.forEach(b => {
                const bitVal = (1 << b.bit) >>> 0;
                const row = document.createElement('label');
                row.className = 'flag-item';

                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.className = 'flag-checkbox';
                checkbox.dataset.bit = String(b.bit);

                const info = document.createElement('span');
                info.className = 'flag-item-info';
                info.innerHTML = `<span class="flag-item-label">${escapeHtml(b.label)}</span><code class="flag-item-proto">${escapeHtml(b.proto)}</code>`;

                const valTag = document.createElement('span');
                valTag.className = 'flag-item-val';
                valTag.textContent = String(bitVal);
                valTag.title = `1 << ${b.bit} = ${bitVal}`;

                row.append(checkbox, info, valTag);
                listEl.appendChild(row);
                checkboxes.push({ input: checkbox, row, bit: b.bit });
            });

            listEl.addEventListener('change', (e) => {
                const cb = e.target.closest('.flag-checkbox');
                if (!cb) return;
                const bit = parseInt(cb.dataset.bit, 10);
                const mask = (1 << bit) >>> 0;
                const next = cb.checked
                    ? ((flagState[group.key] | mask) >>> 0)
                    : ((flagState[group.key] & ~mask) >>> 0);
                setFlagGroupValue(group.key, next, 'checkbox');
            });

            numInput.addEventListener('input', () => {
                const parsed = parseInt(numInput.value, 10);
                setFlagGroupValue(group.key, isNaN(parsed) ? 0 : parsed, 'number');
            });

            protoInput.addEventListener('input', () => {
                const parsedMask = parseProtoString(group, protoInput.value);
                setFlagGroupValue(group.key, parsedMask, 'proto');
            });

            copyNumBtn.addEventListener('click', async () => {
                const text = String(flagState[group.key]);
                if (await copyToClipboard(text)) {
                    flashCopiedElement(col);
                    showToast(`${group.title} `, text, ' copiado!');
                }
            });

            copyTxtBtn.addEventListener('click', async () => {
                const text = formatProtoString(group, flagState[group.key]);
                if (await copyToClipboard(text)) {
                    flashCopiedElement(col);
                    showToast(`${group.title} `, text, ' copiado!');
                }
            });

            clearBtn.addEventListener('click', () => {
                setFlagGroupValue(group.key, 0, 'clear');
            });

            flagControllers[group.key] = {
                group,
                col,
                numInput,
                protoInput,
                activeBadge,
                checkboxes,
            };

            colsFrag.appendChild(col);
        });

        flagsGrid.appendChild(colsFrag);

        // Inicializar valores: prioridade para parâmetros da URL (link compartilhado) -> sessão atual -> padrão
        const urlParams = new URLSearchParams(location.search);
        const sessionFlags = loadFlagsSession();
        FLAG_GROUPS.forEach(g => {
            const rawUrl = urlParams.get(g.key);
            let initial = g.defaultValue;
            if (rawUrl !== null && rawUrl.trim() !== '' && !isNaN(parseInt(rawUrl, 10))) {
                initial = parseInt(rawUrl, 10);
            } else if (sessionFlags && typeof sessionFlags[g.key] === 'number' && Number.isFinite(sessionFlags[g.key])) {
                initial = sessionFlags[g.key];
            }
            setFlagGroupValue(g.key, initial, 'init');
        });
        saveFlagsSession();
    }

    if (flagsCopyLinkBtn) {
        flagsCopyLinkBtn.addEventListener('click', async () => {
            const params = new URLSearchParams();
            params.set('antiflag', String(flagState.antiflag));
            params.set('flag', String(flagState.flag));
            params.set('wearflag', String(flagState.wearflag));
            const baseUrl = `${location.origin === 'null' ? location.href.split(/[?#]/)[0] : location.origin + location.pathname}`;
            const fullUrl = `${baseUrl}?${params.toString()}#flags`;
            if (await copyToClipboard(fullUrl)) {
                flashCopiedElement(flagsCopyLinkBtn);
                showToast('Link das flags ', 'copiado', ' para a área de transferência!');
            }
        });
    }

    if (flagsResetAllBtn) {
        flagsResetAllBtn.addEventListener('click', () => {
            setFlagGroupValue('antiflag', 0, 'reset');
            setFlagGroupValue('flag', 0, 'reset');
            setFlagGroupValue('wearflag', 0, 'reset');
            clearFlagsLocalStorage();
            try {
                sessionStorage.removeItem(FLAGS_STORAGE_KEY);
            } catch {
                // Ignora erro de storage
            }
            showToast('Calculadora ', 'zerada', ' (0 / 0 / 0)');
        });
    }

    // ══════════════════════════════════════════════════════════════════════════
    // ── ABA 4: FORJA SQL — CRIADOR DE ITENS (player.item) ────────────────────
    // ══════════════════════════════════════════════════════════════════════════
    const EQUIP_TYPE_LABELS = {
        weapon: 'Arma',
        body: 'Armadura',
        head: 'Elmo',
        shield: 'Escudo',
        wrist: 'Bracelete',
        foots: 'Sapatos / Botas',
        neck: 'Colar',
        ear: 'Brincos',
        pendant: 'Talismã',
        costume: 'Traje Corpo',
        hair: 'Traje Cabelo',
        free: 'Livre (todos os bônus)',
    };

    // Bônus normais (1º ao 5º) extraídos de player.item_attr do servidor + DM/DH para armas
    const ITEM_ATTR_NORMAL = [
        { id: 1,   label: 'MAX HP', unit: '', levels: [500, 1000, 1500, 2000], slots: ['body', 'wrist', 'foots', 'neck', 'costume'] },
        { id: 2,   label: 'MAX MP', unit: '', levels: [10, 20, 30, 50, 80], slots: ['wrist', 'foots', 'neck', 'costume'] },
        { id: 3,   label: 'VIT (Vitalidade)', unit: '', levels: [4, 6, 8, 10, 12], slots: ['weapon', 'shield'] },
        { id: 4,   label: 'INT (Inteligência)', unit: '', levels: [4, 6, 8, 10, 12], slots: ['weapon', 'shield'] },
        { id: 5,   label: 'STR (Força)', unit: '', levels: [4, 6, 8, 10, 12], slots: ['weapon', 'shield'] },
        { id: 6,   label: 'DEX (Destreza)', unit: '', levels: [4, 6, 8, 10, 12], slots: ['weapon', 'shield'] },
        { id: 7,   label: 'Velocidade de Ataque', unit: '%', levels: [2, 3, 5, 8], slots: ['foots', 'head', 'hair'] },
        { id: 8,   label: 'Velocidade de Movimento', unit: '%', levels: [2, 4, 6, 10, 20], slots: ['foots', 'ear'] },
        { id: 9,   label: 'Velocidade de Skill', unit: '%', levels: [2, 4, 6, 10, 20], slots: ['weapon', 'body', 'costume'] },
        { id: 10,  label: 'Regeneração de HP', unit: '%', levels: [4, 8, 12, 20, 30], slots: ['neck', 'head', 'hair'] },
        { id: 11,  label: 'Regeneração de MP', unit: '%', levels: [4, 8, 12, 20, 30], slots: ['neck', 'head', 'hair'] },
        { id: 12,  label: 'Chance de Envenenamento', unit: '%', levels: [1, 2, 3, 5, 8], slots: ['weapon', 'head', 'hair'] },
        { id: 13,  label: 'Chance de Atordoar', unit: '%', levels: [1, 2, 3, 5, 8], slots: ['weapon', 'foots', 'neck'] },
        { id: 14,  label: 'Chance de Abrandar', unit: '%', levels: [1, 2, 3, 5, 8], slots: ['weapon', 'foots'] },
        { id: 15,  label: 'Chance de Críticos', unit: '%', levels: [1, 2, 3, 5, 10], slots: ['weapon', 'foots', 'neck'] },
        { id: 16,  label: 'Chance de Perfurar Golpes', unit: '%', levels: [1, 2, 3, 5, 10], slots: ['weapon', 'wrist', 'neck'] },
        { id: 17,  label: 'Forte contra Semi-Humanos', unit: '%', levels: [1, 2, 3, 5, 10], slots: ['weapon', 'wrist', 'head', 'shield', 'ear', 'hair', 'pendant'] },
        { id: 18,  label: 'Forte contra Animais', unit: '%', levels: [2, 4, 6, 10, 20], slots: ['weapon', 'wrist', 'head', 'shield', 'ear', 'hair'] },
        { id: 19,  label: 'Forte contra Orks', unit: '%', levels: [2, 4, 6, 10, 20], slots: ['weapon', 'wrist', 'head', 'shield', 'ear', 'hair'] },
        { id: 20,  label: 'Forte contra Esotéricos', unit: '%', levels: [2, 4, 6, 10, 20], slots: ['weapon', 'wrist', 'head', 'shield', 'ear', 'hair'] },
        { id: 21,  label: 'Forte contra Mortos-Vivos', unit: '%', levels: [2, 4, 6, 10, 20], slots: ['weapon', 'wrist', 'head', 'shield', 'ear', 'hair'] },
        { id: 22,  label: 'Forte contra Demônios', unit: '%', levels: [2, 4, 6, 10, 20], slots: ['weapon', 'wrist', 'head', 'shield', 'ear', 'hair'] },
        { id: 23,  label: 'Dano Absorvido por HP', unit: '%', levels: [1, 2, 3, 5, 10], slots: ['body', 'wrist', 'costume'] },
        { id: 24,  label: 'Dano Absorvido por MP', unit: '%', levels: [1, 2, 3, 5, 10], slots: ['body', 'neck', 'head', 'costume', 'hair'] },
        { id: 25,  label: 'Chance de Roubar MP', unit: '%', levels: [1, 2, 3, 5, 10], slots: ['wrist', 'ear'] },
        { id: 27,  label: 'Bloquear Ataques Físicos', unit: '%', levels: [2, 4, 6, 10, 15], slots: ['shield', 'pendant'] },
        { id: 28,  label: 'Evitar Flechas', unit: '%', levels: [2, 4, 6, 10, 15], slots: ['foots', 'head', 'hair'] },
        { id: 29,  label: 'Defesa Espada', unit: '%', levels: [2, 4, 6, 10, 15], slots: ['body', 'foots', 'neck', 'ear', 'costume'] },
        { id: 30,  label: 'Defesa Duas Mãos', unit: '%', levels: [2, 4, 6, 10, 15], slots: ['body', 'foots', 'neck', 'ear', 'costume'] },
        { id: 31,  label: 'Defesa Punhal', unit: '%', levels: [2, 4, 6, 10, 15], slots: ['body', 'foots', 'neck', 'ear', 'costume'] },
        { id: 32,  label: 'Defesa Sinos', unit: '%', levels: [2, 4, 6, 10, 15], slots: ['body', 'foots', 'neck', 'ear', 'costume'] },
        { id: 33,  label: 'Defesa Leques', unit: '%', levels: [2, 4, 6, 10, 15], slots: ['body', 'foots', 'neck', 'ear', 'costume'] },
        { id: 34,  label: 'Resistência a Flechas', unit: '%', levels: [2, 4, 6, 10, 15], slots: ['body', 'foots', 'neck', 'ear', 'costume'] },
        { id: 35,  label: 'Resistência a Fogo', unit: '%', levels: [2, 4, 6, 10, 15], slots: ['body', 'wrist', 'head', 'costume', 'hair'] },
        { id: 36,  label: 'Resistência a Relâmpagos', unit: '%', levels: [2, 4, 6, 10, 15], slots: ['body', 'wrist', 'head', 'costume', 'hair'] },
        { id: 37,  label: 'Resistência Mágica', unit: '%', levels: [2, 4, 6, 10, 15], slots: ['body', 'wrist', 'head', 'costume', 'hair'] },
        { id: 38,  label: 'Resistência ao Vento', unit: '%', levels: [2, 4, 6, 10, 15], slots: ['body', 'wrist', 'head', 'costume', 'hair'] },
        { id: 39,  label: 'Refletir Ataque Físico', unit: '%', levels: [1, 2, 3, 6, 10], slots: ['body', 'shield', 'costume'] },
        { id: 41,  label: 'Resistência a Veneno', unit: '%', levels: [1, 2, 3, 4, 5], slots: ['ear'] },
        { id: 43,  label: 'Chance de Bônus EXP', unit: '%', levels: [2, 4, 6, 8, 20], slots: ['foots', 'neck', 'shield'] },
        { id: 44,  label: 'Chance de Duplicar Yang', unit: '%', levels: [2, 4, 6, 8, 20], slots: ['foots', 'neck', 'shield'] },
        { id: 45,  label: 'Chance de Duplicar Drops', unit: '%', levels: [2, 4, 6, 8, 20], slots: ['wrist', 'ear'] },
        { id: 48,  label: 'Imune a Atordoamento', unit: '', levels: [1], slots: ['shield'] },
        { id: 49,  label: 'Imune a Abrandamento', unit: '', levels: [1], slots: ['shield'] },
        { id: 53,  label: 'Bônus de Ataque', unit: '', levels: [5, 10, 15, 30, 50], slots: ['body', 'costume'] },
        { id: 54,  label: 'Bônus de Defesa', unit: '%', levels: [1, 2, 3, 4, 5], slots: ['pendant'] },
        { id: 72,  label: 'Dano Médio (DM)', unit: '%', levels: [15, 30, 40, 50, 60], slots: ['weapon'] },
        { id: 71,  label: 'Dano de Skill (DH)', unit: '%', levels: [5, 10, 15, 20, 25], slots: ['weapon'] },
        { id: 85,  label: 'Resistência a Gelo', unit: '%', levels: [4, 8, 12, 15, 25], slots: ['pendant'] },
        { id: 86,  label: 'Resistência à Terra', unit: '%', levels: [4, 8, 12, 15, 25], slots: ['pendant'] },
        { id: 87,  label: 'Resistência às Trevas', unit: '%', levels: [4, 8, 12, 15, 25], slots: ['pendant'] },
        { id: 103, label: 'Forte contra Insetos', unit: '%', levels: [4, 8, 12, 20, 30], slots: ['pendant'] },
        { id: 104, label: 'Forte contra Monstros do Deserto', unit: '%', levels: [4, 8, 12, 20, 30], slots: ['pendant'] },
        { id: 105, label: 'Quebra de Defesa Espada', unit: '%', levels: [1, 2, 3, 4, 5], slots: ['pendant'] },
        { id: 106, label: 'Quebra de Defesa Duas Mãos', unit: '%', levels: [1, 2, 3, 4, 5], slots: ['pendant'] },
        { id: 107, label: 'Quebra de Defesa Punhal', unit: '%', levels: [1, 2, 3, 4, 5], slots: ['pendant'] },
        { id: 108, label: 'Quebra de Defesa Sinos', unit: '%', levels: [1, 2, 3, 4, 5], slots: ['pendant'] },
        { id: 109, label: 'Quebra de Defesa Leques', unit: '%', levels: [1, 2, 3, 4, 5], slots: ['pendant'] },
        { id: 110, label: 'Quebra de Defesa Arco', unit: '%', levels: [1, 2, 3, 4, 5], slots: ['pendant'] },
        { id: 112, label: 'Resistência a Semi-Humanos', unit: '%', levels: [1, 2, 3, 4, 5], slots: ['pendant'] },
    ];

    // Bônus extras de ids_bonus_item.txt liberados no Modo Livre
    const ITEM_ATTR_FREE_EXTRA = [
        { id: 26, label: 'Recuperar MP a cada Hit', unit: '%', levels: [5, 10] },
        { id: 40, label: 'Refletir Maldição', unit: '%', levels: [5, 10] },
        { id: 42, label: 'Chance de Restaurar MP', unit: '%', levels: [5, 10] },
        { id: 50, label: 'Imune a Quedas', unit: '', levels: [1] },
        { id: 55, label: 'Bônus de Ataque Mágico', unit: '', levels: [20, 50] },
        { id: 56, label: 'Bônus de Defesa Mágica', unit: '', levels: [20, 50] },
        { id: 58, label: 'Bônus de Stamina', unit: '', levels: [50, 100] },
        { id: 59, label: 'Forte contra Guerreiros', unit: '%', levels: [5, 10, 15] },
        { id: 60, label: 'Forte contra Ninjas', unit: '%', levels: [5, 10, 15] },
        { id: 61, label: 'Forte contra Shuras', unit: '%', levels: [5, 10, 15] },
        { id: 62, label: 'Forte contra Shamans', unit: '%', levels: [5, 10, 15] },
        { id: 63, label: 'Forte contra Monstros', unit: '%', levels: [5, 10, 20] },
        { id: 65, label: 'Defesa', unit: '', levels: [10, 20, 50] },
        { id: 66, label: 'Bônus de EXP', unit: '%', levels: [10, 20, 50] },
        { id: 67, label: 'Bônus de Drop', unit: '%', levels: [10, 20, 50] },
        { id: 68, label: 'Bônus de Drop de Yang', unit: '%', levels: [10, 20, 50] },
        { id: 73, label: 'Resistência a Skills', unit: '%', levels: [5, 10, 15] },
        { id: 74, label: 'Resistência ao Dano', unit: '%', levels: [5, 10, 15] },
        { id: 78, label: 'Resistência a Guerreiros', unit: '%', levels: [5, 10] },
        { id: 79, label: 'Resistência a Ninjas', unit: '%', levels: [5, 10] },
        { id: 80, label: 'Resistência a Shuras', unit: '%', levels: [5, 10] },
        { id: 81, label: 'Resistência a Shamans', unit: '%', levels: [5, 10] },
    ];

    // 6º e 7º Bônus Raros (extraídos de player.item_attr_rare do servidor)
    const RARE_STD_SLOTS = ['weapon', 'body', 'wrist', 'foots', 'neck', 'head', 'shield', 'ear'];
    const ITEM_ATTR_RARE = [
        { id: 1,  label: 'MAX HP', unit: '', val: 500, slots: [...RARE_STD_SLOTS, 'pendant'] },
        { id: 2,  label: 'MAX MP', unit: '', val: 50, slots: RARE_STD_SLOTS },
        { id: 3,  label: 'VIT (Vitalidade)', unit: '', val: 5, slots: RARE_STD_SLOTS },
        { id: 4,  label: 'INT (Inteligência)', unit: '', val: 5, slots: RARE_STD_SLOTS },
        { id: 5,  label: 'STR (Força)', unit: '', val: 5, slots: RARE_STD_SLOTS },
        { id: 6,  label: 'DEX (Destreza)', unit: '', val: 5, slots: RARE_STD_SLOTS },
        { id: 7,  label: 'Velocidade de Ataque', unit: '%', val: 2, slots: RARE_STD_SLOTS },
        { id: 8,  label: 'Velocidade de Movimento', unit: '%', val: 8, slots: RARE_STD_SLOTS },
        { id: 15, label: 'Chance de Críticos', unit: '%', val: 5, slots: RARE_STD_SLOTS },
        { id: 16, label: 'Chance de Perfurar Golpes', unit: '%', val: 5, slots: RARE_STD_SLOTS },
        { id: 53, label: 'Bônus de Ataque', unit: '', val: 50, slots: RARE_STD_SLOTS },
        { id: 63, label: 'Forte contra Monstros', unit: '%', val: 10, slots: [...RARE_STD_SLOTS, 'pendant'] },
        { id: 59, label: 'Forte contra Guerreiros', unit: '%', val: 10, slots: RARE_STD_SLOTS },
        { id: 60, label: 'Forte contra Ninjas', unit: '%', val: 10, slots: RARE_STD_SLOTS },
        { id: 61, label: 'Forte contra Shuras', unit: '%', val: 10, slots: RARE_STD_SLOTS },
        { id: 62, label: 'Forte contra Shamans', unit: '%', val: 10, slots: RARE_STD_SLOTS },
        { id: 78, label: 'Resistência a Guerreiros', unit: '%', val: 5, slots: RARE_STD_SLOTS },
        { id: 79, label: 'Resistência a Ninjas', unit: '%', val: 5, slots: RARE_STD_SLOTS },
        { id: 80, label: 'Resistência a Shuras', unit: '%', val: 5, slots: RARE_STD_SLOTS },
        { id: 81, label: 'Resistência a Shamans', unit: '%', val: 5, slots: RARE_STD_SLOTS },
    ];

    const ALL_ATTRS_BY_ID = new Map();
    [...ITEM_ATTR_NORMAL, ...ITEM_ATTR_FREE_EXTRA, ...ITEM_ATTR_RARE].forEach(a => {
        if (!ALL_ATTRS_BY_ID.has(a.id)) ALL_ATTRS_BY_ID.set(a.id, a);
    });

    const SOCKET_PRESETS = [
        { label: '3 Slots Vazios', values: [1, 1, 1, 0, 0, 0] },
        { label: 'Arma PvM +4',    values: [28437, 28433, 28434, 0, 0, 0] },
        { label: 'Arma PvP +4',    values: [28430, 28431, 28432, 0, 0, 0] },
        { label: 'Armadura +4',    values: [28440, 28441, 28442, 0, 0, 0] },
        { label: 'Zerar Sockets',  values: [0, 0, 0, 0, 0, 0] },
    ];

    // Mapa rápido de catálogo numérico para lookup + detecção de refino (+0..+9)
    const catalogByNumericId = new Map();
    catalogEntries.forEach(e => {
        if (e.isNum && !catalogByNumericId.has(e.displayId)) {
            catalogByNumericId.set(e.displayId, e);
        }
    });

    const NON_BONUS_TYPE_LABELS = {
        0: 'Item Comum / Sem Tipo',
        3: 'Consumível / Usável',
        4: 'Auto-Usável',
        5: 'Material de Refino',
        6: 'Item Especial / Baú',
        8: 'Loteria',
        9: 'Moeda (Yang)',
        10: 'Pedra Espiritual',
        11: 'Recipiente',
        12: 'Peixe / Pesca',
        13: 'Vara de Pesca',
        14: 'Recurso / Minério',
        15: 'Fogueira',
        16: 'Item Único',
        17: 'Livro de Habilidade',
        18: 'Item de Missão',
        19: 'Polimorfia',
        20: 'Tesouro',
        21: 'Chave de Tesouro',
        22: 'Pergaminho de Habilidade',
        23: 'Baú / Caixa de Presente',
        24: 'Picareta',
        27: 'Pet',
        29: 'Alquimia (Pedra do Dragão)',
        34: 'Cinto',
        35: 'Item de Pet / Sistema',
        36: 'Item Especial',
        37: 'Item Especial',
    };

    function getNonBonusReason(type, subtype) {
        if (type === 1 && (subtype === 6 || subtype === 9)) return 'Flecha / Aljava';
        if (type === 1 && subtype === 7) return 'Arma Especial de Montaria';
        if (type === 28 && subtype === 2) return 'Montaria';
        if (type === 28 && subtype === 3) return 'Faixa / Acce';
        return NON_BONUS_TYPE_LABELS[type] || `Tipo ${type}`;
    }

    function inferEquipType(type, subtype) {
        if (type === null || type === undefined) return null;
        if (type === 1) {
            if (subtype === 6 || subtype === 7 || subtype === 9) return 'none';
            return 'weapon';
        }
        if (type === 2) {
            const armorMap = { 0: 'body', 1: 'head', 2: 'shield', 3: 'wrist', 4: 'foots', 5: 'neck', 6: 'ear', 7: 'pendant' };
            return armorMap[subtype] || 'none';
        }
        if (type === 28) {
            if (subtype === 0) return 'costume';
            if (subtype === 1) return 'hair';
            if (subtype === 4) return 'weapon'; // Skin de Arma
            return 'none';
        }
        return 'none';
    }

    function resolveItemByVnum(vnum) {
        if (!Number.isFinite(vnum) || vnum <= 0) return null;
        const exact = catalogByNumericId.get(vnum);
        if (exact) {
            return {
                vnum,
                name: exact.itemName || `Item #${vnum}`,
                iconFile: exact.iconFile,
                itemType: exact.itemType,
                itemSubtype: exact.itemSubtype,
                equipType: inferEquipType(exact.itemType, exact.itemSubtype),
                inferred: false,
            };
        }
        // Tenta inferir nível de refino (+0..+9) pela base terminada em 0 ou pelo item promovido a +9
        const baseVnum = Math.floor(vnum / 10) * 10;
        const plus = vnum - baseVnum;
        const baseEntry = catalogByNumericId.get(baseVnum) || catalogByNumericId.get(baseVnum + 9);
        if (baseEntry && plus >= 0 && plus <= 9 && (baseEntry.itemType === 1 || baseEntry.itemType === 2)) {
            const baseName = baseEntry.itemName || `Item #${baseVnum}`;
            const refinedName = /\+\d+$/.test(baseName)
                ? baseName.replace(/\+\d+$/, `+${plus}`)
                : `${baseName} (+${plus})`;
            return {
                vnum,
                name: refinedName,
                iconFile: baseEntry.iconFile,
                itemType: baseEntry.itemType,
                itemSubtype: baseEntry.itemSubtype,
                equipType: inferEquipType(baseEntry.itemType, baseEntry.itemSubtype),
                inferred: true,
            };
        }
        // Verifica se existe em itemNames/itemTypes mesmo fora do catalogEntries
        const knownType = (typeof itemTypes !== 'undefined' && itemTypes[vnum] !== undefined) ? itemTypes[vnum] : null;
        const knownSub = (typeof itemSubtypes !== 'undefined' && itemSubtypes[vnum] !== undefined) ? itemSubtypes[vnum] : null;
        const knownName = (typeof itemNames !== 'undefined' && itemNames[vnum]) ? itemNames[vnum] : null;
        if (knownName || knownType !== null) {
            return {
                vnum,
                name: knownName || `Item #${vnum}`,
                iconFile: null,
                itemType: knownType,
                itemSubtype: knownSub,
                equipType: inferEquipType(knownType, knownSub),
                inferred: false,
            };
        }
        return { vnum, name: `Item #${vnum}`, iconFile: null, itemType: null, itemSubtype: null, equipType: null, inferred: false };
    }

    // Elementos DOM da Aba 4
    const creatorVnumInput = document.getElementById('creator-vnum');
    const creatorSearchInput = document.getElementById('creator-item-search');
    const creatorSuggestions = document.getElementById('creator-suggestions');
    const creatorEquipSelect = document.getElementById('creator-equip-type');
    const creatorFreeMode = document.getElementById('creator-free-mode');
    const creatorDetectedBadge = document.getElementById('creator-detected-badge');
    const creatorNoBonusBanner = document.getElementById('creator-no-bonus-banner');
    const creatorNoBonusText = document.getElementById('creator-no-bonus-text');
    const creatorNormalCard = document.getElementById('creator-normal-card');
    const creatorRareCard = document.getElementById('creator-rare-card');
    const creatorNormalContainer = document.getElementById('creator-normal-attrs');
    const creatorRareContainer = document.getElementById('creator-rare-attrs');
    const creatorClearNormalBtn = document.getElementById('creator-clear-normal');
    const creatorClearRareBtn = document.getElementById('creator-clear-rare');
    const creatorSocketPresets = document.getElementById('creator-socket-presets');
    const creatorSocketsGrid = document.getElementById('creator-sockets-grid');
    const creatorPreviewVnum = document.getElementById('creator-preview-vnum');
    const creatorPreviewIcon = document.getElementById('creator-preview-icon');
    const creatorPreviewTooltip = document.getElementById('creator-preview-tooltip');
    const creatorModeInsertBtn = document.getElementById('creator-mode-insert');
    const creatorModeUpdateBtn = document.getElementById('creator-mode-update');
    const creatorInsertFields = document.getElementById('creator-insert-fields');
    const creatorUpdateFields = document.getElementById('creator-update-fields');
    const creatorOwnerId = document.getElementById('creator-owner-id');
    const creatorOwnerHint = document.getElementById('creator-owner-hint');
    const creatorWindow = document.getElementById('creator-window');
    const creatorPos = document.getElementById('creator-pos');
    const creatorCount = document.getElementById('creator-count');
    const creatorPrice = document.getElementById('creator-price');
    const creatorCustomId = document.getElementById('creator-custom-id');
    const creatorTargetId = document.getElementById('creator-target-id');
    const creatorUpdVnum = document.getElementById('creator-upd-vnum');
    const creatorUpdSockets = document.getElementById('creator-upd-sockets');
    const creatorUpdLoc = document.getElementById('creator-upd-loc');
    const creatorSqlOutput = document.getElementById('creator-sql-output');
    const creatorCopySqlBtn = document.getElementById('creator-copy-sql');
    const creatorResetAllBtn = document.getElementById('creator-reset-all');

    const creatorState = {
        vnum: 0,
        itemInfo: null,
        equipType: 'weapon',
        freeMode: false,
        sqlMode: 'INSERT',
        attrs: Array.from({ length: 7 }, () => ({ type: 0, value: 0 })),
        sockets: [0, 0, 0, 0, 0, 0],
    };

    const creatorAttrRows = [];
    const creatorSocketInputs = [];

    function isCreatorBonusLocked() {
        if (creatorState.itemInfo && creatorState.itemInfo.equipType === 'none') return true;
        return creatorState.equipType === 'none';
    }

    function getAllowedNormalAttrs() {
        if (isCreatorBonusLocked()) return [];
        if (creatorState.freeMode || creatorState.equipType === 'free') {
            return [...ITEM_ATTR_NORMAL, ...ITEM_ATTR_FREE_EXTRA].sort((a, b) => a.id - b.id);
        }
        return ITEM_ATTR_NORMAL.filter(a => a.slots.includes(creatorState.equipType));
    }

    function getAllowedRareAttrs() {
        if (isCreatorBonusLocked()) return [];
        if (creatorState.freeMode || creatorState.equipType === 'free') {
            return ITEM_ATTR_RARE;
        }
        return ITEM_ATTR_RARE.filter(a => a.slots.includes(creatorState.equipType));
    }

    function applyCreatorBonusLockState() {
        const locked = isCreatorBonusLocked();
        const info = creatorState.itemInfo;
        const isKnownNonBonus = Boolean(info && info.equipType === 'none');

        if (creatorNormalCard) creatorNormalCard.classList.toggle('is-bonus-locked', locked);
        if (creatorRareCard) creatorRareCard.classList.toggle('is-bonus-locked', locked);
        if (creatorClearNormalBtn) creatorClearNormalBtn.disabled = locked;
        if (creatorClearRareBtn) creatorClearRareBtn.disabled = locked;
        if (creatorEquipSelect) creatorEquipSelect.disabled = isKnownNonBonus;
        if (creatorFreeMode) {
            if (isKnownNonBonus) {
                creatorFreeMode.checked = false;
                creatorState.freeMode = false;
            }
            creatorFreeMode.disabled = isKnownNonBonus;
            const toggleLabel = creatorFreeMode.closest('.creator-free-toggle');
            if (toggleLabel) toggleLabel.classList.toggle('is-disabled', isKnownNonBonus);
        }

        if (locked) {
            for (let i = 0; i < 7; i++) {
                creatorState.attrs[i] = { type: 0, value: 0 };
            }
        }

        creatorAttrRows.forEach(row => {
            row.select.disabled = locked;
            row.valInput.disabled = locked;
            if (row.clearBtn) row.clearBtn.disabled = locked;
            if (locked) row.valInput.value = '0';
        });

        if (creatorNoBonusBanner) {
            creatorNoBonusBanner.classList.toggle('hidden', !locked);
            if (locked && creatorNoBonusText) {
                const reason = (info && info.itemType !== null && info.itemType !== undefined)
                    ? getNonBonusReason(info.itemType, info.itemSubtype)
                    : 'Categoria bloqueada';
                const itemLabel = info ? `${info.name} (${reason})` : 'Este tipo de item';
                creatorNoBonusText.textContent = `${itemLabel} não aceita bônus (item_attr) no Metin2. Os campos de bônus permanecem bloqueados e o SQL será gerado com attrtype0..6 = 0.`;
            }
        }

        if (creatorDetectedBadge) {
            creatorDetectedBadge.classList.toggle('is-locked', locked);
        }
    }

    function updateCreatorHeaderCount() {
        if (activeMainTab !== 'creator') return;
        const activeBonuses = creatorState.attrs.filter(a => a.type > 0).length;
        const vLabel = creatorState.vnum > 0 ? `vnum ${creatorState.vnum}` : 'Sem item';
        imageCount.textContent = `${creatorState.sqlMode}  ·  ${vLabel}  ·  ${activeBonuses} bônus`;
    }

    function refreshAttrSelectOptions() {
        const normalAllowed = getAllowedNormalAttrs();
        const rareAllowed = getAllowedRareAttrs();

        const usedNormalIds = new Set(
            creatorState.attrs.slice(0, 5).map(a => a.type).filter(id => id > 0)
        );
        const usedRareIds = new Set(
            creatorState.attrs.slice(5, 7).map(a => a.type).filter(id => id > 0)
        );

        creatorAttrRows.forEach(row => {
            const idx = row.index;
            const isRare = idx >= 5;
            const allowedList = isRare ? rareAllowed : normalAllowed;
            const usedSet = isRare ? usedRareIds : usedNormalIds;
            const currentId = creatorState.attrs[idx].type;

            // Se mudou de categoria e o bônus atual não é mais permitido (e não está em modo livre), limpa
            const stillValid = currentId === 0 || allowedList.some(a => a.id === currentId);
            if (!stillValid) {
                creatorState.attrs[idx] = { type: 0, value: 0 };
                row.valInput.value = '0';
            }

            const selectedId = creatorState.attrs[idx].type;
            row.select.replaceChildren();

            const noneOpt = document.createElement('option');
            noneOpt.value = '0';
            noneOpt.textContent = isRare
                ? `— Sem ${idx + 1}º bônus raro —`
                : `— Sem ${idx + 1}º bônus —`;
            row.select.appendChild(noneOpt);

            if (allowedList.length === 0) {
                const emptyOpt = document.createElement('option');
                emptyOpt.value = '0';
                emptyOpt.disabled = true;
                emptyOpt.textContent = 'Nenhum bônus raro padrão para este tipo (ative Modo Livre)';
                row.select.appendChild(emptyOpt);
            } else {
                allowedList.forEach(a => {
                    const opt = document.createElement('option');
                    opt.value = String(a.id);
                    const isDup = !creatorState.freeMode && a.id !== selectedId && usedSet.has(a.id);
                    opt.disabled = isDup;
                    opt.textContent = `${String(a.id).padStart(2, '0')} — ${a.label}${isDup ? ' (já usado)' : ''}`;
                    row.select.appendChild(opt);
                });
            }

            row.select.value = String(selectedId);

            // Atualizar pílulas de valores lv1..lv5
            row.pillsWrap.replaceChildren();
            const attrDef = allowedList.find(a => a.id === selectedId);
            if (attrDef) {
                const lvList = isRare ? [attrDef.val] : (attrDef.levels || []);
                lvList.forEach(v => {
                    const pill = document.createElement('button');
                    pill.type = 'button';
                    pill.className = 'creator-lv-pill' + (creatorState.attrs[idx].value === v ? ' active' : '');
                    pill.textContent = `${v}${attrDef.unit || ''}`;
                    pill.addEventListener('click', () => {
                        creatorState.attrs[idx].value = v;
                        row.valInput.value = String(v);
                        refreshAttrSelectOptions();
                        renderCreatorPreviewAndSql();
                    });
                    row.pillsWrap.appendChild(pill);
                });
            }
        });
    }

    function buildAttrRow(index, isRare) {
        const wrap = document.createElement('div');
        wrap.className = 'creator-attr-row' + (isRare ? ' is-rare' : '');

        const top = document.createElement('div');
        top.className = 'creator-attr-top';

        const badge = document.createElement('span');
        badge.className = 'creator-slot-num';
        badge.textContent = `${index + 1}º`;

        const select = document.createElement('select');
        select.className = 'creator-select creator-attr-select';
        select.setAttribute('aria-label', `${index + 1}º bônus do item`);

        const valInput = document.createElement('input');
        valInput.type = 'number';
        valInput.className = 'flag-num-input creator-attr-val';
        valInput.value = '0';
        valInput.placeholder = 'Valor';
        valInput.setAttribute('aria-label', `Valor do ${index + 1}º bônus`);

        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'flag-clear-btn';
        clearBtn.textContent = '×';
        clearBtn.title = `Limpar ${index + 1}º bônus`;

        top.append(badge, select, valInput, clearBtn);

        const pillsWrap = document.createElement('div');
        pillsWrap.className = 'creator-lv-pills';

        wrap.append(top, pillsWrap);

        select.addEventListener('change', () => {
            const newId = parseInt(select.value, 10) || 0;
            creatorState.attrs[index].type = newId;
            if (newId === 0) {
                creatorState.attrs[index].value = 0;
                valInput.value = '0';
            } else {
                const list = isRare ? getAllowedRareAttrs() : getAllowedNormalAttrs();
                const def = list.find(a => a.id === newId);
                const suggested = def ? (isRare ? def.val : def.levels[def.levels.length - 1]) : 0;
                creatorState.attrs[index].value = suggested;
                valInput.value = String(suggested);
            }
            refreshAttrSelectOptions();
            renderCreatorPreviewAndSql();
        });

        valInput.addEventListener('input', () => {
            const parsed = parseInt(valInput.value, 10);
            creatorState.attrs[index].value = isNaN(parsed) ? 0 : parsed;
            refreshAttrSelectOptions();
            renderCreatorPreviewAndSql();
        });

        clearBtn.addEventListener('click', () => {
            creatorState.attrs[index] = { type: 0, value: 0 };
            valInput.value = '0';
            refreshAttrSelectOptions();
            renderCreatorPreviewAndSql();
        });

        creatorAttrRows.push({ index, isRare, select, valInput, clearBtn, pillsWrap });
        return wrap;
    }

    function generateItemSql() {
        const vnum = creatorState.vnum || 0;
        const ownerId = parseInt(creatorOwnerId?.value, 10) || 0;
        const win = creatorWindow?.value || 'INVENTORY';
        const pos = parseInt(creatorPos?.value, 10) || 0;
        const count = Math.min(255, Math.max(1, parseInt(creatorCount?.value, 10) || 1));
        const price = Math.max(0, parseInt(creatorPrice?.value, 10) || 0);
        const customIdRaw = creatorCustomId?.value.trim() || '';
        const customId = customIdRaw ? parseInt(customIdRaw, 10) : null;

        const s = creatorState.sockets;
        const a = creatorState.attrs;

        if (creatorState.sqlMode === 'INSERT') {
            const cols = [];
            const vals = [];

            if (customId && Number.isFinite(customId) && customId > 0) {
                cols.push('`id`');
                vals.push(String(customId));
            }

            cols.push(
                '`owner_id`', '`window`', '`pos`', '`count`', '`vnum`',
                '`socket0`', '`socket1`', '`socket2`', '`socket3`', '`socket4`', '`socket5`',
                '`attrtype0`', '`attrvalue0`', '`attrtype1`', '`attrvalue1`',
                '`attrtype2`', '`attrvalue2`', '`attrtype3`', '`attrvalue3`',
                '`attrtype4`', '`attrvalue4`', '`attrtype5`', '`attrvalue5`',
                '`attrtype6`', '`attrvalue6`', '`price`'
            );

            vals.push(
                String(ownerId), `'${win}'`, String(pos), String(count), String(vnum),
                ...s.map(v => String(v)),
                String(a[0].type), String(a[0].value), String(a[1].type), String(a[1].value),
                String(a[2].type), String(a[2].value), String(a[3].type), String(a[3].value),
                String(a[4].type), String(a[4].value), String(a[5].type), String(a[5].value),
                String(a[6].type), String(a[6].value), String(price)
            );

            const itemComment = creatorState.itemInfo ? `-- ${creatorState.itemInfo.name} (vnum ${vnum})\n` : '';
            return `${itemComment}INSERT INTO player.item (\n    ${cols.join(', ')}\n) VALUES (\n    ${vals.join(', ')}\n);`;
        }

        // Modo UPDATE
        const targetIdRaw = creatorTargetId?.value.trim() || '';
        const targetId = targetIdRaw && !isNaN(parseInt(targetIdRaw, 10))
            ? parseInt(targetIdRaw, 10)
            : '<ID_DO_ITEM>';

        const sets = [];
        if (creatorUpdLoc?.checked) {
            sets.push(`    \`owner_id\` = ${ownerId}, \`window\` = '${win}', \`pos\` = ${pos}`);
        }
        if (creatorUpdVnum?.checked) {
            sets.push(`    \`vnum\` = ${vnum}, \`count\` = ${count}`);
        }
        if (creatorUpdSockets?.checked) {
            sets.push(`    \`socket0\` = ${s[0]}, \`socket1\` = ${s[1]}, \`socket2\` = ${s[2]}, \`socket3\` = ${s[3]}, \`socket4\` = ${s[4]}, \`socket5\` = ${s[5]}`);
        }

        for (let i = 0; i < 7; i++) {
            sets.push(`    \`attrtype${i}\` = ${a[i].type}, \`attrvalue${i}\` = ${a[i].value}`);
        }

        const headerComment = targetId === '<ID_DO_ITEM>'
            ? '-- Informe acima o ID da linha em player.item antes de executar\n'
            : (creatorState.itemInfo ? `-- Atualizar ${creatorState.itemInfo.name} (linha id=${targetId})\n` : '');

        return `${headerComment}UPDATE player.item\nSET\n${sets.join(',\n')}\nWHERE \`id\` = ${targetId};`;
    }

    const NATIVE_APPLY_FALLBACK = {
        54: { label: 'Defesa', unit: '' },
        58: { label: 'HP Máx.', unit: '%' },
        66: { label: 'Bônus de EXP', unit: '%' },
        69: { label: 'HP Máx.', unit: '%' },
        70: { label: 'SP Máx.', unit: '%' },
        94: { label: 'Resistência a Sangramento', unit: '%' },
        95: { label: 'Defesa contra Garras', unit: '%' },
        96: { label: 'Resistência a Flechas', unit: '%' },
        99: { label: 'Poder do Raio', unit: '%' },
        100: { label: 'Poder do Fogo', unit: '%' },
        101: { label: 'Poder do Gelo', unit: '%' },
        102: { label: 'Poder do Vento', unit: '%' },
        103: { label: 'Poder da Terra', unit: '%' },
        104: { label: 'Poder das Trevas', unit: '%' },
    };

    function formatEquipableClasses(classAnti) {
        if (!classAnti) return '';
        const classes = [];
        if (!(classAnti & 4)) classes.push('Guerreiro');
        if (!(classAnti & 8)) classes.push('Ninja');
        if (!(classAnti & 16)) classes.push('Shura');
        if (!(classAnti & 32)) classes.push('Shaman');
        if (!(classAnti & 262144)) classes.push('Lycan');
        if (classes.length === 0 || classes.length === 5) return '';
        return classes.join(', ');
    }

    function renderCreatorPreviewAndSql() {
        // 1. Preview do ícone e tooltip estilo Metin2
        if (creatorPreviewVnum) {
            creatorPreviewVnum.textContent = creatorState.vnum > 0 ? `vnum: ${creatorState.vnum}` : 'vnum: —';
        }

        if (creatorPreviewIcon) {
            creatorPreviewIcon.replaceChildren();
            if (creatorState.itemInfo && creatorState.itemInfo.iconFile) {
                const img = document.createElement('img');
                img.src = `assets/img/${creatorState.itemInfo.iconFile}`;
                img.alt = creatorState.itemInfo.name;
                creatorPreviewIcon.appendChild(img);
            } else {
                const span = document.createElement('span');
                span.className = 'creator-preview-empty-icon';
                span.textContent = creatorState.vnum > 0 ? '📦' : '⚒️';
                creatorPreviewIcon.appendChild(span);
            }
        }

        if (creatorPreviewTooltip) {
            creatorPreviewTooltip.replaceChildren();
            const title = document.createElement('div');
            title.className = 'ingame-title';
            title.textContent = creatorState.itemInfo ? creatorState.itemInfo.name : 'Selecione um item';
            creatorPreviewTooltip.appendChild(title);

            const typeSub = document.createElement('div');
            typeSub.className = 'ingame-sub';
            const catLabel = EQUIP_TYPE_LABELS[creatorState.equipType] || creatorState.equipType;
            typeSub.textContent = creatorState.vnum > 0
                ? `${catLabel} · Qtd: ${creatorCount?.value || 1}`
                : 'Digite o ID ou nome ao lado';
            creatorPreviewTooltip.appendChild(typeSub);

            // Atributos padrão do item_proto (Nível, Ataque, Ataque Mágico, Defesa, applytype0..2)
            const baseStats = (typeof itemBaseStats !== 'undefined' && creatorState.vnum > 0)
                ? itemBaseStats[creatorState.vnum]
                : null;

            if (baseStats) {
                const hasCoreStats = baseStats.l || baseStats.a || baseStats.m || baseStats.d || (baseStats.p && baseStats.p.length);
                if (hasCoreStats) {
                    const baseSep = document.createElement('div');
                    baseSep.className = 'ingame-sep';
                    creatorPreviewTooltip.appendChild(baseSep);
                }

                if (baseStats.l) {
                    const lvlEl = document.createElement('div');
                    lvlEl.className = 'ingame-base-level';
                    lvlEl.textContent = `A partir do Nv. ${baseStats.l}`;
                    creatorPreviewTooltip.appendChild(lvlEl);
                }

                if (baseStats.a) {
                    const atkEl = document.createElement('div');
                    atkEl.className = 'ingame-base-stat';
                    atkEl.textContent = `Valor de Ataque: ${baseStats.a[0]} - ${baseStats.a[1]}`;
                    creatorPreviewTooltip.appendChild(atkEl);
                }

                if (baseStats.m) {
                    const magEl = document.createElement('div');
                    magEl.className = 'ingame-base-stat';
                    magEl.textContent = `Valor de Ataque Mágico: ${baseStats.m[0]} - ${baseStats.m[1]}`;
                    creatorPreviewTooltip.appendChild(magEl);
                }

                if (baseStats.d) {
                    const defEl = document.createElement('div');
                    defEl.className = 'ingame-base-stat';
                    defEl.textContent = `Defesa: ${baseStats.d}`;
                    creatorPreviewTooltip.appendChild(defEl);
                }

                if (baseStats.p && baseStats.p.length > 0) {
                    baseStats.p.forEach(([apType, apVal]) => {
                        const def = ALL_ATTRS_BY_ID.get(apType) || NATIVE_APPLY_FALLBACK[apType];
                        const line = document.createElement('div');
                        line.className = 'ingame-base-apply' + (apVal < 0 ? ' is-negative' : '');
                        const name = def ? def.label : `Atributo #${apType}`;
                        const unit = def ? def.unit : '';
                        const sign = apVal >= 0 ? '+' : '';
                        line.textContent = `${name} ${sign}${apVal}${unit}`;
                        creatorPreviewTooltip.appendChild(line);
                    });
                }
            }

            const activeAttrs = creatorState.attrs
                .map((a, idx) => ({ ...a, idx }))
                .filter(a => a.type > 0);

            if (activeAttrs.length > 0) {
                const sep = document.createElement('div');
                sep.className = 'ingame-sep';
                creatorPreviewTooltip.appendChild(sep);

                activeAttrs.forEach(a => {
                    const def = ALL_ATTRS_BY_ID.get(a.type);
                    const line = document.createElement('div');
                    line.className = a.idx >= 5 ? 'ingame-bonus-rare' : 'ingame-bonus-normal';
                    const name = def ? def.label : `Bônus #${a.type}`;
                    const unit = def ? def.unit : '';
                    const sign = a.value >= 0 ? '+' : '';
                    line.textContent = (a.type === 48 || a.type === 49 || a.type === 50)
                        ? name
                        : `${name} ${sign}${a.value}${unit}`;
                    creatorPreviewTooltip.appendChild(line);
                });
            }

            if (baseStats && baseStats.c) {
                const clsText = formatEquipableClasses(baseStats.c);
                if (clsText) {
                    const clsSep = document.createElement('div');
                    clsSep.className = 'ingame-sep';
                    creatorPreviewTooltip.appendChild(clsSep);

                    const clsTitle = document.createElement('div');
                    clsTitle.className = 'ingame-equip-label';
                    clsTitle.textContent = '[Equipável]';
                    creatorPreviewTooltip.appendChild(clsTitle);

                    const clsVal = document.createElement('div');
                    clsVal.className = 'ingame-equip-classes';
                    clsVal.textContent = clsText;
                    creatorPreviewTooltip.appendChild(clsVal);
                }
            }
        }

        // 2. Atualizar SQL
        if (creatorSqlOutput) {
            creatorSqlOutput.textContent = generateItemSql();
        }

        updateCreatorHeaderCount();
    }

    function selectCreatorVnum(vnum, autoDetectType = true) {
        creatorState.vnum = vnum > 0 ? vnum : 0;
        const info = vnum > 0 ? resolveItemByVnum(vnum) : null;
        creatorState.itemInfo = info;

        if (creatorDetectedBadge) {
            if (!info) {
                creatorDetectedBadge.textContent = 'Nenhum item';
            } else if (info.equipType === 'none') {
                const reason = (info.itemType !== null && info.itemType !== undefined)
                    ? getNonBonusReason(info.itemType, info.itemSubtype)
                    : 'Sem bônus';
                creatorDetectedBadge.textContent = `🚫 Sem bônus (${reason})`;
            } else if (info.equipType && info.equipType !== 'free') {
                creatorDetectedBadge.textContent = `Detectado: ${EQUIP_TYPE_LABELS[info.equipType]}`;
            } else {
                creatorDetectedBadge.textContent = `ID #${vnum}`;
            }
        }

        if (autoDetectType) {
            if (info && info.equipType) {
                creatorState.equipType = info.equipType;
                if (creatorEquipSelect) creatorEquipSelect.value = info.equipType;
            } else if (!info && creatorState.equipType === 'none') {
                creatorState.equipType = 'weapon';
                if (creatorEquipSelect) creatorEquipSelect.value = 'weapon';
            }
        }

        applyCreatorBonusLockState();
        refreshAttrSelectOptions();
        renderCreatorPreviewAndSql();
    }

    // Montar UI inicial da Aba 4
    if (creatorNormalContainer && creatorRareContainer) {
        for (let i = 0; i < 5; i++) {
            creatorNormalContainer.appendChild(buildAttrRow(i, false));
        }
        for (let i = 5; i < 7; i++) {
            creatorRareContainer.appendChild(buildAttrRow(i, true));
        }
    }

    if (creatorSocketPresets && creatorSocketsGrid) {
        SOCKET_PRESETS.forEach(p => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'gm-quick-chip';
            btn.textContent = p.label;
            btn.addEventListener('click', () => {
                p.values.forEach((v, idx) => {
                    creatorState.sockets[idx] = v;
                    if (creatorSocketInputs[idx]) creatorSocketInputs[idx].value = String(v);
                });
                flashCopiedElement(btn);
                renderCreatorPreviewAndSql();
            });
            creatorSocketPresets.appendChild(btn);
        });

        for (let i = 0; i < 6; i++) {
            const field = document.createElement('div');
            field.className = 'creator-field';
            field.innerHTML = `<label class="flag-io-label" for="creator-socket-${i}">socket${i}</label>`;
            const inp = document.createElement('input');
            inp.type = 'number';
            inp.min = '0';
            inp.step = '1';
            inp.id = `creator-socket-${i}`;
            inp.className = 'flag-num-input';
            inp.value = '0';
            inp.addEventListener('input', () => {
                const val = parseInt(inp.value, 10);
                creatorState.sockets[i] = isNaN(val) || val < 0 ? 0 : val;
                renderCreatorPreviewAndSql();
            });
            field.appendChild(inp);
            creatorSocketsGrid.appendChild(field);
            creatorSocketInputs.push(inp);
        }
    }

    // Eventos de seleção de item (VNUM + Autocomplete por nome)
    if (creatorVnumInput) {
        creatorVnumInput.addEventListener('input', () => {
            const val = parseInt(creatorVnumInput.value, 10);
            selectCreatorVnum(isNaN(val) ? 0 : val, true);
        });
    }

    if (creatorSearchInput && creatorSuggestions) {
        creatorSearchInput.addEventListener('input', () => {
            const q = normalizeText(creatorSearchInput.value.trim());
            creatorSuggestions.replaceChildren();
            if (q.length < 2) {
                creatorSuggestions.classList.add('hidden');
                return;
            }
            const matches = [];
            for (let i = 0; i < catalogEntries.length && matches.length < 10; i++) {
                const e = catalogEntries[i];
                if (!e.isNum || !e.itemName) continue;
                if (normalizeText(e.itemName).includes(q) || String(e.displayId).includes(q)) {
                    matches.push(e);
                }
            }
            if (matches.length === 0) {
                creatorSuggestions.classList.add('hidden');
                return;
            }
            matches.forEach(e => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'creator-suggestion-item';
                btn.setAttribute('role', 'option');
                const iconHtml = e.iconFile
                    ? `<img src="assets/img/${escapeHtml(e.iconFile)}" alt="" loading="lazy">`
                    : `<span class="creator-sugg-fallback">📦</span>`;
                btn.innerHTML = `${iconHtml}<span class="creator-sugg-name">${escapeHtml(e.itemName)}</span><code class="creator-sugg-id">#${e.displayId}</code>`;
                btn.addEventListener('click', () => {
                    if (creatorVnumInput) creatorVnumInput.value = String(e.displayId);
                    creatorSearchInput.value = e.itemName;
                    creatorSuggestions.classList.add('hidden');
                    selectCreatorVnum(e.displayId, true);
                });
                creatorSuggestions.appendChild(btn);
            });
            creatorSuggestions.classList.remove('hidden');
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.creator-autocomplete')) {
                creatorSuggestions.classList.add('hidden');
            }
        });
    }

    if (creatorEquipSelect) {
        creatorEquipSelect.addEventListener('change', () => {
            creatorState.equipType = creatorEquipSelect.value;
            applyCreatorBonusLockState();
            refreshAttrSelectOptions();
            renderCreatorPreviewAndSql();
        });
    }

    if (creatorFreeMode) {
        creatorFreeMode.addEventListener('change', () => {
            if (creatorState.itemInfo && creatorState.itemInfo.equipType === 'none') {
                creatorFreeMode.checked = false;
                creatorState.freeMode = false;
                return;
            }
            creatorState.freeMode = creatorFreeMode.checked;
            applyCreatorBonusLockState();
            refreshAttrSelectOptions();
            renderCreatorPreviewAndSql();
        });
    }

    if (creatorClearNormalBtn) {
        creatorClearNormalBtn.addEventListener('click', () => {
            for (let i = 0; i < 5; i++) {
                creatorState.attrs[i] = { type: 0, value: 0 };
                if (creatorAttrRows[i]) creatorAttrRows[i].valInput.value = '0';
            }
            refreshAttrSelectOptions();
            renderCreatorPreviewAndSql();
        });
    }

    if (creatorClearRareBtn) {
        creatorClearRareBtn.addEventListener('click', () => {
            for (let i = 5; i < 7; i++) {
                creatorState.attrs[i] = { type: 0, value: 0 };
                if (creatorAttrRows[i]) creatorAttrRows[i].valInput.value = '0';
            }
            refreshAttrSelectOptions();
            renderCreatorPreviewAndSql();
        });
    }

    function setCreatorSqlMode(mode) {
        creatorState.sqlMode = mode;
        const isInsert = mode === 'INSERT';
        if (creatorModeInsertBtn) {
            creatorModeInsertBtn.classList.toggle('active', isInsert);
            creatorModeInsertBtn.setAttribute('aria-selected', isInsert ? 'true' : 'false');
        }
        if (creatorModeUpdateBtn) {
            creatorModeUpdateBtn.classList.toggle('active', !isInsert);
            creatorModeUpdateBtn.setAttribute('aria-selected', !isInsert ? 'true' : 'false');
        }
        if (creatorInsertFields) creatorInsertFields.classList.toggle('hidden', !isInsert);
        if (creatorUpdateFields) creatorUpdateFields.classList.toggle('hidden', isInsert);
        renderCreatorPreviewAndSql();
    }

    if (creatorModeInsertBtn) creatorModeInsertBtn.addEventListener('click', () => setCreatorSqlMode('INSERT'));
    if (creatorModeUpdateBtn) creatorModeUpdateBtn.addEventListener('click', () => setCreatorSqlMode('UPDATE'));

    [creatorOwnerId, creatorWindow, creatorPos, creatorCount, creatorPrice, creatorCustomId, creatorTargetId, creatorUpdVnum, creatorUpdSockets, creatorUpdLoc].forEach(el => {
        if (!el) return;
        const evt = el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input';
        el.addEventListener(evt, () => {
            if (el === creatorWindow && creatorOwnerHint) {
                const isAccountOwner = creatorWindow.value === 'SAFEBOX' || creatorWindow.value === 'MALL';
                creatorOwnerHint.textContent = isAccountOwner ? '(account_id)' : '(player.id)';
            }
            renderCreatorPreviewAndSql();
        });
    });

    if (creatorCopySqlBtn) {
        creatorCopySqlBtn.addEventListener('click', async () => {
            const sqlText = generateItemSql();
            if (await copyToClipboard(sqlText)) {
                flashCopiedElement(creatorCopySqlBtn);
                showToast(`SQL ${creatorState.sqlMode} `, 'copiado', ' para a área de transferência!');
            }
        });
    }

    if (creatorResetAllBtn) {
        creatorResetAllBtn.addEventListener('click', () => {
            if (creatorVnumInput) creatorVnumInput.value = '';
            if (creatorSearchInput) creatorSearchInput.value = '';
            if (creatorEquipSelect) creatorEquipSelect.value = 'weapon';
            if (creatorFreeMode) creatorFreeMode.checked = false;
            creatorState.vnum = 0;
            creatorState.itemInfo = null;
            creatorState.equipType = 'weapon';
            creatorState.freeMode = false;
            creatorState.attrs = Array.from({ length: 7 }, () => ({ type: 0, value: 0 }));
            creatorState.sockets = [0, 0, 0, 0, 0, 0];
            creatorAttrRows.forEach(r => { r.valInput.value = '0'; });
            creatorSocketInputs.forEach(inp => { inp.value = '0'; });
            if (creatorOwnerId) creatorOwnerId.value = '1';
            if (creatorWindow) creatorWindow.value = 'INVENTORY';
            if (creatorOwnerHint) creatorOwnerHint.textContent = '(player.id)';
            if (creatorPos) creatorPos.value = '0';
            if (creatorCount) creatorCount.value = '1';
            if (creatorPrice) creatorPrice.value = '0';
            if (creatorCustomId) creatorCustomId.value = '';
            if (creatorTargetId) creatorTargetId.value = '';
            if (creatorDetectedBadge) creatorDetectedBadge.textContent = 'Nenhum item';
            applyCreatorBonusLockState();
            refreshAttrSelectOptions();
            renderCreatorPreviewAndSql();
            showToast('Forja SQL ', 'limpa', '!');
        });
    }

    // Inicializar selects e SQL inicial da Aba 4
    refreshAttrSelectOptions();
    renderCreatorPreviewAndSql();

    // ── API compartilhada para módulos extras (Drops, Quests, Refinamento) ───
    const tabActivateCallbacks = {};
    const catalogById = new Map();
    indexedItems.forEach(it => catalogById.set(String(it.displayId), it));

    function searchCatalog(rawQuery, limit = 12) {
        const q = normalizeText(String(rawQuery || '').trim());
        if (!q) return [];
        const exact = [];
        const starts = [];
        const contains = [];
        for (let i = 0; i < indexedItems.length; i++) {
            const it = indexedItems[i];
            if (it.idStr === q || it.rawIdStr === q) {
                exact.push(it);
            } else if (it.idStr.startsWith(q) || (it.searchName && it.searchName.startsWith(q))) {
                starts.push(it);
            } else if (it.idStr.includes(q) || (it.searchName && it.searchName.includes(q))) {
                contains.push(it);
            }
            if (exact.length + starts.length >= limit * 2) break;
        }
        return exact.concat(starts, contains).slice(0, limit);
    }

    function downloadTextFile(filename, content) {
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    window.Metin2Codex = {
        indexedItems,
        catalogById,
        searchCatalog,
        copyToClipboard,
        showToast,
        downloadTextFile,
        escapeHtml,
        normalizeText,
        FLAG_GROUPS,
        ANTIFLAG_PRESETS,
        showTooltipHtml(html, clientX, clientY) {
            tooltip.innerHTML = html;
            tooltip.classList.remove('hidden');
            positionTooltip(clientX, clientY);
        },
        moveTooltip(clientX, clientY) {
            positionTooltip(clientX, clientY);
        },
        hideTooltip() {
            tooltip.classList.add('hidden');
        },
        getActiveTab: () => activeMainTab,
        setHeaderStatus(tabName, text) {
            if (activeMainTab === tabName && imageCount) {
                imageCount.textContent = text;
            }
        },
        onTabActivate(tabName, fn) {
            tabActivateCallbacks[tabName] = fn;
        },
    };

    // ── Alternância entre Abas Principais ────────────────────────────────────
    const MAIN_TABS_CONFIG = {
        items: { btn: tabItemsBtn, panel: panelItems },
        mobs: { btn: tabMobsBtn, panel: panelMobs },
        gm: { btn: tabGmBtn, panel: panelGm },
        flags: { btn: tabFlagsBtn, panel: panelFlags },
        creator: { btn: tabCreatorBtn, panel: panelCreator },
        drops: { btn: tabDropsBtn, panel: panelDrops },
        quests: { btn: tabQuestsBtn, panel: panelQuests },
        refine: { btn: tabRefineBtn, panel: panelRefine },
        shop: { btn: tabShopBtn, panel: panelShop },
    };

    function switchMainTab(tabName, updateUrl = true) {
        if (!MAIN_TABS_CONFIG[tabName]) return;
        activeMainTab = tabName;

        Object.entries(MAIN_TABS_CONFIG).forEach(([key, cfg]) => {
            const isActive = key === tabName;
            if (cfg.btn) {
                cfg.btn.classList.toggle('active', isActive);
                cfg.btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
            }
            if (cfg.panel) {
                cfg.panel.classList.toggle('hidden', !isActive);
            }
        });

        // Ocultar tooltip de item ao mudar de aba
        tooltip.classList.add('hidden');

        if (tabName === 'items') {
            ensureItemsRendered();
            updateCount(activeFilter, filteredItems.length);
            if (updateUrl) {
                history.replaceState(null, '', location.pathname + (activeFilter === 'all' ? '' : `#${activeFilter}`));
            }
        } else if (tabName === 'gm') {
            updateGmVisibility();
            if (updateUrl) {
                history.replaceState(null, '', `${location.pathname}#gm`);
            }
        } else if (tabName === 'flags') {
            updateFlagsHeaderCount();
            maybeAutoOpenFlagsGuide();
            if (updateUrl) {
                syncFlagsUrl();
            }
        } else if (tabName === 'creator') {
            updateCreatorHeaderCount();
            if (updateUrl) {
                history.replaceState(null, '', `${location.pathname}#creator`);
            }
        } else {
            if (typeof tabActivateCallbacks[tabName] === 'function') {
                tabActivateCallbacks[tabName]();
            }
            if (updateUrl) {
                history.replaceState(null, '', `${location.pathname}#${tabName}`);
            }
        }
    }

    if (tabItemsBtn) tabItemsBtn.addEventListener('click', () => switchMainTab('items'));
    if (tabMobsBtn) tabMobsBtn.addEventListener('click', () => switchMainTab('mobs'));
    if (tabGmBtn) tabGmBtn.addEventListener('click', () => switchMainTab('gm'));
    if (tabFlagsBtn) tabFlagsBtn.addEventListener('click', () => switchMainTab('flags'));
    if (tabCreatorBtn) tabCreatorBtn.addEventListener('click', () => switchMainTab('creator'));
    if (tabDropsBtn) tabDropsBtn.addEventListener('click', () => switchMainTab('drops'));
    if (tabQuestsBtn) tabQuestsBtn.addEventListener('click', () => switchMainTab('quests'));
    if (tabRefineBtn) tabRefineBtn.addEventListener('click', () => switchMainTab('refine'));
    if (tabShopBtn) tabShopBtn.addEventListener('click', () => switchMainTab('shop'));

    // ── Restaurar aba ou filtro da URL (query params ou hash) ─────────────────
    const initialSearchParams = new URLSearchParams(location.search);
    const hasFlagParams = initialSearchParams.has('antiflag') || initialSearchParams.has('flag') || initialSearchParams.has('wearflag');
    const hashFilter = location.hash.replace('#', '');
    if (hashFilter === 'mobs' || hashFilter === 'drops' || hashFilter === 'quests' || hashFilter === 'refine' || hashFilter === 'shop' || hashFilter === 'creator' || hashFilter === 'gm') {
        switchMainTab(hashFilter, false);
    } else if (hashFilter === 'flags' || hasFlagParams) {
        switchMainTab('flags', false);
    } else if (hashFilter && CATEGORY_MAP[hashFilter]) {
        applyFilter(hashFilter);
    } else {
        ensureItemsRendered();
    }

    // ── Aviso de disponibilidade por servidor (dispensável na sessão) ─────────
    const serverNotice = document.getElementById("server-notice");
    const serverNoticeClose = document.getElementById("server-notice-close");

    if (serverNotice) {
        try {
            if (sessionStorage.getItem("metin2_codex_notice_dismissed") === "1") {
                serverNotice.classList.add("hidden");
            }
        } catch {
            // Ignora caso sessionStorage não esteja disponível
        }

        if (serverNoticeClose) {
            serverNoticeClose.addEventListener("click", () => {
                serverNotice.classList.add("hidden");
                try {
                    sessionStorage.setItem("metin2_codex_notice_dismissed", "1");
                } catch {
                    // Ignora erro de storage
                }
            });
        }
    }

    // ── Botão Voltar ao Topo ──────────────────────────────────────────────────
    window.addEventListener("scroll", () => {
        backToTopBtn.classList.toggle("hidden", window.scrollY <= 300);
    });

    backToTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
});
