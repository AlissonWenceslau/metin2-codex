/**
 * build-names.js
 *
 * Lê o arquivo SQL do item_proto, extrai metadados dos itens,
 * decodifica o hex para string e atualiza os arquivos existentes:
 *   - imageList.js  → imagens físicas de img/ + cabelos extras do SQL (sem criar arquivo extra)
 *   - itemNames.js  → vnum → nome do item
 *   - itemTypes.js  → vnum → type e subtype (categoria)
 *
 * Uso: node build-names.js
 */

const fs   = require('fs');
const path = require('path');

const SQL_FILE        = path.join(__dirname, 'item_proto_202609120815.sql');
const IMAGE_LIST_FILE = path.join(__dirname, 'imageList.js');
const IMG_DIR         = path.join(__dirname, 'img');
const OUT_NAMES       = path.join(__dirname, 'itemNames.js');
const OUT_TYPES       = path.join(__dirname, 'itemTypes.js');

// ── 1. Carregar lista base de arquivos físicos a partir de imageList.js ─────
const imageListContent = fs.readFileSync(IMAGE_LIST_FILE, 'utf-8');
const rawImages = new Function(`${imageListContent}; return images;`)();
const imageFilenames = rawImages.filter(entry => typeof entry === 'string');

const availableVnums = new Set();
const imgFileByVnum  = new Map();
for (const filename of imageFilenames) {
    const base = path.basename(filename, path.extname(filename));
    const num  = parseInt(base, 10);
    if (!isNaN(num)) {
        availableVnums.add(num);
        imgFileByVnum.set(num, filename);
    }
}

console.log(`✅ ${imageFilenames.length} arquivos físicos (${availableVnums.size} vnums) encontrados em imageList.js`);

// ── 2. Decodificar hex → string e metadados ──────────────────────────────────
function hexToString(hex) {
    const clean = hex.replace(/^0x/i, '');
    let result = '';
    for (let i = 0; i < clean.length; i += 2) {
        const byte = parseInt(clean.substring(i, i + 2), 16);
        if (!isNaN(byte)) result += String.fromCharCode(byte);
    }
    return result;
}

function decodeGender(antiflag) {
    const antiFemale = (antiflag & 1) !== 0;
    const antiMale   = (antiflag & 2) !== 0;
    if (antiFemale && !antiMale) return 'M';
    if (!antiFemale && antiMale) return 'F';
    return '';
}

function decodeClass(antiflag) {
    const classes = [];
    if (!(antiflag & 4))      classes.push('Guerreiro');
    if (!(antiflag & 8))      classes.push('Ninja');
    if (!(antiflag & 16))     classes.push('Shura');
    if (!(antiflag & 32))     classes.push('Shaman');
    if (!(antiflag & 262144)) classes.push('Lycan');
    return classes.length === 1 ? classes[0] : '';
}

function decodeDuration(limittype0, limitvalue0) {
    if (limittype0 === 7 || limittype0 === 8) {
        const days = Math.round(limitvalue0 / 86400);
        return days > 0 ? `${days}d` : '';
    }
    return 'Perm';
}

function normalizeBaseName(name) {
    return name.replace(/\+/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}

// ── 3. Ler e parsear o SQL ───────────────────────────────────────────────────
console.log('📖 Lendo arquivo SQL...');
const sqlContent = fs.readFileSync(SQL_FILE, 'utf-8');

const rowRegex = /\(\s*(\d+)\s*,\s*(0x[0-9A-Fa-f]+|'[^']*')\s*,\s*(0x[0-9A-Fa-f]+|'[^']*')\s*,\s*(\d+)\s*,\s*(\d+)\s*,([^)]+)\)/g;

const itemNames    = {};
const itemTypes    = {};
const itemSubtypes = {};
const allHairs     = [];
let totalFound     = 0;
let totalMapped    = 0;
let match;

