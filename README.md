# Metin2 Codex ⚔️

Um guia e suíte completa de ferramentas web para **desenvolvimento e administração de servidores Metin2**, com estética *dark fantasy* inspirada na interface clássica do jogo. Reúne catálogo de itens, grimório de comandos de GM, calculadora de flags de `item_proto`, Forja SQL (`player.item`), gerador de drops/baús, gerador de quests Lua com preview de diálogo, gerador de refinamento (`refine_proto`) e montador visual de lojas NPC (`shop_item`).

Este projeto roda **100% no navegador (client-side)** em HTML5, CSS3 e Vanilla JavaScript, sem frameworks pesados nem necessidade de backend.

---

## ✨ Funcionalidades

### ⚔️ 1. Catálogo de Itens
- **3.326 itens catalogados:** inclui armas, armaduras, usáveis, materiais, missões, pets, itens especiais e uma aba dedicada **💇 Cabelos** (835 cabelos/penteados de cash e eventos, com reaproveitamento inteligente de ícones e placeholder temático).
- **Cópia do ID em 1 clique:** clique em qualquer card (ou use `Enter`/`Espaço` pelo teclado) para copiar o ID (`vnum`) para a área de transferência, com destaque visual no slot, notificação *toast* e fallback compatível com abertura local (`file://`).
- **Busca performática em tempo real:** filtre por **nome** (ignorando acentos e maiúsculas) ou **ID** em combinação com qualquer categoria, usando índice pré-computado em memória, *debounce*, `requestAnimationFrame` e `content-visibility: auto`, com estado vazio amigável quando nenhum item é encontrado.
- **Carregamento sob demanda e alta performance:** renderização incremental em lotes de 80 itens via `IntersectionObserver` (reduzindo o tráfego inicial de ~2.774 para ~60–80 requisições), `loading="lazy"` + `decoding="async"` nas imagens, *event delegation* nos tooltips e *lazy-init* por aba (0 imagens baixadas ao abrir direto em outra ferramenta).
- **Nomes completos e Tooltips clássicos:** nomes exibidos por inteiro (sem reticências) nos cards e tooltips estilizados no padrão dourado do Metin2.

### 👑 2. Comandos de GM
- **Grimório com 54 comandos** em português divididos em 6 categorias (*Itens & Inventário*, *Personagem & Skills*, *Teleporte & Mapas*, *Mobs, Bosses & Clima*, *Moderação & Avisos* e *Servidor & Guildas*).
- **Barra de Acesso Rápido (`⚡ Mais usados`):** cópia imediata de comandos frequentes (`/inv`, `/r`, `/purge`, `/ip`, `/who`, `/reload a`).
- **Sintaxe destacada e exemplos clicáveis:** diferencia parâmetros `<obrigatórios>` e `[opcionais]`, sinaliza comandos críticos com selo `⚠ Cuidado` e permite copiar tanto a base do comando quanto o exemplo prático em 1 clique.

### 🧮 3. Calculadora de Flags (`item_proto`)
- **Cálculo bitmask bidirecional em português:** suporte completo a **AntiFlag** (19 bits, incluindo Lycan/Wolfman), **Flag** (15 bits) e **WearFlag** (15 bits, incluindo trajes e talismãs).
- **Codifica e decodifica em tempo real:** marque caixas para gerar o **Valor Numérico (SQL)** e o texto **`item_proto.txt`** separado por `|`, ou cole um número/texto existente (inclusive constantes C++ de `item_length.h`) para decodificar automaticamente.
- **Atalhos rápidos e Guia Rápido recolhível:** presets de AntiFlag (*Só Guerreiro*, *Só Ninja*, *Só Shura*, *Só Shaman*, *Só Lycan*, *Item Bloqueado*, etc.), guia interativo com botão de exemplo prático e geração de link compartilhável (`?antiflag=...&flag=...&wearflag=...#flags`).
- **Privacidade de sessão:** o estado da calculadora é mantido apenas em `sessionStorage` e qualquer chave relacionada no `localStorage` é limpa ao fechar o navegador.

