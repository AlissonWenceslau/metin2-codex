// ══════════════════════════════════════════════════════════════════════════════
// ── ABA 7: GERADOR DE REFINAMENTO (player.refine_proto + item_proto link)
// ══════════════════════════════════════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
    const panel = document.getElementById("panel-refine");
    const api = window.Metin2Codex;
    if (!panel || !api) return;

    const { searchCatalog, catalogById, copyToClipboard, showToast, downloadTextFile, escapeHtml, setHeaderStatus, onTabActivate } = api;

    const CURVES = {
        hard: {
            label: 'Oficial / Hard',
            probs: [90, 80, 70, 60, 50, 40, 30, 20, 10],
            costs: [2000, 4000, 8000, 15000, 30000, 60000, 120000, 250000, 500000],
        },
        medium: {
            label: 'Médio / PvM',
            probs: [100, 100, 90, 80, 70, 60, 50, 40, 30],
            costs: [5000, 10000, 20000, 40000, 80000, 150000, 300000, 600000, 1000000],
        },
        easy: {
            label: 'Fácil / PvP',
            probs: [100, 100, 100, 95, 90, 85, 80, 75, 70],
            costs: [10000, 20000, 40000, 80000, 120000, 200000, 350000, 500000, 800000],
        },
        guaranteed: {
            label: '100% Garantido',
            probs: [100, 100, 100, 100, 100, 100, 100, 100, 100],
            costs: [5000, 10000, 20000, 40000, 80000, 150000, 300000, 600000, 1000000],
        },
    };

    const state = {
        mode: 'batch', // 'single' | 'batch'
        sqlMode: 'REPLACE', // 'INSERT' | 'REPLACE' | 'UPDATE'
        // Single mode
        single: {
            id: 501,
            cost: 100000,
            prob: 70,
            src_vnum: 0,
            result_vnum: 0,
            materials: [
                { vnum: 27992, count: 1 }, // Pérola Branca
                { vnum: 30070, count: 2 },
                { vnum: 0, count: 0 },
                { vnum: 0, count: 0 },
                { vnum: 0, count: 0 },
            ],
        },
        // Batch (+0 -> +9)
        batchStartId: 501,
        linkItemProto: false,
        baseItemVnum: 140,
        batchRows: Array.from({ length: 9 }, (_, i) => ({
            step: i, // +i -> +(i+1)
            vnum0: i >= 4 ? (i >= 7 ? 27994 : i >= 6 ? 27993 : 27992) : 0,
            count0: i >= 4 ? 1 : 0,
            vnum1: i >= 5 ? 30070 : 0,
            count1: i >= 5 ? 2 : 0,
            cost: CURVES.medium.costs[i],
            prob: CURVES.medium.probs[i],
        })),
    };

    panel.innerHTML = `
        <div class="gm-hero creator-hero">
            <div class="gm-hero-text">
                <h2>Gerador de Refinamento (<code>player.refine_proto</code>)</h2>
                <p>Configure custos em Yang, chances de sucesso (<code>prob</code>) e materiais (<code>vnum0..4</code>) para um refino único ou gere a sequência completa <strong>+0 → +9</strong> de uma vez.</p>
            </div>
            <div class="flags-hero-actions">
                <button type="button" id="ref-curve-hard" class="flags-action-btn">🔥 Curva Hard</button>
                <button type="button" id="ref-curve-medium" class="flags-action-btn">⚔️ Curva PvM</button>
                <button type="button" id="ref-curve-easy" class="flags-action-btn">⚡ Curva PvP</button>
                <button type="button" id="ref-curve-100" class="flags-action-btn">✅ 100%</button>
            </div>
        </div>

        <div class="creator-layout">
            <div class="creator-left">
                <!-- Seletor de Modo -->
                <div class="creator-card">
                    <div class="creator-card-header">
                        <h3>1. Modo de Geração</h3>
                        <div class="creator-sql-mode" role="tablist" aria-label="Modo do gerador de refinamento">
                            <button type="button" id="ref-mode-batch" class="creator-mode-btn active" role="tab" aria-selected="true">Sequência +0 → +9</button>
                            <button type="button" id="ref-mode-single" class="creator-mode-btn" role="tab" aria-selected="false">Refino Único (5 mats)</button>
                        </div>
                    </div>

                    <!-- Controles do Modo Batch -->
                    <div id="ref-batch-controls">
                        <div class="devtool-grid-3">
                            <div class="creator-field">
                                <label class="flag-io-label" for="ref-batch-start-id">ID inicial (<code>refine_proto.id</code>)</label>
                                <input type="number" min="1" step="1" id="ref-batch-start-id" class="flag-num-input" value="${state.batchStartId}">
                            </div>
                            <div class="creator-field">
                                <label class="flag-io-label" for="ref-base-item-vnum">VNUM Base +0 (opcional p/ <code>item_proto</code>)</label>
                                <div class="devtool-autocomplete-wrap">
                                    <input type="text" id="ref-base-item-vnum" class="flag-text-input" value="${state.baseItemVnum}" autocomplete="off" placeholder="Ex.: 140 (Espada +0)">
                                    <div id="ref-base-item-suggest" class="creator-suggest-list hidden"></div>
                                </div>
                            </div>
                            <div class="creator-field devtool-align-end">
                                <label class="creator-check-inline" style="padding-bottom: 0.45rem;">
                                    <input type="checkbox" id="ref-link-item-proto" class="flag-checkbox">
                                    <span>Gerar <code>UPDATE item_proto</code></span>
                                </label>
                            </div>
                        </div>
                    </div>

                    <!-- Controles do Modo Único -->
                    <div id="ref-single-controls" class="hidden">
                        <div class="devtool-grid-3">
                            <div class="creator-field">
                                <label class="flag-io-label" for="ref-single-id"><code>id</code></label>
                                <input type="number" min="1" step="1" id="ref-single-id" class="flag-num-input" value="${state.single.id}">
                            </div>
                            <div class="creator-field">
                                <label class="flag-io-label" for="ref-single-cost"><code>cost</code> (Yang)</label>
                                <input type="number" min="0" step="1000" id="ref-single-cost" class="flag-num-input" value="${state.single.cost}">
                            </div>
                            <div class="creator-field">
                                <label class="flag-io-label" for="ref-single-prob"><code>prob</code> (% sucesso)</label>
                                <input type="number" min="1" max="100" step="1" id="ref-single-prob" class="flag-num-input" value="${state.single.prob}">
                            </div>
                        </div>
                        <div class="devtool-grid-2" style="margin-top:0.65rem;">
                            <div class="creator-field">
                                <label class="flag-io-label" for="ref-single-src"><code>src_vnum</code> (opcional, padrão 0)</label>
                                <input type="number" min="0" step="1" id="ref-single-src" class="flag-num-input" value="${state.single.src_vnum}">
                            </div>
                            <div class="creator-field">
                                <label class="flag-io-label" for="ref-single-res"><code>result_vnum</code> (opcional, padrão 0)</label>
                                <input type="number" min="0" step="1" id="ref-single-res" class="flag-num-input" value="${state.single.result_vnum}">
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Card 2: Tabela +0 -> +9 (Batch) OU 5 Materiais (Single) -->
                <div class="creator-card" id="ref-batch-table-card">
                    <div class="creator-card-header">
                        <div>
                            <h3>2. Tabela de Níveis (+0 → +9)</h3>
                            <p class="flag-col-sub">Edite materiais (VNUM + Qtd), custo em Yang e chance (%) de cada nível. Busque materiais abaixo para copiar o VNUM rapidamente.</p>
                        </div>
                    </div>
                    <div class="devtool-picker-row">
                        <div class="devtool-autocomplete-wrap devtool-picker-search">
                            <input type="text" id="ref-mat-helper" class="flag-text-input" autocomplete="off" placeholder="Consultar VNUM de material no catálogo (ex.: Pérola, Osso, Pele)...">
                            <div id="ref-mat-helper-suggest" class="creator-suggest-list hidden"></div>
                        </div>
                    </div>
                    <div class="devtool-refine-table-wrap">
                        <table class="devtool-refine-table">
                            <thead>
                                <tr>
                                    <th>Nível</th>
                                    <th>ID</th>
                                    <th>Mat. 1 (vnum0 / qtd)</th>
                                    <th>Mat. 2 (vnum1 / qtd)</th>
                                    <th>Yang (cost)</th>
                                    <th>% (prob)</th>
                                </tr>
                            </thead>
                            <tbody id="ref-batch-tbody"></tbody>
                        </table>
                    </div>
                </div>

                <div class="creator-card hidden" id="ref-single-mats-card">
                    <div class="creator-card-header">
                        <div>
                            <h3>2. Materiais do Refino (<code>vnum0..4</code> / <code>count0..4</code>)</h3>
                            <p class="flag-col-sub">Digite o VNUM ou busque pelo nome do item em qualquer um dos 5 slots.</p>
                        </div>
                        <button type="button" id="ref-clear-single-mats" class="flag-clear-btn creator-mini-btn">Limpar Materiais</button>
                    </div>
                    <div id="ref-single-mats-list" class="devtool-entries-list"></div>
                </div>
            </div>

            <!-- Coluna Direita (Sticky): SQL Output -->
            <aside class="creator-right">
                <div class="creator-card creator-sql-card">
                    <div class="creator-card-header">
                        <h3>SQL (<code>player.refine_proto</code>)</h3>
                        <div class="creator-sql-mode" role="tablist" aria-label="Tipo de SQL">
                            <button type="button" class="creator-mode-btn active" data-ref-sql="REPLACE">REPLACE</button>
                            <button type="button" class="creator-mode-btn" data-ref-sql="INSERT">INSERT</button>
                            <button type="button" class="creator-mode-btn" data-ref-sql="UPDATE">UPDATE</button>
                        </div>
                    </div>

                    <div class="creator-warning">
                        <span>ℹ</span>
                        <span><code>REPLACE INTO</code> insere o ID se não existir ou sobrescreve com segurança se já existir. Após executar, use <code>/reload p</code> (ou reinicie o servidor) para recarregar os protos.</span>
                    </div>

                    <div class="creator-sql-output-wrap">
                        <pre id="ref-sql-output" class="creator-sql-output devtool-code-output"></pre>
                    </div>

                    <div class="devtool-actions-row">
                        <button type="button" id="ref-copy-btn" class="empty-state-reset creator-copy-sql-btn">📋 Copiar SQL</button>
                        <button type="button" id="ref-download-btn" class="flags-action-btn devtool-dl-btn">⬇ Baixar .sql</button>
                    </div>
                </div>
            </aside>
        </div>
    `;

    const modeBatchBtn = document.getElementById("ref-mode-batch");
    const modeSingleBtn = document.getElementById("ref-mode-single");
    const batchControls = document.getElementById("ref-batch-controls");
    const singleControls = document.getElementById("ref-single-controls");
    const batchTableCard = document.getElementById("ref-batch-table-card");
    const singleMatsCard = document.getElementById("ref-single-mats-card");
    const batchStartIdInput = document.getElementById("ref-batch-start-id");
    const baseItemVnumInput = document.getElementById("ref-base-item-vnum");
    const baseItemSuggest = document.getElementById("ref-base-item-suggest");
    const linkItemProtoCheck = document.getElementById("ref-link-item-proto");
    const batchTbody = document.getElementById("ref-batch-tbody");
    const singleMatsList = document.getElementById("ref-single-mats-list");
    const sqlOutputEl = document.getElementById("ref-sql-output");
    const sqlModeBtns = panel.querySelectorAll("[data-ref-sql]");

    function updateHeader() {
        const label = state.mode === 'batch'
            ? `refine_proto  ·  IDs ${state.batchStartId}–${state.batchStartId + 8} (+0→+9)`
            : `refine_proto  ·  ID ${state.single.id} (${state.single.prob}%)`;
        setHeaderStatus('refine', label);
    }

    function attachAutocomplete(inputEl, listEl, onPick) {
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

    attachAutocomplete(baseItemVnumInput, baseItemSuggest, (it) => {
        state.baseItemVnum = it.displayId;
        baseItemVnumInput.value = String(it.displayId);
        renderSql();
    });

    const matHelperInput = document.getElementById("ref-mat-helper");
    attachAutocomplete(matHelperInput, document.getElementById("ref-mat-helper-suggest"), async (it) => {
        matHelperInput.value = `${it.displayId} — ${it.itemName || ''}`;
        const ok = await copyToClipboard(String(it.displayId));
        if (ok) showToast('VNUM ', String(it.displayId), ` (${it.itemName || 'Item'}) copiado!`);
    });

    function syncModeUI() {
        const isBatch = state.mode === 'batch';
        modeBatchBtn.classList.toggle('active', isBatch);
        modeBatchBtn.setAttribute('aria-selected', String(isBatch));
        modeSingleBtn.classList.toggle('active', !isBatch);
        modeSingleBtn.setAttribute('aria-selected', String(!isBatch));

        batchControls.classList.toggle('hidden', !isBatch);
        batchTableCard.classList.toggle('hidden', !isBatch);
        singleControls.classList.toggle('hidden', isBatch);
        singleMatsCard.classList.toggle('hidden', isBatch);
    }

    function getItemShortName(vnum) {
        if (!vnum || Number(vnum) <= 0) return '—';
        const cat = catalogById.get(String(vnum));
        return cat && cat.itemName ? cat.itemName : `#${vnum}`;
    }

    function renderBatchTable() {
        batchTbody.replaceChildren();
        const frag = document.createDocumentFragment();
        state.batchRows.forEach((row, i) => {
            const tr = document.createElement('tr');
            const refId = state.batchStartId + i;
            tr.innerHTML = `
                <td class="ref-lvl-cell">+${i} → +${i + 1}</td>
                <td class="ref-id-cell">${refId}</td>
                <td>
                    <div class="ref-mat-pair">
                        <input type="number" min="0" class="flag-num-input ref-xs-vnum" data-f="vnum0" value="${row.vnum0}" title="vnum0">
                        <input type="number" min="0" max="200" class="flag-num-input ref-xs-cnt" data-f="count0" value="${row.count0}" title="count0">
                    </div>
                    <span class="ref-mat-hint" data-hint="0">${escapeHtml(getItemShortName(row.vnum0))}</span>
                </td>
                <td>
                    <div class="ref-mat-pair">
                        <input type="number" min="0" class="flag-num-input ref-xs-vnum" data-f="vnum1" value="${row.vnum1}" title="vnum1">
                        <input type="number" min="0" max="200" class="flag-num-input ref-xs-cnt" data-f="count1" value="${row.count1}" title="count1">
                    </div>
                    <span class="ref-mat-hint" data-hint="1">${escapeHtml(getItemShortName(row.vnum1))}</span>
                </td>
                <td><input type="number" min="0" step="1000" class="flag-num-input ref-xs-cost" data-f="cost" value="${row.cost}"></td>
                <td><input type="number" min="1" max="100" step="1" class="flag-num-input ref-xs-prob" data-f="prob" value="${row.prob}"></td>
            `;
            tr.querySelectorAll('input[data-f]').forEach(inp => {
                inp.addEventListener('input', () => {
                    const f = inp.dataset.f;
                    row[f] = Math.max(0, parseInt(inp.value, 10) || 0);
                    if (f === 'prob') row.prob = Math.min(100, Math.max(1, row.prob || 1));
                    if (f === 'vnum0') tr.querySelector('[data-hint="0"]').textContent = getItemShortName(row.vnum0);
                    if (f === 'vnum1') tr.querySelector('[data-hint="1"]').textContent = getItemShortName(row.vnum1);
                    renderSql();
                });
            });
            frag.appendChild(tr);
        });
        batchTbody.appendChild(frag);
    }

    function renderSingleMaterials() {
        singleMatsList.replaceChildren();
        state.single.materials.forEach((mat, idx) => {
            const cat = mat.vnum > 0 ? catalogById.get(String(mat.vnum)) : null;
            const row = document.createElement('div');
            row.className = 'devtool-drop-row compact';
            row.innerHTML = `
                <span class="devtool-row-index">${idx}</span>
                <div class="devtool-row-icon">${cat && cat.iconFile ? `<img src="assets/img/${escapeHtml(cat.iconFile)}" width="26" height="26" alt="" loading="lazy">` : '<span class="devtool-mini-icon-fallback">🪨</span>'}</div>
                <div class="devtool-row-vnum devtool-autocomplete-wrap">
                    <input type="text" class="flag-text-input devtool-sm-input" value="${mat.vnum || ''}" autocomplete="off" placeholder="vnum${idx} (0 = vazio)">
                    <div class="creator-suggest-list hidden"></div>
                    <span class="devtool-row-name">${escapeHtml(cat && cat.itemName ? cat.itemName : (mat.vnum > 0 ? `Item #${mat.vnum}` : 'Slot vazio'))}</span>
                </div>
                <div class="devtool-row-num">
                    <label>count${idx}</label>
                    <input type="number" min="0" max="200" class="flag-num-input devtool-sm-input" value="${mat.count}">
                </div>
            `;
            const vInp = row.querySelector('input[type="text"]');
            const cInp = row.querySelector('input[type="number"]');
            const sug = row.querySelector('.creator-suggest-list');
            const nameEl = row.querySelector('.devtool-row-name');
            const iconEl = row.querySelector('.devtool-row-icon');

            function updateVisual() {
                const resolved = mat.vnum > 0 ? catalogById.get(String(mat.vnum)) : null;
                nameEl.textContent = resolved && resolved.itemName ? resolved.itemName : (mat.vnum > 0 ? `Item #${mat.vnum}` : 'Slot vazio');
                iconEl.innerHTML = resolved && resolved.iconFile
                    ? `<img src="assets/img/${escapeHtml(resolved.iconFile)}" width="26" height="26" alt="" loading="lazy">`
                    : '<span class="devtool-mini-icon-fallback">🪨</span>';
            }

            attachAutocomplete(vInp, sug, (it) => {
                mat.vnum = it.displayId;
                if (mat.count === 0) { mat.count = 1; cInp.value = '1'; }
                vInp.value = String(it.displayId);
                updateVisual();
                renderSql();
            });

            vInp.addEventListener('input', () => {
                mat.vnum = Math.max(0, parseInt(vInp.value, 10) || 0);
                updateVisual();
                renderSql();
            });
            cInp.addEventListener('input', () => {
                mat.count = Math.max(0, parseInt(cInp.value, 10) || 0);
                renderSql();
            });
            singleMatsList.appendChild(row);
        });
    }

    function formatRowSql(r) {
        const cols = 'id, vnum0, count0, vnum1, count1, vnum2, count2, vnum3, count3, vnum4, count4, cost, src_vnum, result_vnum, prob';
        const vals = `${r.id}, ${r.vnum0}, ${r.count0}, ${r.vnum1}, ${r.count1}, ${r.vnum2}, ${r.count2}, ${r.vnum3}, ${r.count3}, ${r.vnum4}, ${r.count4}, ${r.cost}, ${r.src_vnum}, ${r.result_vnum}, ${r.prob}`;

        if (state.sqlMode === 'UPDATE') {
            return `UPDATE player.refine_proto SET vnum0=${r.vnum0}, count0=${r.count0}, vnum1=${r.vnum1}, count1=${r.count1}, vnum2=${r.vnum2}, count2=${r.count2}, vnum3=${r.vnum3}, count3=${r.count3}, vnum4=${r.vnum4}, count4=${r.count4}, cost=${r.cost}, src_vnum=${r.src_vnum}, result_vnum=${r.result_vnum}, prob=${r.prob} WHERE id=${r.id};`;
        }
        const verb = state.sqlMode === 'REPLACE' ? 'REPLACE INTO' : 'INSERT INTO';
        return `${verb} player.refine_proto (${cols}) VALUES (${vals});`;
    }

    function buildSql() {
        const lines = [];
        if (state.mode === 'single') {
            const m = state.single.materials;
            lines.push(`-- Refino único (refine_proto.id = ${state.single.id})`);
            lines.push(formatRowSql({
                id: state.single.id,
                vnum0: m[0].vnum, count0: m[0].vnum ? m[0].count : 0,
                vnum1: m[1].vnum, count1: m[1].vnum ? m[1].count : 0,
                vnum2: m[2].vnum, count2: m[2].vnum ? m[2].count : 0,
                vnum3: m[3].vnum, count3: m[3].vnum ? m[3].count : 0,
                vnum4: m[4].vnum, count4: m[4].vnum ? m[4].count : 0,
                cost: state.single.cost,
                src_vnum: state.single.src_vnum,
                result_vnum: state.single.result_vnum,
                prob: state.single.prob,
            }));
        } else {
            lines.push(`-- Sequência de refinamento +0 -> +9 (IDs ${state.batchStartId} a ${state.batchStartId + 8})`);
            state.batchRows.forEach((row, i) => {
                lines.push(formatRowSql({
                    id: state.batchStartId + i,
                    vnum0: row.vnum0, count0: row.vnum0 ? row.count0 : 0,
                    vnum1: row.vnum1, count1: row.vnum1 ? row.count1 : 0,
                    vnum2: 0, count2: 0,
                    vnum3: 0, count3: 0,
                    vnum4: 0, count4: 0,
                    cost: row.cost,
                    src_vnum: 0,
                    result_vnum: 0,
                    prob: row.prob,
                }));
            });

            if (state.linkItemProto && state.baseItemVnum > 0) {
                lines.push('');
                lines.push(`-- Vincular refine_set e refined_vnum em player.item_proto (base +0 = ${state.baseItemVnum})`);
                for (let i = 0; i < 9; i++) {
                    const curVnum = state.baseItemVnum + i;
                    const nextVnum = curVnum + 1;
                    const refId = state.batchStartId + i;
                    lines.push(`UPDATE player.item_proto SET refined_vnum = ${nextVnum}, refine_set = ${refId} WHERE vnum = ${curVnum};`);
                }
            }
        }
        return lines.join('\n');
    }

    function renderSql() {
        sqlOutputEl.textContent = buildSql();
        updateHeader();
    }

    // Eventos
    modeBatchBtn.addEventListener('click', () => { state.mode = 'batch'; syncModeUI(); renderSql(); });
    modeSingleBtn.addEventListener('click', () => { state.mode = 'single'; syncModeUI(); renderSql(); });

    sqlModeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            state.sqlMode = btn.dataset.refSql;
            sqlModeBtns.forEach(b => b.classList.toggle('active', b === btn));
            renderSql();
        });
    });

    batchStartIdInput.addEventListener('input', () => {
        state.batchStartId = Math.max(1, parseInt(batchStartIdInput.value, 10) || 1);
        renderBatchTable();
        renderSql();
    });

    baseItemVnumInput.addEventListener('input', () => {
        state.baseItemVnum = Math.max(0, parseInt(baseItemVnumInput.value, 10) || 0);
        renderSql();
    });

    linkItemProtoCheck.addEventListener('change', () => {
        state.linkItemProto = linkItemProtoCheck.checked;
        renderSql();
    });

    document.getElementById("ref-single-id").addEventListener('input', (e) => { state.single.id = Math.max(1, parseInt(e.target.value, 10) || 1); renderSql(); });
    document.getElementById("ref-single-cost").addEventListener('input', (e) => { state.single.cost = Math.max(0, parseInt(e.target.value, 10) || 0); renderSql(); });
    document.getElementById("ref-single-prob").addEventListener('input', (e) => { state.single.prob = Math.min(100, Math.max(1, parseInt(e.target.value, 10) || 1)); renderSql(); });
    document.getElementById("ref-single-src").addEventListener('input', (e) => { state.single.src_vnum = Math.max(0, parseInt(e.target.value, 10) || 0); renderSql(); });
    document.getElementById("ref-single-res").addEventListener('input', (e) => { state.single.result_vnum = Math.max(0, parseInt(e.target.value, 10) || 0); renderSql(); });

    document.getElementById("ref-clear-single-mats").addEventListener('click', () => {
        state.single.materials.forEach(m => { m.vnum = 0; m.count = 0; });
        renderSingleMaterials();
        renderSql();
    });

    function applyCurve(key) {
        const c = CURVES[key];
        if (!c) return;
        state.mode = 'batch';
        state.batchRows.forEach((row, i) => {
            row.prob = c.probs[i];
            row.cost = c.costs[i];
        });
        syncModeUI();
        renderBatchTable();
        renderSql();
        showToast('Curva ', c.label, ' aplicada (+0 → +9)!');
    }

    document.getElementById("ref-curve-hard").addEventListener('click', () => applyCurve('hard'));
    document.getElementById("ref-curve-medium").addEventListener('click', () => applyCurve('medium'));
    document.getElementById("ref-curve-easy").addEventListener('click', () => applyCurve('easy'));
    document.getElementById("ref-curve-100").addEventListener('click', () => applyCurve('guaranteed'));

    document.getElementById("ref-copy-btn").addEventListener('click', async () => {
        const ok = await copyToClipboard(buildSql());
        if (ok) showToast('SQL ', 'refine_proto', ' copiado!');
    });

    document.getElementById("ref-download-btn").addEventListener('click', () => {
        const fname = state.mode === 'batch'
            ? `refine_proto_${state.batchStartId}_${state.batchStartId + 8}.sql`
            : `refine_proto_${state.single.id}.sql`;
        downloadTextFile(fname, buildSql());
        showToast('Arquivo ', fname, ' baixado!');
    });

    onTabActivate('refine', updateHeader);
    syncModeUI();
    renderBatchTable();
    renderSingleMaterials();
    renderSql();
});
