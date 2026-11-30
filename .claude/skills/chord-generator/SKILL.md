---
name: chord-generator
description: Gera, registra e confere acordes de violão do Guitar Workouts por extenso no formato chords-db (casa e dedo por corda, baseFret, barres, midi), seguindo as convenções de digitação, pestana e diagrama do app. Use sempre que for criar ou alterar um acorde, uma aula ou um exercício com acordes, revisar digitações, ou quando alguém pedir "gere o acorde X", "adicione a aula Y" ou "corrija os dedos do acorde Z".
---

# Gerador de acordes do Guitar Workouts

Todo acorde do app é registrado **por extenso, no formato do chords-db**. Nunca
derive um acorde de tabelas de forma genéricas dentro do componente: gere a
posição com o script, cole o objeto em `src/lessons.ts` e rode a verificação.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/chords.ts` | Tipos (`ChordPosition`, `ChordStep`) e funções que o app usa para desenhar e tocar |
| `src/lessons.ts` | As aulas. Cada passo tem `chord`, `shape`, `instruction` e `position` (por extenso) |
| `scripts/chords/lib.mjs` | Convenções, formas CAGED, conversão do chords-db, validação e comparação |
| `scripts/chords/generate.mjs` | Gerador: `npm run chord -- <acorde> [opções]` |
| `scripts/chords/check.mjs` | Verificação de todas as aulas: `npm run check:chords` (também roda no deploy) |
| `reference/chords-db/guitar.json` | Cópia do chords-db 0.5.1 (MIT): 2.069 acordes, só para consulta |

## Formato (chords-db)

```ts
position: {
  frets:   [-1, 3, 2, 0, 1, 0], // 6ª → 1ª corda (Mi grave → Mi agudo). -1 muda, 0 solta, n = n-ésima casa a partir de baseFret (1 = baseFret)
  fingers: [ 0, 3, 2, 0, 1, 0], // dedo por corda: 1 indicador … 4 mínimo; 0 em corda solta ou muda
  baseFret: 1,                  // casa da 1ª coluna do diagrama. 1 = primeira posição (desenha a pestana do braço)
  barres: [],                   // casas relativas em que o dedo 1 prende 2+ cordas
  midi: [48, 52, 55, 60, 64],   // nota MIDI de cada corda que soa, do grave ao agudo (afinação 40 45 50 55 59 64)
}
```

Casa absoluta = `baseFret + fret - 1` (para `fret > 0`). Não use `capo` (o chords-db
usa para pestana de braço inteiro; o Guitar Workouts desenha a pestana pelas cordas reais).

## Convenções do Guitar Workouts (todas obrigatórias)

1. **O baixo é a tônica.** A nota mais grave tem que ser a fundamental; toda corda
   abaixo dela fica muda (`-1`). Por isso *não* adotamos as cordas extras que o
   chords-db às vezes acrescenta (ex.: o C na forma de A na 3ª casa com a 6ª corda
   na pestana): mantemos a nossa versão.
2. **Formas CAGED para acordes maiores.** Em `lib.mjs` (`CAGED`), na posição aberta:
   C `x32010`, A `x02220`, G `320003`, E `022100`, D `xx0232`. Para mover a forma,
   a casa base é onde a tônica cai (`cagedBaseFret`); o gerador calcula sozinho.
3. **Digitação aberta × móvel.** Na primeira posição as cordas soltas não levam
   dedo. Fora dela, as cordas que eram soltas passam a ser presas na casa base pelo
   **dedo 1**, e as outras notas usam os dedos 2–4:

   | Forma | Aberta (dedos) | Móvel (dedos) | Pestana do dedo 1 na casa base |
   |---|---|---|---|
   | C | Si 1, Ré 2, Lá 3 | Si 2, Ré 3, Lá 4 | cordas 1–3 |
   | A | Ré 1, Sol 2, Si 3 | Ré 2, Sol 3, Si 4 | cordas 1–5 |
   | G | Lá 1, Mi grave 2, Mi agudo 3 | Lá 2, Mi grave 3, Mi agudo 4 | cordas 2–4 |
   | E | Sol 1, Lá 2, Ré 3 | Sol 2, Lá 3, Ré 4 | cordas 1–6 |
   | D | Sol 1, Mi agudo 2, Si 3 | Sol 2, Mi agudo 3, Si 4 | só a corda 4 → ponto com dedo 1, **não** é pestana |

4. **A forma vem da tônica e da terça.** A corda da tônica (o baixo) e a corda
   mais grave que tem a terça definem a forma CAGED; o campo `shape` tem que bater
   (a verificação acusa erro se não bater):

   | Tônica na corda | Terça na corda | Forma |
   |---|---|---|
   | Lá (5ª) | Ré (4ª) | C |
   | Lá (5ª) | Si (2ª) | A |
   | Mi grave (6ª) | Lá (5ª) | G |
   | Mi grave (6ª) | Sol (3ª) | E |
   | Ré (4ª) | Mi agudo (1ª) | D |

   Vale para maiores e menores (terça menor). `shapeOf` em `lib.mjs` aplica a regra.
   **Exceção (decisão do usuário):** no meio diminuto, a Forma G é `3x332x`
   (Cm7(♭5) = `8x887x`): tônica no Mi grave, Lá abafada e terça na Sol. Por isso,
   em m7(♭5) com tônica no Mi grave e a corda Lá abafada, a forma é G; a Forma E
   do meio diminuto toca a corda Lá (`0100xx`, Cm7(♭5) = `8988xx`).
5. **Pestana** = dedo 1 na mesma casa em 2 ou mais cordas, listada em `barres`.
   Só o dedo 1 faz pestana. Um dedo numa corda só é um ponto comum.
6. **Dedos em ordem:** casa mais alta nunca leva dedo menor que casa mais baixa;
   cada dedo (exceto a pestana do 1) prende uma única corda. Abertura máxima de 4 casas.
7. **Cabe no diagrama:** `frets` entre -1 e 5 (o diagrama mostra 5 casas).
8. **Notas do acorde:** só notas do acorde (`SUFFIX_INTERVALS`), com tônica e terça.

## Acordes menores (formas CAGED menores)

`CAGED_MINOR` em `lib.mjs`, mesmas tônicas e mesma ordem no braço das maiores, então
a posição N de um menor usa a mesma forma que a posição N do maior:

| Forma | Aberta (frets · dedos) | Móvel (relativo à casa base · dedos) |
|---|---|---|
| Cm | `x31013` · 0,3,2,0,1,4 | `x4212x` · 0,4,2,1,3,0 (1ª corda abafada) |
| Am | `x02210` · 0,0,2,3,1,0 | pestana 5ª–1ª · 0,1,3,4,2,1 |
| Gm | `310033` · 2,1,0,0,3,4 | `4211xx` · 4,2,1,1,0,0 (só as 4 graves) |
| Em | `022000` · 0,2,3,0,0,0 | pestana completa · 1,3,4,1,1,1 |
| Dm | `xx0231` · 0,0,0,2,3,1 | `xx1342` · 0,0,1,3,4,2 (ponto, não pestana) |

`movedFrets` troca o molde quando a forma sai da primeira posição (Cm e Gm perdem
as notas que ficariam fora do alcance). Passos menores levam `chord: "Am"` e
`suffix: "minor"`. Gere com `npm run chord -- A --suffix minor --position 2`.

## Sétima dominante e meio diminuto (formas CAGED)

`CAGED_DOM7` e `CAGED_M7B5` em `lib.mjs` (sufixos do chords-db `7` e `m7b5`),
com as mesmas tônicas e terças de cada forma:

| Forma | Dominante (aberta · móvel) | Meio diminuto (aberta · móvel) |
|---|---|---|
| C | `x32310` · `x3231x` (sem a 1ª) | `x31312` · igual, sem cordas soltas |
| A | `x02020` · pestana 5ª–1ª, dedos 1,3,1,4,1 | `x0101x` · pestana 5ª–3ª, dedos 1,2,1,3 |
| G | `320001` · dedos 4,3,1,1,1,2 | `3x332x` · igual (Cm7(♭5) = `8x887x`), dedos 2,3,4,1 |
| E | `020100` · pestana completa, dedos 1,3,1,2,1,1 | `0100xx` · igual (Cm7(♭5) = `8988xx`), pestana 6ª–3ª, dedos 1,2,1,1 |
| D | `xx0212` · dedos 1,3,2,4 | `xx0111` (pestana) · dedos 1,2,3,4 |

Quando nenhuma nota cai na primeira casa da forma móvel (C7, Cm7(♭5)), o
gerador começa o diagrama na nota mais grave presa (`baseFret` sobe).
Cifras (`chordSymbol`): "C7", "Cm7(♭5)" (no círculo da trilha, "Cø").
Passos levam `suffix: "7"` ou `suffix: "m7b5"`.

## Notação: armadura de clave (obrigatória)

Sustenidos e bemóis seguem a notação padrão: a armadura de clave da tonalidade
(igual em qualquer clave, inclusive na de sol). Decisão do usuário, 2026-11-11.

- **Tons maiores:** C (sem acidentes); com sustenidos G, D, A, E, B (1–5♯); com
  bemóis F, B♭, E♭, A♭, D♭, G♭ (1–6♭). Ciclo das quartas: C F B♭ E♭ A♭ D♭ G♭ B E A D G.
- **Tons menores:** use a forma com menos acidentes: Am; Em, Bm, F♯m, C♯m, G♯m
  (1–5♯); Dm, Gm, Cm, Fm, B♭m, E♭m (1–6♭). Nunca A♭m, D♭m, G♭m (7–9♭): terças
  C♭, F♭, B𝄫. Ciclo (`MINOR_CYCLE`): C F B♭ E♭ G♯ C♯ F♯ B E A D G.
- **Notas do acorde** (baixo de inversões etc.) são escritas pela letra do grau
  (`spell`): terça = 2 letras acima da tônica, quinta = 4, sétima = 6; o acidente
  sai da distância em semitons. Ex.: B7+/D♯, D7+/F♯, G♭7+/B♭, G♯m7/B, E♭m7/G♭.
- **Raiz de cada trilha** (lib.mjs): maiores e 7+ em `CYCLE_OF_FOURTHS`; menores
  e m7 em `MINOR_CYCLE`; sétima dominante em `DOMINANT_CYCLE` (F♯7, V de B, não
  G♭7, que tem F♭); meio diminutos em `HALF_DIMINISHED_CYCLE` (C F A♯ D♯ G♯ C♯ F♯
  B E A D G: VII de um tom maior; B♭ø, E♭ø, … teriam F♭, B𝄫). Nenhuma nota com
  dobrado acidente.
- Use os símbolos ♯ e ♭ (nunca `#` ou `b`) nos nomes exibidos.

