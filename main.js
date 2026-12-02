document.addEventListener("DOMContentLoaded", () => {
    const gallery = document.getElementById("gallery");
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
            const displayId = isNum ? parseInt(id, 10) : id;
            if (isNum) seenNumericIds.add(displayId);

            const itemName = (typeof itemNames !== 'undefined' && itemNames[displayId])
                ? itemNames[displayId]
                : null;
            const itemType = (typeof itemTypes !== 'undefined' && itemTypes[displayId] !== undefined)
                ? itemTypes[displayId]
                : null;
            const itemSubtype = (typeof itemSubtypes !== 'undefined' && itemSubtypes[displayId] !== undefined)
                ? itemSubtypes[displayId]
                : null;

            catalogEntries.push({
                displayId,
                rawId: id,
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

    // ── Renderizar galeria + índice pré-computado em memória ──────────────────
    let namedCount = 0;
    const indexedItems = [];
    const fragment = document.createDocumentFragment();

    catalogEntries.forEach(entry => {
        const { displayId, rawId, iconFile, itemName, itemType, itemSubtype, meta } = entry;

        if (itemName) namedCount++;

        const cardLabel = itemName || `#${displayId}`;
        const safeName = itemName ? escapeHtml(itemName) : '';
        const safeMeta = meta ? `<span class="tooltip-meta">${escapeHtml(meta)}</span>` : '';
        const tooltipHtml = itemName
            ? `<span class="tooltip-name">${safeName}</span>${safeMeta}<span class="tooltip-id">ID: ${displayId}</span><span class="tooltip-hint">Clique para copiar o ID</span>`
            : `<span class="tooltip-id">ID: ${displayId}</span><span class="tooltip-hint">Clique para copiar o ID</span>`;

        // Criar card
        const itemDiv = document.createElement('div');
        itemDiv.className = 'gallery-item';
        itemDiv.dataset.id = displayId;
        itemDiv.dataset.name = itemName || '';
        itemDiv.dataset.type = itemType !== null ? itemType : 'unknown';
        if (itemSubtype !== null) itemDiv.dataset.subtype = itemSubtype;
        itemDiv.tabIndex = 0;
        itemDiv.setAttribute('role', 'button');
        itemDiv.setAttribute('aria-label', itemName ? `Copiar ID ${displayId} (${itemName})` : `Copiar ID ${displayId}`);
        if (!itemName) itemDiv.classList.add('no-name');

        if (iconFile) {
            const img = document.createElement('img');
            img.src = `img/${iconFile}`;
            img.alt = itemName ? `${itemName} (ID: ${displayId})` : `Item ${displayId}`;
            img.loading = 'lazy';
            itemDiv.appendChild(img);
        } else {
            itemDiv.classList.add('has-placeholder');
            itemDiv.appendChild(hairPlaceholderTpl.cloneNode(true));
        }

        const nameLabel = document.createElement('span');
        nameLabel.className = 'item-label';
        nameLabel.textContent = cardLabel;

        itemDiv.appendChild(nameLabel);
        fragment.appendChild(itemDiv);

        indexedItems.push({
            el: itemDiv,
            idStr: String(displayId).toLowerCase(),
            rawIdStr: rawId.toLowerCase(),
            searchName: itemName ? normalizeText(itemName) : '',
            type: itemType,
            subtype: itemSubtype,
            isHidden: false,
        });

        // Tooltip
        itemDiv.addEventListener('mouseenter', () => {
            tooltip.innerHTML = tooltipHtml;
            tooltip.classList.remove('hidden');
        });
        itemDiv.addEventListener('mousemove', (e) => {
            tooltip.style.left = `${e.clientX + 15}px`;
            tooltip.style.top = `${e.clientY + 15}px`;
        });
        itemDiv.addEventListener('mouseleave', () => {
            tooltip.classList.add('hidden');
        });
    });

    gallery.appendChild(fragment);
    updateCount('all', indexedItems.length);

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

    function showCopyFeedback(itemEl, id, itemName) {
        // Destaque visual breve no card clicado
        itemEl.classList.remove('copied');
        void itemEl.offsetWidth; // reinicia transição/estado em cliques repetidos
        itemEl.classList.add('copied');

        clearTimeout(itemEl._copiedTimer);
        itemEl._copiedTimer = setTimeout(() => {
            itemEl.classList.remove('copied');
        }, 600);

        // Atualizar e exibir toast
        if (!copyToast) return;
        copyToast.replaceChildren();

        const iconSpan = document.createElement('span');
        iconSpan.className = 'copy-toast-icon';
        iconSpan.textContent = '✓';
        iconSpan.setAttribute('aria-hidden', 'true');

        const msgSpan = document.createElement('span');
        msgSpan.className = 'copy-toast-text';

        const prefix = document.createTextNode('ID ');
        const idStrong = document.createElement('strong');
        idStrong.className = 'copy-toast-id';
        idStrong.textContent = id;
        const suffix = document.createTextNode(itemName ? ` (${itemName}) copiado!` : ' copiado!');

        msgSpan.append(prefix, idStrong, suffix);
        copyToast.append(iconSpan, msgSpan);

        copyToast.classList.remove('hidden');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            copyToast.classList.add('hidden');
        }, 1800);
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

        gallery.classList.toggle('is-searching', isSearchUpdate || hasQuery);

        let visibleCount = 0;

        for (let i = 0; i < indexedItems.length; i++) {
            const item = indexedItems[i];
            const matchesCat = matchesCategory(item, category);
            const matchesQuery = !hasQuery
                || item.idStr.includes(query)
                || item.rawIdStr.includes(query)
                || (item.searchName !== '' && item.searchName.includes(query));

            const shouldHide = !(matchesCat && matchesQuery);

            if (item.isHidden !== shouldHide) {
                item.isHidden = shouldHide;
                item.el.classList.toggle('filtered-out', shouldHide);
            }

            if (!shouldHide) visibleCount++;
        }

        updateCount(activeFilter, visibleCount);
        updateEmptyState(visibleCount);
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

    // ── Restaurar filtro da URL (hash) ────────────────────────────────────────
    const hashFilter = location.hash.replace('#', '');
    if (hashFilter && CATEGORY_MAP[hashFilter]) {
        // Pequeno timeout para garantir que o DOM está pronto
        setTimeout(() => applyFilter(hashFilter), 0);
    }

    // ── Botão Voltar ao Topo ──────────────────────────────────────────────────
    window.addEventListener("scroll", () => {
        backToTopBtn.classList.toggle("hidden", window.scrollY <= 300);
    });

    backToTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
});
