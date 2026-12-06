// ══════════════════════════════════════════════════════════════════════════════
// ── ABA MONSTROS: CATÁLOGO COMPLETO DE MOBS, BOSSES, METINS & NPCs (mob_proto)
// ══════════════════════════════════════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
    const panel = document.getElementById("panel-mobs");
    const tabBadge = document.getElementById("tab-mobs-badge");
    const api = window.Metin2Codex;
    if (!panel || !api || typeof mobList === "undefined") return;

    const { copyToClipboard, showToast, escapeHtml, normalizeText, setHeaderStatus, onTabActivate, getActiveTab, showTooltipHtml, moveTooltip, hideTooltip } = api;

    if (tabBadge) {
        tabBadge.textContent = mobList.length.toLocaleString('pt-BR');
    }

    const RANK_LABELS = {
        0: 'Peão (Lv.1)',
        1: 'Soldado (Lv.2)',
        2: 'Sargento (Lv.3)',
        3: 'Cavaleiro (Lv.4)',
        4: 'Chefe / Boss',
        5: 'Rei / World Boss',
    };

    const RACE_LABELS = {
        ANIMAL: 'Animal',
        UNDEAD: 'Morto-Vivo',
        DEVIL: 'Demônio',
        HUMAN: 'Humanoide',
        ORC: 'Orc',
        MILGYO: 'Místico',
        INSECT: 'Inseto',
        FIRE: 'Fogo',
        ICE: 'Gelo',
        DESERT: 'Deserto',
        TREE: 'Árvore',
        ATT_ELEC: 'Poder do Raio',
        ATT_FIRE: 'Poder do Fogo',
        ATT_ICE: 'Poder do Gelo',
        ATT_WIND: 'Poder do Vento',
        ATT_EARTH: 'Poder da Terra',
        ATT_DARK: 'Poder das Trevas',
    };

    const AI_LABELS = {
        AGGR: 'Agressivo',
        NOMOVE: 'Imóvel',
        COWARD: 'Covarde',
        ATTMOB: 'Ataca Mobs',
        BERSERK: 'Berserk',
        STONESKIN: 'Pele de Pedra',
        GODSPEED: 'Velocidade Divina',
        DEATHBLOW: 'Golpe Mortal',
        REVIVE: 'Reviver',
    };

    const MOB_CATEGORIES = [
        { id: 'all', label: 'Todos', icon: '🗂️', test: () => true },
        { id: 'monster', label: 'Monstros', icon: '👹', test: m => m.t === 0 && m.r < 4 },
        { id: 'boss', label: 'Bosses', icon: '🐉', test: m => m.t === 0 && m.r >= 4 },
        { id: 'stone', label: 'Pedras Metin', icon: '☄️', test: m => m.t === 2 },
        { id: 'npc', label: 'NPCs', icon: '🧙', test: m => m.t === 1 },
        { id: 'pet', label: 'Pets & Montarias', icon: '🐾', test: m => m.t === 9 },
        { id: 'warp', label: 'Portais & Objetos', icon: '🌀', test: m => m.t === 3 || m.t === 4 || m.t === 5 },
    ];

    // Pré-indexação em memória para busca instantânea
    const indexedMobs = mobList.map((m, idx) => {
        const rfList = m.rf ? m.rf.split(',').filter(Boolean) : [];
        const rfPt = rfList.map(k => RACE_LABELS[k] || k).join(' ');
        return {
            ...m,
            idx,
            vStr: String(m.v),
            normName: normalizeText(m.n || ''),
            normFolder: normalizeText(m.f || ''),
            normRace: normalizeText(`${m.rf || ''} ${rfPt}`),
            rfSet: new Set(rfList),
            tooltipHtml: null,
        };
    });

    const state = {
        category: 'all',
        race: '',
        sort: 'vnum',
        query: '',
        normQuery: '',
        initialized: false,
    };

    let filteredMobs = indexedMobs;
    let renderedCount = 0;
    const BATCH_SIZE = 80;
    let observer = null;
    let hoveredCard = null;

    panel.innerHTML = `
        <div class="gm-hero creator-hero">
            <div class="gm-hero-text">
                <h2>Bestiário &amp; Catálogo de Monstros (<code>mob_proto</code>)</h2>
                <p>Consulte todos os <strong>${mobList.length.toLocaleString('pt-BR')}</strong> monstros, bosses, pedras Metin e NPCs do servidor. Clique no card para copiar o <strong>VNUM</strong> ou use os atalhos <code>/m</code> e <code>/poly</code>.</p>
            </div>
        </div>

        <div class="mobs-controls-bar">
            <div class="search-wrapper mobs-search-wrap">
                <svg class="search-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="8"/>
                    <path d="m21 21-4.3-4.3"/>
                </svg>
                <input type="search" id="mobs-search-input" class="search-input" placeholder="Buscar por nome, VNUM, raça ou pasta 3D (ex.: 2493, Dragão, Metin, wolf)..." autocomplete="off" spellcheck="false" aria-label="Buscar monstros">
                <button type="button" id="mobs-search-clear" class="search-clear hidden" aria-label="Limpar busca">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
                    </svg>
                </button>
            </div>

            <div class="mobs-selects">
                <select id="mobs-race-filter" class="creator-select" aria-label="Filtrar por raça ou elemento">
                    <option value="">Todas as raças / elementos</option>
                    <option value="ANIMAL">🐾 Animal</option>
                    <option value="UNDEAD">💀 Morto-Vivo</option>
                    <option value="DEVIL">😈 Demônio</option>
                    <option value="ORC">🪓 Orc</option>
                    <option value="MILGYO">🔮 Místico</option>
                    <option value="HUMAN">⚔️ Humanoide</option>
                    <option value="INSECT">🪲 Inseto</option>
                    <option value="FIRE">🔥 Fogo</option>
                    <option value="ICE">❄️ Gelo</option>
                    <option value="DESERT">🏜️ Deserto</option>
                    <option value="TREE">🌳 Árvore</option>
                    <option value="ATT_ELEC">⚡ Elemento Raio</option>
                    <option value="ATT_FIRE">🔥 Elemento Fogo</option>
                    <option value="ATT_ICE">❄️ Elemento Gelo</option>
                    <option value="ATT_WIND">🌪️ Elemento Vento</option>
                    <option value="ATT_EARTH">🪨 Elemento Terra</option>
                    <option value="ATT_DARK">🌑 Elemento Trevas</option>
                </select>

                <select id="mobs-sort-select" class="creator-select" aria-label="Ordenar monstros">
                    <option value="vnum">Ordenar: VNUM ↑</option>
                    <option value="lvl-asc">Ordenar: Nível ↑</option>
                    <option value="lvl-desc">Ordenar: Nível ↓</option>
                    <option value="hp-desc">Ordenar: Maior HP</option>
                    <option value="exp-desc">Ordenar: Maior EXP</option>
                </select>
            </div>
        </div>

        <nav class="filter-bar mobs-filter-bar" id="mobs-filter-bar" role="tablist" aria-label="Filtrar monstros por categoria"></nav>

        <div class="mobs-grid" id="mobs-grid"></div>

        <div id="mobs-sentinel" class="gallery-sentinel hidden" aria-live="polite">
            <span id="mobs-sentinel-text" class="gallery-sentinel-text"></span>
            <button type="button" id="mobs-load-more" class="gallery-load-more">Carregar mais monstros</button>
        </div>

        <div id="mobs-empty-state" class="empty-state hidden" role="status" aria-live="polite">
            <p class="empty-state-message" id="mobs-empty-msg">Nenhum monstro encontrado.</p>
            <button type="button" id="mobs-empty-reset" class="empty-state-reset">Limpar filtros</button>
        </div>
    `;

    const searchInput = document.getElementById("mobs-search-input");
    const searchClear = document.getElementById("mobs-search-clear");
    const raceSelect = document.getElementById("mobs-race-filter");
    const sortSelect = document.getElementById("mobs-sort-select");
    const filterBar = document.getElementById("mobs-filter-bar");
    const grid = document.getElementById("mobs-grid");
    const sentinel = document.getElementById("mobs-sentinel");
    const sentinelText = document.getElementById("mobs-sentinel-text");
    const loadMoreBtn = document.getElementById("mobs-load-more");
    const emptyState = document.getElementById("mobs-empty-state");
    const emptyMsg = document.getElementById("mobs-empty-msg");
    const emptyReset = document.getElementById("mobs-empty-reset");

    function formatCompact(num) {
        if (!num) return '0';
        if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
        if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
        return String(num);
    }

    function getMobVisualMeta(m) {
        if (m.t === 2) return { icon: '☄️', badge: 'METIN', cls: 'mob-kind-metin' };
        if (m.t === 1) return { icon: '🧙', badge: 'NPC', cls: 'mob-kind-npc' };
        if (m.t === 9) return { icon: '🐾', badge: 'PET', cls: 'mob-kind-pet' };
        if (m.t === 3 || m.t === 4 || m.t === 5) return { icon: '🌀', badge: 'PORTAL', cls: 'mob-kind-warp' };
        if (m.r >= 5) return { icon: '👑', badge: 'REI', cls: 'mob-kind-king' };
        if (m.r === 4) return { icon: '🐉', badge: 'BOSS', cls: 'mob-kind-boss' };
        if (m.rfSet.has('UNDEAD')) return { icon: '💀', badge: `R${m.r + 1}`, cls: 'mob-kind-mob' };
        if (m.rfSet.has('DEVIL')) return { icon: '😈', badge: `R${m.r + 1}`, cls: 'mob-kind-mob' };
        if (m.rfSet.has('ORC')) return { icon: '🪓', badge: `R${m.r + 1}`, cls: 'mob-kind-mob' };
        if (m.rfSet.has('ANIMAL')) return { icon: '🐺', badge: `R${m.r + 1}`, cls: 'mob-kind-mob' };
        if (m.rfSet.has('FIRE') || m.rfSet.has('ATT_FIRE')) return { icon: '🔥', badge: `R${m.r + 1}`, cls: 'mob-kind-mob' };
        if (m.rfSet.has('ICE') || m.rfSet.has('ATT_ICE')) return { icon: '❄️', badge: `R${m.r + 1}`, cls: 'mob-kind-mob' };
        if (m.rfSet.has('INSECT')) return { icon: '🪲', badge: `R${m.r + 1}`, cls: 'mob-kind-mob' };
        if (m.rfSet.has('TREE')) return { icon: '🌳', badge: `R${m.r + 1}`, cls: 'mob-kind-mob' };
        return { icon: '👹', badge: `R${m.r + 1}`, cls: 'mob-kind-mob' };
    }

    function getMobTooltipHtml(m) {
        if (m.tooltipHtml === null) {
            const rankTxt = m.t === 2 ? 'Pedra Metin' : m.t === 1 ? 'NPC' : m.t === 9 ? 'Pet / Montaria' : (RANK_LABELS[m.r] || `Rank ${m.r}`);
            const statLines = [];
            statLines.push(`<span class="ingame-base-level">Nível ${m.l} · ${escapeHtml(rankTxt)}</span>`);
            if (m.h) statLines.push(`<span class="ingame-base-stat">HP Máx.: ${m.h.toLocaleString('pt-BR')}</span>`);
            if (m.d) statLines.push(`<span class="ingame-base-stat">Dano: ${m.d[0]} - ${m.d[1]}</span>`);
            if (m.df) statLines.push(`<span class="ingame-base-stat">Defesa: ${m.df}</span>`);
            if (m.e) statLines.push(`<span class="ingame-base-apply">EXP: ${m.e.toLocaleString('pt-BR')}</span>`);
            if (m.g) statLines.push(`<span class="ingame-base-apply">Yang: ${m.g[0].toLocaleString('pt-BR')} - ${m.g[1].toLocaleString('pt-BR')}</span>`);

            const extraLines = [];
            if (m.rf) {
                const races = m.rf.split(',').filter(Boolean).map(k => RACE_LABELS[k] || k).join(', ');
                extraLines.push(`<span class="ingame-equip-label">[Raça / Elemento]</span><span class="ingame-equip-classes">${escapeHtml(races)}</span>`);
            }
            if (m.ai) {
                const ais = m.ai.split(',').filter(Boolean).map(k => AI_LABELS[k] || k).join(', ');
                extraLines.push(`<span class="ingame-equip-label">[IA]</span><span class="ingame-equip-classes">${escapeHtml(ais)}</span>`);
            }
            if (m.f) {
                extraLines.push(`<span class="ingame-equip-label">[Pasta 3D]</span><span class="ingame-equip-classes">${escapeHtml(m.f)}</span>`);
            }

            m.tooltipHtml = `
                <span class="tooltip-name">${escapeHtml(m.n)}</span>
                <div class="tooltip-stats">${statLines.join('')}</div>
                ${extraLines.length ? `<div class="tooltip-equip">${extraLines.join('')}</div>` : ''}
                <span class="tooltip-id">VNUM: ${m.v}</span>
                <span class="tooltip-hint">Clique para copiar o VNUM</span>
            `;
        }
        return m.tooltipHtml;
    }

    function updateHeader() {
        const cat = MOB_CATEGORIES.find(c => c.id === state.category);
        setHeaderStatus('mobs', `${filteredMobs.length.toLocaleString('pt-BR')} Monstros  ·  ${cat ? `${cat.icon} ${cat.label}` : ''}`);
    }

    function createMobCard(m, isAboveFold = false) {
        const meta = getMobVisualMeta(m);
        const card = document.createElement('div');
        card.className = `mob-card ${meta.cls}`;
        card.dataset.idx = m.idx;
        card.dataset.vnum = m.v;
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', `Copiar VNUM ${m.v} (${m.n})`);

        const statsStr = m.t === 1 || m.t === 3 || m.t === 4 || m.t === 5
            ? (m.f ? m.f : `Tipo ${m.t}`)
            : `${m.h ? `${formatCompact(m.h)} HP` : '—'}${m.e ? ` · ${formatCompact(m.e)} EXP` : ''}`;

        const topDiv = document.createElement('div');
        topDiv.className = 'mob-card-top';
        topDiv.innerHTML = `<span class="mob-lvl-pill">Nv.${m.l}</span><span class="mob-rank-pill">${meta.badge}</span>`;
        card.appendChild(topDiv);

        if (m.i) {
            const thumbWrap = document.createElement('div');
            thumbWrap.className = 'mob-thumb-wrap';
            const img = document.createElement('img');
            img.width = 92;
            img.height = 92;
            img.decoding = 'async';
            img.loading = isAboveFold ? 'eager' : 'lazy';
            img.alt = m.n;
            img.src = `assets/mobs/${m.i}`;
            img.addEventListener('error', () => {
                thumbWrap.replaceWith(Object.assign(document.createElement('div'), {
                    className: 'mob-emblem',
                    textContent: meta.icon,
                }));
            }, { once: true });
            thumbWrap.appendChild(img);
            card.appendChild(thumbWrap);
        } else {
            const emb = document.createElement('div');
            emb.className = 'mob-emblem';
            emb.setAttribute('aria-hidden', 'true');
            emb.textContent = meta.icon;
            card.appendChild(emb);
        }

        const bodyHtml = document.createElement('div');
        bodyHtml.className = 'mob-card-body';
        bodyHtml.innerHTML = `
            <div class="mob-card-name">${escapeHtml(m.n)}</div>
            <div class="mob-card-vnum">#${m.v}</div>
            <div class="mob-card-stats">${escapeHtml(statsStr)}</div>
            <div class="mob-card-cmds">
                <button type="button" class="mob-cmd-btn" data-cmd="/m ${m.v}" title="Copiar /m ${m.v}">/m</button>
                <button type="button" class="mob-cmd-btn" data-cmd="/poly ${m.v}" title="Copiar /poly ${m.v}">/poly</button>
            </div>
        `;
        card.appendChild(bodyHtml);
        return card;
    }

    function updateSentinel() {
        const hasMore = renderedCount < filteredMobs.length;
        sentinel.classList.toggle('hidden', !hasMore);
        if (hasMore) {
            sentinelText.textContent = `Exibindo ${renderedCount.toLocaleString('pt-BR')} de ${filteredMobs.length.toLocaleString('pt-BR')} monstros`;
        }
    }

    function renderNextBatch() {
        if (renderedCount >= filteredMobs.length) {
            updateSentinel();
            return;
        }
        const start = renderedCount;
        const end = Math.min(start + BATCH_SIZE, filteredMobs.length);
        const frag = document.createDocumentFragment();
        for (let i = start; i < end; i++) {
            const isAboveFold = start === 0 && i < 16;
            frag.appendChild(createMobCard(filteredMobs[i], isAboveFold));
        }
        grid.appendChild(frag);
        renderedCount = end;
        updateSentinel();

        if (observer && renderedCount < filteredMobs.length) {
            observer.unobserve(sentinel);
            observer.observe(sentinel);
        }
    }

    function applyFiltersAndRender() {
        const catObj = MOB_CATEGORIES.find(c => c.id === state.category) || MOB_CATEGORIES[0];
        const q = state.normQuery;
        const race = state.race;

        let list = indexedMobs.filter(m => {
            if (!catObj.test(m)) return false;
            if (race && !m.rfSet.has(race)) return false;
            if (q && !(m.vStr.includes(q) || m.normName.includes(q) || m.normFolder.includes(q) || m.normRace.includes(q))) {
                return false;
            }
            return true;
        });

        if (state.sort === 'lvl-asc') list = [...list].sort((a, b) => a.l - b.l || a.v - b.v);
        else if (state.sort === 'lvl-desc') list = [...list].sort((a, b) => b.l - a.l || a.v - b.v);
        else if (state.sort === 'hp-desc') list = [...list].sort((a, b) => (b.h || 0) - (a.h || 0) || a.v - b.v);
        else if (state.sort === 'exp-desc') list = [...list].sort((a, b) => (b.e || 0) - (a.e || 0) || a.v - b.v);

        filteredMobs = list;
        hoveredCard = null;
        hideTooltip();
        grid.replaceChildren();
        renderedCount = 0;
        state.initialized = true;

        const isEmpty = filteredMobs.length === 0;
        emptyState.classList.toggle('hidden', !isEmpty);
        if (isEmpty) {
            emptyMsg.textContent = state.query
                ? `Nenhum monstro encontrado para "${state.query}".`
                : 'Nenhum monstro encontrado com os filtros selecionados.';
            sentinel.classList.add('hidden');
        } else {
            renderNextBatch();
        }
        updateHeader();
    }

    // Construir botões de categoria
    const catButtons = [];
    MOB_CATEGORIES.forEach(cat => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'filter-btn' + (cat.id === 'all' ? ' active' : '');
        btn.dataset.cat = cat.id;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(cat.id === 'all'));
        btn.innerHTML = `<span class="filter-icon">${cat.icon}</span><span class="filter-label">${cat.label}</span>`;
        btn.addEventListener('click', () => {
            state.category = cat.id;
            catButtons.forEach(b => {
                const active = b.dataset.cat === cat.id;
                b.classList.toggle('active', active);
                b.setAttribute('aria-selected', String(active));
            });
            applyFiltersAndRender();
        });
        filterBar.appendChild(btn);
        catButtons.push(btn);
    });

    // Observer para carregamento sob demanda
    if ('IntersectionObserver' in window && sentinel) {
        observer = new IntersectionObserver((entries) => {
            for (let i = 0; i < entries.length; i++) {
                if (entries[i].isIntersecting && getActiveTab() === 'mobs' && state.initialized) {
                    renderNextBatch();
                }
            }
        }, { rootMargin: '400px 0px' });
        observer.observe(sentinel);
    }

    loadMoreBtn.addEventListener('click', renderNextBatch);

    // Event delegation: clique para copiar VNUM ou comandos /m e /poly
    grid.addEventListener('click', async (e) => {
        const cmdBtn = e.target.closest('.mob-cmd-btn');
        if (cmdBtn) {
            e.stopPropagation();
            const cmd = cmdBtn.dataset.cmd;
            const ok = await copyToClipboard(cmd);
            if (ok) showToast('Comando ', cmd, ' copiado!');
            return;
        }
        const card = e.target.closest('.mob-card');
        if (!card) return;
        const m = indexedMobs[Number(card.dataset.idx)];
        if (!m) return;
        const ok = await copyToClipboard(String(m.v));
        if (ok) {
            card.classList.remove('copied');
            void card.offsetWidth;
            card.classList.add('copied');
            setTimeout(() => card.classList.remove('copied'), 650);
            showToast('VNUM ', String(m.v), ` (${m.n}) copiado!`);
        }
    });

    // Event delegation: tooltip detalhado estilo Metin2
    grid.addEventListener('mouseover', (e) => {
        const card = e.target.closest('.mob-card');
        if (!card || !grid.contains(card)) return;
        if (card === hoveredCard) return;
        hoveredCard = card;
        const m = indexedMobs[Number(card.dataset.idx)];
        if (!m) return;
        showTooltipHtml(getMobTooltipHtml(m), e.clientX, e.clientY);
    });

    grid.addEventListener('mousemove', (e) => {
        if (!hoveredCard) return;
        moveTooltip(e.clientX, e.clientY);
    });

    grid.addEventListener('mouseout', (e) => {
        if (!hoveredCard) return;
        const rel = e.relatedTarget;
        if (rel && hoveredCard.contains(rel)) return;
        hoveredCard = null;
        hideTooltip();
    });

    // Busca com debounce
    let debounceTimer = null;
    searchInput.addEventListener('input', () => {
        const val = searchInput.value;
        searchClear.classList.toggle('hidden', val === '');
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            state.query = val.trim();
            state.normQuery = normalizeText(state.query);
            applyFiltersAndRender();
        }, 120);
    });

    searchClear.addEventListener('click', () => {
        searchInput.value = '';
        searchClear.classList.add('hidden');
        state.query = '';
        state.normQuery = '';
        applyFiltersAndRender();
        searchInput.focus();
    });

    raceSelect.addEventListener('change', () => { state.race = raceSelect.value; applyFiltersAndRender(); });
    sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; applyFiltersAndRender(); });

    emptyReset.addEventListener('click', () => {
        searchInput.value = '';
        searchClear.classList.add('hidden');
        raceSelect.value = '';
        sortSelect.value = 'vnum';
        state.query = '';
        state.normQuery = '';
        state.race = '';
        state.sort = 'vnum';
        state.category = 'all';
        catButtons.forEach(b => {
            const active = b.dataset.cat === 'all';
            b.classList.toggle('active', active);
            b.setAttribute('aria-selected', String(active));
        });
        applyFiltersAndRender();
    });

    onTabActivate('mobs', () => {
        if (!state.initialized) {
            applyFiltersAndRender();
        } else {
            updateHeader();
        }
    });

    if (getActiveTab() === 'mobs') {
        applyFiltersAndRender();
    }
});