### ⚒️ 4. Criar Item — Forja SQL (`player.item`)
- **Busca por ID ou Nome + detecção de refino:** informe um `vnum` (como `189`, `11299` ou `13009`) ou use o autocomplete por nome; o sistema identifica automaticamente ícone, nível de refino (`+0` a `+9`) e tipo de equipamento.
- **Validação inteligente de elegibilidade de bônus:**
  - Itens que **não aceitam bônus** no Metin2 (consumíveis/poções, materiais, baús, pedras espirituais, livros, itens de missão, flechas, pets, montarias, faixas, cintos, etc.) têm os campos de bônus e o **Modo Livre** bloqueados automaticamente, gerando `attrtype0..6 = 0` sem risco de erro.
  - **1º ao 5º bônus (`attrtype0..4`):** filtrados automaticamente pelas regras de `item_attr` para cada slot (`weapon`, `body`, `head`, `shield`, `wrist`, `foots`, `neck`, `ear`, `pendant`, `costume`, `hair`), com pílulas de valores `lv1`..`lv5`, proteção contra duplicatas e **Modo Livre** (disponível apenas para equipamentos) para ignorar restrições de slot.
  - **6º e 7º bônus raros (`attrtype5..6`):** 20 bônus baseados em `item_attr_rare`.
  - **Sockets (`socket0..5`):** seção recolhível opcional com presets de slots vazios e Pedras Espirituais `+4`.
- **Preview In-Game + Gerador `INSERT` / `UPDATE`:** visualize o item em um tooltip estilo Metin2 em tempo real e gere o SQL pronto para copiar e executar na tabela `player.item` (com suporte ao `ENUM` de `window`, aviso de `account_id` em `SAFEBOX`/`MALL` e proteção de `WHERE id` no `UPDATE`).

### 🎁 5. Gerador de Drops & Baús (`mob_drop_item.txt` / `special_item_group.txt`)
- **Modo duplo:** monte blocos prontos e tabulados (`\t`) para drops de mobs/bosses/metins (`drop`, `limit` com `level_limit`, `kill` com `kill_drop`) ou para baús (`pct`, peso padrão, `attr`, `quest`).
- **Integração com o catálogo:** adicione itens por nome ou VNUM com ícones; em baús, suporta também recompensas especiais `gold` (Yang), `exp` (EXP) e `mob`.
- **Presets e controle de chances:** presets prontos (Metin, Boss, Baú), reordenação de linhas, barra visual de soma de porcentagens com botão **Normalizar 100%**, **Copiar Bloco** e **Baixar `.txt`**.

### 📜 6. Gerador de Quests Lua com Preview de Diálogo (`.quest`)
- **5 templates prontos para servidor:** **NPC Teleporte** (`pc.warp` com nível mínimo e custo em Yang), **Baú / Kit por Nível** (`when VNUM.use`), **Troca / Craft NPC** (`pc.count_item` + `pc.give_item2`), **Anúncio Global de Boss** (`notice_all`) e **Diálogo Livre** (`say_title`, `say`, `say_reward`, `say_item_vnum`, `select`).
- **Preview visual in-game:** janela no estilo clássico de diálogo do Metin2 com ícone real do item (`say_item_vnum`) e botões clicáveis de `select`.
- **Exportação direta:** **Copiar Quest** e **Baixar `.quest`** pronto para compilar em `locale/quest/`.

### 🔨 7. Gerador de Refinamento (`player.refine_proto`)
- **Modo Sequência `+0 → +9`:** gere os 9 níveis de refinamento de uma vez com tabela editável (`vnum0/count0`, `vnum1/count1`, `cost`, `prob`), curvas prontas (**Hard**, **PvM**, **PvP**, **100%**) e opção para gerar automaticamente os `UPDATE player.item_proto` vinculando `refined_vnum` e `refine_set` a partir do VNUM base `+0`.
- **Modo Refino Único:** suporte completo aos 5 slots de materiais (`vnum0..4` / `count0..4`), `src_vnum` e `result_vnum` com autocomplete do catálogo.
- **Modos SQL:** `REPLACE INTO`, `INSERT INTO` e `UPDATE`, com **Copiar SQL** e **Baixar `.sql`**.