## Inversões de tétrades (seção 2)

Aqui **não** se usa a lógica de formas CAGED. Cada tétrade tem 4 variações:
ordem direta (baixo na tônica), 1ª inversão (baixo na terça), 2ª (baixo na
quinta) e 3ª (baixo na sétima); cada variação pode ter o baixo na 4ª, 5ª ou 6ª
corda. Voicings escritos um a um em `INVERSIONS` (`build-key-lessons.mjs`):
trastes absolutos da 6ª para a 1ª corda (`"xx2413"`), dedos, `suffix` (`maj7` →
cifra `7+`), `bass` (`root` | `third` | `fifth` | `seventh`) e `bassString`
(4 | 5 | 6). O passo gerado leva `chord: "C7+/E"`, `suffix`, `bass`,
`bassString` e **não** tem `shape`. `validate(..., shape, bass, bassString)`
exige que a nota mais grave seja o grau declarado e que esteja na corda
declarada. O app mostra "C7+/E (baixo na 5ª corda)" no título do exercício.
Trilhas agrupadas por inversão (`INVERSION_GROUPS` × `QUALITIES`): cada trilha tem
`group` ("1ª inversão: baixo na terça", categoria colapsável na home) e `title` com o
tipo ("Acordes maiores", "Acordes menores", …).
Ordem dos exercícios de cada aula (`lowToHigh`): ao longo do braço, do acorde mais
perto da pestana (casa presa mais baixa) ao mais perto do corpo; cada alternativa logo
após a sua digitação normal. O exercício final toca os passos nessa mesma ordem.
Cada tonalidade (ciclo de quartas) é o modelo em C transposto (`FIRST_INVERSION_C`,
`transpose`: menor deslocamento que mantém todas as notas presas na casa ≥ 1,
mesma digitação; o baixo é escrito pela letra do grau, `spell`, seguindo a
armadura de clave da tonalidade: B7+/D♯, D7+/F♯, G♭7+/B♭). Modelo C7+ - baixo na terça: xx2413 (dedos 0,0,2,4,1,3, 4ª corda), x7958x
(dedos 0,2,4,1,3,0, 5ª corda), 12-14-10-12-x-x (dedos 2,4,1,3,0,0, 6ª corda;
casas acima de 9 → escreva os trastes como array). Alternativas logo após a
principal: x7x587 (dedos 0,2,0,1,4,3) e 12-x-10-12-12-x (dedos 2,0,1,3,4,0).

