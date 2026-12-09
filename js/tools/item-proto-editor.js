// ══════════════════════════════════════════════════════════════════════════════
// ── EDITOR DE item_proto.txt EM MEMÓRIA (100% Client-Side / GitHub Pages)
// ══════════════════════════════════════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
    const viewCalc = document.getElementById("flags-view-calc");
    const viewEditor = document.getElementById("flags-view-editor");
    const subtabCalcBtn = document.getElementById("flags-subtab-calc");
    const subtabEditorBtn = document.getElementById("flags-subtab-editor");
    const heroCalcActions = document.getElementById("flags-calc-hero-actions");
    const api = window.Metin2Codex;
    if (!viewCalc || !viewEditor || !subtabCalcBtn || !subtabEditorBtn || !api) return;

    const { FLAG_GROUPS, ANTIFLAG_PRESETS, catalogById, copyToClipboard, showToast, escapeHtml, normalizeText, setHeaderStatus } = api;

    // ── Alternância entre Calculadora de Flags e Editor de item_proto.txt ─────
    const heroTitleEl = document.querySelector("#panel-flags .flags-hero h2");
    const heroDescEl = document.querySelector("#panel-flags .flags-hero p");
    let activeSubMode = 'calc'; // 'calc' | 'editor'

    function switchFlagsSubMode(mode) {
        activeSubMode = mode;
        const isCalc = mode === 'calc';
        viewCalc.classList.toggle('hidden', !isCalc);
        viewEditor.classList.toggle('hidden', isCalc);
        if (heroCalcActions) heroCalcActions.classList.toggle('hidden', !isCalc);
        if (heroTitleEl) {
            heroTitleEl.innerHTML = isCalc
                ? 'Calculadora de Flags de Itens (<code>item_proto</code>)'
                : 'Editor de <code>item_proto.txt</code> em Memória';
        }
        if (heroDescEl) {
            heroDescEl.innerHTML = isCalc
                ? 'Marque as opções para calcular os valores de <strong>AntiFlag</strong>, <strong>Flag</strong> e <strong>WearFlag</strong>, ou cole um número SQL / texto do <code>item_proto.txt</code> para decodificar.'
                : 'Suba seu arquivo <code>item_proto.txt</code> em memória, edite flags, preços, refinamento e atributos visualmente e baixe o arquivo atualizado.';
        }
        subtabCalcBtn.classList.toggle('active', isCalc);
        subtabCalcBtn.setAttribute('aria-selected', String(isCalc));
        subtabEditorBtn.classList.toggle('active', !isCalc);
        subtabEditorBtn.setAttribute('aria-selected', String(!isCalc));
        if (!isCalc) updateEditorHeaderStatus();
    }

    subtabCalcBtn.addEventListener('click', () => switchFlagsSubMode('calc'));
    subtabEditorBtn.addEventListener('click', () => switchFlagsSubMode('editor'));

    // ── Helpers de Flags (encode/decode preservando tokens customizados) ──────
    const FLAG_GROUP_MAP = Object.fromEntries(FLAG_GROUPS.map(g => [g.key, g]));

    function buildTokenLookup(group) {
        const map = new Map();
        group.bits.forEach(b => {
            map.set(b.proto.toUpperCase(), b.bit);
            (b.aliases || []).forEach(al => map.set(al.toUpperCase(), b.bit));
        });
        return map;
    }

    const TOKEN_LOOKUPS = {
        antiflag: buildTokenLookup(FLAG_GROUP_MAP.antiflag),
        flag: buildTokenLookup(FLAG_GROUP_MAP.flag),
        wearflag: buildTokenLookup(FLAG_GROUP_MAP.wearflag),
    };

    function parseProtoFlagField(groupKey, rawValue) {
        const str = String(rawValue || '').trim();
        if (!str || str === '0' || str.toUpperCase() === 'NONE') {
            return { mask: 0, unknownTokens: [] };
        }
        // Se for número inteiro direto
        if (/^\d+$/.test(str)) {
            return { mask: parseInt(str, 10) >>> 0, unknownTokens: [] };
        }
        const lookup = TOKEN_LOOKUPS[groupKey];
        let mask = 0;
        const unknownTokens = [];
        str.split(/[\s|,]+/).map(s => s.trim()).filter(Boolean).forEach(tok => {
            const up = tok.toUpperCase();
            if (up === 'NONE' || up === '0') return;
            if (lookup && lookup.has(up)) {
                mask = (mask | (1 << lookup.get(up))) >>> 0;
            } else {
                unknownTokens.push(tok);
            }
        });
        return { mask, unknownTokens };
    }

    function formatProtoFlagField(groupKey, mask, unknownTokens = []) {
        const group = FLAG_GROUP_MAP[groupKey];
        const parts = [];
        if (group) {
            group.bits.forEach(b => {
                if ((mask & (1 << b.bit)) !== 0) parts.push(b.proto);
            });
        }
        unknownTokens.forEach(t => {
            if (t && !parts.includes(t)) parts.push(t);
        });
        return parts.length > 0 ? parts.join(' | ') : 'NONE';
    }

    // ── Codec EUC-KR / CP949 (100% Client-Side, sem módulos Node) ────────────
    const eucKrDecoder = new TextDecoder('euc-kr');
    let eucKrReverseMap = null;

    function getEucKrReverseMap() {
        if (eucKrReverseMap) return eucKrReverseMap;
        eucKrReverseMap = new Map();
        const pair = new Uint8Array(2);
        for (let b1 = 0x81; b1 <= 0xFE; b1++) {
            pair[0] = b1;
            for (let b2 = 0x41; b2 <= 0xFE; b2++) {
                if (b2 === 0x7F || (b2 >= 0x5B && b2 <= 0x60) || (b2 >= 0x7B && b2 <= 0x80)) continue;
                pair[1] = b2;
                const ch = eucKrDecoder.decode(pair);
                if (ch.length === 1 && ch !== '\uFFFD' && !eucKrReverseMap.has(ch)) {
                    eucKrReverseMap.set(ch, (b1 << 8) | b2);
                }
            }
        }
        return eucKrReverseMap;
    }

    function encodeEucKr(str) {
        const s = String(str ?? '');
        const out = [];
        let map = null;
        for (let i = 0; i < s.length; i++) {
            const code = s.charCodeAt(i);
            if (code <= 0x7F) {
                out.push(code);
            } else {
                if (!map) map = getEucKrReverseMap();
                const bytes2 = map.get(s[i]);
                if (bytes2 !== undefined) {
                    out.push((bytes2 >> 8) & 0xFF, bytes2 & 0xFF);
                } else {
                    out.push(0x3F); // '?' fallback para caractere fora de CP949/EUC-KR
                }
            }
        }
        return new Uint8Array(out);
    }

    function splitByteLines(bytes) {
        let hasCrlf = false;
        const lines = [];
        let start = 0;
        for (let i = 0; i < bytes.length; i++) {
            if (bytes[i] === 0x0A) {
                const isCr = i > start && bytes[i - 1] === 0x0D;
                if (isCr) hasCrlf = true;
                lines.push(bytes.subarray(start, isCr ? i - 1 : i));
                start = i + 1;
            }
        }
        const trailingNewline = bytes.length > 0 && bytes[bytes.length - 1] === 0x0A;
        if (!trailingNewline && start < bytes.length) {
            lines.push(bytes.subarray(start));
        }
        return {
            eol: hasCrlf ? '\r\n' : '\n',
            eolBytes: hasCrlf ? new Uint8Array([0x0D, 0x0A]) : new Uint8Array([0x0A]),
            trailingNewline,
            rawLineBytes: lines,
        };
    }

    function splitByteTabs(lineBytes) {
        const cols = [];
        let start = 0;
        for (let i = 0; i < lineBytes.length; i++) {
            if (lineBytes[i] === 0x09) {
                cols.push(lineBytes.subarray(start, i));
                start = i + 1;
            }
        }
        cols.push(lineBytes.subarray(start));
        return cols;
    }

    // ── Mapeamento dinâmico de colunas do item_proto.txt ──────────────────────
    const COL_ALIASES = {
        vnum: ['ITEM_VNUM~RANGE', 'ITEM_VNUM~ITEM_VNUM_RANGE', 'ITEM_VNUM', 'VNUM'],
        name: ['ITEM_NAME(K)', 'ITEM_NAME', 'NAME'],
        type: ['ITEM_TYPE', 'TYPE'],
        subtype: ['SUB_TYPE', 'SUBTYPE'],
        size: ['SIZE'],
        antiflag: ['ANTI_FLAG', 'ANTIFLAG'],
        flag: ['FLAG'],
        wearflag: ['ITEM_WEAR', 'WEAR_FLAG', 'WEARFLAG'],
        immuneflag: ['IMMUNE', 'IMMUNE_FLAG', 'IMMUNEFLAG'],
        gold: ['GOLD'],
        shop_buy_price: ['SHOP_BUY_PRICE'],
        refined_vnum: ['REFINE', 'REFINED_VNUM'],
        refine_set: ['REFINESET', 'REFINE_SET'],
        magic_pct: ['MAGIC_PCT'],
        limit_type0: ['LIMIT_TYPE0'],
        limit_value0: ['LIMIT_VALUE0'],
        limit_type1: ['LIMIT_TYPE1'],
        limit_value1: ['LIMIT_VALUE1'],
        apply_type0: ['ADDON_TYPE0', 'APPLY_TYPE0'],
        apply_value0: ['ADDON_VALUE0', 'APPLY_VALUE0'],
        apply_type1: ['ADDON_TYPE1', 'APPLY_TYPE1'],
        apply_value1: ['ADDON_VALUE1', 'APPLY_VALUE1'],
        apply_type2: ['ADDON_TYPE2', 'APPLY_TYPE2'],
        apply_value2: ['ADDON_VALUE2', 'APPLY_VALUE2'],
        value0: ['VALUE0'],
        value1: ['VALUE1'],
        value2: ['VALUE2'],
        value3: ['VALUE3'],
        value4: ['VALUE4'],
        value5: ['VALUE5'],
        specular: ['SPECULAR'],
        socket_pct: ['GAIN_SOCKET', 'SOCKET_PCT'],
    };

    const FALLBACK_INDICES = {
        vnum: 0, name: 1, type: 2, subtype: 3, size: 4,
        antiflag: 5, flag: 6, wearflag: 7, immuneflag: 8,
        gold: 9, shop_buy_price: 10, refined_vnum: 11, refine_set: 12,
        magic_pct: 13, limit_type0: 14, limit_value0: 15, limit_type1: 16, limit_value1: 17,
        apply_type0: 18, apply_value0: 19, apply_type1: 20, apply_value1: 21, apply_type2: 22, apply_value2: 23,
        value0: 24, value1: 25, value2: 26, value3: 27, value4: 28, value5: 29,
        specular: 30, socket_pct: 31,
    };

    // Estado em memória (codificação fixa EUC-KR / CP949 — sem persistência)
    const state = {
        fileName: '',
        rawBytes: null,
        eol: '\r\n',
        eolBytes: new Uint8Array([0x0D, 0x0A]),
        trailingNewline: true,
        rawLineBytes: [],
        headerLineIdx: -1,
        headers: [],
        colMap: {},
        rows: [],           // { id, lineIdx, vnumRaw, vnumNum, originalColBytes, originalCols, cols, modified }
        namesMap: new Map(), // VNUM -> nome de item_names.txt (opcional)
        filteredRows: [],
        selectedRowId: null,
        searchQuery: '',
        typeFilter: '',
        onlyModified: false,
        renderedCount: 0,
        showDiff: false,
    };

    const LIST_BATCH = 80;

    function detectColsFromHeader(headerCols) {
        const upper = headerCols.map(c => c.trim().toUpperCase().replace(/^"|"$/g, ''));
        const map = {};
        Object.entries(COL_ALIASES).forEach(([key, aliases]) => {
            let idx = -1;
            for (const al of aliases) {
                idx = upper.indexOf(al);
                if (idx !== -1) break;
            }
            if (idx === -1 && FALLBACK_INDICES[key] !== undefined && FALLBACK_INDICES[key] < headerCols.length) {
                idx = FALLBACK_INDICES[key];
            }
            if (idx !== -1) map[key] = idx;
        });
        return map;
    }

    function parseItemProtoBytes(bytes) {
        const { eol, eolBytes, trailingNewline, rawLineBytes } = splitByteLines(bytes);

        let headerLineIdx = -1;
        let headers = [];
        for (let i = 0; i < Math.min(rawLineBytes.length, 20); i++) {
            const ln = eucKrDecoder.decode(rawLineBytes[i]);
            if (!ln.trim() || ln.trim().startsWith('#') || ln.trim().startsWith('//')) continue;
            const parts = ln.split('\t');
            if (parts.length >= 8 && /VNUM|NAME|TYPE/i.test(parts[0] + parts[1] + parts[2])) {
                headerLineIdx = i;
                headers = parts;
                break;
            }
        }

        const colMap = headers.length > 0 ? detectColsFromHeader(headers) : { ...FALLBACK_INDICES };
        const rows = [];
        let rowId = 1;

        for (let i = 0; i < rawLineBytes.length; i++) {
            if (i === headerLineIdx) continue;
            const lb = rawLineBytes[i];
            if (lb.length === 0) continue;
            const colByteSlices = splitByteTabs(lb);
            if (colByteSlices.length < 6) continue;

            const vnumRaw = eucKrDecoder.decode(colByteSlices[colMap.vnum ?? 0] || new Uint8Array(0)).trim();
            if (!vnumRaw || vnumRaw.startsWith('#') || vnumRaw.startsWith('//')) continue;
            const firstNumMatch = vnumRaw.match(/^\d+/);
            if (!firstNumMatch) continue;
            const vnumNum = parseInt(firstNumMatch[0], 10);

            const cols = colByteSlices.map(sl => eucKrDecoder.decode(sl));

            rows.push({
                id: rowId++,
                lineIdx: i,
                vnumRaw,
                vnumNum,
                originalColBytes: colByteSlices,
                originalCols: cols.slice(),
                cols: cols.slice(),
                modified: false,
            });
        }

        return { eol, eolBytes, trailingNewline, rawLineBytes, headerLineIdx, headers, colMap, rows };
    }

    function serializeItemProtoBytes() {
        const TAB_BYTE = new Uint8Array([0x09]);
        const modifiedByLine = new Map();
        for (let i = 0; i < state.rows.length; i++) {
            if (state.rows[i].modified) {
                modifiedByLine.set(state.rows[i].lineIdx, state.rows[i]);
            }
        }

        const chunks = [];
        for (let i = 0; i < state.rawLineBytes.length; i++) {
            const modRow = modifiedByLine.get(i);
            if (!modRow) {
                // Linha não modificada: bytes originais 100% intactos (EUC-KR exato)
                chunks.push(state.rawLineBytes[i]);
            } else {
                // Linha modificada: mantém bytes originais nas colunas intactas e codifica em EUC-KR as editadas
                for (let c = 0; c < modRow.cols.length; c++) {
                    if (c > 0) chunks.push(TAB_BYTE);
                    if (c < modRow.originalCols.length && modRow.cols[c] === modRow.originalCols[c]) {
                        chunks.push(modRow.originalColBytes[c]);
                    } else {
                        chunks.push(encodeEucKr(modRow.cols[c]));
                    }
                }
            }
            if (i < state.rawLineBytes.length - 1 || state.trailingNewline) {
                chunks.push(state.eolBytes);
            }
        }
        return chunks;
    }

    function getCol(row, key) {
        const idx = state.colMap[key];
        if (idx === undefined || idx < 0 || idx >= row.cols.length) return '';
        return row.cols[idx];
    }

    function setCol(row, key, value) {
        const idx = state.colMap[key];
        if (idx === undefined || idx < 0) return;
        while (row.cols.length <= idx) row.cols.push('0');
        row.cols[idx] = String(value);
        row.modified = row.cols.some((v, i) => v !== row.originalCols[i]);
    }

    function resolveDisplayName(row) {
        const fromNamesTxt = state.namesMap.get(row.vnumNum);
        if (fromNamesTxt) return fromNamesTxt;
        if (typeof itemNames !== 'undefined' && itemNames[row.vnumNum]) {
            return itemNames[row.vnumNum];
        }
        const cat = catalogById.get(String(row.vnumNum));
        if (cat && cat.itemName) return cat.itemName;
        const rawName = getCol(row, 'name').replace(/^"|"$/g, '').trim();
        return rawName || `Item #${row.vnumRaw}`;
    }

    function resolveIcon(vnumNum) {
        const exact = catalogById.get(String(vnumNum));
        if (exact && exact.iconFile) return exact.iconFile;
        const base = Math.floor(vnumNum / 10) * 10;
        const b9 = catalogById.get(String(base + 9)) || catalogById.get(String(base));
        return b9 && b9.iconFile ? b9.iconFile : null;
    }

    function countModified() {
        let c = 0;
        for (let i = 0; i < state.rows.length; i++) {
            if (state.rows[i].modified) c++;
        }
        return c;
    }

    function updateEditorHeaderStatus() {
        if (activeSubMode !== 'editor') return;
        if (!state.rows.length) {
            setHeaderStatus('flags', 'Editor item_proto.txt  ·  Nenhum arquivo carregado');
            return;
        }
        const mod = countModified();
        setHeaderStatus('flags', `${state.fileName}  ·  ${state.rows.length.toLocaleString('pt-BR')} itens  ·  ${mod} editado${mod === 1 ? '' : 's'}`);
    }

    // ── Estrutura HTML da Sub-Aba Editor ──────────────────────────────────────
    viewEditor.innerHTML = `
        <!-- Estado 1: Upload / Dropzone -->
        <div id="ipe-upload-zone" class="ipe-upload-zone">
            <div class="ipe-upload-card" id="ipe-dropzone">
                <div class="ipe-upload-icon">📄</div>
                <h3>Carregar <code>item_proto.txt</code> em Memória</h3>
                <p>Arraste e solte seu arquivo <code>item_proto.txt</code> aqui ou clique para selecionar. Tudo roda <strong>100% no seu navegador</strong> — nada é enviado para nenhum servidor.</p>
                <div class="ipe-upload-actions">
                    <label class="empty-state-reset ipe-file-btn">
                        📂 Selecionar item_proto.txt
                        <input type="file" id="ipe-file-input" accept=".txt,.tsv" hidden>
                    </label>
                    <button type="button" id="ipe-load-sample" class="flags-action-btn">🧪 Carregar Exemplo</button>
                </div>
                <div class="ipe-upload-encoding">
                    <span class="flag-active-badge">Codificação: EUC-KR (Coreano / CP949)</span>
                </div>
            </div>
        </div>

        <!-- Estado 2: Workspace do Editor -->
        <div id="ipe-workspace" class="ipe-workspace hidden">
            <!-- Barra superior do arquivo -->
            <div class="ipe-toolbar creator-card">
                <div class="ipe-toolbar-left">
                    <span class="ipe-file-pill" id="ipe-file-name">item_proto.txt</span>
                    <span class="flag-active-badge">EUC-KR</span>
                    <span class="flag-active-badge" id="ipe-stats-badge">0 itens</span>
                    <span class="flag-active-badge ipe-mod-badge hidden" id="ipe-mod-badge">0 editados</span>
                </div>
                <div class="ipe-toolbar-right">
                    <label class="flags-action-btn ipe-names-btn" title="Opcional: carrega item_names.txt para exibir nomes traduzidos do seu servidor">
                        🏷️ + item_names.txt
                        <input type="file" id="ipe-names-input" accept=".txt,.tsv" hidden>
                    </label>
                    <button type="button" id="ipe-diff-btn" class="flags-action-btn" disabled>🔍 Ver Diff (0)</button>
                    <button type="button" id="ipe-copy-mod-btn" class="flags-action-btn" disabled title="Copia todas as linhas modificadas (TSV) para colar no item_proto.txt">📋 Copiar Editados</button>
                    <button type="button" id="ipe-download-btn" class="empty-state-reset ipe-dl-primary">⬇ Baixar item_proto.txt</button>
                    <button type="button" id="ipe-close-btn" class="flags-action-btn flags-action-danger" title="Fechar e limpar memória">✕</button>
                </div>
            </div>

            <!-- Painel de Diff (recolhível) -->
            <div id="ipe-diff-panel" class="creator-card ipe-diff-panel hidden">
                <div class="creator-card-header">
                    <h3>🔍 Revisão de Alterações (Diff)</h3>
                    <button type="button" id="ipe-diff-close" class="server-notice-close" title="Fechar Diff">✕</button>
                </div>
                <div id="ipe-diff-body" class="ipe-diff-body"></div>
            </div>

            <!-- Layout Mestre-Detalhe -->
            <div class="ipe-main-grid">
                <!-- Esquerda: Lista pesquisável -->
                <div class="creator-card ipe-list-card">
                    <div class="ipe-list-filters">
                        <input type="search" id="ipe-search" class="flag-text-input" placeholder="Buscar VNUM ou nome..." autocomplete="off">
                        <div class="ipe-list-subfilters">
                            <select id="ipe-type-filter" class="creator-select devtool-sm-input">
                                <option value="">Todos os tipos</option>
                            </select>
                            <label class="creator-check-inline ipe-only-mod-lbl">
                                <input type="checkbox" id="ipe-only-mod" class="flag-checkbox">
                                <span>Editados</span>
                            </label>
                        </div>
                    </div>
                    <div id="ipe-list-count" class="ipe-list-count">0 itens</div>
                    <div id="ipe-rows-list" class="ipe-rows-list"></div>
                    <button type="button" id="ipe-list-more" class="gallery-load-more hidden" style="margin-top:0.5rem;">Carregar mais linhas</button>
                </div>

                <!-- Direita: Editor amigável do item selecionado -->
                <div class="ipe-editor-col" id="ipe-editor-col">
                    <div class="creator-card ipe-empty-editor">
                        <span>👈</span>
                        <p>Selecione qualquer item na lista ao lado para editar suas <strong>Flags</strong>, <strong>Preços</strong>, <strong>Refinamento</strong> e <strong>Atributos</strong>.</p>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Referências DOM
    const uploadZone = document.getElementById("ipe-upload-zone");
    const dropzone = document.getElementById("ipe-dropzone");
    const fileInput = document.getElementById("ipe-file-input");
    const namesInput = document.getElementById("ipe-names-input");
    const workspace = document.getElementById("ipe-workspace");
    const fileNamePill = document.getElementById("ipe-file-name");
    const statsBadge = document.getElementById("ipe-stats-badge");
    const modBadge = document.getElementById("ipe-mod-badge");
    const diffBtn = document.getElementById("ipe-diff-btn");
    const copyModBtn = document.getElementById("ipe-copy-mod-btn");
    const diffPanel = document.getElementById("ipe-diff-panel");
    const diffBody = document.getElementById("ipe-diff-body");
    const downloadBtn = document.getElementById("ipe-download-btn");
    const closeBtn = document.getElementById("ipe-close-btn");
    const searchInput = document.getElementById("ipe-search");
    const typeFilter = document.getElementById("ipe-type-filter");
    const onlyModCheck = document.getElementById("ipe-only-mod");
    const listCountEl = document.getElementById("ipe-list-count");
    const rowsListEl = document.getElementById("ipe-rows-list");
    const listMoreBtn = document.getElementById("ipe-list-more");
    const editorCol = document.getElementById("ipe-editor-col");

    function updateToolbarStats() {
        const total = state.rows.length;
        const mod = countModified();
        fileNamePill.textContent = state.fileName || 'item_proto.txt';
        statsBadge.textContent = `${total.toLocaleString('pt-BR')} itens`;
        modBadge.textContent = `${mod} editado${mod === 1 ? '' : 's'}`;
        modBadge.classList.toggle('hidden', mod === 0);
        diffBtn.textContent = `🔍 Ver Diff (${mod})`;
        diffBtn.disabled = mod === 0;
        if (copyModBtn) copyModBtn.disabled = mod === 0;
        if (mod === 0 && !diffPanel.classList.contains('hidden')) {
            diffPanel.classList.add('hidden');
        }
        updateEditorHeaderStatus();
    }

    function populateTypeFilter() {
        const types = new Set();
        state.rows.forEach(r => {
            const t = getCol(r, 'type').trim();
            if (t) types.add(t);
        });
        typeFilter.replaceChildren();
        const allOpt = document.createElement('option');
        allOpt.value = '';
        allOpt.textContent = 'Todos os tipos';
        typeFilter.appendChild(allOpt);
        [...types].sort().forEach(t => {
            const opt = document.createElement('option');
            opt.value = t;
            opt.textContent = t;
            typeFilter.appendChild(opt);
        });
    }

    function applyListFilters() {
        const q = normalizeText(state.searchQuery.trim());
        const tFilter = state.typeFilter;
        const onlyMod = state.onlyModified;

        state.filteredRows = state.rows.filter(r => {
            if (onlyMod && !r.modified) return false;
            if (tFilter && getCol(r, 'type').trim() !== tFilter) return false;
            if (q) {
                const disp = normalizeText(resolveDisplayName(r));
                const rawName = normalizeText(getCol(r, 'name'));
                if (!r.vnumRaw.toLowerCase().includes(q) && !disp.includes(q) && !rawName.includes(q)) {
                    return false;
                }
            }
            return true;
        });

        rowsListEl.replaceChildren();
        state.renderedCount = 0;
        listCountEl.textContent = `${state.filteredRows.length.toLocaleString('pt-BR')} ${state.filteredRows.length === 1 ? 'item' : 'itens'}`;
        renderMoreListRows();
    }

    function renderMoreListRows() {
        const start = state.renderedCount;
        const end = Math.min(start + LIST_BATCH, state.filteredRows.length);
        const frag = document.createDocumentFragment();

        for (let i = start; i < end; i++) {
            const row = state.filteredRows[i];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ipe-row-btn'
                + (row.id === state.selectedRowId ? ' active' : '')
                + (row.modified ? ' is-modified' : '');
            btn.dataset.rowId = row.id;

            const iconFile = resolveIcon(row.vnumNum);
            const iconHtml = iconFile
                ? `<img src="assets/img/${escapeHtml(iconFile)}" width="26" height="26" alt="" loading="lazy" decoding="async">`
                : '<span class="devtool-mini-icon-fallback">📦</span>';
            const dispName = resolveDisplayName(row);
            const typeTxt = getCol(row, 'type').replace(/^ITEM_/, '');

            btn.innerHTML = `
                <div class="ipe-row-icon">${iconHtml}</div>
                <div class="ipe-row-info">
                    <span class="ipe-row-name">${escapeHtml(dispName)}</span>
                    <span class="ipe-row-meta">#${escapeHtml(row.vnumRaw)} · ${escapeHtml(typeTxt)}</span>
                </div>
                ${row.modified ? '<span class="ipe-mod-dot" title="Modificado">●</span>' : ''}
            `;
            frag.appendChild(btn);
        }

        rowsListEl.appendChild(frag);
        state.renderedCount = end;
        listMoreBtn.classList.toggle('hidden', state.renderedCount >= state.filteredRows.length);
    }

    function refreshRowListBadge(row) {
        const btn = rowsListEl.querySelector(`.ipe-row-btn[data-row-id="${row.id}"]`);
        if (!btn) return;
        btn.classList.toggle('is-modified', row.modified);
        const dot = btn.querySelector('.ipe-mod-dot');
        if (row.modified && !dot) {
            const s = document.createElement('span');
            s.className = 'ipe-mod-dot';
            s.title = 'Modificado';
            s.textContent = '●';
            btn.appendChild(s);
        } else if (!row.modified && dot) {
            dot.remove();
        }
        const nameEl = btn.querySelector('.ipe-row-name');
        if (nameEl) nameEl.textContent = resolveDisplayName(row);
    }

    function buildClientSnippet(row, format) {
        if (format === 'names') {
            return `${row.vnumNum}\t${resolveDisplayName(row)}`;
        }
        if (format === 'xml') {
            const xmlEsc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const afNum = parseProtoFlagField('antiflag', getCol(row, 'antiflag')).mask;
            const flNum = parseProtoFlagField('flag', getCol(row, 'flag')).mask;
            const wfNum = parseProtoFlagField('wearflag', getCol(row, 'wearflag')).mask;
            const rawName = getCol(row, 'name').replace(/^"|"$/g, '');
            const locName = resolveDisplayName(row);
            return `<Item vnum="${xmlEsc(row.vnumRaw)}" name="${xmlEsc(rawName)}" gb2312name="${xmlEsc(locName)}" type="${xmlEsc(getCol(row, 'type'))}" subtype="${xmlEsc(getCol(row, 'subtype'))}" weight="0" size="${xmlEsc(getCol(row, 'size') || '1')}" antiflag="${afNum}" flag="${flNum}" wearflag="${wfNum}" immuneflag="${xmlEsc(getCol(row, 'immuneflag') || '0')}" gold="${xmlEsc(getCol(row, 'gold') || '0')}" buy_price="${xmlEsc(getCol(row, 'shop_buy_price') || '0')}" limittype0="${xmlEsc(getCol(row, 'limit_type0') || '0')}" limitvalue0="${xmlEsc(getCol(row, 'limit_value0') || '0')}" limittype1="${xmlEsc(getCol(row, 'limit_type1') || '0')}" limitvalue1="${xmlEsc(getCol(row, 'limit_value1') || '0')}" applytype0="${xmlEsc(getCol(row, 'apply_type0') || '0')}" applyvalue0="${xmlEsc(getCol(row, 'apply_value0') || '0')}" applytype1="${xmlEsc(getCol(row, 'apply_type1') || '0')}" applyvalue1="${xmlEsc(getCol(row, 'apply_value1') || '0')}" applytype2="${xmlEsc(getCol(row, 'apply_type2') || '0')}" applyvalue2="${xmlEsc(getCol(row, 'apply_value2') || '0')}" value0="${xmlEsc(getCol(row, 'value0') || '0')}" value1="${xmlEsc(getCol(row, 'value1') || '0')}" value2="${xmlEsc(getCol(row, 'value2') || '0')}" value3="${xmlEsc(getCol(row, 'value3') || '0')}" value4="${xmlEsc(getCol(row, 'value4') || '0')}" value5="${xmlEsc(getCol(row, 'value5') || '0')}" socket0="0" socket1="0" socket2="0" socket3="0" socket4="0" socket5="0" refine_vnum="${xmlEsc(getCol(row, 'refined_vnum') || '0')}" refine_set="${xmlEsc(getCol(row, 'refine_set') || '0')}" magic_pct="${xmlEsc(getCol(row, 'magic_pct') || '0')}" specular="${xmlEsc(getCol(row, 'specular') || '0')}" socket_pct="${xmlEsc(getCol(row, 'socket_pct') || '0')}" />`;
        }
        // 'tsv' — linha exata do item_proto.txt (dump_proto / servidor)
        return row.cols.join('\t');
    }

    let clientCopyFormat = 'tsv'; // 'tsv' | 'xml' | 'names'

    function renderSelectedItemEditor() {
        const row = state.rows.find(r => r.id === state.selectedRowId);
        if (!row) {
            editorCol.innerHTML = `
                <div class="creator-card ipe-empty-editor">
                    <span>👈</span>
                    <p>Selecione qualquer item na lista ao lado para editar suas <strong>Flags</strong>, <strong>Preços</strong>, <strong>Refinamento</strong> e <strong>Atributos</strong>.</p>
                </div>
            `;
            return;
        }

        const iconFile = resolveIcon(row.vnumNum);
        const dispName = resolveDisplayName(row);
        const iconHtml = iconFile
            ? `<img src="assets/img/${escapeHtml(iconFile)}" width="42" height="42" alt="">`
            : '<span class="devtool-mini-icon-fallback" style="font-size:1.5rem">📦</span>';

        const isRefinableFamily = /^\d+$/.test(row.vnumRaw) && (getCol(row, 'type') === 'ITEM_WEAPON' || getCol(row, 'type') === 'ITEM_ARMOR');

        editorCol.innerHTML = `
            <!-- Cabeçalho do Item -->
            <div class="creator-card">
                <div class="ipe-item-head">
                    <div class="ipe-item-head-left">
                        <div class="shop-insp-icon">${iconHtml}</div>
                        <div>
                            <h3 class="ipe-item-title">${escapeHtml(dispName)}</h3>
                            <p class="flag-col-sub">VNUM: <code>${escapeHtml(row.vnumRaw)}</code> · Linha <code>${row.lineIdx + 1}</code> ${row.modified ? '· <strong style="color:#fbbf24">Modificado</strong>' : ''}</p>
                        </div>
                    </div>
                    <div class="devtool-header-btns">
                        ${isRefinableFamily ? '<button type="button" id="ipe-apply-family" class="flags-action-btn" title="Replica AntiFlag, Flag e WearFlag deste item para toda a família +0 até +9">⚡ Flags em +0→+9</button>' : ''}
                        <button type="button" id="ipe-revert-row" class="flags-action-btn flags-action-danger" ${row.modified ? '' : 'disabled'}>↺ Desfazer Item</button>
                    </div>
                </div>

                <!-- 1. Identidade & Economia -->
                <div class="devtool-grid-3">
                    <div class="creator-field">
                        <label class="flag-io-label"><code>NAME</code> (interno)</label>
                        <input type="text" class="flag-text-input" data-col="name" value="${escapeHtml(getCol(row, 'name'))}">
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label"><code>TYPE</code></label>
                        <input type="text" class="flag-text-input" data-col="type" value="${escapeHtml(getCol(row, 'type'))}">
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label"><code>SUBTYPE</code></label>
                        <input type="text" class="flag-text-input" data-col="subtype" value="${escapeHtml(getCol(row, 'subtype'))}">
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label"><code>SIZE</code> (1–3)</label>
                        <input type="number" min="1" max="3" class="flag-num-input" data-col="size" value="${escapeHtml(getCol(row, 'size'))}">
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label"><code>GOLD</code> (Compra)</label>
                        <input type="number" min="0" class="flag-num-input" data-col="gold" value="${escapeHtml(getCol(row, 'gold'))}">
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label"><code>SHOP_BUY_PRICE</code> (Venda)</label>
                        <input type="number" min="0" class="flag-num-input" data-col="shop_buy_price" value="${escapeHtml(getCol(row, 'shop_buy_price'))}">
                    </div>
                </div>
            </div>

            <!-- 2. Flags Visuais (Checkboxes integrados à Calc. Flags) -->
            <div class="creator-card">
                <div class="creator-card-header">
                    <div>
                        <h3>Flags do Item (<code>ANTI_FLAG</code> / <code>FLAG</code> / <code>WEAR_FLAG</code>)</h3>
                        <p class="flag-col-sub">Marque as caixas ou edite o texto <code>|</code> diretamente — flags customizadas do servidor são preservadas.</p>
                    </div>
                </div>
                <div id="ipe-flags-editor" class="ipe-flags-editor"></div>
            </div>

            <!-- 3. Refinamento & Sockets -->
            <div class="creator-card">
                <div class="creator-card-header">
                    <h3>Refinamento, Magia &amp; Sockets</h3>
                </div>
                <div class="devtool-grid-3">
                    <div class="creator-field">
                        <label class="flag-io-label"><code>REFINED_VNUM</code></label>
                        <input type="number" min="0" class="flag-num-input" data-col="refined_vnum" value="${escapeHtml(getCol(row, 'refined_vnum'))}">
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label"><code>REFINE_SET</code></label>
                        <input type="number" min="0" class="flag-num-input" data-col="refine_set" value="${escapeHtml(getCol(row, 'refine_set'))}">
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label"><code>MAGIC_PCT</code></label>
                        <input type="number" min="0" max="100" class="flag-num-input" data-col="magic_pct" value="${escapeHtml(getCol(row, 'magic_pct'))}">
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label"><code>SOCKET_PCT</code> (0–6)</label>
                        <input type="number" min="0" max="6" class="flag-num-input" data-col="socket_pct" value="${escapeHtml(getCol(row, 'socket_pct'))}">
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label"><code>SPECULAR</code> (Brilho %)</label>
                        <input type="number" min="0" max="100" class="flag-num-input" data-col="specular" value="${escapeHtml(getCol(row, 'specular'))}">
                    </div>
                    <div class="creator-field">
                        <label class="flag-io-label"><code>IMMUNE_FLAG</code></label>
                        <input type="text" class="flag-text-input" data-col="immuneflag" value="${escapeHtml(getCol(row, 'immuneflag'))}">
                    </div>
                </div>
            </div>

            <!-- 4. Limites, Bônus Nativos e Values (Recolhível) -->
            <details class="creator-card creator-sockets-details">
                <summary class="creator-sockets-summary">
                    <span>📊 Limites, Bônus Nativos (<code>APPLY</code>) e <code>VALUE0..5</code></span>
                    <span class="creator-sockets-hint">Clique para expandir</span>
                </summary>
                <div class="creator-sockets-body">
                    <div class="devtool-grid-2">
                        <div class="creator-field">
                            <label class="flag-io-label"><code>LIMIT_TYPE0</code></label>
                            <input type="text" class="flag-text-input devtool-sm-input" data-col="limit_type0" value="${escapeHtml(getCol(row, 'limit_type0'))}">
                        </div>
                        <div class="creator-field">
                            <label class="flag-io-label"><code>LIMIT_VALUE0</code></label>
                            <input type="number" class="flag-num-input devtool-sm-input" data-col="limit_value0" value="${escapeHtml(getCol(row, 'limit_value0'))}">
                        </div>
                        <div class="creator-field">
                            <label class="flag-io-label"><code>APPLY_TYPE0</code></label>
                            <input type="text" class="flag-text-input devtool-sm-input" data-col="apply_type0" value="${escapeHtml(getCol(row, 'apply_type0'))}">
                        </div>
                        <div class="creator-field">
                            <label class="flag-io-label"><code>APPLY_VALUE0</code></label>
                            <input type="number" class="flag-num-input devtool-sm-input" data-col="apply_value0" value="${escapeHtml(getCol(row, 'apply_value0'))}">
                        </div>
                        <div class="creator-field">
                            <label class="flag-io-label"><code>APPLY_TYPE1</code></label>
                            <input type="text" class="flag-text-input devtool-sm-input" data-col="apply_type1" value="${escapeHtml(getCol(row, 'apply_type1'))}">
                        </div>
                        <div class="creator-field">
                            <label class="flag-io-label"><code>APPLY_VALUE1</code></label>
                            <input type="number" class="flag-num-input devtool-sm-input" data-col="apply_value1" value="${escapeHtml(getCol(row, 'apply_value1'))}">
                        </div>
                        <div class="creator-field">
                            <label class="flag-io-label"><code>APPLY_TYPE2</code></label>
                            <input type="text" class="flag-text-input devtool-sm-input" data-col="apply_type2" value="${escapeHtml(getCol(row, 'apply_type2'))}">
                        </div>
                        <div class="creator-field">
                            <label class="flag-io-label"><code>APPLY_VALUE2</code></label>
                            <input type="number" class="flag-num-input devtool-sm-input" data-col="apply_value2" value="${escapeHtml(getCol(row, 'apply_value2'))}">
                        </div>
                    </div>
                    <div class="devtool-grid-3" style="margin-top:0.65rem;">
                        ${[0, 1, 2, 3, 4, 5].map(n => `
                            <div class="creator-field">
                                <label class="flag-io-label"><code>VALUE${n}</code></label>
                                <input type="number" class="flag-num-input devtool-sm-input" data-col="value${n}" value="${escapeHtml(getCol(row, `value${n}`))}">
                            </div>
                        `).join('')}
                    </div>
                </div>
            </details>

            <!-- 5. Código pronto para copiar para o Client (dump_proto / XML / item_names) -->
            <div class="creator-card">
                <div class="creator-card-header">
                    <div>
                        <h3>📋 Código para o Client</h3>
                        <p class="flag-col-sub">Copie a linha exata para <code>dump_proto</code> (<code>item_proto.txt</code> / <code>item_names.txt</code>) ou no formato <code>item_proto.xml</code>.</p>
                    </div>
                    <div class="creator-sql-mode" role="tablist" aria-label="Formato de exportação para o client">
                        <button type="button" class="creator-mode-btn${clientCopyFormat === 'tsv' ? ' active' : ''}" data-ipe-fmt="tsv">item_proto.txt</button>
                        <button type="button" class="creator-mode-btn${clientCopyFormat === 'xml' ? ' active' : ''}" data-ipe-fmt="xml">item_proto.xml</button>
                        <button type="button" class="creator-mode-btn${clientCopyFormat === 'names' ? ' active' : ''}" data-ipe-fmt="names">item_names.txt</button>
                    </div>
                </div>
                <div class="creator-sql-output-wrap">
                    <pre id="ipe-client-code" class="creator-sql-output devtool-code-output" style="max-height:150px;"></pre>
                </div>
                <div class="devtool-actions-row">
                    <button type="button" id="ipe-copy-client-code" class="empty-state-reset creator-copy-sql-btn">📋 Copiar Código do Item</button>
                </div>
            </div>
        `;

        const clientCodeEl = document.getElementById("ipe-client-code");
        function refreshClientCode() {
            if (clientCodeEl) {
                clientCodeEl.textContent = buildClientSnippet(row, clientCopyFormat);
            }
        }
        refreshClientCode();

        editorCol.querySelectorAll('[data-ipe-fmt]').forEach(btn => {
            btn.addEventListener('click', () => {
                clientCopyFormat = btn.dataset.ipeFmt;
                editorCol.querySelectorAll('[data-ipe-fmt]').forEach(b => b.classList.toggle('active', b === btn));
                refreshClientCode();
            });
        });

        document.getElementById("ipe-copy-client-code").addEventListener('click', async () => {
            const ok = await copyToClipboard(buildClientSnippet(row, clientCopyFormat));
            if (ok) {
                const label = clientCopyFormat === 'xml' ? 'XML (item_proto.xml)' : clientCopyFormat === 'names' ? 'item_names.txt' : 'item_proto.txt';
                showToast('Código ', `${label} #${row.vnumRaw}`, ' copiado!');
            }
        });

        // Bind dos inputs simples de coluna
        editorCol.querySelectorAll('[data-col]').forEach(inp => {
            inp.addEventListener('input', () => {
                setCol(row, inp.dataset.col, inp.value);
                refreshRowListBadge(row);
                updateToolbarStats();
                refreshClientCode();
                const revBtn = document.getElementById("ipe-revert-row");
                if (revBtn) revBtn.disabled = !row.modified;
            });
        });

        // Montar blocos visuais de AntiFlag, Flag e WearFlag
        const flagsContainer = document.getElementById("ipe-flags-editor");
        FLAG_GROUPS.forEach((group, gIdx) => {
            const parsed = parseProtoFlagField(group.key, getCol(row, group.key));
            const details = document.createElement('details');
            details.className = 'ipe-flag-block';
            if (gIdx === 0) details.open = true;

            const activeCount = group.bits.filter(b => (parsed.mask & (1 << b.bit)) !== 0).length;
            details.innerHTML = `
                <summary class="ipe-flag-summary">
                    <span>${group.icon} <strong>${group.title}</strong></span>
                    <span class="flag-active-badge" data-fbadge="${group.key}">${activeCount} ativa${activeCount === 1 ? '' : 's'} · ${parsed.mask}</span>
                </summary>
                <div class="ipe-flag-body">
                    <div class="ipe-flag-text-row">
                        <input type="text" class="flag-text-input devtool-sm-input" data-ftext="${group.key}" value="${escapeHtml(getCol(row, group.key))}" placeholder="NONE">
                        <button type="button" class="flag-clear-btn" data-fclear="${group.key}" title="Zerar (NONE)">×</button>
                    </div>
                    ${group.key === 'antiflag' ? `<div class="ipe-presets-row">${ANTIFLAG_PRESETS.map(p => `<button type="button" class="gm-quick-chip ipe-preset-chip" data-preset="${p.value}">${escapeHtml(p.label)}</button>`).join('')}</div>` : ''}
                    <div class="ipe-bits-grid">
                        ${group.bits.map(b => `
                            <label class="ipe-bit-item">
                                <input type="checkbox" class="flag-checkbox" data-fbit="${b.bit}" ${(parsed.mask & (1 << b.bit)) !== 0 ? 'checked' : ''}>
                                <span><strong>${escapeHtml(b.label)}</strong><code>${escapeHtml(b.proto)}</code></span>
                            </label>
                        `).join('')}
                    </div>
                </div>
            `;

            const textInp = details.querySelector(`[data-ftext="${group.key}"]`);
            const badgeEl = details.querySelector(`[data-fbadge="${group.key}"]`);
            const checkboxes = [...details.querySelectorAll('input[data-fbit]')];
            let currentUnknown = parsed.unknownTokens;

            function syncFromMask(newMask) {
                const formatted = formatProtoFlagField(group.key, newMask, currentUnknown);
                setCol(row, group.key, formatted);
                textInp.value = formatted;
                checkboxes.forEach(cb => {
                    const bit = Number(cb.dataset.fbit);
                    cb.checked = (newMask & (1 << bit)) !== 0;
                });
                const cnt = group.bits.filter(b => (newMask & (1 << b.bit)) !== 0).length;
                badgeEl.textContent = `${cnt} ativa${cnt === 1 ? '' : 's'} · ${newMask}`;
                refreshRowListBadge(row);
                updateToolbarStats();
                refreshClientCode();
                const revBtn = document.getElementById("ipe-revert-row");
                if (revBtn) revBtn.disabled = !row.modified;
            }

            checkboxes.forEach(cb => {
                cb.addEventListener('change', () => {
                    let m = 0;
                    checkboxes.forEach(c => {
                        if (c.checked) m = (m | (1 << Number(c.dataset.fbit))) >>> 0;
                    });
                    syncFromMask(m);
                });
            });

            textInp.addEventListener('input', () => {
                setCol(row, group.key, textInp.value);
                const p = parseProtoFlagField(group.key, textInp.value);
                currentUnknown = p.unknownTokens;
                checkboxes.forEach(cb => {
                    cb.checked = (p.mask & (1 << Number(cb.dataset.fbit))) !== 0;
                });
                const cnt = group.bits.filter(b => (p.mask & (1 << b.bit)) !== 0).length;
                badgeEl.textContent = `${cnt} ativa${cnt === 1 ? '' : 's'} · ${p.mask}`;
                refreshRowListBadge(row);
                updateToolbarStats();
                refreshClientCode();
                const revBtn = document.getElementById("ipe-revert-row");
                if (revBtn) revBtn.disabled = !row.modified;
            });

            details.querySelector(`[data-fclear="${group.key}"]`).addEventListener('click', () => {
                currentUnknown = [];
                syncFromMask(0);
            });

            details.querySelectorAll('[data-preset]').forEach(pBtn => {
                pBtn.addEventListener('click', () => {
                    syncFromMask(Number(pBtn.dataset.preset) >>> 0);
                });
            });

            flagsContainer.appendChild(details);
        });

        // Botão Desfazer Item
        document.getElementById("ipe-revert-row").addEventListener('click', () => {
            row.cols = row.originalCols.slice();
            row.modified = false;
            refreshRowListBadge(row);
            updateToolbarStats();
            renderSelectedItemEditor();
            showToast('Alterações do item ', `#${row.vnumRaw}`, ' desfeitas!');
        });

        // Botão Aplicar Flags em lote +0 -> +9
        const familyBtn = document.getElementById("ipe-apply-family");
        if (familyBtn) {
            familyBtn.addEventListener('click', () => {
                const base = Math.floor(row.vnumNum / 10) * 10;
                const af = getCol(row, 'antiflag');
                const fl = getCol(row, 'flag');
                const wf = getCol(row, 'wearflag');
                let applied = 0;
                state.rows.forEach(r => {
                    if (/^\d+$/.test(r.vnumRaw) && r.vnumNum >= base && r.vnumNum <= base + 9) {
                        setCol(r, 'antiflag', af);
                        setCol(r, 'flag', fl);
                        setCol(r, 'wearflag', wf);
                        refreshRowListBadge(r);
                        applied++;
                    }
                });
                updateToolbarStats();
                showToast('Flags replicadas em ', `${applied} itens (${base}–${base + 9})`, '!');
            });
        }
    }

    function renderDiffPanel() {
        const modifiedRows = state.rows.filter(r => r.modified);
        diffBody.replaceChildren();
        if (modifiedRows.length === 0) {
            diffBody.innerHTML = '<div class="devtool-empty-list">Nenhuma alteração pendente.</div>';
            return;
        }
        const frag = document.createDocumentFragment();
        modifiedRows.forEach(r => {
            const changes = [];
            for (let i = 0; i < Math.max(r.originalCols.length, r.cols.length); i++) {
                const before = r.originalCols[i] ?? '';
                const after = r.cols[i] ?? '';
                if (before !== after) {
                    const colName = state.headers[i] || `Col ${i}`;
                    changes.push(`<div class="ipe-diff-line"><span class="ipe-diff-col">${escapeHtml(colName)}:</span> <del>${escapeHtml(before || '(vazio)')}</del> → <ins>${escapeHtml(after || '(vazio)')}</ins></div>`);
                }
            }
            const card = document.createElement('div');
            card.className = 'ipe-diff-item';
            card.innerHTML = `
                <div class="ipe-diff-item-head">
                    <strong>#${escapeHtml(r.vnumRaw)} — ${escapeHtml(resolveDisplayName(r))}</strong>
                    <button type="button" class="flag-clear-btn creator-mini-btn" data-diff-revert="${r.id}">Desfazer</button>
                </div>
                ${changes.join('')}
            `;
            card.querySelector('[data-diff-revert]').addEventListener('click', () => {
                r.cols = r.originalCols.slice();
                r.modified = false;
                refreshRowListBadge(r);
                updateToolbarStats();
                if (state.selectedRowId === r.id) renderSelectedItemEditor();
                renderDiffPanel();
            });
            frag.appendChild(card);
        });
        diffBody.appendChild(frag);
    }

    function loadProtoBytes(bytes, fileName) {
        const parsed = parseItemProtoBytes(bytes);
        if (parsed.rows.length === 0) {
            showToast('Nenhum item válido encontrado em ', fileName, ' (verifique se é um item_proto.txt separado por TAB).');
            return;
        }

        state.fileName = fileName;
        state.rawBytes = bytes;
        state.eol = parsed.eol;
        state.eolBytes = parsed.eolBytes;
        state.trailingNewline = parsed.trailingNewline;
        state.rawLineBytes = parsed.rawLineBytes;
        state.headerLineIdx = parsed.headerLineIdx;
        state.headers = parsed.headers;
        state.colMap = parsed.colMap;
        state.rows = parsed.rows;
        state.selectedRowId = parsed.rows[0]?.id ?? null;
        state.searchQuery = '';
        state.typeFilter = '';
        state.onlyModified = false;

        searchInput.value = '';
        onlyModCheck.checked = false;
        diffPanel.classList.add('hidden');
        uploadZone.classList.add('hidden');
        workspace.classList.remove('hidden');

        populateTypeFilter();
        applyListFilters();
        updateToolbarStats();
        renderSelectedItemEditor();
        showToast('Carregado (EUC-KR): ', `${parsed.rows.length.toLocaleString('pt-BR')} itens`, ` (${fileName})`);
    }

    async function handleProtoFile(file) {
        if (!file) return;
        const buf = await file.arrayBuffer();
        loadProtoBytes(new Uint8Array(buf), file.name);
    }

    // Eventos de Upload (Input + Drag & Drop)
    fileInput.addEventListener('change', () => {
        if (fileInput.files && fileInput.files[0]) {
            handleProtoFile(fileInput.files[0]);
            fileInput.value = '';
        }
    });

    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('is-dragover');
        const file = e.dataTransfer?.files?.[0];
        if (file) handleProtoFile(file);
    });

    // Exemplo pronto para teste imediato
    document.getElementById("ipe-load-sample").addEventListener('click', () => {
        const sample = [
            'ITEM_VNUM~ITEM_VNUM_RANGE\tITEM_NAME\tITEM_TYPE\tSUB_TYPE\tSIZE\tANTI_FLAG\tFLAG\tITEM_WEAR\tIMMUNE\tGOLD\tSHOP_BUY_PRICE\tREFINE\tREFINESET\tMAGIC_PCT\tLIMIT_TYPE0\tLIMIT_VALUE0\tLIMIT_TYPE1\tLIMIT_VALUE1\tADDON_TYPE0\tADDON_VALUE0\tADDON_TYPE1\tADDON_VALUE1\tADDON_TYPE2\tADDON_VALUE2\tVALUE0\tVALUE1\tVALUE2\tVALUE3\tVALUE4\tVALUE5\tSPECULAR\tGAIN_SOCKET',
            '10\tEspada+0\tITEM_WEAPON\tWEAPON_SWORD\t2\tANTI_MUDANG | ANTI_WOLFMAN\tITEM_TUNABLE\tWEAR_WEAPON\tNONE\t100\t50\t11\t1\t15\tLEVEL\t1\tLIMIT_NONE\t0\tATT_SPEED\t22\tAPPLY_NONE\t0\tAPPLY_NONE\t0\t0\t15\t19\t13\t15\t0\t0\t1',
            '19\tEspada+9\tITEM_WEAPON\tWEAPON_SWORD\t2\tANTI_MUDANG | ANTI_WOLFMAN\tITEM_TUNABLE\tWEAR_WEAPON\tNONE\t100\t50\t0\t0\t15\tLEVEL\t1\tLIMIT_NONE\t0\tATT_SPEED\t22\tAPPLY_NONE\t0\tAPPLY_NONE\t0\t0\t15\t19\t13\t15\t63\t100\t1',
            '189\tEspada Venenosa+9\tITEM_WEAPON\tWEAPON_SWORD\t2\tANTI_SHAMAN | ANTI_WOLFMAN\tITEM_TUNABLE\tWEAR_WEAPON\tNONE\t50000\t25000\t0\t0\t15\tLEVEL\t75\tLIMIT_NONE\t0\tATT_SPEED\t26\tAPPLY_NONE\t0\tAPPLY_NONE\t0\t0\t0\t0\t100\t140\t137\t100\t3',
            '11299\tArmadura de Aco Preto+9\tITEM_ARMOR\tARMOR_BODY\t2\tANTI_ASSASSIN | ANTI_SURA | ANTI_SHAMAN | ANTI_WOLFMAN\tITEM_TUNABLE\tWEAR_BODY\tNONE\t120000\t60000\t0\t0\t15\tLEVEL\t70\tLIMIT_NONE\t0\tMOV_SPEED\t-6\tRESIST_MAGIC\t20\tAPPLY_NONE\t0\t0\t90\t0\t0\t0\t27\t100\t3',
            '27001\tPocao Vermelha(P)\tITEM_USE\tUSE_POTION\t1\tNONE\tITEM_STACKABLE\tNONE\tNONE\t40\t10\t0\t0\t0\tLIMIT_NONE\t0\tLIMIT_NONE\t0\tAPPLY_NONE\t0\tAPPLY_NONE\t0\tAPPLY_NONE\t0\t300\t0\t0\t0\t0\t0\t0\t0',
            '50011\tBau do Luar\tITEM_GIFTBOX\t0\t1\tANTI_DROP | ANTI_SELL\tITEM_STACKABLE\tNONE\tNONE\t0\t0\t0\t0\t0\tLIMIT_NONE\t0\tLIMIT_NONE\t0\tAPPLY_NONE\t0\tAPPLY_NONE\t0\tAPPLY_NONE\t0\t0\t0\t0\t0\t0\t0\t0\t0',
        ].join('\r\n') + '\r\n';
        const bytes = encodeEucKr(sample);
        loadProtoBytes(bytes, 'item_proto_exemplo.txt');
    });

    // Opcional: carregar item_names.txt para nomes traduzidos
    namesInput.addEventListener('change', async () => {
        const file = namesInput.files?.[0];
        if (!file) return;
        const buf = await file.arrayBuffer();
        const txt = new TextDecoder('windows-1252').decode(new Uint8Array(buf));
        let count = 0;
        txt.split(/\r?\n/).forEach(line => {
            const parts = line.split('\t');
            if (parts.length >= 2 && /^\d+$/.test(parts[0].trim())) {
                state.namesMap.set(parseInt(parts[0].trim(), 10), parts[1].trim());
                count++;
            }
        });
        namesInput.value = '';
        applyListFilters();
        renderSelectedItemEditor();
        showToast('item_names.txt carregado: ', `${count.toLocaleString('pt-BR')} nomes`, '!');
    });

    // Eventos da lista
    let searchTimer = null;
    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
            state.searchQuery = searchInput.value;
            applyListFilters();
        }, 120);
    });
    typeFilter.addEventListener('change', () => { state.typeFilter = typeFilter.value; applyListFilters(); });
    onlyModCheck.addEventListener('change', () => { state.onlyModified = onlyModCheck.checked; applyListFilters(); });
    listMoreBtn.addEventListener('click', renderMoreListRows);

    rowsListEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.ipe-row-btn');
        if (!btn) return;
        const id = Number(btn.dataset.rowId);
        if (id === state.selectedRowId) return;
        state.selectedRowId = id;
        rowsListEl.querySelectorAll('.ipe-row-btn.active').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderSelectedItemEditor();
    });

    // Diff & Download & Fechar
    diffBtn.addEventListener('click', () => {
        const isHidden = diffPanel.classList.toggle('hidden');
        if (!isHidden) renderDiffPanel();
    });
    if (copyModBtn) {
        copyModBtn.addEventListener('click', async () => {
            const mods = state.rows.filter(r => r.modified);
            if (!mods.length) return;
            const block = mods.map(r => r.cols.join('\t')).join(state.eol);
            const ok = await copyToClipboard(block);
            if (ok) showToast('Copiadas ', `${mods.length} linha${mods.length === 1 ? '' : 's'} editada${mods.length === 1 ? '' : 's'}`, '!');
        });
    }
    document.getElementById("ipe-diff-close").addEventListener('click', () => diffPanel.classList.add('hidden'));

    downloadBtn.addEventListener('click', () => {
        const byteChunks = serializeItemProtoBytes();
        const blob = new Blob(byteChunks, { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = state.fileName || 'item_proto.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        const mod = countModified();
        showToast('Download EUC-KR: ', state.fileName || 'item_proto.txt', ` (${mod} linha${mod === 1 ? '' : 's'} atualizada${mod === 1 ? '' : 's'})`);
    });

    closeBtn.addEventListener('click', () => {
        state.rawBytes = null;
        state.rawLineBytes = [];
        state.rows = [];
        state.filteredRows = [];
        state.namesMap.clear();
        state.selectedRowId = null;
        workspace.classList.add('hidden');
        uploadZone.classList.remove('hidden');
        updateEditorHeaderStatus();
        showToast('Arquivo fechado ', 'e memória limpa', '!');
    });
});
