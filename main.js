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

    // Elementos das abas principais e painel de Comandos GM
    const tabItemsBtn = document.getElementById("tab-items");
    const tabGmBtn = document.getElementById("tab-gm");
    const tabItemsBadge = document.getElementById("tab-items-badge");
    const tabGmBadge = document.getElementById("tab-gm-badge");
    const panelItems = document.getElementById("panel-items");
    const panelGm = document.getElementById("panel-gm");
    const gmQuickChips = document.getElementById("gm-quick-chips");
    const gmSearchInput = document.getElementById("gm-search-input");
    const gmSearchClear = document.getElementById("gm-search-clear");
    const gmFilterBar = document.getElementById("gm-filter-bar");
    const gmGrid = document.getElementById("gm-grid");
    const gmEmptyState = document.getElementById("gm-empty-state");
    const gmEmptyMessage = document.getElementById("gm-empty-message");
    const gmEmptyReset = document.getElementById("gm-empty-reset");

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

        // ── Personagem & Skills ───────────────────────────────────────────────
        {
            cmd: '/inv',
            copy: '/inv',
            aliases: ['/in'],
            cat: 'character',
            desc: 'Ativa ou desativa a invisibilidade de GM, permitindo observar o mapa sem ser visto pelos jogadores.',
            quick: true,
            quickLabel: 'Invisibilidade',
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
            cmd: '/regen',
            copy: '/regen',
            cat: 'mobs',
            desc: 'Força o respawn/regeneração imediata dos grupos de monstros configurados no mapa atual.',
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

    // ── Alternância entre Abas Principais (Itens ↔ Comandos GM) ───────────────
    function switchMainTab(tabName, updateUrl = true) {
        if (tabName !== 'items' && tabName !== 'gm') return;
        activeMainTab = tabName;

        const isItems = tabName === 'items';
        if (tabItemsBtn) {
            tabItemsBtn.classList.toggle('active', isItems);
            tabItemsBtn.setAttribute('aria-selected', isItems ? 'true' : 'false');
        }
        if (tabGmBtn) {
            tabGmBtn.classList.toggle('active', !isItems);
            tabGmBtn.setAttribute('aria-selected', !isItems ? 'true' : 'false');
        }
        if (panelItems) panelItems.classList.toggle('hidden', !isItems);
        if (panelGm) panelGm.classList.toggle('hidden', isItems);

        // Ocultar tooltip de item ao mudar de aba
        tooltip.classList.add('hidden');

        if (isItems) {
            updateCount(activeFilter, lastItemsVisibleCount || indexedItems.length);
            if (updateUrl) {
                history.replaceState(null, '', activeFilter === 'all' ? ' ' : `#${activeFilter}`);
            }
        } else {
            updateGmVisibility();
            if (updateUrl) {
                history.replaceState(null, '', '#gm');
            }
        }
    }

    if (tabItemsBtn) tabItemsBtn.addEventListener('click', () => switchMainTab('items'));
    if (tabGmBtn) tabGmBtn.addEventListener('click', () => switchMainTab('gm'));

    // ── Restaurar aba ou filtro da URL (hash) ─────────────────────────────────
    const hashFilter = location.hash.replace('#', '');
    if (hashFilter === 'gm') {
        switchMainTab('gm', false);
    } else if (hashFilter && CATEGORY_MAP[hashFilter]) {
        setTimeout(() => applyFilter(hashFilter), 0);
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