1ª inversão menor (`FIRST_INVERSION_CM`, Cm7/E♭): xx1313 (0,0,1,3,1,4), x6858x
(0,2,3,1,4,0), alt x6x586 (0,2,0,1,4,3), 11-13-10-12-x-x (2,4,1,3,0,0), alt
11-x-10-12-11-x (2,0,1,4,3,0). Tons menores em `MINOR_CYCLE` (ver "Notação").

1ª inversão dominante (`FIRST_INVERSION_C7`, C7/E): xx2313 (0,0,2,3,1,4), x7858x
(0,2,3,1,4,0), alt x7x586 (0,3,0,1,4,2), 12-13-10-12-x-x (2,4,1,3,0,0), alt
12-x-10-12-11-x (3,0,1,4,2,0). Tons em `DOMINANT_CYCLE`.

1ª inversão meio diminuta (`FIRST_INVERSION_CM7B5`, Cm7(♭5)/E♭): xx1312 (0,0,1,3,1,2),
x6857x (0,2,4,1,3,0), alt x6x576 (0,2,0,1,4,3), 11-13-10-11-x-x (2,4,1,3,0,0), alt
11-x-10-11-11-x (2,0,1,3,4,0). Tons em `HALF_DIMINISHED_CYCLE`.

2ª inversão (baixo na quinta, `SECOND_INVERSION_C`): xx5557 (dedos 0,0,1,1,1,4,
do chords-db), x-10-10-9-12-x (dedos 0,2,3,1,4,0) e 3324xx (dedos 2,3,1,4,0,0),
as duas últimas do usuário. Sem alternativas.
2ª inversão dos outros tipos, derivada do modelo 7+ (abaixando terça, quinta ou
sétima), sem alternativas: Cm7/G `SECOND_INVERSION_CM` xx5546 (0,0,2,3,1,4),
x-10-10-8-11-x (0,2,3,1,4,0), 3313xx (2,3,1,4,0,0); C7/G `SECOND_INVERSION_C7`
xx5556 (0,0,1,1,1,2), x-10-10-9-11-x (0,2,3,1,4,0), 3323xx (2,3,1,4,0,0);
Cm7(♭5)/G♭ `SECOND_INVERSION_CM7B5` xx4546 (0,0,1,2,1,3), x-9-10-8-11-x
(0,2,3,1,4,0), 2313xx (2,3,1,4,0,0).

3ª inversão (baixo na sétima), proposta pelo Claude, a revisar: C7+/B
`THIRD_INVERSION_C` xx9988, x2201x em C (aberto, sai do `transpose`; móvel nos outros
tons: x-14-14-12-13-x, dedos 3,4,1,2), 7755xx, confirmados pelo usuário. Sem
alternativas na 3ª inversão (decisão do usuário); Cm7/B♭, C7/B♭ e Cm7(♭5)/B♭ (`THIRD_INVERSION_CM`, `_C7`,
`_CM7B5`) abaixam as notas que mudam. `transpose` move a digitação normal e as
suas alternativas com o mesmo deslocamento (ficam na mesma região do braço) e usa
o menor deslocamento possível: se as notas da casa mais baixa caem na casa 0, viram
cordas soltas (C7/B♭ = x1201x, não na casa 13; Em7/D = xx0000), com os dedos
dessas notas removidos e os outros renumerados a partir de 1 (decisão do usuário).

## Inversões de tríades (módulo "Inversões de Tríades")