### 🏪 8. Montador Visual de Lojas NPC (`player.shop` / `player.shop_item`)
- **Grade visual real 5×8 (40 slots):** exibe os itens exatamente como na loja do jogo, calculando automaticamente o tamanho vertical (`1`, `2` ou `3` slots) para evitar sobreposição.
- **Drag & Drop + clique para mover:** arraste itens pela grade com indicação visual de colisão (verde/vermelho) ou clique para selecionar e editar `count` (1–200), tamanho vertical (`size`), duplicar ou remover.
- **Presets e SQL pronto:** modelos de *Vendedora Geral*, *Mercador de Armas* e *Mercador de Armaduras*, gerando `DELETE` opcional, `REPLACE INTO player.shop` opcional e os `INSERT INTO player.shop_item` na ordem da grade, com **Copiar SQL** e **Baixar `.sql`**.

### 🎨 Interface, Tema e Usabilidade
- **Tema Metin2 Codex:** paleta dark fantasy em obsidiana, bronze e ouro envelhecido com tipografia `Cinzel` + `Inter`.
- **Aviso de compatibilidade por servidor:** banner dispensável na sessão + rodapé informando que a disponibilidade de itens, IDs e comandos varia conforme cada servidor.
- **Totalmente responsivo:** adaptado para Desktop, Tablet e Mobile.

---

## 🛠️ Tecnologias Utilizadas

- **HTML5:** estrutura semântica e acessível (`role="tablist"`, `aria-live`, etc.).
- **CSS3:** Grid Layout, variáveis CSS, `backdrop-filter`, `content-visibility: auto` e responsividade completa.
- **Vanilla JavaScript (ES6+):** renderização via `DocumentFragment`, delegação de eventos, busca indexada em memória e manipulação bitwise.

---

## 🚀 Como Executar

O projeto é 100% estático e não exige servidor nem instalação de dependências para usar:

1. Clone o repositório ou baixe os arquivos.
2. Abra o arquivo `index.html` diretamente no navegador (duplo clique).
3. Navegue entre as abas **⚔️ Itens**, **👑 Comandos GM**, **🧮 Calc. Flags**, **⚒️ Criar Item**, **🎁 Drops & Baús**, **📜 Quests Lua**, **🔨 Refinamento** e **🏪 Lojas NPC**.

---

## 📁 Estrutura de Pastas

```text
site-itens-metin2/
├── index.html                  # Entrada principal do site
├── favicon.ico                 # Ícone do navegador
├── README.md                   # Documentação
├── assets/
│   ├── css/
│   │   └── style.css           # Estilos Dark Fantasy Metin2
│   └── img/                    # Ícones dos itens (.png, etc.)
├── data/
│   ├── imageList.js            # Lista de imagens + cabelos extras
│   ├── itemNames.js            # Mapa VNUM → nome do item
│   └── itemTypes.js            # Mapa VNUM → type e subtype
├── js/
│   ├── main.js                 # Núcleo (Catálogo, GM, Flags, Forja SQL, API)
│   └── tools/
│       ├── drops-generator.js  # Gerador de Drops & Baús
│       ├── quest-generator.js  # Gerador de Quests Lua + Preview
│       ├── refine-generator.js # Gerador de Refinamento (refine_proto)
│       └── shop-generator.js   # Montador Visual de Lojas NPC (5×8)
└── scripts/
    └── build-names.js          # Utilitário de extração do item_proto
```

---

## 📂 Adicionando Novas Imagens

Os arquivos de imagem ficam na pasta `assets/img/` e são referenciados em `data/imageList.js`. Caso adicione novas imagens na pasta `assets/img/`, atualize `data/imageList.js` (por exemplo, gerando a lista via PowerShell):

```powershell
$files = (Get-ChildItem -Path assets/img -File | Select-Object -ExpandProperty Name) | ConvertTo-Json -Compress; "const images = $files;" | Out-File -Encoding utf8 data/imageList.js
```

---

## 🤝 Contribuição

Sinta-se à vontade para fazer um *fork* do projeto, abrir *issues* ou enviar *pull requests* com melhorias!

---
Feito com dedicação para a comunidade de Metin2!