while ((match = rowRegex.exec(sqlContent)) !== null) {
    const vnum          = parseInt(match[1], 10);
    const localeNameRaw = match[3];
    const itemType      = parseInt(match[4], 10);
    const itemSubtype   = parseInt(match[5], 10);
    const rest          = match[6].split(',').map(s => s.trim());

    totalFound++;

    // Decodificar locale_name
    let name = '';
    if (/^0x/i.test(localeNameRaw)) {
        name = hexToString(localeNameRaw);
    } else if (localeNameRaw.startsWith("'")) {
        name = localeNameRaw.slice(1, -1);
    }
    name = name.trim();

    if (availableVnums.has(vnum)) {
        if (name.length > 0) itemNames[vnum] = name;
        itemTypes[vnum]    = itemType;
        itemSubtypes[vnum] = itemSubtype;
        totalMapped++;
    }

    // Coletar todos os COSTUME_HAIR (type=28, subtype=1)
    if (itemType === 28 && itemSubtype === 1) {
        const antiflag    = parseInt(rest[2], 10) || 0;
        const limittype0  = parseInt(rest[12], 10) || 0;
        const limitvalue0 = parseInt(rest[13], 10) || 0;
        const value3      = parseInt(rest[25], 10) || 0;

        allHairs.push({
            vnum,
            name,
            antiflag,
            gender: decodeGender(antiflag),
            className: decodeClass(antiflag),
            duration: decodeDuration(limittype0, limitvalue0),
            value3,
            inSite: availableVnums.has(vnum),
            imgFile: imgFileByVnum.get(vnum) || null,
        });
    }
}

// ── 4. Mapear cabelos faltantes para incluir direto em imageList.js ──────────
const IGNORED_HAIR_VNUMS = new Set([45155]);

const present45ByV3Gender = new Map();
const present45ByBaseName = new Map();

for (const h of allHairs) {
    if (!h.inSite || !h.imgFile) continue;
    if (h.vnum >= 45000 && h.vnum < 47000) {
        if (h.value3 > 0) {
            const key = `${h.value3}|${h.gender}`;
            if (!present45ByV3Gender.has(key)) present45ByV3Gender.set(key, h.imgFile);
        }
        const bn = normalizeBaseName(h.name);
        if (bn && !present45ByBaseName.has(bn)) present45ByBaseName.set(bn, h.imgFile);
    }
}

const AFRO_SAMURAI_PAIRS = new Set([
    74014, 74016, 74264, 74266, 74514, 74516, 74764, 74766,
    75014, 75016, 75214, 75216, 75414, 75416, 75614, 75616,
]);

const CLASS_DEFAULT_ICON = {
    Guerreiro: '73001.png',
    Ninja:     '73251.png',
    Shura:     '73501.png',
    Shaman:    '73751.png',
    Lycan:     '74550.png',
};

function resolveHairIcon(h) {
    if (h.vnum >= 45000 && h.vnum < 47000) {
        if (h.value3 > 0) {
            const byModel = present45ByV3Gender.get(`${h.value3}|${h.gender}`);
            if (byModel) return byModel;
        }
        const byName = present45ByBaseName.get(normalizeBaseName(h.name));
        if (byName) return byName;
        return null;
    }

    if (AFRO_SAMURAI_PAIRS.has(h.vnum) && imgFileByVnum.has(h.vnum - 1)) {
        return imgFileByVnum.get(h.vnum - 1);
    }

    if (h.vnum >= 75625 && h.vnum <= 75628) {
        return imgFileByVnum.get(74550 + (h.vnum - 75625)) || null;
    }
    if (h.vnum >= 75629 && h.vnum <= 75632) {
        return imgFileByVnum.get(74555 + (h.vnum - 75629)) || null;
    }

    if (h.vnum >= 73000 && h.vnum <= 75999 && h.className && CLASS_DEFAULT_ICON[h.className]) {
        const candidate = CLASS_DEFAULT_ICON[h.className];
        if (fs.existsSync(path.join(IMG_DIR, candidate))) return candidate;
    }

    return null;
}