Mesma lógica das inversões de tétrades (`inversionLesson`, `transpose`, `lowToHigh`),
com chaves `triads/<baixo>/<sufixo>/<tom>` (`#modulo/triads` no app). Três
qualidades (`TRIAD_QUALITIES`): maior (`major`, ciclo das quartas), menor (`minor`,
`MINOR_CYCLE`) e diminuta (`dim`, cifra "Cdim", `HALF_DIMINISHED_CYCLE`: VII grau de
um tom maior). Três grupos (`TRIAD_GROUPS`): ordem direta, 1ª inversão (terça) e 2ª
inversão (quinta). Cada aula tem a tríade fechada em três cordas vizinhas com o
baixo na 6ª, 5ª, 4ª e 3ª corda (a 3ª corda, cordas 3-2-1, pedida pelo usuário em 2026-11-16), sem alternativas. Modelos em C propostos pelo Claude em
2026-11-16, **a revisar com o usuário**:

| | Baixo na 6ª | Baixo na 5ª | Baixo na 4ª | Baixo na 3ª (2026-11-16) |
|---|---|---|---|---|
| C | 875xxx (4,3,1) | x-15-14-12-x-x → em C x320xx | xx-10-9-8-x (3,2,1) | xxx-553 (3,4,1) |
| C/E | 12-10-10-x-x-x (3,1,1) | x755xx (3,1,1) | xx-14-12-13-x → em C xx201x | xxx-988 (2,1,1) |
| C/G | 332xxx (2,3,1) | x-10-10-9-x-x (2,3,1) | xx555x (pestana) | xxx-12-13-12 (1,2,1) → em C xxx010 |
| Cm | 865xxx (4,2,1) | x-15-13-12-x-x → em C x310xx | xx-10-8-8-x (3,1,1) | xxx-543 (3,2,1) |
| Cm/E♭ | 11-10-10-x-x-x (2,1,1) | x655xx (2,1,1) | xx-13-12-13-x → em C xx101x | xxx-888 (pestana) |
| Cm/G | 331xxx (3,4,1) | x-10-10-8-x-x (3,4,1) | xx554x (2,3,1) | xxx-12-13-11 (2,3,1) |
| Cdim | 864xxx (4,2,1) ⚠ 5 casas | x-15-13-11-x-x (4,2,1) ⚠ | xx-10-8-7-x (4,2,1) | xxx-542 (4,3,1) |
| Cdim/E♭ | 11-9-10-x-x-x (3,1,2) | x645xx (3,1,2) | xx-13-11-13-x (2,1,3) | xxx-878 (2,1,3) |
| Cdim/G♭ | 231xxx (2,3,1) | x-9-10-8-x-x (2,3,1) | xx454x (1,2,1) | xxx-11-13-11 (1,3,1) |

A tríade diminuta fechada na ordem direta tem abertura de 5 casas (aviso ⚠ do
check). A ordem do painel é CAGED → Tríades → Tétrades (ids 1, 3, 2: o id não muda
quando a ordem muda).

## Posições e organização das aulas (v2: por tonalidade)

- **Posição N de um acorde = a N-ª forma CAGED subindo o braço** (`shapeForPosition`
  em `lib.mjs`; a ordem cíclica é C → A → G → E → D, começando pela forma mais
  grave que cabe no braço). Gere com `npm run chord -- B♭ --position 3`.
- **Ciclo das quartas** (`CYCLE_OF_FOURTHS`): C, F, B♭, E♭, A♭, D♭, G♭, B, E, A, D, G.
- **Acidentes:** seguem a armadura de clave (ver "Notação: armadura de clave").
- **Uma aula por tonalidade**, na ordem do ciclo das quartas: "C maior - formas
  CAGED", "F maior - formas CAGED"… Cada aula tem o acorde nas 5 formas, da mais
  grave para a mais aguda (`shapesUpTheNeck`), e o exercício final toca as cinco
  em sequência. O título vira o rótulo da trilha ("C maior" / "formas CAGED") e o
  círculo mostra a cifra.
