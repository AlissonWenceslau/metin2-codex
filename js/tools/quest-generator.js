// ══════════════════════════════════════════════════════════════════════════════
// ── ABA 6: GERADOR DE QUESTS LUA COM PREVIEW DE DIÁLOGO METIN2
// ══════════════════════════════════════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
    const panel = document.getElementById("panel-quests");
    const api = window.Metin2Codex;
    if (!panel || !api) return;

    const { searchCatalog, catalogById, copyToClipboard, showToast, downloadTextFile, escapeHtml, setHeaderStatus, onTabActivate } = api;

    const state = {
        template: 'teleport', // 'teleport' | 'chest' | 'exchange' | 'boss' | 'dialog'
        questName: 'teleporte_mapas_vip',
        npcVnum: 9012,
        title: 'Guardião dos Portais',
        greeting: 'Olá aventureiro! Para qual região deseja viajar hoje?',
        rewardNote: 'Verifique seu nível e Yang antes de partir.',
        // Teleporte
        destinations: [
            { name: 'Vale de Seungryong', x: 336000, y: 755600, minLevel: 30, cost: 10000 },
            { name: 'Templo Hwang', x: 553600, y: 143600, minLevel: 45, cost: 25000 },
            { name: 'Caverna das Aranhas 2', x: 704100, y: 464100, minLevel: 60, cost: 50000 },
            { name: 'Gruta do Exílio', x: 284400, y: 810700, minLevel: 75, cost: 100000 },
        ],
        // Baú
        chestVnum: 50187,
        chestMinLevel: 1,
        chestYang: 100000,
        chestItems: [
            { vnum: '71084', count: 5 },
            { vnum: '71085', count: 5 },
            { vnum: '27003', count: 200 },
        ],
        // Troca
        reqItemVnum: 30070,
        reqItemCount: 10,
        reqYang: 500000,
        giveItemVnum: 50513,
        giveItemCount: 1,
        // Boss
        bossVnum: 2493,
        bossName: 'Dragão Beran-Setaou',
        bossNotice: '%s derrotou o poderoso %s!',
        bossRewardVnum: 50011,
        bossRewardCount: 1,
        // Diálogo Livre
        dialogLines: [
            { fn: 'say_title', text: 'Ferreiro Real' },
            { fn: 'say', text: 'Bem-vindo à forja do império!' },
            { fn: 'say', text: 'Posso aprimorar seus equipamentos se tiver os materiais.' },
            { fn: 'say_item_vnum', text: '25040' },
            { fn: 'say_reward', text: 'Dica: Pergaminhos da Bênção evitam a quebra do item.' },
        ],
        dialogButtons: ['Quero aprimorar', 'Saber mais', 'Fechar'],
        previewSelectedIdx: -1,
    };

    const TEMPLATES_META = [
        { id: 'teleport', icon: '🌀', label: 'NPC Teleporte' },
        { id: 'chest', icon: '🎁', label: 'Baú / Kit Nível' },
        { id: 'exchange', icon: '🔄', label: 'Troca / Craft NPC' },
        { id: 'boss', icon: '🐉', label: 'Anúncio de Boss' },
        { id: 'dialog', icon: '💬', label: 'Diálogo Livre' },
    ];

    panel.innerHTML = `
        <div class="gm-hero creator-hero">
            <div class="gm-hero-text">
                <h2>Gerador de Quests Lua (.quest)</h2>
                <p>Crie scripts prontos para <code>locale/quest/</code> com pré-visualização em tempo real da janela de diálogo do Metin2.</p>
            </div>
            <div class="flags-hero-actions">
                <button type="button" id="quest-reset-btn" class="flags-action-btn flags-action-danger">↺ Restaurar Template</button>
            </div>
        </div>

        <!-- Seletor de Template -->
        <div class="devtool-template-bar" id="quest-template-bar" role="tablist" aria-label="Templates de Quest"></div>

        <div class="creator-layout">
            <!-- Coluna Esquerda: Editor do Template -->
            <div class="creator-left">
                <div class="creator-card">
                    <div class="creator-card-header">
                        <h3>1. Identificação da Quest</h3>
                        <span id="quest-trigger-badge" class="flag-active-badge">when 9012.chat</span>
                    </div>
                    <div class="devtool-grid-2">
                        <div class="creator-field">
                            <label class="flag-io-label" for="quest-name">Nome da Quest (<code>quest ... begin</code>)</label>
                            <input type="text" id="quest-name" class="flag-text-input" value="${escapeHtml(state.questName)}" placeholder="ex.: teleporte_vip">
                        </div>
                        <div class="creator-field" id="quest-npc-wrap">
                            <label class="flag-io-label" for="quest-npc-vnum">VNUM do NPC (<code>chat / click</code>)</label>
                            <input type="number" min="1" step="1" id="quest-npc-vnum" class="flag-num-input" value="${state.npcVnum}">
                        </div>
                    </div>

                    <div id="quest-common-dialog-fields" class="devtool-stack-sm">
                        <div class="creator-field">
                            <label class="flag-io-label" for="quest-title">Título do Diálogo (<code>say_title</code>)</label>
                            <input type="text" id="quest-title" class="flag-text-input" value="${escapeHtml(state.title)}">
                        </div>
                        <div class="creator-field">
                            <label class="flag-io-label" for="quest-greeting">Mensagem Principal (<code>say</code>)</label>
                            <textarea id="quest-greeting" class="flag-text-input devtool-textarea" rows="2">${escapeHtml(state.greeting)}</textarea>
                        </div>
                        <div class="creator-field">
                            <label class="flag-io-label" for="quest-reward-note">Destaque / Aviso (<code>say_reward</code> — opcional)</label>
                            <input type="text" id="quest-reward-note" class="flag-text-input" value="${escapeHtml(state.rewardNote)}">
                        </div>
                    </div>
                </div>

                <!-- Card 2 dinâmico conforme template -->
                <div class="creator-card" id="quest-dynamic-card"></div>
            </div>

            <!-- Coluna Direita (Sticky): Preview Diálogo Metin2 + Código Lua -->
            <aside class="creator-right">
                <!-- Preview Visual do Diálogo In-Game -->
                <div class="creator-card">
                    <div class="creator-card-header">
                        <h3>Preview do Diálogo In-Game</h3>
                        <span class="flag-active-badge" id="quest-preview-tag">Janela Metin2</span>
                    </div>
                    <div class="m2-quest-scroll">
                        <div class="m2-quest-scroll-inner" id="quest-dialog-preview"></div>
                    </div>
                </div>

                <!-- Código Lua Gerado -->
                <div class="creator-card creator-sql-card">
                    <div class="creator-card-header">
                        <h3>Código <code>.quest</code> (Lua)</h3>
                        <span id="quest-lines-badge" class="flag-active-badge">0 linhas</span>
                    </div>

                    <div class="creator-sql-output-wrap">
                        <pre id="quest-lua-output" class="creator-sql-output devtool-code-output"></pre>
                    </div>

                    <div class="devtool-actions-row">
                        <button type="button" id="quest-copy-btn" class="empty-state-reset creator-copy-sql-btn">📋 Copiar Quest</button>
                        <button type="button" id="quest-download-btn" class="flags-action-btn devtool-dl-btn">⬇ Baixar .quest</button>
                    </div>
                </div>
            </aside>
        </div>
    `;

    const templateBar = document.getElementById("quest-template-bar");
    const questNameInput = document.getElementById("quest-name");
    const questNpcWrap = document.getElementById("quest-npc-wrap");
    const questNpcInput = document.getElementById("quest-npc-vnum");
    const questCommonFields = document.getElementById("quest-common-dialog-fields");
    const questTitleInput = document.getElementById("quest-title");
    const questGreetingInput = document.getElementById("quest-greeting");
    const questRewardInput = document.getElementById("quest-reward-note");
    const triggerBadge = document.getElementById("quest-trigger-badge");
    const dynamicCard = document.getElementById("quest-dynamic-card");
    const previewEl = document.getElementById("quest-dialog-preview");
    const previewTag = document.getElementById("quest-preview-tag");
    const luaOutputEl = document.getElementById("quest-lua-output");
    const linesBadge = document.getElementById("quest-lines-badge");

    function sanitizeLuaId(name) {
        return String(name || 'minha_quest').trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') || 'minha_quest';
    }

    function luaStr(str) {
        return String(str || '')
            .replace(/\\/g, '\\\\')
            .replace(/"/g, '\\"')
            .replace(/\r?\n/g, '[ENTER]');
    }

    function updateHeader() {
        const meta = TEMPLATES_META.find(t => t.id === state.template);
        setHeaderStatus('quests', `Quests Lua  ·  ${meta ? meta.label : state.template}`);
    }

    function renderTemplateBar() {
        templateBar.replaceChildren();
        TEMPLATES_META.forEach(tpl => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'filter-btn' + (state.template === tpl.id ? ' active' : '');
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', String(state.template === tpl.id));
            btn.innerHTML = `<span class="filter-icon">${tpl.icon}</span><span class="filter-label">${tpl.label}</span>`;
            btn.addEventListener('click', () => {
                state.template = tpl.id;
                state.previewSelectedIdx = -1;
                if (tpl.id === 'teleport') { state.questName = 'teleporte_mapas_vip'; state.title = 'Guardião dos Portais'; }
                if (tpl.id === 'chest') { state.questName = 'bau_boas_vindas'; state.title = 'Baú de Boas-Vindas'; }
                if (tpl.id === 'exchange') { state.questName = 'troca_pedra_alma'; state.title = 'Mestre Artesão'; }
                if (tpl.id === 'boss') { state.questName = 'anuncio_boss_global'; }
                if (tpl.id === 'dialog') { state.questName = 'dialogo_npc_custom'; }
                questNameInput.value = state.questName;
                questTitleInput.value = state.title;
                renderTemplateBar();
                renderDynamicForm();
                renderAll();
            });
            templateBar.appendChild(btn);
        });
    }

    function attachMiniCatalogAutocomplete(inputEl, listEl, onPick) {
        function update() {
            const results = searchCatalog(inputEl.value, 8);
            listEl.replaceChildren();
            if (!results.length) { listEl.classList.add('hidden'); return; }
            results.forEach(it => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'creator-suggest-item';
                const icon = it.iconFile
                    ? `<img src="assets/img/${escapeHtml(it.iconFile)}" alt="" width="22" height="22" loading="lazy" decoding="async">`
                    : '<span class="devtool-mini-icon-fallback">📦</span>';
                btn.innerHTML = `${icon}<span class="creator-suggest-name">${escapeHtml(it.itemName || `#${it.displayId}`)}</span><span class="creator-suggest-id">#${it.displayId}</span>`;
                btn.addEventListener('mousedown', (ev) => {
                    ev.preventDefault();
                    onPick(it);
                    listEl.classList.add('hidden');
                });
                listEl.appendChild(btn);
            });
            listEl.classList.remove('hidden');
        }
        inputEl.addEventListener('input', update);
        inputEl.addEventListener('focus', update);
        inputEl.addEventListener('blur', () => setTimeout(() => listEl.classList.add('hidden'), 150));
    }

    function renderDynamicForm() {
        const t = state.template;
        questNpcWrap.classList.toggle('hidden', t === 'chest' || t === 'boss');
        questCommonFields.classList.toggle('hidden', t === 'boss' || t === 'dialog');

        if (t === 'teleport') {
            dynamicCard.innerHTML = `
                <div class="creator-card-header">
                    <div>
                        <h3>2. Destinos de Teleporte</h3>
                        <p class="flag-col-sub">Use coordenadas globais (as mesmas usadas em <code>/warp</code> e <code>pc.warp</code>).</p>
                    </div>
                    <button type="button" id="qt-add-dest" class="flags-action-btn">+ Destino</button>
                </div>
                <div id="qt-dest-list" class="devtool-entries-list"></div>
            `;
            const list = document.getElementById("qt-dest-list");
            state.destinations.forEach((d, idx) => {
                const row = document.createElement('div');
                row.className = 'devtool-quest-row';
                row.innerHTML = `
                    <input type="text" class="flag-text-input devtool-sm-input" data-f="name" value="${escapeHtml(d.name)}" placeholder="Nome do mapa">
                    <input type="number" class="flag-num-input devtool-sm-input" data-f="x" value="${d.x}" placeholder="X">
                    <input type="number" class="flag-num-input devtool-sm-input" data-f="y" value="${d.y}" placeholder="Y">
                    <input type="number" min="1" max="255" class="flag-num-input devtool-sm-input" data-f="minLevel" value="${d.minLevel}" title="Nível mínimo" placeholder="Nv.">
                    <input type="number" min="0" class="flag-num-input devtool-sm-input" data-f="cost" value="${d.cost}" title="Custo em Yang" placeholder="Yang">
                    <button type="button" class="devtool-icon-btn danger" data-rm="${idx}" title="Remover">✕</button>
                `;
                row.querySelectorAll('input[data-f]').forEach(inp => {
                    inp.addEventListener('input', () => {
                        const f = inp.dataset.f;
                        d[f] = f === 'name' ? inp.value : (parseInt(inp.value, 10) || 0);
                        renderAll();
                    });
                });
                row.querySelector('button[data-rm]').addEventListener('click', () => {
                    state.destinations.splice(idx, 1);
                    renderDynamicForm();
                    renderAll();
                });
                list.appendChild(row);
            });
            document.getElementById("qt-add-dest").addEventListener('click', () => {
                state.destinations.push({ name: 'Novo Mapa', x: 469300, y: 964200, minLevel: 1, cost: 0 });
                renderDynamicForm();
                renderAll();
            });
        } else if (t === 'chest') {
            dynamicCard.innerHTML = `
                <div class="creator-card-header">
                    <div>
                        <h3>2. Configuração do Baú e Recompensas</h3>
                        <p class="flag-col-sub">Disparado em <code>when VNUM.use begin</code> ao clicar no item no inventário.</p>
                    </div>
                </div>
                <div class="devtool-grid-3">
                    <div class="creator-field">
                        <label class="flag-io-label" for="qc-vnum">VNUM do Baú</label>
                        <div class="devtool-autocomplete-wrap">
                            <input type="text" id="qc-vnum" class="flag-text-input" value="${state.chestVnum}" autocomplete="off">
                            <div id="qc-vnum-suggest" class="creator-suggest-list hidden"></div>
                        </div>
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label" for="qc-lvl">Nível Mínimo</label>
                        <input type="number" min="1" max="255" id="qc-lvl" class="flag-num-input" value="${state.chestMinLevel}">
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label" for="qc-yang">Yang Bônus</label>
                        <input type="number" min="0" id="qc-yang" class="flag-num-input" value="${state.chestYang}">
                    </div>
                </div>
                <div class="devtool-picker-row">
                    <div class="devtool-autocomplete-wrap devtool-picker-search">
                        <input type="text" id="qc-item-search" class="flag-text-input" autocomplete="off" placeholder="Adicionar item de recompensa (nome ou VNUM)...">
                        <div id="qc-item-suggest" class="creator-suggest-list hidden"></div>
                    </div>
                </div>
                <div id="qc-items-list" class="devtool-entries-list"></div>
            `;
            const qcVnum = document.getElementById("qc-vnum");
            attachMiniCatalogAutocomplete(qcVnum, document.getElementById("qc-vnum-suggest"), (it) => {
                state.chestVnum = it.displayId;
                qcVnum.value = String(it.displayId);
                renderAll();
            });
            qcVnum.addEventListener('input', () => { state.chestVnum = parseInt(qcVnum.value, 10) || 50187; renderAll(); });
            document.getElementById("qc-lvl").addEventListener('input', (e) => { state.chestMinLevel = Math.max(1, parseInt(e.target.value, 10) || 1); renderAll(); });
            document.getElementById("qc-yang").addEventListener('input', (e) => { state.chestYang = Math.max(0, parseInt(e.target.value, 10) || 0); renderAll(); });

            const searchInp = document.getElementById("qc-item-search");
            attachMiniCatalogAutocomplete(searchInp, document.getElementById("qc-item-suggest"), (it) => {
                state.chestItems.push({ vnum: String(it.displayId), count: 1 });
                searchInp.value = '';
                renderDynamicForm();
                renderAll();
            });

            const list = document.getElementById("qc-items-list");
            state.chestItems.forEach((ci, idx) => {
                const cat = catalogById.get(String(ci.vnum));
                const row = document.createElement('div');
                row.className = 'devtool-drop-row compact';
                row.innerHTML = `
                    <span class="devtool-row-index">${idx + 1}</span>
                    <div class="devtool-row-icon">${cat && cat.iconFile ? `<img src="assets/img/${escapeHtml(cat.iconFile)}" width="26" height="26" alt="" loading="lazy">` : '<span class="devtool-mini-icon-fallback">📦</span>'}</div>
                    <div class="devtool-row-vnum">
                        <input type="text" class="flag-text-input devtool-sm-input" value="${escapeHtml(ci.vnum)}">
                        <span class="devtool-row-name">${escapeHtml(cat && cat.itemName ? cat.itemName : `Item #${ci.vnum}`)}</span>
                    </div>
                    <div class="devtool-row-num">
                        <label>Qtd</label>
                        <input type="number" min="1" class="flag-num-input devtool-sm-input" value="${ci.count}">
                    </div>
                    <button type="button" class="devtool-icon-btn danger" title="Remover">✕</button>
                `;
                const [vInp, cInp] = row.querySelectorAll('input');
                vInp.addEventListener('input', () => { ci.vnum = vInp.value.trim(); renderAll(); });
                cInp.addEventListener('input', () => { ci.count = Math.max(1, parseInt(cInp.value, 10) || 1); renderAll(); });
                row.querySelector('button').addEventListener('click', () => {
                    state.chestItems.splice(idx, 1);
                    renderDynamicForm();
                    renderAll();
                });
                list.appendChild(row);
            });
        } else if (t === 'exchange') {
            dynamicCard.innerHTML = `
                <div class="creator-card-header">
                    <h3>2. Regra de Troca / Craft</h3>
                </div>
                <div class="devtool-grid-3">
                    <div class="creator-field">
                        <label class="flag-io-label" for="qe-req-vnum">Item Necessário (VNUM)</label>
                        <div class="devtool-autocomplete-wrap">
                            <input type="text" id="qe-req-vnum" class="flag-text-input" value="${state.reqItemVnum}" autocomplete="off">
                            <div id="qe-req-suggest" class="creator-suggest-list hidden"></div>
                        </div>
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label" for="qe-req-cnt">Qtd Necessária</label>
                        <input type="number" min="1" id="qe-req-cnt" class="flag-num-input" value="${state.reqItemCount}">
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label" for="qe-yang">Custo em Yang</label>
                        <input type="number" min="0" id="qe-yang" class="flag-num-input" value="${state.reqYang}">
                    </div>
                </div>
                <div class="devtool-grid-2">
                    <div class="creator-field">
                        <label class="flag-io-label" for="qe-give-vnum">Item Entregue (VNUM)</label>
                        <div class="devtool-autocomplete-wrap">
                            <input type="text" id="qe-give-vnum" class="flag-text-input" value="${state.giveItemVnum}" autocomplete="off">
                            <div id="qe-give-suggest" class="creator-suggest-list hidden"></div>
                        </div>
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label" for="qe-give-cnt">Qtd Entregue</label>
                        <input type="number" min="1" id="qe-give-cnt" class="flag-num-input" value="${state.giveItemCount}">
                    </div>
                </div>
            `;
            const reqInp = document.getElementById("qe-req-vnum");
            const giveInp = document.getElementById("qe-give-vnum");
            attachMiniCatalogAutocomplete(reqInp, document.getElementById("qe-req-suggest"), (it) => {
                state.reqItemVnum = it.displayId; reqInp.value = String(it.displayId); renderAll();
            });
            attachMiniCatalogAutocomplete(giveInp, document.getElementById("qe-give-suggest"), (it) => {
                state.giveItemVnum = it.displayId; giveInp.value = String(it.displayId); renderAll();
            });
            reqInp.addEventListener('input', () => { state.reqItemVnum = parseInt(reqInp.value, 10) || 0; renderAll(); });
            giveInp.addEventListener('input', () => { state.giveItemVnum = parseInt(giveInp.value, 10) || 0; renderAll(); });
            document.getElementById("qe-req-cnt").addEventListener('input', (e) => { state.reqItemCount = Math.max(1, parseInt(e.target.value, 10) || 1); renderAll(); });
            document.getElementById("qe-yang").addEventListener('input', (e) => { state.reqYang = Math.max(0, parseInt(e.target.value, 10) || 0); renderAll(); });
            document.getElementById("qe-give-cnt").addEventListener('input', (e) => { state.giveItemCount = Math.max(1, parseInt(e.target.value, 10) || 1); renderAll(); });
        } else if (t === 'boss') {
            dynamicCard.innerHTML = `
                <div class="creator-card-header">
                    <h3>2. Configuração do Boss &amp; Anúncio Global</h3>
                </div>
                <div class="devtool-grid-2">
                    <div class="creator-field">
                        <label class="flag-io-label" for="qb-vnum">VNUM do Boss (<code>when VNUM.kill</code>)</label>
                        <input type="number" min="1" id="qb-vnum" class="flag-num-input" value="${state.bossVnum}">
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label" for="qb-name">Nome exibido no anúncio</label>
                        <input type="text" id="qb-name" class="flag-text-input" value="${escapeHtml(state.bossName)}">
                    </div>
                </div>
                <div class="creator-field">
                    <label class="flag-io-label" for="qb-notice">Texto do <code>notice_all</code> (use <code>%s</code> para jogador e boss)</label>
                    <input type="text" id="qb-notice" class="flag-text-input" value="${escapeHtml(state.bossNotice)}">
                </div>
                <div class="devtool-grid-2">
                    <div class="creator-field">
                        <label class="flag-io-label" for="qb-rew-vnum">Item Recompensa Direta (0 = nenhum)</label>
                        <div class="devtool-autocomplete-wrap">
                            <input type="text" id="qb-rew-vnum" class="flag-text-input" value="${state.bossRewardVnum}" autocomplete="off">
                            <div id="qb-rew-suggest" class="creator-suggest-list hidden"></div>
                        </div>
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label" for="qb-rew-cnt">Qtd Recompensa</label>
                        <input type="number" min="1" id="qb-rew-cnt" class="flag-num-input" value="${state.bossRewardCount}">
                    </div>
                </div>
            `;
            const rewInp = document.getElementById("qb-rew-vnum");
            attachMiniCatalogAutocomplete(rewInp, document.getElementById("qb-rew-suggest"), (it) => {
                state.bossRewardVnum = it.displayId; rewInp.value = String(it.displayId); renderAll();
            });
            document.getElementById("qb-vnum").addEventListener('input', (e) => { state.bossVnum = parseInt(e.target.value, 10) || 101; renderAll(); });
            document.getElementById("qb-name").addEventListener('input', (e) => { state.bossName = e.target.value; renderAll(); });
            document.getElementById("qb-notice").addEventListener('input', (e) => { state.bossNotice = e.target.value; renderAll(); });
            rewInp.addEventListener('input', () => { state.bossRewardVnum = parseInt(rewInp.value, 10) || 0; renderAll(); });
            document.getElementById("qb-rew-cnt").addEventListener('input', (e) => { state.bossRewardCount = Math.max(1, parseInt(e.target.value, 10) || 1); renderAll(); });
        } else if (t === 'dialog') {
            dynamicCard.innerHTML = `
                <div class="creator-card-header">
                    <div>
                        <h3>2. Construtor de Diálogo Livre</h3>
                        <p class="flag-col-sub">Adicione linhas <code>say_title</code>, <code>say</code>, <code>say_reward</code> ou <code>say_item_vnum</code> e botões de escolha.</p>
                    </div>
                    <button type="button" id="qd-add-line" class="flags-action-btn">+ Linha</button>
                </div>
                <div id="qd-lines-list" class="devtool-entries-list"></div>
                <div class="creator-field" style="margin-top:0.85rem;">
                    <label class="flag-io-label" for="qd-buttons">Botões do <code>select(...)</code> (separados por vírgula)</label>
                    <input type="text" id="qd-buttons" class="flag-text-input" value="${escapeHtml(state.dialogButtons.join(', '))}">
                </div>
            `;
            const list = document.getElementById("qd-lines-list");
            state.dialogLines.forEach((ln, idx) => {
                const row = document.createElement('div');
                row.className = 'devtool-dialog-line-row';
                row.innerHTML = `
                    <select class="creator-select devtool-sm-input">
                        <option value="say_title" ${ln.fn === 'say_title' ? 'selected' : ''}>say_title</option>
                        <option value="say" ${ln.fn === 'say' ? 'selected' : ''}>say</option>
                        <option value="say_reward" ${ln.fn === 'say_reward' ? 'selected' : ''}>say_reward</option>
                        <option value="say_item_vnum" ${ln.fn === 'say_item_vnum' ? 'selected' : ''}>say_item_vnum</option>
                    </select>
                    <input type="text" class="flag-text-input devtool-sm-input" value="${escapeHtml(ln.text)}" placeholder="${ln.fn === 'say_item_vnum' ? 'VNUM do item' : 'Texto da fala...'}">
                    <button type="button" class="devtool-icon-btn danger" title="Remover">✕</button>
                `;
                row.querySelector('select').addEventListener('change', (e) => { ln.fn = e.target.value; renderAll(); });
                row.querySelector('input').addEventListener('input', (e) => { ln.text = e.target.value; renderAll(); });
                row.querySelector('button').addEventListener('click', () => {
                    state.dialogLines.splice(idx, 1);
                    renderDynamicForm();
                    renderAll();
                });
                list.appendChild(row);
            });
            document.getElementById("qd-add-line").addEventListener('click', () => {
                state.dialogLines.push({ fn: 'say', text: 'Nova linha de diálogo...' });
                renderDynamicForm();
                renderAll();
            });
            document.getElementById("qd-buttons").addEventListener('input', (e) => {
                state.dialogButtons = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                renderAll();
            });
        }
    }

    function buildLuaCode() {
        const qName = sanitizeLuaId(state.questName);
        const npc = Math.max(1, parseInt(state.npcVnum, 10) || 9012);
        const title = luaStr(state.title);
        const greeting = luaStr(state.greeting);
        const reward = luaStr(state.rewardNote);

        if (state.template === 'teleport') {
            triggerBadge.textContent = `when ${npc}.chat`;
            const opts = state.destinations.map(d => `"${luaStr(d.name)} (Nv.${d.minLevel})"`).concat('"Cancelar"');
            const branches = state.destinations.map((d, idx) => {
                const kw = idx === 0 ? 'if' : 'elseif';
                const checks = [];
                if (d.minLevel > 1) {
                    checks.push(`\t\t\t\tif pc.get_level() < ${d.minLevel} then`);
                    checks.push(`\t\t\t\t\tsay_reward("Você precisa ser nível ${d.minLevel} para ir a ${luaStr(d.name)}.")`);
                    checks.push(`\t\t\t\t\treturn`);
                    checks.push(`\t\t\t\tend`);
                }
                if (d.cost > 0) {
                    checks.push(`\t\t\t\tif pc.get_gold() < ${d.cost} then`);
                    checks.push(`\t\t\t\t\tsay_reward("Yang insuficiente! Necessário: ${d.cost.toLocaleString('pt-BR')} Yang.")`);
                    checks.push(`\t\t\t\t\treturn`);
                    checks.push(`\t\t\t\tend`);
                    checks.push(`\t\t\t\tpc.change_gold(-${d.cost})`);
                }
                checks.push(`\t\t\t\tpc.warp(${d.x}, ${d.y})`);
                return `\t\t\t${kw} s == ${idx + 1} then\n${checks.join('\n')}`;
            }).join('\n');

            return [
                `quest ${qName} begin`,
                `\tstate start begin`,
                `\t\twhen ${npc}.chat."${title}" begin`,
                `\t\t\tsay_title("${title}:")`,
                `\t\t\tsay("${greeting}")`,
                reward ? `\t\t\tsay_reward("${reward}")` : null,
                `\t\t\tlocal s = select(${opts.join(', ')})`,
                branches || `\t\t\t-- Adicione ao menos um destino`,
                branches ? `\t\t\tend` : null,
                `\t\tend`,
                `\tend`,
                `end`,
            ].filter(Boolean).join('\n');
        }

        if (state.template === 'chest') {
            const chestId = Math.max(1, parseInt(state.chestVnum, 10) || 50187);
            triggerBadge.textContent = `when ${chestId}.use`;
            const gives = state.chestItems.map(ci => {
                const cat = catalogById.get(String(ci.vnum));
                const cmt = cat && cat.itemName ? ` -- ${cat.itemName}` : '';
                return `\t\t\tpc.give_item2(${parseInt(ci.vnum, 10) || 0}, ${ci.count})${cmt}`;
            });
            if (state.chestYang > 0) {
                gives.push(`\t\t\tpc.change_gold(${state.chestYang})`);
            }
            return [
                `quest ${qName} begin`,
                `\tstate start begin`,
                `\t\twhen ${chestId}.use begin`,
                `\t\t\tsay_title("${title}:")`,
                state.chestMinLevel > 1 ? `\t\t\tif pc.get_level() < ${state.chestMinLevel} then\n\t\t\t\tsay_reward("Nível mínimo necessário: ${state.chestMinLevel}.")\n\t\t\t\treturn\n\t\t\tend` : null,
                `\t\t\tsay("${greeting}")`,
                reward ? `\t\t\tsay_reward("${reward}")` : null,
                `\t\t\tlocal s = select("Abrir agora", "Cancelar")`,
                `\t\t\tif s == 1 then`,
                `\t\t\t\titem.remove()`,
                ...gives,
                `\t\t\t\tsyschat("Você abriu ${title} e recebeu suas recompensas!")`,
                `\t\t\tend`,
                `\t\tend`,
                `\tend`,
                `end`,
            ].filter(Boolean).join('\n');
        }

        if (state.template === 'exchange') {
            triggerBadge.textContent = `when ${npc}.chat`;
            const reqCat = catalogById.get(String(state.reqItemVnum));
            const giveCat = catalogById.get(String(state.giveItemVnum));
            const reqName = reqCat && reqCat.itemName ? reqCat.itemName : `Item #${state.reqItemVnum}`;
            const giveName = giveCat && giveCat.itemName ? giveCat.itemName : `Item #${state.giveItemVnum}`;

            return [
                `quest ${qName} begin`,
                `\tstate start begin`,
                `\t\twhen ${npc}.chat."${title}" begin`,
                `\t\t\tsay_title("${title}:")`,
                `\t\t\tsay("${greeting}")`,
                `\t\t\tsay_item_vnum(${state.giveItemVnum}) -- ${giveName}`,
                `\t\t\tsay_reward("Necessário: ${state.reqItemCount}x ${luaStr(reqName)}${state.reqYang > 0 ? ` + ${state.reqYang.toLocaleString('pt-BR')} Yang` : ''}")`,
                `\t\t\tlocal s = select("Realizar Troca", "Cancelar")`,
                `\t\t\tif s == 1 then`,
                `\t\t\t\tif pc.count_item(${state.reqItemVnum}) < ${state.reqItemCount} then`,
                `\t\t\t\t\tsay_reward("Você não possui itens suficientes.")`,
                `\t\t\t\t\treturn`,
                `\t\t\t\tend`,
                state.reqYang > 0 ? `\t\t\t\tif pc.get_gold() < ${state.reqYang} then\n\t\t\t\t\tsay_reward("Yang insuficiente!")\n\t\t\t\t\treturn\n\t\t\t\tend` : null,
                `\t\t\t\tpc.remove_item(${state.reqItemVnum}, ${state.reqItemCount})`,
                state.reqYang > 0 ? `\t\t\t\tpc.change_gold(-${state.reqYang})` : null,
                `\t\t\t\tpc.give_item2(${state.giveItemVnum}, ${state.giveItemCount})`,
                `\t\t\t\tsyschat("Troca concluída com sucesso!")`,
                `\t\t\tend`,
                `\t\tend`,
                `\tend`,
                `end`,
            ].filter(Boolean).join('\n');
        }

        if (state.template === 'boss') {
            const bVnum = Math.max(1, parseInt(state.bossVnum, 10) || 2493);
            triggerBadge.textContent = `when ${bVnum}.kill`;
            return [
                `quest ${qName} begin`,
                `\tstate start begin`,
                `\t\twhen ${bVnum}.kill begin`,
                `\t\t\tnotice_all(string.format("${luaStr(state.bossNotice)}", pc.get_name(), "${luaStr(state.bossName)}"))`,
                state.bossRewardVnum > 0 ? `\t\t\tpc.give_item2(${state.bossRewardVnum}, ${state.bossRewardCount})` : null,
                `\t\tend`,
                `\tend`,
                `end`,
            ].filter(Boolean).join('\n');
        }

        // dialog livre
        triggerBadge.textContent = `when ${npc}.chat`;
        const lineCode = state.dialogLines.map(ln => {
            if (ln.fn === 'say_item_vnum') {
                return `\t\t\tsay_item_vnum(${parseInt(ln.text, 10) || 0})`;
            }
            return `\t\t\t${ln.fn}("${luaStr(ln.text)}")`;
        });
        const btnList = state.dialogButtons.length > 0 ? state.dialogButtons : ['Fechar'];
        const selectCode = `\t\t\tlocal s = select(${btnList.map(b => `"${luaStr(b)}"`).join(', ')})`;
        const ifBlocks = btnList.map((b, i) => `\t\t\t${i === 0 ? 'if' : 'elseif'} s == ${i + 1} then\n\t\t\t\t-- Ação para "${luaStr(b)}"`).join('\n');

        return [
            `quest ${qName} begin`,
            `\tstate start begin`,
            `\t\twhen ${npc}.chat."${luaStr(state.dialogLines[0]?.text || 'Conversar')}" begin`,
            ...lineCode,
            selectCode,
            ifBlocks,
            `\t\t\tend`,
            `\t\tend`,
            `\tend`,
            `end`,
        ].join('\n');
    }

    function renderPreview() {
        previewEl.replaceChildren();
        const t = state.template;

        if (t === 'boss') {
            previewTag.textContent = 'Chat Global (notice_all)';
            const msg = String(state.bossNotice || '%s derrotou %s!')
                .replace('%s', 'AlissonGM')
                .replace('%s', state.bossName || 'Boss');
            const rewCat = state.bossRewardVnum > 0 ? catalogById.get(String(state.bossRewardVnum)) : null;
            previewEl.innerHTML = `
                <div class="m2-notice-preview">
                    <span class="m2-notice-tag">[ANÚNCIO GLOBAL]</span>
                    <p>${escapeHtml(msg)}</p>
                </div>
                ${rewCat ? `<div class="m2-quest-item-box">${rewCat.iconFile ? `<img src="assets/img/${escapeHtml(rewCat.iconFile)}" width="36" height="36" alt="">` : ''}<span>Recompensa: ${state.bossRewardCount}x ${escapeHtml(rewCat.itemName || `#${rewCat.displayId}`)}</span></div>` : ''}
            `;
            return;
        }

        previewTag.textContent = 'Janela de Diálogo Metin2';
        const parts = [];
        let buttons = [];

        if (t === 'teleport') {
            parts.push(`<div class="m2-say-title">${escapeHtml(state.title)}:</div>`);
            parts.push(`<div class="m2-say-text">${escapeHtml(state.greeting).replace(/\n/g, '<br>')}</div>`);
            if (state.rewardNote) parts.push(`<div class="m2-say-reward">${escapeHtml(state.rewardNote)}</div>`);
            buttons = state.destinations.map(d => `${d.name} (Nv.${d.minLevel})`).concat('Cancelar');
        } else if (t === 'chest') {
            parts.push(`<div class="m2-say-title">${escapeHtml(state.title)}:</div>`);
            parts.push(`<div class="m2-say-text">${escapeHtml(state.greeting).replace(/\n/g, '<br>')}</div>`);
            if (state.rewardNote) parts.push(`<div class="m2-say-reward">${escapeHtml(state.rewardNote)}</div>`);
            buttons = ['Abrir agora', 'Cancelar'];
        } else if (t === 'exchange') {
            const reqCat = catalogById.get(String(state.reqItemVnum));
            const giveCat = catalogById.get(String(state.giveItemVnum));
            const reqName = reqCat && reqCat.itemName ? reqCat.itemName : `Item #${state.reqItemVnum}`;
            const giveName = giveCat && giveCat.itemName ? giveCat.itemName : `Item #${state.giveItemVnum}`;
            parts.push(`<div class="m2-say-title">${escapeHtml(state.title)}:</div>`);
            parts.push(`<div class="m2-say-text">${escapeHtml(state.greeting).replace(/\n/g, '<br>')}</div>`);
            parts.push(`<div class="m2-quest-item-box">${giveCat && giveCat.iconFile ? `<img src="assets/img/${escapeHtml(giveCat.iconFile)}" width="36" height="36" alt="">` : '<span>📦</span>'}<span>${escapeHtml(giveName)}</span></div>`);
            parts.push(`<div class="m2-say-reward">Necessário: ${state.reqItemCount}x ${escapeHtml(reqName)}${state.reqYang > 0 ? ` + ${state.reqYang.toLocaleString('pt-BR')} Yang` : ''}</div>`);
            buttons = ['Realizar Troca', 'Cancelar'];
        } else {
            state.dialogLines.forEach(ln => {
                if (ln.fn === 'say_title') parts.push(`<div class="m2-say-title">${escapeHtml(ln.text)}</div>`);
                else if (ln.fn === 'say_reward') parts.push(`<div class="m2-say-reward">${escapeHtml(ln.text)}</div>`);
                else if (ln.fn === 'say_item_vnum') {
                    const cat = catalogById.get(String(ln.text).trim());
                    parts.push(`<div class="m2-quest-item-box">${cat && cat.iconFile ? `<img src="assets/img/${escapeHtml(cat.iconFile)}" width="36" height="36" alt="">` : '<span>📦</span>'}<span>${escapeHtml(cat && cat.itemName ? cat.itemName : `Item #${ln.text}`)}</span></div>`);
                } else {
                    parts.push(`<div class="m2-say-text">${escapeHtml(ln.text)}</div>`);
                }
            });
            buttons = state.dialogButtons.length ? state.dialogButtons : ['Fechar'];
        }

        const btnsHtml = buttons.map((b, i) => `<button type="button" class="m2-quest-btn${state.previewSelectedIdx === i ? ' selected' : ''}" data-pidx="${i}">${escapeHtml(b)}</button>`).join('');
        previewEl.innerHTML = `${parts.join('')}<div class="m2-quest-buttons">${btnsHtml}</div>`;

        previewEl.querySelectorAll('.m2-quest-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                state.previewSelectedIdx = Number(btn.dataset.pidx);
                renderPreview();
            });
        });
    }

    function renderAll() {
        const lua = buildLuaCode();
        luaOutputEl.textContent = lua;
        linesBadge.textContent = `${lua.split('\n').length} linhas`;
        renderPreview();
        updateHeader();
    }

    questNameInput.addEventListener('input', () => { state.questName = questNameInput.value; renderAll(); });
    questNpcInput.addEventListener('input', () => { state.npcVnum = parseInt(questNpcInput.value, 10) || 9012; renderAll(); });
    questTitleInput.addEventListener('input', () => { state.title = questTitleInput.value; renderAll(); });
    questGreetingInput.addEventListener('input', () => { state.greeting = questGreetingInput.value; renderAll(); });
    questRewardInput.addEventListener('input', () => { state.rewardNote = questRewardInput.value; renderAll(); });

    document.getElementById("quest-reset-btn").addEventListener('click', () => {
        state.greeting = 'Olá aventureiro! Para qual região deseja viajar hoje?';
        state.rewardNote = 'Verifique seu nível e Yang antes de partir.';
        questGreetingInput.value = state.greeting;
        questRewardInput.value = state.rewardNote;
        renderDynamicForm();
        renderAll();
        showToast('Template ', 'restaurado', '!');
    });

    document.getElementById("quest-copy-btn").addEventListener('click', async () => {
        const ok = await copyToClipboard(buildLuaCode());
        if (ok) showToast('Quest ', `${sanitizeLuaId(state.questName)}.quest`, ' copiada!');
    });

    document.getElementById("quest-download-btn").addEventListener('click', () => {
        const fname = `${sanitizeLuaId(state.questName)}.quest`;
        downloadTextFile(fname, buildLuaCode());
        showToast('Arquivo ', fname, ' baixado!');
    });

    onTabActivate('quests', updateHeader);
    renderTemplateBar();
    renderDynamicForm();
    renderAll();
});
