// ══════════════════════════════════════════════════════════════════════════════
// ── ABA 5: GERADOR DE DROPS & BAÚS (mob_drop_item.txt / special_item_group.txt)
// ══════════════════════════════════════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
    const panel = document.getElementById("panel-drops");
    const api = window.Metin2Codex;
    if (!panel || !api) return;

    const { searchCatalog, catalogById, copyToClipboard, showToast, downloadTextFile, escapeHtml, setHeaderStatus, onTabActivate } = api;

    const state = {
        mode: 'mob', // 'mob' | 'chest'
        groupName: 'Boss_Beran_Setaou',
        mobVnum: 2493,
        mobDropType: 'drop', // 'drop' | 'limit' | 'kill'
        levelLimit: 75,
        killDrop: 100,
        chestVnum: 50011,
        chestType: 'pct', // '' | 'pct' | 'attr' | 'quest'
        includeComments: true,
        entries: [
            { kind: 'item', vnum: '71084', count: 5, pct: 35 },
            { kind: 'item', vnum: '71085', count: 5, pct: 35 },
            { kind: 'item', vnum: '25040', count: 2, pct: 20 },
            { kind: 'item', vnum: '50513', count: 1, pct: 10 },
        ],
    };

    const PRESETS = {
        metin: {
            mode: 'mob',
            groupName: 'Metin_Escuridao',
            mobVnum: 8006,
            mobDropType: 'limit',
            levelLimit: 15,
            killDrop: 100,
            entries: [
                { kind: 'item', vnum: '50300', count: 1, pct: 100 },
                { kind: 'item', vnum: '28030', count: 1, pct: 35 },
                { kind: 'item', vnum: '71084', count: 2, pct: 25 },
                { kind: 'item', vnum: '50513', count: 1, pct: 5 },
            ],
        },
        boss: {
            mode: 'mob',
            groupName: 'Boss_Beran_Setaou',
            mobVnum: 2493,
            mobDropType: 'drop',
            levelLimit: 75,
            killDrop: 100,
            entries: [
                { kind: 'item', vnum: '71084', count: 5, pct: 100 },
                { kind: 'item', vnum: '71085', count: 5, pct: 100 },
                { kind: 'item', vnum: '25040', count: 2, pct: 50 },
                { kind: 'item', vnum: '50513', count: 1, pct: 25 },
            ],
        },
        mob: {
            mode: 'mob',
            groupName: 'Mob_Drop_Comum',
            mobVnum: 101,
            mobDropType: 'kill',
            levelLimit: 1,
            killDrop: 50,
            entries: [
                { kind: 'item', vnum: '27001', count: 10, pct: 60 },
                { kind: 'item', vnum: '27004', count: 10, pct: 40 },
                { kind: 'item', vnum: '30070', count: 1, pct: 15 },
            ],
        },
        chest: {
            mode: 'chest',
            groupName: 'Bau_Tesouro_Luar',
            chestVnum: 50011,
            chestType: 'pct',
            entries: [
                { kind: 'item', vnum: '71084', count: 2, pct: 25 },
                { kind: 'item', vnum: '71085', count: 2, pct: 25 },
                { kind: 'item', vnum: '25040', count: 1, pct: 20 },
                { kind: 'item', vnum: '50513', count: 1, pct: 10 },
                { kind: 'gold', vnum: 'gold', count: 500000, pct: 15 },
                { kind: 'exp', vnum: 'exp', count: 100000, pct: 5 },
            ],
        },
    };

    panel.innerHTML = `
        <div class="gm-hero creator-hero">
            <div class="gm-hero-text">
                <h2>Gerador de Drops &amp; Baús</h2>
                <p>Monte blocos formatados com tabulação oficial para <code>mob_drop_item.txt</code> e <code>special_item_group.txt</code> buscando itens direto no catálogo.</p>
            </div>
            <div class="flags-hero-actions">
                <button type="button" id="drops-preset-metin" class="flags-action-btn">☄️ Preset Metin</button>
                <button type="button" id="drops-preset-boss" class="flags-action-btn">🐉 Preset Boss</button>
                <button type="button" id="drops-preset-chest" class="flags-action-btn">🎁 Preset Baú</button>
            </div>
        </div>

        <div class="creator-layout">
            <div class="creator-left">
                <!-- 1. Tipo de Arquivo e Cabeçalho -->
                <div class="creator-card">
                    <div class="creator-card-header">
                        <h3>1. Arquivo e Configuração do Grupo</h3>
                        <div class="creator-sql-mode" role="tablist" aria-label="Tipo de arquivo de drop">
                            <button type="button" id="drops-mode-mob" class="creator-mode-btn active" role="tab" aria-selected="true">mob_drop_item.txt</button>
                            <button type="button" id="drops-mode-chest" class="creator-mode-btn" role="tab" aria-selected="false">special_item_group.txt</button>
                        </div>
                    </div>

                    <div class="devtool-grid-2">
                        <div class="creator-field">
                            <label class="flag-io-label" for="drops-group-name">Nome do Grupo (<code>Group</code>)</label>
                            <input type="text" id="drops-group-name" class="flag-text-input" value="${escapeHtml(state.groupName)}" placeholder="Ex.: Boss_Beran_Setaou">
                        </div>

                        <div class="creator-field" id="drops-mob-vnum-wrap">
                            <label class="flag-io-label" for="drops-mob-vnum">VNUM do Mob / Boss / Metin (<code>mob</code>)</label>
                            <input type="number" min="1" step="1" id="drops-mob-vnum" class="flag-num-input" value="${state.mobVnum}">
                        </div>

                        <div class="creator-field hidden" id="drops-chest-vnum-wrap">
                            <label class="flag-io-label" for="drops-chest-vnum">VNUM do Baú (<code>Vnum</code>)</label>
                            <div class="devtool-autocomplete-wrap">
                                <input type="text" id="drops-chest-vnum" class="flag-text-input" value="${state.chestVnum}" autocomplete="off" placeholder="ID ou nome do baú...">
                                <div id="drops-chest-suggest" class="creator-suggest-list hidden" role="listbox"></div>
                            </div>
                        </div>
                    </div>

                    <!-- Campos específicos de mob_drop_item -->
                    <div id="drops-mob-fields" class="devtool-grid-3">
                        <div class="creator-field">
                            <label class="flag-io-label" for="drops-mob-type">Tipo (<code>type</code>)</label>
                            <select id="drops-mob-type" class="creator-select">
                                <option value="drop">drop (chance direta %)</option>
                                <option value="limit">limit (nível mínimo)</option>
                                <option value="kill">kill (a cada X abates)</option>
                            </select>
                        </div>
                        <div class="creator-field" id="drops-level-limit-wrap">
                            <label class="flag-io-label" for="drops-level-limit"><code>level_limit</code></label>
                            <input type="number" min="1" max="255" step="1" id="drops-level-limit" class="flag-num-input" value="${state.levelLimit}">
                        </div>
                        <div class="creator-field" id="drops-kill-drop-wrap">
                            <label class="flag-io-label" for="drops-kill-drop"><code>kill_drop</code></label>
                            <input type="number" min="1" step="1" id="drops-kill-drop" class="flag-num-input" value="${state.killDrop}">
                        </div>
                    </div>

                    <!-- Campos específicos de special_item_group -->
                    <div id="drops-chest-fields" class="devtool-grid-2 hidden">
                        <div class="creator-field">
                            <label class="flag-io-label" for="drops-chest-type"><code>Type</code> do Baú</label>
                            <select id="drops-chest-type" class="creator-select">
                                <option value="pct">pct (probabilidade em % — soma até 100)</option>
                                <option value="">Padrão (peso proporcional, sem linha Type)</option>
                                <option value="attr">attr (entrega com bônus aleatórios)</option>
                                <option value="quest">quest (especial controlado por quest)</option>
                            </select>
                        </div>
                        <div class="creator-field devtool-align-end">
                            <div class="devtool-quick-specials">
                                <button type="button" id="drops-add-gold" class="flag-clear-btn creator-mini-btn">+ Yang (gold)</button>
                                <button type="button" id="drops-add-exp" class="flag-clear-btn creator-mini-btn">+ EXP (exp)</button>
                                <button type="button" id="drops-add-mob" class="flag-clear-btn creator-mini-btn">+ Mob (mob)</button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 2. Adicionar Itens ao Drop -->
                <div class="creator-card">
                    <div class="creator-card-header">
                        <div>
                            <h3>2. Itens do Drop / Baú</h3>
                            <p class="flag-col-sub">Busque no catálogo por nome ou VNUM para adicionar à tabela abaixo.</p>
                        </div>
                        <div class="devtool-header-btns">
                            <button type="button" id="drops-normalize-pct" class="flag-clear-btn creator-mini-btn hidden" title="Ajusta proporcionalmente para somar 100%">Normalizar 100%</button>
                            <button type="button" id="drops-clear-items" class="flag-clear-btn creator-mini-btn">Limpar Lista</button>
                        </div>
                    </div>

                    <div class="devtool-picker-row">
                        <div class="devtool-autocomplete-wrap devtool-picker-search">
                            <input type="text" id="drops-item-search" class="flag-text-input" autocomplete="off" spellcheck="false" placeholder="Buscar item por nome ou VNUM (ex.: 71084, Pedra da Alma, Pergaminho)...">
                            <div id="drops-item-suggest" class="creator-suggest-list hidden" role="listbox"></div>
                        </div>
                        <button type="button" id="drops-add-manual" class="flags-action-btn">+ Linha Vazia</button>
                    </div>

                    <!-- Barra de soma de porcentagem (exibida no modo baú) -->
                    <div id="drops-pct-summary" class="devtool-pct-box hidden">
                        <div class="devtool-pct-header">
                            <span id="drops-pct-label">Soma das chances: 100%</span>
                            <span id="drops-pct-status" class="devtool-pct-badge ok">OK (100%)</span>
                        </div>
                        <div class="devtool-pct-track">
                            <div id="drops-pct-bar" class="devtool-pct-fill" style="width: 100%"></div>
                        </div>
                    </div>

                    <div id="drops-entries-list" class="devtool-entries-list"></div>
                </div>
            </div>

            <!-- Coluna Direita (Sticky): Saída formatada -->
            <aside class="creator-right">
                <div class="creator-card creator-sql-card">
                    <div class="creator-card-header">
                        <h3 id="drops-output-title">Bloco <code>mob_drop_item.txt</code></h3>
                        <label class="creator-check-inline">
                            <input type="checkbox" id="drops-comments-toggle" class="flag-checkbox" checked>
                            <span>Comentários</span>
                        </label>
                    </div>

                    <div class="creator-warning">
                        <span>ℹ</span>
                        <span id="drops-hint-text">O parser do Metin2 usa <strong>TAB (<code>\\t</code>)</strong> entre colunas e índices sequenciais (<code>1, 2, 3...</code>). O bloco abaixo já está tabulado corretamente.</span>
                    </div>

                    <div class="creator-sql-output-wrap">
                        <pre id="drops-output" class="creator-sql-output devtool-code-output"></pre>
                    </div>

                    <div class="devtool-actions-row">
                        <button type="button" id="drops-copy-btn" class="empty-state-reset creator-copy-sql-btn">📋 Copiar Bloco</button>
                        <button type="button" id="drops-download-btn" class="flags-action-btn devtool-dl-btn">⬇ Baixar .txt</button>
                    </div>
                </div>
            </aside>
        </div>
    `;

    // Referências
    const modeMobBtn = document.getElementById("drops-mode-mob");
    const modeChestBtn = document.getElementById("drops-mode-chest");
    const groupNameInput = document.getElementById("drops-group-name");
    const mobVnumWrap = document.getElementById("drops-mob-vnum-wrap");
    const mobVnumInput = document.getElementById("drops-mob-vnum");
    const chestVnumWrap = document.getElementById("drops-chest-vnum-wrap");
    const chestVnumInput = document.getElementById("drops-chest-vnum");
    const chestSuggest = document.getElementById("drops-chest-suggest");
    const mobFields = document.getElementById("drops-mob-fields");
    const chestFields = document.getElementById("drops-chest-fields");
    const mobTypeSelect = document.getElementById("drops-mob-type");
    const levelLimitWrap = document.getElementById("drops-level-limit-wrap");
    const levelLimitInput = document.getElementById("drops-level-limit");
    const killDropWrap = document.getElementById("drops-kill-drop-wrap");
    const killDropInput = document.getElementById("drops-kill-drop");
    const chestTypeSelect = document.getElementById("drops-chest-type");
    const itemSearchInput = document.getElementById("drops-item-search");
    const itemSuggest = document.getElementById("drops-item-suggest");
    const entriesList = document.getElementById("drops-entries-list");
    const pctSummary = document.getElementById("drops-pct-summary");
    const pctLabel = document.getElementById("drops-pct-label");
    const pctStatus = document.getElementById("drops-pct-status");
    const pctBar = document.getElementById("drops-pct-bar");
    const normalizePctBtn = document.getElementById("drops-normalize-pct");
    const outputTitle = document.getElementById("drops-output-title");
    const outputEl = document.getElementById("drops-output");
    const commentsToggle = document.getElementById("drops-comments-toggle");

    function updateHeader() {
        const fileLabel = state.mode === 'mob' ? 'mob_drop_item.txt' : 'special_item_group.txt';
        setHeaderStatus('drops', `${fileLabel}  ·  ${state.entries.length} ${state.entries.length === 1 ? 'item' : 'itens'}`);
    }

    function sanitizeGroupName(name) {
        return String(name || 'Grupo_Drop').trim().replace(/\s+/g, '_').replace(/[^\w\-]/g, '') || 'Grupo_Drop';
    }

    function syncModeUI() {
        const isMob = state.mode === 'mob';
        modeMobBtn.classList.toggle('active', isMob);
        modeMobBtn.setAttribute('aria-selected', String(isMob));
        modeChestBtn.classList.toggle('active', !isMob);
        modeChestBtn.setAttribute('aria-selected', String(!isMob));

        mobVnumWrap.classList.toggle('hidden', !isMob);
        mobFields.classList.toggle('hidden', !isMob);
        chestVnumWrap.classList.toggle('hidden', isMob);
        chestFields.classList.toggle('hidden', isMob);

        levelLimitWrap.classList.toggle('hidden', state.mobDropType !== 'limit');
        killDropWrap.classList.toggle('hidden', state.mobDropType !== 'kill');

        pctSummary.classList.toggle('hidden', isMob);
        normalizePctBtn.classList.toggle('hidden', isMob);
        outputTitle.innerHTML = isMob
            ? 'Bloco <code>mob_drop_item.txt</code>'
            : 'Bloco <code>special_item_group.txt</code>';
    }

    function renderEntries() {
        entriesList.replaceChildren();
        if (state.entries.length === 0) {
            entriesList.innerHTML = '<div class="devtool-empty-list">Nenhum item adicionado. Use a busca acima ou clique em "+ Linha Vazia".</div>';
            renderOutput();
            return;
        }

        const frag = document.createDocumentFragment();
        state.entries.forEach((entry, idx) => {
            const row = document.createElement('div');
            row.className = 'devtool-drop-row';

            const catItem = entry.kind === 'item' ? catalogById.get(String(entry.vnum).trim()) : null;
            let iconHtml = '<span class="devtool-mini-icon-fallback">📦</span>';
            let subName = 'Item não mapeado';

            if (entry.kind === 'gold') {
                iconHtml = '<span class="devtool-mini-icon-fallback">💰</span>';
                subName = 'Yang (moeda do jogo)';
            } else if (entry.kind === 'exp') {
                iconHtml = '<span class="devtool-mini-icon-fallback">⭐</span>';
                subName = 'Experiência (EXP)';
            } else if (entry.kind === 'mob') {
                iconHtml = '<span class="devtool-mini-icon-fallback">👹</span>';
                subName = 'Invocar Mob (VNUM no campo Qtd)';
            } else if (catItem) {
                iconHtml = catItem.iconFile
                    ? `<img src="assets/img/${escapeHtml(catItem.iconFile)}" alt="" width="28" height="28" loading="lazy" decoding="async">`
                    : '<span class="devtool-mini-icon-fallback">💇</span>';
                subName = catItem.itemName || `Item #${catItem.displayId}`;
            }

            const countLabel = entry.kind === 'mob' ? 'Mob VNUM' : 'Qtd';
            const pctLabelTxt = state.mode === 'mob' ? 'Chance %' : (state.chestType === 'pct' ? 'Chance %' : 'Peso');

            row.innerHTML = `
                <span class="devtool-row-index">${idx + 1}</span>
                <div class="devtool-row-icon">${iconHtml}</div>
                <div class="devtool-row-vnum">
                    <input type="text" class="flag-text-input devtool-sm-input" data-field="vnum" value="${escapeHtml(entry.vnum)}" ${entry.kind !== 'item' ? 'readonly' : ''} title="VNUM ou tipo especial">
                    <span class="devtool-row-name">${escapeHtml(subName)}</span>
                </div>
                <div class="devtool-row-num">
                    <label>${countLabel}</label>
                    <input type="number" min="1" step="1" class="flag-num-input devtool-sm-input" data-field="count" value="${entry.count}">
                </div>
                <div class="devtool-row-num">
                    <label>${pctLabelTxt}</label>
                    <input type="number" min="0" max="1000" step="0.1" class="flag-num-input devtool-sm-input" data-field="pct" value="${entry.pct}">
                </div>
                <div class="devtool-row-actions">
                    <button type="button" class="devtool-icon-btn" data-action="up" title="Subir" ${idx === 0 ? 'disabled' : ''}>↑</button>
                    <button type="button" class="devtool-icon-btn" data-action="down" title="Descer" ${idx === state.entries.length - 1 ? 'disabled' : ''}>↓</button>
                    <button type="button" class="devtool-icon-btn danger" data-action="remove" title="Remover">✕</button>
                </div>
            `;

            row.querySelectorAll('input[data-field]').forEach(inp => {
                inp.addEventListener('input', () => {
                    const field = inp.dataset.field;
                    if (field === 'vnum') {
                        entry.vnum = inp.value.trim();
                        const resolved = catalogById.get(entry.vnum);
                        const nameEl = row.querySelector('.devtool-row-name');
                        const iconEl = row.querySelector('.devtool-row-icon');
                        if (resolved) {
                            nameEl.textContent = resolved.itemName || `Item #${resolved.displayId}`;
                            iconEl.innerHTML = resolved.iconFile
                                ? `<img src="assets/img/${escapeHtml(resolved.iconFile)}" alt="" width="28" height="28" loading="lazy" decoding="async">`
                                : '<span class="devtool-mini-icon-fallback">💇</span>';
                        } else {
                            nameEl.textContent = 'Item não mapeado';
                            iconEl.innerHTML = '<span class="devtool-mini-icon-fallback">📦</span>';
                        }
                    } else if (field === 'count') {
                        entry.count = Math.max(1, parseInt(inp.value, 10) || 1);
                    } else if (field === 'pct') {
                        entry.pct = Math.max(0, parseFloat(inp.value) || 0);
                    }
                    renderOutput();
                });
            });

            row.querySelectorAll('button[data-action]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const act = btn.dataset.action;
                    if (act === 'remove') {
                        state.entries.splice(idx, 1);
                        renderEntries();
                    } else if (act === 'up' && idx > 0) {
                        [state.entries[idx - 1], state.entries[idx]] = [state.entries[idx], state.entries[idx - 1]];
                        renderEntries();
                    } else if (act === 'down' && idx < state.entries.length - 1) {
                        [state.entries[idx + 1], state.entries[idx]] = [state.entries[idx], state.entries[idx + 1]];
                        renderEntries();
                    }
                });
            });

            frag.appendChild(row);
        });

        entriesList.appendChild(frag);
        renderOutput();
    }

    function updatePctBar() {
        if (state.mode !== 'chest') return;
        const sum = state.entries.reduce((acc, e) => acc + (Number(e.pct) || 0), 0);
        const rounded = Math.round(sum * 100) / 100;
        pctLabel.textContent = state.chestType === 'pct'
            ? `Soma das chances: ${rounded}% (recomendado: 100%)`
            : `Soma total dos pesos: ${rounded}`;
        pctBar.style.width = `${Math.min(100, Math.max(0, rounded))}%`;

        pctStatus.className = 'devtool-pct-badge';
        if (state.chestType !== 'pct') {
            pctStatus.classList.add('ok');
            pctStatus.textContent = 'Modo Peso';
        } else if (Math.abs(rounded - 100) < 0.01) {
            pctStatus.classList.add('ok');
            pctStatus.textContent = 'Perfeito (100%)';
        } else if (rounded > 100) {
            pctStatus.classList.add('err');
            pctStatus.textContent = `Acima (+${Math.round((rounded - 100) * 100) / 100}%)`;
        } else {
            pctStatus.classList.add('warn');
            pctStatus.textContent = `Faltam ${Math.round((100 - rounded) * 100) / 100}%`;
        }
    }

    function buildOutputText() {
        const grp = sanitizeGroupName(state.groupName);
        const lines = [];

        if (state.mode === 'mob') {
            lines.push(`Group\t${grp}`);
            lines.push('{');
            lines.push(`\ttype\t${state.mobDropType}`);
            lines.push(`\tmob\t${Math.max(1, parseInt(state.mobVnum, 10) || 101)}`);
            if (state.mobDropType === 'limit') {
                lines.push(`\tlevel_limit\t${Math.max(1, parseInt(state.levelLimit, 10) || 1)}`);
            } else if (state.mobDropType === 'kill') {
                lines.push(`\tkill_drop\t${Math.max(1, parseInt(state.killDrop, 10) || 1)}`);
            }
            state.entries.forEach((e, i) => {
                const vnumVal = e.vnum || '0';
                const cat = e.kind === 'item' ? catalogById.get(String(vnumVal)) : null;
                const comment = state.includeComments && cat && cat.itemName ? `\t-- ${cat.itemName}` : '';
                lines.push(`\t${i + 1}\t${vnumVal}\t${e.count}\t${e.pct}${comment}`);
            });
            lines.push('}');
        } else {
            lines.push(`Group\t${grp}`);
            lines.push('{');
            lines.push(`\tVnum\t${Math.max(1, parseInt(state.chestVnum, 10) || 50011)}`);
            if (state.chestType) {
                lines.push(`\tType\t${state.chestType}`);
            }
            state.entries.forEach((e, i) => {
                const vnumVal = e.kind === 'item' ? (e.vnum || '0') : e.kind;
                const cat = e.kind === 'item' ? catalogById.get(String(vnumVal)) : null;
                const comment = state.includeComments && cat && cat.itemName ? `\t-- ${cat.itemName}` : '';
                lines.push(`\t${i + 1}\t${vnumVal}\t${e.count}\t${e.pct}${comment}`);
            });
            lines.push('}');
        }

        return lines.join('\n');
    }

    function renderOutput() {
        updatePctBar();
        outputEl.textContent = buildOutputText();
        updateHeader();
    }

    // Autocomplete helper reutilizável
    function attachCatalogAutocomplete(inputEl, listEl, onPick) {
        function renderList() {
            const results = searchCatalog(inputEl.value, 10);
            listEl.replaceChildren();
            if (results.length === 0) {
                listEl.classList.add('hidden');
                return;
            }
            results.forEach(item => {
                const opt = document.createElement('button');
                opt.type = 'button';
                opt.className = 'creator-suggest-item';
                const icon = item.iconFile
                    ? `<img src="assets/img/${escapeHtml(item.iconFile)}" alt="" width="24" height="24" loading="lazy" decoding="async">`
                    : '<span class="devtool-mini-icon-fallback">📦</span>';
                opt.innerHTML = `${icon}<span class="creator-suggest-name">${escapeHtml(item.itemName || `#${item.displayId}`)}</span><span class="creator-suggest-id">#${item.displayId}</span>`;
                opt.addEventListener('mousedown', (ev) => {
                    ev.preventDefault();
                    onPick(item);
                    listEl.classList.add('hidden');
                });
                listEl.appendChild(opt);
            });
            listEl.classList.remove('hidden');
        }

        inputEl.addEventListener('input', renderList);
        inputEl.addEventListener('focus', renderList);
        inputEl.addEventListener('blur', () => setTimeout(() => listEl.classList.add('hidden'), 150));
    }

    attachCatalogAutocomplete(itemSearchInput, itemSuggest, (item) => {
        state.entries.push({
            kind: 'item',
            vnum: String(item.displayId),
            count: 1,
            pct: state.mode === 'mob' ? 25 : 10,
        });
        itemSearchInput.value = '';
        renderEntries();
        showToast('Item ', item.itemName || `#${item.displayId}`, ' adicionado ao drop!');
    });

    attachCatalogAutocomplete(chestVnumInput, chestSuggest, (item) => {
        state.chestVnum = item.displayId;
        chestVnumInput.value = String(item.displayId);
        if (item.itemName) {
            state.groupName = sanitizeGroupName(item.itemName);
            groupNameInput.value = state.groupName;
        }
        renderOutput();
    });

    // Eventos de controle
    modeMobBtn.addEventListener('click', () => {
        state.mode = 'mob';
        state.entries = state.entries.filter(e => e.kind === 'item');
        syncModeUI();
        renderEntries();
    });

    modeChestBtn.addEventListener('click', () => {
        state.mode = 'chest';
        syncModeUI();
        renderEntries();
    });

    groupNameInput.addEventListener('input', () => { state.groupName = groupNameInput.value; renderOutput(); });
    mobVnumInput.addEventListener('input', () => { state.mobVnum = parseInt(mobVnumInput.value, 10) || 101; renderOutput(); });
    chestVnumInput.addEventListener('input', () => { state.chestVnum = parseInt(chestVnumInput.value, 10) || 50011; renderOutput(); });
    mobTypeSelect.addEventListener('change', () => { state.mobDropType = mobTypeSelect.value; syncModeUI(); renderOutput(); });
    levelLimitInput.addEventListener('input', () => { state.levelLimit = parseInt(levelLimitInput.value, 10) || 1; renderOutput(); });
    killDropInput.addEventListener('input', () => { state.killDrop = parseInt(killDropInput.value, 10) || 1; renderOutput(); });
    chestTypeSelect.addEventListener('change', () => { state.chestType = chestTypeSelect.value; renderEntries(); });
    commentsToggle.addEventListener('change', () => { state.includeComments = commentsToggle.checked; renderOutput(); });

    document.getElementById("drops-add-manual").addEventListener('click', () => {
        state.entries.push({ kind: 'item', vnum: '', count: 1, pct: 10 });
        renderEntries();
    });

    document.getElementById("drops-add-gold").addEventListener('click', () => {
        state.entries.push({ kind: 'gold', vnum: 'gold', count: 500000, pct: 15 });
        renderEntries();
    });

    document.getElementById("drops-add-exp").addEventListener('click', () => {
        state.entries.push({ kind: 'exp', vnum: 'exp', count: 100000, pct: 10 });
        renderEntries();
    });

    document.getElementById("drops-add-mob").addEventListener('click', () => {
        state.entries.push({ kind: 'mob', vnum: 'mob', count: 101, pct: 5 });
        renderEntries();
    });

    document.getElementById("drops-clear-items").addEventListener('click', () => {
        state.entries = [];
        renderEntries();
    });

    normalizePctBtn.addEventListener('click', () => {
        if (state.entries.length === 0) return;
        const sum = state.entries.reduce((acc, e) => acc + (Number(e.pct) || 0), 0);
        if (sum <= 0) {
            const each = Math.round((100 / state.entries.length) * 100) / 100;
            state.entries.forEach(e => { e.pct = each; });
        } else {
            let acc = 0;
            state.entries.forEach((e, i) => {
                if (i === state.entries.length - 1) {
                    e.pct = Math.max(0, Math.round((100 - acc) * 100) / 100);
                } else {
                    const scaled = Math.round(((e.pct / sum) * 100) * 100) / 100;
                    e.pct = scaled;
                    acc += scaled;
                }
            });
        }
        renderEntries();
        showToast('Chances ', 'normalizadas para 100%', '!');
    });

    function applyPreset(key) {
        const p = PRESETS[key];
        if (!p) return;
        state.mode = p.mode;
        state.groupName = p.groupName;
        if (p.mobVnum) state.mobVnum = p.mobVnum;
        if (p.mobDropType) state.mobDropType = p.mobDropType;
        if (p.levelLimit) state.levelLimit = p.levelLimit;
        if (p.killDrop) state.killDrop = p.killDrop;
        if (p.chestVnum) state.chestVnum = p.chestVnum;
        if (p.chestType !== undefined) state.chestType = p.chestType;
        state.entries = p.entries.map(e => ({ ...e }));

        groupNameInput.value = state.groupName;
        mobVnumInput.value = state.mobVnum;
        mobTypeSelect.value = state.mobDropType;
        levelLimitInput.value = state.levelLimit;
        killDropInput.value = state.killDrop;
        chestVnumInput.value = state.chestVnum;
        chestTypeSelect.value = state.chestType;

        syncModeUI();
        renderEntries();
        showToast('Preset ', p.groupName, ' carregado!');
    }

    document.getElementById("drops-preset-metin").addEventListener('click', () => applyPreset('metin'));
    document.getElementById("drops-preset-boss").addEventListener('click', () => applyPreset('boss'));
    document.getElementById("drops-preset-chest").addEventListener('click', () => applyPreset('chest'));

    document.getElementById("drops-copy-btn").addEventListener('click', async () => {
        const ok = await copyToClipboard(buildOutputText());
        if (ok) showToast('Bloco ', state.mode === 'mob' ? 'mob_drop_item.txt' : 'special_item_group.txt', ' copiado!');
    });

    document.getElementById("drops-download-btn").addEventListener('click', () => {
        const filename = `${sanitizeGroupName(state.groupName)}_${state.mode === 'mob' ? 'mob_drop_item' : 'special_item_group'}.txt`;
        downloadTextFile(filename, buildOutputText());
        showToast('Arquivo ', filename, ' baixado!');
    });

    onTabActivate('drops', updateHeader);
    syncModeUI();
    renderEntries();
});