- **Seção e trilhas:** `src/lessons.ts` exporta `sections` (módulos CAGED, Inversões de
  Tríades e Inversões de Tétrades). O módulo CAGED é uma seção ("Acordes
  Básicos no CAGED") com quatro trilhas, cada uma com seu subtítulo: "Acordes
  maiores" (C maior … G maior), "Acordes menores" (C menor …), "Acordes de sétima
  dominante" (C7 …) e "Acordes meio diminutos" (Cm7(♭5) …). `lessons` lista todas
  as aulas em ordem. O troféu fica no fim da última trilha.
- **Gerar o arquivo de aulas:** `node scripts/chords/build-key-lessons.mjs`
  reescreve `src/lessons.ts` inteiro (`SECTION` e `TRAILS` no script). Depois
  rode `npm run check:chords`.
- A v1 (aulas por posição, maiores e menores) está na tag `v1` do GitHub.

## Como o app usa a posição (não mude sem motivo)

- **Diagrama** (`ChordDiagram` em `src/App.tsx`): 6ª corda embaixo, 1ª em cima;
  colunas = `baseFret … baseFret+4`. Com `baseFret` 1 desenha a pestana do braço
  (linha grossa); acima disso escreve o número de `baseFret` embaixo da 1ª coluna.
  Pestanas são uma barra contínua da primeira à última corda que o dedo 1 prende,
  **sem número de dedo**. Notas mostram o número do dedo. Corda solta acende um
  círculo antes da pestana do braço quando soa.
- **Graus à esquerda do diagrama:** cada corda que soa mostra, na margem
  esquerda, o grau da nota em relação à fundamental do acorde — número com o
  acidente ("1", "♭3", "3", "♭5", "5", "♭7", "7"). É calculado por
  `stringDegree` (`src/chords.ts`) a partir da cifra (`rootPitchClass` lê a
  fundamental antes da barra: "B♭m7/F" → B♭) e da casa absoluta; cordas
  abafadas não têm grau. Por isso a **cifra precisa começar pela fundamental
  correta** (letra + ♭/♯): um acorde novo com cifra errada mostra graus errados.
  Ao gerar acordes, confira que só aparecem graus da qualidade (maior 1·3·5;
  menor 1·♭3·5; 7 1·3·5·♭7; 7+ 1·3·5·7; m7 1·♭3·5·♭7; m7(♭5) 1·♭3·♭5·♭7).
- **Som:** cada corda que soa vira uma nota (`midi` → frequência), com timbre de
  violão de nylon (Karplus–Strong). TOCAR toca as cordas uma a uma, da mais grave
  para a mais aguda, e depois o acorde inteiro; as notas são agendadas no relógio
  do áudio (ritmo exato) e o destaque das cordas segue esse relógio.
- **Cifra:** a forma aparece só no título do exercício, "D (Forma C)" (`chordLabel`
  em `src/chords.ts`). O nome grande do acorde e os cartões da sequência final
  mostram só a cifra ("D").
- **Instrução na tela:** o título é "Monte {cifra} e toque corda por corda.", ex.
  "Monte D (Forma C) e toque corda por corda." (em inglês: "Fret D (C shape) and
  play it string by string."); o campo `instruction` fica registrado nos dados.
- **Bilíngue (desde 2026-11-16):** todo texto do app existe em português e inglês.
  Nos dados, `title`, `exerciseTitle`, `subtitle`, `instruction`, `group` e os
  títulos de seção/trilha são `{ pt, en }` (tipo `Localized` em `src/i18n.tsx`),
  gerados por `scripts/chords/build-key-lessons.mjs`. Na interface, use
  `t("texto pt", "English text")` de `useI18n()`. Em inglês, "7+" vira "maj7"
  (`chordName`); o campo `chord` continua com a cifra brasileira.

## Fluxo para gerar um acorde

1. **Gerar**
   - Maior numa posição: `npm run chord -- G --position 2` (forma escolhida pela regra acima).
   - Maior em forma CAGED: `npm run chord -- G --shape E` (casa calculada) ou
     `--fret N` para forçar a casa. Sem `--shape`, lista as 5 formas.
   - Outras qualidades: `npm run chord -- A --suffix minor` lista as posições do
     chords-db já convertidas para as convenções (baixo = tônica, pestana
     recalculada). Sufixos do chords-db: `minor`, `7`, `maj7`, `m7`, `sus4`, `dim`…
     (lista completa em `guitar.json` → `suffixes`).
2. **Escolher** uma posição sem `❌`. Avisos `⚠` exigem julgamento. Se nenhuma
   servir, ajuste à mão seguindo as convenções e valide de novo.
3. **Registrar** em `src/lessons.ts` como `ChordStep`:
   ```ts
   {
     chord: "A",              // nome exibido (acidentes da armadura de clave: "B♭", "F♯m")
     shape: "G",              // forma CAGED de origem (mostrada na trilha)
     instruction: { pt: "…", en: "…" },
     position: { frets: [...], fingers: [...], baseFret: 2, barres: [1], midi: [...] },
   }
   ```
   Para acorde menor, acrescente `suffix: "minor"`; outros sufixos do chords-db
   exigem estender o tipo `ChordStep` em `src/chords.ts`.
4. **Verificar:** `npm run check:chords` precisa terminar com
   "✓ todos os acordes seguem as convenções". Ele também informa quais acordes
   são idênticos ao chords-db, quais o chords-db toca com cordas extras e quais
   são próprios do Guitar Workouts.
5. **Ver no app:** `npm run dev`, abra a aula e confira diagrama e som.
6. **Publicar:** `npm run deploy` (roda a verificação antes do build).

Nunca altere `reference/chords-db/guitar.json`: é a referência original.

## Escalas: 7 posições do modo jônio

Módulo `scales` (seção id 4), gerado em `scripts/chords/build-key-lessons.mjs`
(`scalePosition`, `scaleLesson`). **Uma aula por desenho** (pedido do usuário,
2026-11-16): escalas maiores (`CYCLE_OF_FOURTHS`), sem título de grupo, com as aulas
"Posição 1" … "Posição 7" (sem o nome do modo na trilha). As escalas menores foram removidas do módulo pelo
usuário (2026-11-16); o gerador ainda as suporta (regras abaixo). Cada aula tem as 12
tonalidades (chave `scales/<major|minor>/p<n>/<tônica>`), e cada tonalidade é um
único exercício: um `ScaleStep` (src/chords.ts) em `lesson.scale` (`lesson.steps`
fica vazio). Sem exercício final: tocar o desenho conclui a tonalidade. O hub
inativo mostra o número da posição.

**Aula preparatória** (pedido do usuário, 2026-11-16), antes da posição 1, sem
grupo: `PREP` no gerador, chave `scales/prep/first-string`, uma variação só (E,
corda solta). Na 1ª corda, pares 0-5, 3-7, 5-10, 7-12, 10-15 e volta (`PREP_FRETS`;
o player toca a lista e depois ao contrário). Os pontos mostram o nome da nota;
sem digitação definida (`finger` omitido). O `ScaleStep` usa `label` e
`instruction` no lugar de "Posição n" e do título padrão.

**Revisão geral** (pedido do usuário, 2026-11-30), última trilha do módulo:
`scaleReviewLesson`, chave `scales/review/major/<tônica>`, 12 tonalidades. **Um
exercício só** (um `ScaleStep` com `positions`; o card não tem título): as 7
posições em ordem no braço (casa mais grave da 6ª corda primeiro; em C: 4 5 6 7 1 2
3), alternando `direction` up/down, até a última, e volta pelo mesmo caminho com cada
posição na direção oposta (`runSequence` em App.tsx). `notes` = todas as notas do
braço uma vez só (sem dedos). O diagrama mostra o braço inteiro; enquanto toca, a
posição soando ganha uma faixa `fill-brand-soft` com "Posição n ↑/↓" em cima e as
outras notas ficam esmaecidas (opacidade 0.18).
As escalas menores (natural, harmônica, melódica) têm a mesma revisão como última
trilha de cada grupo (`minorReviewLesson`, chaves `minor/review/<tônica>`,
`minor/harmonic/review/<tônica>`, `minor/melodic/review/<tônica>`), com os anéis do
6º e 7º graus. As escalas dominantes (alterada, tons inteiros, diminuta) também
(`dominantReviewLesson`, chaves `altered/review/<tônica>`,
`altered/wholetone/review/<tônica>`, `altered/diminished/review/<tônica>`), e as
pentatônicas (`pentatonicReviewLesson`, chaves `pentatonic/<major|minor>/review/<tônica>`:
as 5 formas CAGED, a faixa diz "Forma de C" em vez de "Posição n"). Todas usam
`neckRun` (ordena as posições no braço e junta as notas).

- **Posição n** começa no n-ésimo grau da escala maior na 6ª corda (casa 1–12)
  e vai até a 1ª com **três notas por corda, menos uma corda com duas** (17 notas,
  `NOTES_PER_STRING`, definido pelo usuário em 2026-11-16): posição 1 = jônio, 2 = dórico, 3 =
  frígio, 4 = lídio, 5 = mixolídio, 6 = eólio, 7 = lócrio.
- **Menor**: usa os mesmos desenhos da relativa maior (A menor = C maior), com os
  graus contados da tônica menor (1 2 ♭3 4 5 ♭6 ♭7) e as posições numeradas a partir
  dela (usuário, 2026-11-16): 1 = eólio, 2 = lócrio, 3 = jônio, 4 = dórico,
  5 = frígio, 6 = lídio, 7 = mixolídio.
- **Jônio (posição 1)**, pedido do usuário (2026-11-16): a tônica sai da 2ª corda e vai para a 1ª, e a 4 da 1ª corda sai (17 notas).
- **Dórico (posição 2)**, pedido do usuário (2026-11-16): a 6 sai da 3ª corda e vai para a 2ª, a 2 sai da 2ª e vai para a 1ª, e a 5 da 1ª corda sai (17 notas).
- **Frígio (posição 3)**, pedido do usuário (2026-11-16): a 7 sai da 3ª corda e vai para a 2ª, a 3 sai da 2ª e vai para a 1ª, e a 6 da 1ª corda sai (17 notas).
- **Lídio (posição 4)**, pedido do usuário (2026-11-16): o 4º grau sai da 2ª corda e vai para a 1ª, e a 7ª da 1ª corda sai (17 notas; `NOTES_PER_STRING`).
- **Mixolídio (posição 5)**, pedido do usuário (2026-11-16): a 5ª sai da 2ª corda e vai para a 1ª, e a tônica da 1ª corda sai (17 notas).
- **Eólio (posição 6)**, pedido do usuário (2026-11-16), graus da maior: a 3 sai da 3ª corda e vai para a 2ª, a 6 sai da 2ª e vai para a 1ª, e a 2 da 1ª corda sai (17 notas; a 3ª corda fica com duas notas).
- **Lócrio (posição 7)**, pedido do usuário (2026-11-16), graus da maior: a 7 sai da 2ª corda e vai para a 1ª, e a 3 da 1ª corda sai (17 notas).
- **Dedos** por corda: tom-tom e semitom-tom → 1 2 4; tom-semitom → 1 3 4; duas notas a um tom → 2 4, a meio tom → 3 4. Posição que cabe em quatro casas (ex.: eólio) → um dedo por casa.
- O gerador recusa casas fora de ordem ou abertura acima de 5 casas numa corda.
- Digitações das 7 posições definidas pelo usuário (2026-11-16).

## Arpejos de tríades (módulo "Arpejos de Tríades")

Seção id 5, slug `arpeggios`, no grupo "Escalas e Arpejos" do painel (`SCALE_MODULES`
em src/App.tsx). Gerado em `build-key-lessons.mjs` (`ARPEGGIO_SHAPES`,
`arpeggioModel`, `arpeggioLesson`). Grupos "Começando na tônica", "na terça" e "na
quinta", cada um com três aulas ("Tônica na 6ª corda"…, pela corda onde começa a
digitação 1; quinta: 5ª, 4ª e 3ª), cada aula com as 12 tonalidades (ciclo das quartas, chave
`arpeggios/major/<root|third|fifth>/<corda>/<tônica>`). Cada tonalidade tem três exercícios
(`ScaleStep` com `label` "Digitação n", `showFingers` e `instruction`) e o exercício
final toca os três. O hub inativo mostra a corda da primeira nota ("6ª").

As digitações ficam em `ARPEGGIO_SHAPES`, relativas à primeira nota (corda e semitons;
as casas saem das alturas, o que já resolve a terça maior entre a 3ª e a 2ª corda):

- **Tônica** (usuário, 2026-11-16/17, em C na 6ª corda): 1) C dedo 1, E dedo 4 na
  mesma corda, G dedo 2 na seguinte; 2) C dedo 2, E dedo 1 e G dedo 4 na seguinte;
  3) C dedo 4, E dedo 3 na seguinte, G dedo 1 na outra.
