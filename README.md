# Metin2 Codex ⚔️

Um guia e caixa de ferramentas web interativa, performática e responsiva para **Metin2**, com estética *dark fantasy* inspirada na interface clássica do jogo. Reúne catálogo de itens, grimório de comandos de GM, calculadora de flags de `item_proto` e gerador de SQL (`INSERT`/`UPDATE`) para `player.item`.

Este projeto roda **100% no navegador (client-side)** em HTML5, CSS3 e Vanilla JavaScript, sem frameworks pesados nem necessidade de backend.

---

## ✨ Funcionalidades

### ⚔️ 1. Catálogo de Itens
- **3.326 itens catalogados:** inclui armas, armaduras, usáveis, materiais, missões, pets, itens especiais e uma aba dedicada **💇 Cabelos** (835 cabelos/penteados de cash e eventos, com reaproveitamento inteligente de ícones e placeholder temático).
- **Cópia do ID em 1 clique:** clique em qualquer card (ou use `Enter`/`Espaço` pelo teclado) para copiar o ID (`vnum`) para a área de transferência, com destaque visual no slot, notificação *toast* e fallback compatível com abertura local (`file://`).
- **Busca performática em tempo real:** filtre por **nome** (ignorando acentos e maiúsculas) ou **ID** em combinação com qualquer categoria, usando índice pré-computado em memória, *debounce*, `requestAnimationFrame` e `content-visibility: auto`, com estado vazio amigável quando nenhum item é encontrado.
- **Nomes completos e Tooltips clássicos:** nomes exibidos por inteiro (sem reticências) nos cards e tooltips estilizados no padrão dourado do Metin2, com lazy loading de imagens.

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
- **Bônus compatíveis por tipo de item:**
  - **1º ao 5º bônus (`attrtype0..4`):** filtrados automaticamente pelas regras de `item_attr` para cada slot (`weapon`, `body`, `head`, `shield`, `wrist`, `foots`, `neck`, `ear`, `pendant`, `costume`, `hair`), com pílulas de valores `lv1`..`lv5`, proteção contra duplicatas e **Modo Livre** opcional para liberar todos os bônus.
  - **6º e 7º bônus raros (`attrtype5..6`):** 20 bônus baseados em `item_attr_rare`.
  - **Sockets (`socket0..5`):** seção recolhível opcional com presets de slots vazios e Pedras Espirituais `+4`.
- **Preview In-Game + Gerador `INSERT` / `UPDATE`:** visualize o item em um tooltip estilo Metin2 em tempo real e gere o SQL pronto para copiar e executar na tabela `player.item` (com suporte ao `ENUM` de `window`, aviso de `account_id` em `SAFEBOX`/`MALL` e proteção de `WHERE id` no `UPDATE`).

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