const extraHairEntries = [];
let reusedExactCount = 0;
let classCardCount   = 0;
let placeholderCount = 0;

for (const h of allHairs) {
    if (h.inSite || IGNORED_HAIR_VNUMS.has(h.vnum) || !h.name) continue;

    const icon = resolveHairIcon(h);
    if (icon) {
        if (h.vnum >= 73000 && !AFRO_SAMURAI_PAIRS.has(h.vnum) && !(h.vnum >= 75625 && h.vnum <= 75632)) {
            classCardCount++;
        } else {
            reusedExactCount++;
        }
    } else {
        placeholderCount++;
    }

    itemNames[h.vnum]    = h.name;
    itemTypes[h.vnum]    = 28;
    itemSubtypes[h.vnum] = 1;

    const entry = { id: h.vnum, icon };
    if (h.className) entry.cls = h.className;
    if (h.gender)    entry.gender = h.gender;
    if (h.duration)  entry.dur = h.duration;
    extraHairEntries.push(entry);
}

extraHairEntries.sort((a, b) => a.id - b.id);

console.log(`✅ ${totalFound} itens encontrados no SQL`);
console.log(`✅ ${totalMapped} itens físicos mapeados`);
console.log(`✅ ${extraHairEntries.length} cabelos extras integrados em imageList.js`);
console.log(`   ├─ ${reusedExactCount} com ícone exato reutilizado`);
console.log(`   ├─ ${classCardCount} com cartão-base da classe`);
console.log(`   └─ ${placeholderCount} com ícone placeholder temático`);

// ── 5. Atualizar imageList.js (imagens físicas + cabelos extras) ─────────────
const combinedImages = [...imageFilenames, ...extraHairEntries];
fs.writeFileSync(
    IMAGE_LIST_FILE,
    `const images = ${JSON.stringify(combinedImages)};\n`,
    'utf-8'
);
console.log(`\n✅ imageList.js atualizado → ${IMAGE_LIST_FILE} (${combinedImages.length} entradas)`);

// ── 6. Gerar itemNames.js ────────────────────────────────────────────────────
const now = new Date().toLocaleString('pt-BR');

const namesEntries = Object.entries(itemNames)
    .sort((a, b) => parseInt(a[0], 10) - parseInt(b[0], 10))
    .map(([vnum, name]) => `  ${vnum}: ${JSON.stringify(name)}`)
    .join(',\n');

fs.writeFileSync(OUT_NAMES,
`// itemNames.js — Gerado automaticamente por build-names.js
// Mapeamento vnum -> nome do item (decodificado do item_proto SQL)
// Gerado em: ${now}
// Total de itens com nome: ${Object.keys(itemNames).length}

const itemNames = {
${namesEntries}
};
`, 'utf-8');

console.log(`✅ itemNames.js gerado → ${OUT_NAMES}`);

// ── 7. Gerar itemTypes.js (type + subtype) ───────────────────────────────────
const typesEntries = Object.entries(itemTypes)
    .sort((a, b) => parseInt(a[0], 10) - parseInt(b[0], 10))
    .map(([vnum, type]) => `  ${vnum}: ${type}`)
    .join(',\n');

const subtypesEntries = Object.entries(itemSubtypes)
    .sort((a, b) => parseInt(a[0], 10) - parseInt(b[0], 10))
    .map(([vnum, subtype]) => `  ${vnum}: ${subtype}`)
    .join(',\n');

fs.writeFileSync(OUT_TYPES,
`// itemTypes.js — Gerado automaticamente por build-names.js
// Mapeamento vnum -> type e subtype (categoria do item no engine Metin2)
// Gerado em: ${now}
// Total de itens com tipo: ${Object.keys(itemTypes).length}

const itemTypes = {
${typesEntries}
};

const itemSubtypes = {
${subtypesEntries}
};
`, 'utf-8');

console.log(`✅ itemTypes.js gerado → ${OUT_TYPES}`);
console.log('\n🎉 Build concluído!');