- **Terça** (usuário, 2026-11-17, em C na 5ª corda): 1) E 5ª-7 dedo 1, G 5ª-10 dedo 4,
  C 4ª-10 dedo 4; 2) E 5ª-7 dedo 2, G 4ª-5 dedo 1, C 4ª-10 dedo 2 (um pequeno salto,
  confirmado pelo usuário); 3) E 5ª-7 dedo 3, G 4ª-5 dedo 1, C 3ª-5 dedo 1.
- **Quinta** (usuário, 2026-11-17, em C com G na 4ª corda): 1) G 4ª-5 dedo 1, C 4ª-10
  dedo 4, E 3ª-9 dedo 3; 2) G 4ª-5 dedo 1, C 3ª-5 dedo 1, E 3ª-9 dedo 4; 3) G 5ª-10
  dedo 1, C 3ª-5 dedo 1, E 2ª-5 dedo 1. "Os saltos grandes são assim mesmo." A
  digitação 3 começa uma corda abaixo, então as aulas da quinta são na 6ª, 5ª e 4ª
  corda (pela corda da digitação 1; a da 3ª foi removida pelo usuário). Na 6ª corda o usuário primeiro deixou só duas digitações e
  depois acrescentou G 6ª-3 dedo 1, C 5ª-3 dedo 1, E 5ª-7 dedo 4 como digitação 2
  (2026-11-17): a aula ficou com as mesmas três das outras cordas. Depois (usuário, 2026-11-17) a digitação 3 de todas as cordas
  passou a ser a forma 2-3-1 (em C na 5ª corda: G 5ª-10 dedo 2, C 4ª-10 dedo 3, E 3ª-9
  dedo 1), no lugar da que começava uma corda abaixo.

As versões nas outras cordas seguem "a mesma lógica" (pedido do usuário): mesmas
cordas relativas, mesmos dedos. Entre a 3ª e a 2ª corda o intervalo é uma terça maior,
então uma nota que passa para a 2ª corda sobe uma casa (tônica na 4ª, digitação 3:
G 2ª-8; terça na 4ª, digitação 3: C na 2ª corda com o dedo 2 — `crossFinger`, escolha
do Claude, a revisar).

Cada tom move as três digitações juntas pelo menor deslocamento que deixa todas as
notas presas (casa ≥ 1, sem cordas soltas: o exercício é a digitação); a casa mais
alta é a 19. Os pontos mostram o dedo, com o grau ao lado.

### Tríades menores e diminutas

Pedido do usuário (2026-11-17): em cada seção (começando na tônica, terça, quinta), uma
subseção para a tríade menor e outra para a diminuta. Digitações derivadas pelo Claude
("derive, I'll review"): as mesmas da maior (`ARPEGGIO_QUALITIES`, `arpeggioModel`),
mesmas cordas e dedos, com a terça (e, na diminuta, a quinta) meio tom abaixo. Dois níveis
(pedido do usuário, 2026-11-17): seção "Começando na tônica / terça / quinta" (`section`
da trilha) e, dentro dela, subseções "Tríade maior / menor / diminuta" (`group`); chaves
`arpeggios/<major|minor|dim>/<root|third|fifth>/<corda>/<tônica>`; ciclos: menor
`MINOR_CYCLE`, diminuta `HALF_DIMINISHED_CYCLE`. Aberturas de 6 casas a revisar:
diminuta começando na terça, digitação 2, e começando na quinta, digitação 1.

### Exercícios: tríades diatônicas

Seção "Exercícios" no fim do módulo de arpejos (pedido do usuário, 2026-11-17). Primeira
aula: "Tríades diatônicas na 6ª corda" (`diatonicLesson`, chave
`arpeggios/diatonic/6/<tom>`, só a 6ª corda por enquanto): as sete tríades do tom
maior, uma depois da outra subindo o braço, sempre na mesma digitação da ordem
fundamental. Exercício 1 = a digitação que começa no dedo 1 (`DIATONIC_FINGERINGS`;
2026-11-17: o usuário pediu as outras duas digitações do módulo — agora `[0, 1, 2]`). Cada digitação começa no grau cujo desenho fica **mais perto da pestana** (casa
mais baixa ≥ 1, tudo até a casa 19) — pedido do usuário em 2026-11-17; cada
exercício da aula tem o seu início (em C, 5ª corda: Bdim, C, Dm). Os pontos mostram o dedo, com o grau do tom ao lado.
Esses exercícios não usam o diagrama de bolinhas (que fica para shapes de escalas e
arpejos): o passo leva `notation: true`, `groups` (nome de cada tríade e quantas notas)
e cada nota um `pitch` soando, grafado no tom ("C♭3"). O app desenha `NotationCard`
(src/Notation.tsx): tablatura (casas na ordem tocada, dedos abaixo) ou partitura (clave
de sol com 8, armadura do tom, dedos acima, corda entre parênteses abaixo), escolhida
pelo aluno e lembrada no navegador.

2026-11-17: aulas também com a tônica na 5ª e na 4ª corda (`DIATONIC_STRINGS =
[6, 5, 4]`, chaves `arpeggios/diatonic/<corda>/<tom>`), cada uma com as três
digitações da ordem fundamental daquela corda.

### Exercícios: tríades diatônicas na vertical

Pedido do usuário (2026-11-17): "tocar as tríades diatonicamente e verticalmente em
cada uma das posições do modo jônio". Grupo "Na vertical" (a seção Exercícios agora
tem "Na horizontal" e "Na vertical"), uma aula por posição (`verticalLesson`, chave
`arpeggios/diatonic-vertical/p<n>/<tom>`), um exercício por aula. Em cada posição do
módulo de Escalas (`scalePosition`), as sete tríades do tom sem sair da posição:
cada uma começa na nota mais grave da sua tônica na posição e sobe até a terça e a
quinta seguintes; a sequência começa no grau da própria posição (posição 2: Dm, Em…
C). Dedos = os da posição da escala (derivados pelo Claude, **a conferir** com o
usuário).

### Exercícios: inversões

Pedido do usuário (2026-11-17, reorganizado no mesmo dia): grupo "Inversões" (o
primeiro da seção Exercícios), **uma aula por corda** (6ª, 5ª, 4ª) para as tríades
maiores (chave `arpeggios/inversions/<corda>/<tônica>`, ciclo de quartas) e, depois
(pedido do mesmo dia), para as menores e diminutas (`arpeggios/inversions/<minor|dim>/<corda>/<tônica>`,
`MINOR_CYCLE` / `HALF_DIMINISHED_CYCLE`; armadura do relativo maior / do tom de que a
diminuta é o vii°). Uma subseção por qualidade ("Inversões maiores", "Inversões menores", "Inversões
diminutas", nessa ordem, no começo de Exercícios); hub: a corda (6ª, 5ª, 4ª); título da aula "Inversões maiores na 6ª corda" /
"Major Inversions on the 6th string". O
exercício n toca todas as inversões (ordem fundamental, 1ª e 2ª inversão) na
**digitação n** da seção correspondente do módulo; cada uma o mais perto da pestana
(casa ≥ 1) e as três subindo o braço, um compasso cada (cifra com baixo: "C/G",
"C", "C/E"); depois o exercício final. Armadura do tom maior (`signature`).

## Arpejos de tétrades (módulo "Arpejos de Tétrades", id 6)

Pedido em 2026-11-17 ("seguindo o padrão dos arpejos de tríades"). Gerador:
`SEVENTHS` em `build-key-lessons.mjs`, chaves `arpeggios7/...`.

- **Seções** por nota inicial: Ordem fundamental, Primeira, Segunda e **Terceira
  inversão** (começa na sétima); **uma aula por qualidade** (Acordes 7+, m7, 7,
  m7(♭5)) com as 12 tonalidades (`CYCLE_OF_FOURTHS`, `MINOR_CYCLE`,
  `DOMINANT_CYCLE`, `HALF_DIMINISHED_CYCLE`). Desde 2026-11-30 (pedido do usuário)
  cada aula junta as três cordas: os passos são as digitações na 6ª, depois na 5ª e
  na 4ª corda (label "6ª corda · Digitação 1"). Antes era uma aula por corda.
  Chave `arpeggios7/<maj7|m7|7|m7b5>/<root|third|fifth|seventh>/<tônica>` (a antiga
  tinha `/<corda>/`; o progresso dessas aulas não foi migrado). A seção Exercícios
  continua com uma aula por corda.
- **Digitações derivadas pelo Claude ("derive, eu reviso") — A REVISAR com o
  usuário.** `seventhShapes(quality, tone, corda)` busca, em C, os shapes de uma
  oitava (4 notas) com a mão numa posição (uma casa por dedo, abertura de 5 casas
  no máximo, 1-2/3-4), sem dedo em duas casas, poucas repetições de dedo seguidas:
  o shape que começa no dedo 1, o do dedo 2 e o melhor entre dedo 4 e dedo 3, com
  cordas diferentes. Por isso algumas aulas têm só 2 digitações.
- **Exercícios** (overline "Prática de Arpejos de Tétrades"): Inversões de 7+ / m7
  / 7 / m7(♭5) (uma aula por corda, um exercício por digitação comum às 4
  inversões, compassos ordenados pela casa), Na horizontal (tétrades diatônicas na
  6ª, 5ª, 4ª, I7+ ii7 iii7 IV7+ V7 vi7 viiø, começando perto da pestana) e Na
  vertical (posições 1–7 da escala maior). Notação em **4/8** (um compasso por
  tétrade); armadura: 7+ o próprio tom, m7 o relativo maior, 7 o tom de que é o V,
  m7(♭5) o tom de que é o vii.
- **Digitações ditadas** ficam em `SEVENTH_DICTATED` (fonte da verdade; substituem a
  derivada que começa com o mesmo dedo ou entram como digitação 3). 2026-11-17: C7+
  na 6ª, digitação 3 = 6-8(4) 5-7(3) 4-5(1) 4-9(4) — o dedo 4 desliza da casa 8 para
  a 9 (o gerador não aceitava o mesmo dedo em duas casas).
- **Deslize do dedo 4 como padrão** (pedido em 2026-11-17: "aplique essa digitação
  como padrão onde for necessário"): numa abertura de 5 casas, o dedo 4 pode tocar uma
  nota na 4ª casa da mão e, depois, outra na 5ª. É tentado junto com os shapes normais,
  com custo menor que repetir o mesmo dedo em notas seguidas e maior que um shape sem
  deslize. Hoje aparece em C7+ (6ª e 5ª, digitação 3), C7 começando na sétima (6ª e 5ª,
  digitação 3) e Cm7(♭5) na 4ª (digitação 2).
- **Dedo 2 afastado do 1** (2026-11-17, Cm7 na 6ª ditado pelo usuário: 6-8(2) 5-6(1)
  5-10(4) 4-8(2)): numa abertura de 5 casas, a digitação que começa no dedo 2 pode ter o
  dedo 2 duas casas acima do 1 (a mão começa duas casas abaixo da primeira nota). Isso
  deu digitação de dedo 2 também a Cm7 (5ª, 4ª), C7+ começando na terça (6ª, 5ª) e
  Cm7(♭5) começando na terça (4ª) e na sétima (6ª, 5ª); a antiga digitação 2 passou a 3.
- **Dedo 4 na ponta da abertura** (2026-11-17, Cm7(♭5) na 6ª ditado pelo usuário:
  6-8(4) 5-6(2) 4-4(1) 4-8(4); ele disse "corda 5 casa 7", mas lá é E, fora do acorde —
  usado E♭, casa 6): a digitação que começa no dedo 4 pode ter o dedo 4 quatro casas
  acima do 1. **Nunca rode o Prettier nestes arquivos** (o projeto não usa; reformata
  tudo).
