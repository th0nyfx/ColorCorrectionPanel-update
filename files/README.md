# Color Auto Correction — Extensão para After Effects (CEP)

Painel flutuante para correção de cores (com presets para anime) usando o
efeito nativo **Lumetri Color** do After Effects e, nos looks, os efeitos
nativos **Glow** e **Noise** (lente/película) empilhados na mesma camada,
além da aba **Grad** com exposição em degradê (até 4 grads empilhados, lineares
ou radiais) e de **Meus presets** — presets completos salvos por você no painel.

> **Versão 2.9.2** — botão **Atualizar extensão** no topo do painel:
>
> - Ao abrir o painel, ele verifica sozinho no repositório público
>   `th0nyfx/ColorCorrectionPanel-update` se há versão nova e mostra um
>   aviso com **Atualizar agora** / **Agora não** (o botão do topo também fica
>   destacado com "Atualizar para X.Y.Z"). Clicar no botão **Atualizar
>   extensão** procura e, se houver versão nova, baixa, confere o SHA-256 de
>   cada arquivo (`index.html`, `update.js`, `jsx/main.jsx`,
>   `CSXS/manifest.xml`, `README.md`), grava na pasta da extensão, recarrega o
>   `jsx/main.jsx` no After Effects e recarrega o painel — sem fechar o AE.
> - Se o `manifest.xml` mudar de estrutura (novos parâmetros do CEP, por
>   exemplo), o painel avisa para fechar e reabrir o After Effects. Se a
>   atualização falhar no meio, os arquivos anteriores são restaurados.
> - O atualizador fica em `update.js` e usa o Node embutido no CEP
>   (`--enable-nodejs` e `--mixed-context` no `CSXS/manifest.xml`). Depois de
>   instalar esta versão pela primeira vez, **reinicie o After Effects** para
>   o CEP carregar o Node; a partir daí as próximas versões entram pelo botão.
> - Publicação: o script `publicar.js` (fora da extensão, em
>   `Documentos\ColorCorrectionPanel-update`) lê a versão de `index.html`,
>   `jsx/main.jsx` e `manifest.xml`, gera o `update.json` e envia tudo num único
>   commit para o repositório. O token do GitHub fica em `token.txt` na mesma
>   pasta (não vai para o repositório) e as novidades exibidas no aviso ficam em
>   `notas.txt`.
> - O painel mostra a versão atual no subtítulo (`v2.9.2`).
>
> A v2.9.1 trouxe correções de prévia, intensidade e randomização:
>
> - **Prévia do painel (canvas "depois")**: a captura do frame passou a ser
>   feita **direto na composição original**, de forma assíncrona
>   (`aecGrabPreviewStart(modo)` → leitura do PNG → `aecGrabPreviewEnd()`), em
>   vez de numa cópia da composição (a cópia saía preta em alguns casos, como
>   em `-noui` e comps de vídeo/32 bpc). Durante a captura o painel desliga só
>   os efeitos da extensão (`Auto Anime Correction`, `AAC Glow`, `AAC Grain` e
>   camadas `AAC Grad Exposure*`, sem tocar em efeitos de terceiros) e reduz a
>   resolução no modo `fast` (~1000px); no fim tudo é restaurado e o PNG
>   temporário é apagado. Se o frame vier escuro/transparente, tenta de novo em
>   resolução cheia (`full`) e, se continuar escuro, mostra o frame com o aviso
>   "frame escuro"; PNG com transparência é composto sobre preto. O
>   `aecGrabPreview()` síncrono continua existindo (agora como atalho para
>   Start + espera + End).
> - **Intensidade do preset consistente entre prévia e AE**: novo
>   `aecApplyState(label, spec, flags)` aplica o estado completo do painel
>   (9 sliders + Creative + Vignette + Glow + Grain + grads) já escalado pela
>   intensidade. **Aplicar ajustes manuais**, **Variar** e **Surpreenda-me**
>   passam a usar esse caminho, e `aecApplyManual` também escala pela
>   intensidade. Depois de aplicar algo pelo painel, mexer no slider de
>   intensidade **reaplica o estado atual na camada selecionada** (com debounce
>   de ~180ms, sem empilhar desfazer e só se a seleção continuar a mesma). Com
>   intensidade 0% os grads/glow/grão saem e tudo volta ao neutro.
> - **Surpreenda-me** agora sorteia um look (sem repetir o anterior) e
>   randomiza os 9 sliders com amplitude maior, os extras (Creative,
>   Vignette, Glow, Grain — inclusive acrescentando os que faltam) e os grads
>   (jitter nos grads do look + até 2 grads aleatórios). **Variar** varia os
>   sliders, ajusta os extras ativos e os grads existentes (e às vezes
>   acrescenta um extra ou um grad novo). Ambos enviam o estado completo pela
>   intensidade atual.
>
> A v2.9.0 trouxe 12 novidades no painel e no motor:
>
> - **Intensidade do preset (0–100%)**: o slider no topo mistura preset, look
>   ou Meus presets com o neutro — sliders, Creative, Vignette, Glow, Grain e
>   grads pela metade, por exemplo. No AE: `aecSetIntensity(pct)` /
>   `aecGetIntensity()`.
> - **Comparador antes/depois** maior na aba **Ajustes**, com o botão
>   **Segurar para ver o antes** (solte para ver o depois), já com a
>   intensidade, os efeitos extras e os grads simulados.
> - **6 novos looks de Anime** (categoria **Anime**, agora 22 looks):
>   Shinkai Skies, Sunset Anime, Noite Neon, Pastel Candy, Ghibli-like e
>   Cel Shine.
> - **Grad radial/elíptico** (luz ou sombra circular) e **Inverter direção**
>   (gira 180° o linear ou troca luz por sombra no radial).
> - **Favoritos ★ e recentes**: estrela em cada card (presets, looks e Meus
>   presets) guardada no painel e os 6 últimos aplicados em chips **Recentes**
>   no topo.
> - **Busca por nome** nas abas Presets e Looks (filtra presets, looks e Meus
>   presets junto com a categoria).
> - **Desfazer** (até 12 níveis): no AE volta camadas, extras e grads; no
>   painel volta sliders, card ativo e pilha de grads.
> - **Variar** (variação aleatória dos sliders), **Surpreenda-me** (sorteia um
>   look) e **Ler camada** (traz para o painel os ajustes já aplicados na
>   camada selecionada e os grads da composição).
> - **Meus presets**: renomear, duplicar e **Exportar/Importar** presets e
>   presets de grad em JSON.
> - **Mini tutorial** na primeira abertura (reabra em **Dicas de uso**).
>
> A v2.8.1 trouxe **prévia mais leve e sem interferir em render /
> pre-render**: a captura do frame para as miniaturas passou a usar
> **resolução reduzida** (no máximo ~1000px de largura; 960×540 para comps
> 1080p/4K), com espera mais fina pelo PNG e nova tentativa automática se o AE
> não gerar o arquivo (na v2.9.1 a captura deixou de usar uma cópia da
> composição e passou a ser feita na própria composição, com os efeitos da
> extensão desligados apenas durante a captura e restaurados em seguida). O
> painel **não captura
> nada enquanto o AE está renderizando** (fila de render / pre-render),
> espaça as consultas quando está sem foco, evita empilhar chamadas se o AE
> estiver ocupado, calcula as miniaturas **só da aba visível** (as mais
> pesadas em lotes, sem congelar o painel) e o log de diagnóstico remoto ficou
> **desligado por padrão** (ative com `?aecdebug=1` ou
> `localStorage.setItem("aecDebugLog","1")`).
>
> A v2.8.0 trouxe **Meus presets**: salve os seus próprios presets completos
> (os 9 sliders + os efeitos do look ativo — Creative, Vinheta, Glow e Grão — +
> os grads aplicados no AE) e reutilize-os na aba **Presets**, com mini preview,
> um clique para aplicar e **×** para apagar. Ficam guardados no painel
> (`localStorage`, chave `aecUserPresets_v1`, até 24 presets, nome de até 28
> caracteres; salvar com um nome existente sobrescreve).
>
> A v2.7.0 trouxe o **Grad Exposure** com **pilha de até 4 grads**
> (por exemplo, escurecer o topo e clarear um canto), **temperatura** no grad
> (tingimento quente/frio além da exposição), **atalhos** (ND topo, ND base,
> luz de janela, clarão lateral, contraluz e noite fria) e **presets de grad**
> (6 embutidos + os seus, salvos no painel). Cinco looks (**Blockbuster**,
> **Day for Night**, **Hero Shot**, **Lomo** e **Neon Dream**) agora já vêm com
> grad embutido. A v2.6.0 trouxe a aba **Grad** (uma camada de ajuste
> `AAC Grad Exposure` com Lumetri + máscara meio-plano), a v2.5.0 a aba
> **Looks** com 16 looks cinematográficos (Lumetri básico + Creative + Vignette
> + **Glow** e **Noise** nativos), a v2.4.0 a aba **Presets** (14 estilos) e a
> v2.3.0 as miniaturas capturadas do frame real da composição ativa sem o
> efeito. Abaixo, o histórico da correção do acesso às propriedades do Lumetri:
> a v1.x tentava usar grupos aninhados (`ADBE Lumetri Color-0001` >
> `ADBE White Balance-0001`) que não existem; por isso o efeito era adicionado
> mas nenhum valor era aplicado. O mapa real foi conferido no After Effects
> 2026 (26.3).

## Estrutura

```
ColorCorrectionPanel/
├── CSXS/
│   └── manifest.xml      ← manifesto CEP (declara o painel e habilita o Node do atualizador)
├── jsx/
│   └── main.jsx          ← ExtendScript (lógica de correção)
├── update.js             ← atualizador automático (baixa/instala versões novas do GitHub)
├── index.html            ← interface do painel
└── README.md
```

### Atualização automática (v2.9.2)

O painel consulta `update.json` em
`https://raw.githubusercontent.com/th0nyfx/ColorCorrectionPanel-update/main/update.json`
(ao abrir e ao voltar o foco depois de 30 min; sem travar o painel se estiver
offline) e compara a versão com a instalada. A instalação baixa os arquivos de
`files/...` no mesmo repositório, confere tamanho e SHA-256 de cada um, grava
com backup/rollback e recarrega o script e o painel. Só os arquivos da lista
branca acima podem ser atualizados. Para publicar uma versão nova:

1. Atualize a versão nos três lugares (`PANEL_VERSION` no `index.html`,
   `AEC_VERSION` no `jsx/main.jsx` e `ExtensionBundleVersion`/`Version` no
   `CSXS/manifest.xml`) e escreva as novidades em `notas.txt`.
2. Rode `node C:\Users\Administrator\Documents\ColorCorrectionPanel-update\publicar.js`
   (com o token em `token.txt`, ou `--token`, ou `GITHUB_TOKEN`). Use
   `--dry-run` para conferir sem enviar.
3. O script envia os arquivos e o `update.json` num único commit atômico; o
   painel do seu amigo mostra o aviso na próxima vez que abrir (ou ao clicar
   em **Atualizar extensão**).

## Instalação (Windows)

1. **Habilite extensões não assinadas** — necessário porque a extensão não é
   assinada. Crie um arquivo `debug.reg` com o conteúdo abaixo e execute com
   duplo clique (confirme o UAC):

```reg
Windows Registry Editor Version 5.00

[HKEY_CURRENT_USER\Software\Adobe\CSXS.9]
"PlayerDebugMode"="1"
[HKEY_CURRENT_USER\Software\Adobe\CSXS.10]
"PlayerDebugMode"="1"
[HKEY_CURRENT_USER\Software\Adobe\CSXS.11]
"PlayerDebugMode"="1"
[HKEY_CURRENT_USER\Software\Adobe\CSXS.12]
"PlayerDebugMode"="1"
```

> Alternativa: crie a chave manualmente no `regedit` em
> `HKEY_CURRENT_USER\Software\Adobe\CSXS.9` → novo valor String
> `PlayerDebugMode` = `1`. (Faça para as versões 9, 10, 11 e 12.)

2. **Copie a pasta** `ColorCorrectionPanel` para:

```
C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\
```

ou, para o usuário atual (sem precisar de administrador):

```
C:\Users\<SeuUsuario>\AppData\Roaming\Adobe\CEP\extensions\
```

3. **Reinicie o After Effects.**

4. Abra pelo menu: **Janela → Extensões → Color Auto Correction**
   (em inglês: **Window → Extensions → Color Auto Correction**).

## Uso

- **Atualizar extensão** (botão no topo, ao lado do título): procura uma versão
  nova no GitHub e instala com um clique; quando há atualização, o painel
  mostra um aviso ao abrir com **Atualizar agora** / **Agora não**.
- Ative a composição e **selecione a(s) camada(s)** na timeline.
- O painel tem quatro abas:
  - **Ajustes**: presets rápidos (**Suave**, **Médio**, **Forte**), os nove
    sliders de ajuste manual, o campo **Salvar preset** (para criar **Meus
    presets**) e os botões de aplicar/resetar/remover.
  - **Presets**: a seção **Meus presets** (os presets que você salvou, com
    renomear, duplicar, exportar/importar) e a biblioteca com 14 estilos de
    color correction, filtráveis por categoria (**Quentes**, **Frios**,
    **Cinema**, **Estilizados**) e por nome.
  - **Looks**: 22 looks cinematográficos com efeitos combinados (cor, vinheta,
    glow e grão), filtráveis por **Anime**, **Cinema**, **Filme**, **Lente** e
    **Criativo** (e por nome) — veja a seção *Looks* abaixo.
  - **Grad**: exposição em degradê (Grad Exposure) com até 4 grads empilhados
    (lineares ou radiais), temperatura, atalhos e presets de grad — veja a
    seção *Grad Exposure* abaixo.
- **Intensidade do preset**: o slider no topo (0–100%, padrão 100%) define a
  força de tudo o que o painel aplica — presets, looks, Meus presets, ajustes
  manuais, Variar e Surpreenda-me: 100% aplica o estado completo; 50% deixa
  sliders, Creative, Vignette, Glow, Grain e grads do look pela metade (mistura
  com o neutro). O comparador, as prévias e o AE usam a mesma conta. Depois de
  aplicar algo pelo painel, mexer no slider **reaplica o estado atual na
  camada selecionada** (debounce de ~180ms, sem criar nível de desfazer e só
  se a seleção for a mesma); grads aplicados manualmente na aba Grad não são
  reescalados.
- **Antes / Depois**: na aba **Ajustes**, o quadro maior mostra o resultado
  simulado com os sliders atuais (e os efeitos/grads do card ativo). Segure
  **Segurar para ver o antes** (ou use o teclado com o botão focado) para ver o
  original; ao soltar, volta o depois.
- **Favoritos e recentes**: clique no **☆** de um card para favoritar (**★**)
  — os favoritos ficam guardados no painel (`localStorage`, chave
  `aecFavs_v1`). Os 6 últimos presets/looks/presets do usuário aplicados
  aparecem em **Recentes**, no topo, para reaplicar com um clique
  (`aecRecents_v1`).
- **Busca**: os campos de busca das abas **Presets** e **Looks** filtram por
  nome e funcionam junto com a categoria selecionada. A busca é compartilhada
  entre as duas abas.
- **Desfazer**: o botão **Desfazer** (até 12 níveis) volta o estado anterior
  das camadas selecionadas, extras e grads no AE e também sliders, card ativo
  e pilha de grads no painel.
- **Variar** e **Surpreenda-me**: **Surpreenda-me** sorteia um dos 36 looks
  (sem repetir o último) e randomiza bastante os 9 sliders, os extras
  (Creative, Vignette, Glow, Grain — inclusive acrescentando os que o look não
  tem) e os grads (jitter nos grads do look + até 2 grads aleatórios).
  **Variar** dá uma variação menor nos sliders atuais, ajusta os extras e os
  grads ativos e, às vezes, acrescenta um extra ou um grad novo. Os dois
  entram no **Desfazer** e seguem a intensidade do preset. Use **Desfazer**
  para voltar.
- **Ler camada**: lê a primeira camada selecionada (ignorando camadas de grad)
  e traz para o painel os 9 sliders, Creative, Vignette, `AAC Glow` e
  `AAC Grain`, além dos grads da composição ativa. Sem efeito, preenche os
  valores neutros e avisa.
- **Mini tutorial**: na primeira abertura o painel mostra um guia rápido de 6
  passos; feche em **Entendi, vamos lá** (não aparece de novo —
  `aecTutorialSeen_v1`). Para reabrir, clique em **Dicas de uso** no rodapé.
- **Presets com mini preview**: cada card mostra uma miniatura de como o frame
  ficaria com aquele preset. Passe o mouse sobre o card para ver o **antes**
  (a miniatura volta à imagem original). Clique para aplicar: os sliders são
  atualizados para mostrar os valores do preset e o efeito é aplicado na(s)
  camada(s) selecionada(s). O card do preset aplicado fica destacado em azul.
- **Prévia baseada no frame real do AE**: o painel captura automaticamente o
  frame atual da composição ativa (o **antes**, sem os efeitos da extensão) e
  usa essa imagem nas miniaturas. A captura é assíncrona e feita **direto na
  composição original**: o painel chama `aecGrabPreviewStart("fast")`, que
  desliga só os efeitos da extensão na comp ativa (`Auto Anime Correction`,
  `AAC Glow`, `AAC Grain` e camadas `AAC Grad Exposure*`, sem mexer em efeitos
  de terceiros), reduz a resolução para ~1000px de largura e grava o PNG
  (`saveFrameToPng`, em `%TEMP%`). O painel lê o arquivo até ele estar completo
  (PNG com transparência é composto sobre preto) e chama `aecGrabPreviewEnd()`,
  que restaura efeitos e resolução e apaga o PNG. Se o frame vier escuro ou
  transparente, tenta de novo em resolução cheia (`full`); se continuar
  escuro, mostra o frame com o aviso "frame escuro". Nenhuma composição é
  duplicada. O painel consulta o estado da
  composição a cada ~1,2s com o painel em foco (a cada 3s sem foco), sem
  empilhar chamadas se o AE estiver ocupado; ao abrir ou trocar de composição,
  e quando o playhead fica parado em outro tempo, a prévia é atualizada
  sozinha. **Enquanto o AE está renderizando (fila de render / pre-render),
  nenhuma captura é feita** e a última prévia é mantida. O link **Atualizar
  frame** força uma nova captura na hora (se o AE estiver renderizando, mostra
  um aviso). Se não houver composição ativa (ou a versão do AE não suportar
  `saveFrameToPng`), aparece uma cena ilustrativa de reserva; nesse caso o
  texto abaixo dos cards explica o motivo. As miniaturas são calculadas só
  para a aba visível — as dos looks e dos presets do usuário, que têm efeitos
  mais pesados, são desenhadas em lotes para o painel não travar. A simulação
  de cada preset é feita em canvas e aproxima temperatura, tint, exposição,
  contraste, tonais e saturação.
- **Ajustes manuais**: arraste os sliders (Temperatura, Tint, Exposição,
  Contraste, Saturação, Highlights, Shadows, Whites, Blacks) e clique em
  **Aplicar ajustes manuais**.
- **Meus presets**: digite um nome no campo **Salvar ajustes atuais como
  preset…** (aba Ajustes) e clique em **Salvar preset** (ou Enter) para guardar
  os ajustes atuais como um preset seu; ele aparece em **Meus presets**, no topo
  da aba **Presets** — veja a seção *Meus presets* abaixo.
- **Resetar padrão**: zera os ajustes do efeito (Temperature, Tint, Exposure,
  Contrast, Saturation, Highlights, Shadows, Whites e Blacks voltam ao neutro,
  o bloco Creative e a Vignette voltam aos valores neutros), remove os
  efeitos extras `AAC Glow`/`AAC Grain` que o look tenha adicionado e remove
  todas as camadas `AAC Grad Exposure` da composição ativa (se existirem). O efeito
  "Auto Anime Correction" continua aplicado na camada. Também cai no **Desfazer**.
- **Remover efeito**: apaga o efeito "Auto Anime Correction" **e** os efeitos
  extras `AAC Glow`/`AAC Grain` das camadas selecionadas, além das camadas
  `AAC Grad Exposure` da composição ativa (para desfazer de vez). Efeitos que
  você mesmo adicionou (de outros nomes/marcas) não são tocados. Se só houver
  grads na composição, eles também são removidos. Dá para voltar atrás com
  **Desfazer** (até 12 níveis).
- **Diagnóstico das camadas selecionadas**: mostra no rodapé quais camadas
  estão selecionadas e os valores atuais do efeito (incluindo Creative,
  Vignette, extras e o estado do Grad Exposure da composição).

O script `jsx/main.jsx` é carregado automaticamente: pelo `ScriptPath` do
manifesto ou, como reserva, pelo próprio painel via `$.evalFile`.

## O que o efeito aplica

Tudo via `ADBE Lumetri`, num efeito renomeado para **"Auto Anime Correction"**.
A saturação é relativa (0 = neutro; o valor enviado ao Lumetri é `100 + x`).

| Parâmetro    | Propriedade real      | Suave | Médio | Forte |
|--------------|-----------------------|-------|-------|-------|
| Temperatura  | `ADBE Lumetri-0007`   | +6    | +10   | +16   |
| Tint         | `ADBE Lumetri-0008`   | -3    | -5    | -8    |
| Exposição    | `ADBE Lumetri-0011`   | 0     | 0     | +0.25 |
| Contraste    | `ADBE Lumetri-0012`   | +3    | +5    | +8    |
| Saturação    | `ADBE Lumetri-0020`   | +8    | +15   | +25   |
| Highlights   | `ADBE Lumetri-0013`   | +4    | +8    | +12   |
| Shadows      | `ADBE Lumetri-0014`   | -5    | -10   | -15   |
| Whites       | `ADBE Lumetri-0015`   | +3    | +5    | +8    |
| Blacks       | `ADBE Lumetri-0016`   | -3    | -5    | -8    |

Faixas reais no AE 2026 (para referência ao criar novos presets):

| Propriedade          | Faixa          | Neutro |
|----------------------|----------------|--------|
| Temperature / Tint   | -300 a +300    | 0      |
| Exposure             | -7 a +7        | 0      |
| Contrast             | -150 a +150    | 0      |
| Highlights / Shadows / Whites / Blacks | -150 a +150 | 0 |
| Saturation           | 0 a 300        | 100    |

Observação: os valores de Temperatura/Tint foram calibrados para a faixa
-300..300 do script. A exposição do preset Forte foi reduzida para +0.25
(+2 stops deixava a imagem estourada).

### Biblioteca de presets (aba Presets)

Todos usam as mesmas 9 propriedades do Lumetri (saturação relativa: 0 = neutro).
A ordem das colunas é: Temp, Tint, Exp, Contraste, Saturação, Highlights,
Shadows, Whites, Blacks.

| Preset          | id           | Categoria   | Temp | Tint | Exp   | Cont | Sat | HL | Sh  | Wh | Bk  |
|-----------------|--------------|-------------|------|------|-------|------|-----|----|-----|----|-----|
| Hora Dourada    | `golden`     | Quentes     | +55  | +4   | +0.35 | +12  | +22 | +6 | +10 | +8 | -4  |
| Pôr do Sol      | `sunset`     | Quentes     | +85  | +10  | +0.15 | +25  | +38 | +12 | +18 | +10 | -10 |
| Retrô           | `retro`      | Quentes     | +48  | +8   | 0     | +10  | -32 | +6 | +14 | +6 | +12 |
| Noite de Lua    | `night`      | Frios       | -65  | +6   | -0.55 | +8   | -18 | -10 | -20 | -6 | -12 |
| Inverno         | `winter`     | Frios       | -40  | -6   | +0.05 | +6   | -8  | +4 | +6  | +4 | -4  |
| Melancólico     | `moody`      | Frios       | -30  | +4   | -0.35 | +16  | -30 | -15 | -25 | -10 | -8 |
| Teal & Orange   | `tealorange` | Cinema      | +22  | -2   | +0.05 | +26  | +14 | +10 | +4 | +8 | -8  |
| Cinemático      | `cinema`     | Cinema      | -18  | +2   | -0.10 | +32  | -22 | -8 | -10 | +6 | -14 |
| Macabro         | `macabre`    | Cinema      | -25  | -28  | -0.30 | +24  | -20 | -8 | -18 | -6 | -12 |
| Anime Clássico  | `classic`    | Estilizados | +18  | +6   | +0.20 | +30  | +35 | +10 | +8 | +10 | -12 |
| Pastel          | `pastel`     | Estilizados | +12  | +8   | +0.45 | -18  | -6  | -12 | +30 | -6 | +22 |
| Sonho           | `dreamy`     | Estilizados | +10  | +12  | +0.55 | -10  | +12 | +22 | +25 | +12 | +14 |
| Pop Vívido      | `vivid`      | Estilizados | +8   | 0    | +0.10 | +20  | +55 | +6 | -8 | +8 | -8  |
| Neon            | `neon`       | Estilizados | -20  | +22  | +0.10 | +28  | +48 | +12 | +8 | +10 | -10 |

Os valores ficam duplicados em `jsx/main.jsx` (`AEC_PRESETS`) e em
`index.html` (`PRESETS`/`LIBRARY_LIST`): ao criar ou alterar um preset,
mantenha os dois lados iguais (os ids e valores precisam bater).

### Meus presets (presets próprios)

Salve um preset completo, do seu jeito, na aba **Ajustes**:

1. Ajuste os sliders (se quiser, clique antes em um look para carregar os
   valores dele e os efeitos extras, e/ou monte os grads na aba **Grad**).
2. Digite um nome no campo **"Salvar ajustes atuais como preset…"** e clique
   em **Salvar preset** (ou Enter).

O que é guardado:

- os **9 valores dos sliders** (Temperatura, Tint, Exposição, Contraste,
  Saturação, Highlights, Shadows, Whites e Blacks);
- os **extras do look/preset ativo** — Creative, Vignette, `AAC Glow` e
  `AAC Grain` (os mesmos que o botão **Aplicar ajustes manuais** mantém até
  você trocar de look/preset ou resetar);
- os **grads** (`AAC Grad Exposure`) aplicados na composição ativa no momento
  de salvar (lidos do AE via `aecGetGrad()`).

Sem extras e sem grads, o preset guarda só a correção básica. O preset salvo
aparece em **Meus presets**, no topo da aba **Presets**, com miniatura (passe o
mouse para ver o antes), **☆** para favoritar, **lápis** para renomear,
**duplicar** e **×** para apagar. Clique no card para aplicar: os sliders e a
miniatura vão para o painel e o AE recebe `aecApplyUserPreset` (os 9 ajustes,
os extras — recriando `AAC Glow`/`AAC Grain` e zerando o que o preset não usa —
e, se houver grads, a pilha salva substitui a atual). O card aplicado fica
destacado em azul, como os demais.

- **Salvar com um nome que já existe** (sem diferenciar maiúsculas/minúsculas)
  sobrescreve o preset, mantendo a posição dele na lista.
- **Renomear**: clique no lápis do card; o nome vira um campo editável (Enter
  ou sair do campo confirma, Esc cancela). O nome novo segue as mesmas regras:
  até 28 caracteres e sem duplicar outro preset (nomes iguais são recusados
  com aviso no rodapé).
- **Duplicar**: cria uma cópia logo abaixo do original, com os mesmos params,
  extras e grads. O nome é "Nome (cópia)"; se já existir, "Nome (2)",
  "Nome (3)"… Respeita o limite de 24 presets.
- **Favoritos e recentes**: o **☆** vira **★** e guarda o preset nos favoritos
  (`localStorage`, chave `aecFavs_v1`); aplicar um preset guarda o id nos
  recentes (`aecRecents_v1`, até 6), que viram chips **Recentes** no topo do
  painel.
- **Limites**: até 24 presets salvos e nome de até 28 caracteres (espaços nas
  pontas são removidos; nomes longos são cortados). Ficam guardados no painel
  (`localStorage`, chave `aecUserPresets_v1`).
- **Exportar/Importar**: os botões **Exportar presets e grads** e **Importar**
  (na seção Meus presets e no fim da aba Grad) abrem o diálogo de salvar/abrir
  do sistema (via `window.cep.fs` do CEP; no navegador caem no download/input
  de arquivo) e usam um JSON assim:

```json
{
  "version": "2.9.2",
  "app": "ColorAutoCorrection",
  "presets": [
    {
      "name": "Meu preset",
      "params": { "temperature": 22, "tint": -6, "exposure": 0.35, "contrast": 18, "saturation": 24, "highlights": 9, "shadows": -11, "whites": 7, "blacks": -9 },
      "fx": null
    }
  ],
  "gradPresets": [
    { "name": "Minha luz", "spec": "0.8,315,70,45,25,1" }
  ]
}
```

  Na importação, o painel aceita `presets` (ou uma lista simples) e
  `gradPresets`; cada preset tem os valores sanitizados (`params` nos limites
  dos sliders, `fx` em Creative/Vignette/Glow/Grão/grads), o nome é cortado em
  28 caracteres (grad: 24) e presets com o mesmo nome (sem diferenciar
  maiúsculas/minúsculas) são **atualizados** mantendo o id; os novos são
  acrescentados respeitando os limites (24 presets, 12 presets de grad). Itens
  inválidos ou além do limite são ignorados e o rodapé informa quantos foram
  importados/atualizados/ignorados, ex.: `OK: importados 2 preset(s) novo(s),
  1 atualizado(s); grads: 1 novo(s).`
- **Resetar padrão** / **Remover efeito** limpam os extras ativos: depois
  deles, um preset salvo guarda só os sliders (e os grads que ainda existirem
  no AE). **Aplicar ajustes manuais** não limpa os extras — o preset salvo
  continua guardando os extras do look ativo.
- Spec usada pela API (6 seções separadas por `|`):
  `params(9) | creative(5) | vignette(4) | glow(3) | noise | grad`, com `-` nos
  blocos ausentes. `grad` é `stops,angle,position,width,temp[,shape];...` — o
  `shape` (6º campo, `1` = radial/elíptico) só aparece quando o grad é radial;
  grads lineares continuam com 5 campos. Ex.:
  `22,-6,0.35,18,24,9,-11,7,-9|-|-|-|0|0.8,35,30,55,30` (só os 9 ajustes + 1
  grad linear, sem extras).

### Looks (aba Looks)

Inspirados no Magic Bullet Looks, cada look é um "empilhamento" de efeitos
aplicado na mesma camada:

- **Cor** — as 9 propriedades básicas do Lumetri (tabela acima).
- **Creative** — bloco criativo do Lumetri: *Faded Film*, *Sharpen*, *Vibrance*,
  *Saturation* (criativa) e *Tint Balance*.
- **Vignette** — vinheta nativa do Lumetri: *Amount*, *Midpoint*, *Feather* e
  *Roundness*.
- **AAC Glow** — efeito nativo **Glow** (`ADBE Glo2`), renomeado para `AAC Glow`:
  *Glow Threshold*, *Glow Radius* e *Glow Intensity* (bloom, halation, pro-mist).
- **AAC Grain** — efeito nativo **Noise** (`ADBE Noise`), renomeado para
  `AAC Grain`: *Amount of Noise* (grão de película).

Os extras usam o prefixo `AAC ` justamente para serem encontrados e removidos
com segurança pelo script (ao trocar de look, resetar ou remover) sem mexer em
efeitos que você tenha adicionado por conta própria. As miniaturas da aba Looks
são calculadas sob demanda (ao abrir a aba) e simulam em canvas a cor, a
vinheta, o glow e o grão.

Propriedades extras usadas (conferidas no AE 2026 / 26.3):

| Efeito | Parâmetro | Propriedade real | Faixa |
|--------|-----------|------------------|-------|
| Lumetri (Creative) | Faded Film | `ADBE Lumetri-0028` | 0 a 150 |
| Lumetri (Creative) | Sharpen | `ADBE Lumetri-0029` | -100 a +100 |
| Lumetri (Creative) | Vibrance | `ADBE Lumetri-0030` | -100 a +100 |
| Lumetri (Creative) | Saturation (criativa) | `ADBE Lumetri-0031` | 0 a 300 (neutro 100) |
| Lumetri (Creative) | Tint Balance | `ADBE Lumetri-0033` | -150 a +150 |
| Lumetri (Vignette) | Amount | `ADBE Lumetri-0051` | -5 a +5 |
| Lumetri (Vignette) | Midpoint | `ADBE Lumetri-0052` | 0 a 100 (neutro 50) |
| Lumetri (Vignette) | Roundness | `ADBE Lumetri-0053` | -100 a +100 |
| Lumetri (Vignette) | Feather | `ADBE Lumetri-0054` | 0 a 100 (neutro 50) |
| AAC Glow (`ADBE Glo2`) | Glow Threshold / Radius / Intensity | `ADBE Glo2-0002/-0003/-0004` | 0–255 / 0–1000 / 0–255 |
| AAC Grain (`ADBE Noise`) | Amount of Noise | `ADBE Noise-0001` | 0 a 100 |

Colunas da tabela: Temp, Tint, Exp, Cont, Sat, HL, Sh, Wh, Bk (cor básica) ·
Creat. (Faded/Vibrance/TintBalance/Sharpen) · Vinheta (Amount/Midpoint/Feather) ·
Glow (Threshold/Radius/Intensity) · Grão (Amount).

Os 6 primeiros da tabela são os looks de **Anime** (categoria **Anime**, v2.9);
os demais mantêm as categorias Cinema, Filme, Lente e Criativo.

| Look            | id           | Categoria | Temp | Tint | Exp   | Cont | Sat  | HL  | Sh  | Wh | Bk  | Creat. (Fade/Vib/TB/Sharp) | Vinheta (Amt/Mid/Feather) | Glow (Thr/Rad/Int) | Grão |
|-----------------|--------------|-----------|------|------|-------|------|------|-----|-----|----|-----|----------------------------|---------------------------|--------------------|------|
| Shinkai Skies   | `shinkai`    | Anime     | -12  | +4   | +0.22 | +16  | +22  | +10 | +16 | +6 | +6  | 6 / 32 / 2 / 8             | -0.6 / 52 / 70            | 170 / 40 / 0.7     | —    |
| Sunset Anime    | `animesunset`| Anime     | +42  | +12  | +0.12 | +18  | +30  | +14 | +14 | +8 | -4  | 12 / 26 / 5 / 0            | -1.0 / 48 / 62            | 160 / 55 / 0.95    | —    |
| Noite Neon      | `neonnight`  | Anime     | -28  | +18  | -0.05 | +22  | +34  | +10 | +12 | +6 | -8  | 8 / 30 / 9 / 0             | -1.6 / 44 / 58            | 140 / 70 / 1.2     | —    |
| Pastel Candy    | `pastelcandy`| Anime     | +8   | +10  | +0.35 | -16  | -4   | -10 | +26 | -6 | +20 | 26 / 8 / 4 / 0             | -0.4 / 55 / 72            | 175 / 46 / 0.8     | —    |
| Ghibli-like     | `ghibli`     | Anime     | +14  | -8   | +0.14 | +10  | +18  | +4  | +12 | +2 | +8  | 10 / 22 / -3 / 0           | -0.7 / 50 / 66            | 185 / 32 / 0.5     | 2    |
| Cel Shine       | `cel`        | Anime     | +6   | +2   | +0.16 | +24  | +30  | +12 | +8  | +8 | -10 | 3 / 20 / 0 / 14            | -0.8 / 50 / 64            | 182 / 26 / 0.65    | —    |
| Blockbuster     | `blockbuster`| Cinema    | +18  | -4   | +0.05 | +22  | +8   | +8  | +4  | +8 | -10 | 8 / 25 / 0 / 0             | -1.6 / 45 / 65            | 190 / 28 / 0.55    | —    |
| Day for Night   | `dayfornight`| Cinema    | -40  | +6   | -0.55 | +14  | -22  | -14 | -18 | -8 | -8  | 12 / -10 / 0 / 0           | -2.2 / 46 / 60            | 170 / 40 / 0.5     | —    |
| Bleach Bypass   | `bleach`     | Cinema    | -6   | 0    | +0.10 | +38  | -38  | +6  | -6  | +10| -6  | 6 / -20 / 0 / 18           | -1.4 / 48 / 55            | —                  | 4    |
| Noir            | `noir`       | Cinema    | 0    | 0    | +0.05 | +36  | -100 | +8  | -8  | +10| -12 | 5 / 0 / 0 / 14             | -2.6 / 42 / 70            | 200 / 20 / 0.3     | 6    |
| Hero Shot       | `hero`       | Cinema    | +32  | +2   | +0.15 | +18  | +10  | +12 | +12 | +8 | -6  | 4 / 18 / 4 / 0             | -1.8 / 46 / 62            | 175 / 46 / 0.8     | —    |
| Kodak 400       | `kodak`      | Filme     | +26  | +4   | +0.12 | +10  | +14  | -6  | +14 | -4 | +8  | 28 / 12 / 3 / 0            | -1.0 / 50 / 60            | —                  | 7    |
| Fuji Soft       | `fuji`       | Filme     | -18  | +2   | +0.20 | -8   | -6   | -10 | +20 | -6 | +14 | 30 / 10 / 0 / 0            | -0.8 / 52 / 65            | —                  | 5    |
| CineStill 800T  | `cinestill`  | Filme     | -45  | +8   | -0.10 | +12  | +6   | 0   | +8  | 0  | -6  | 14 / 15 / 0 / 0            | -1.5 / 48 / 60            | 150 / 60 / 1.25    | 8    |
| Polaroid        | `polaroid`   | Filme     | +22  | +10  | +0.25 | -12  | -12  | -8  | +26 | -8 | +26 | 45 / 6 / 0 / 0             | -1.2 / 55 / 65            | —                  | 4    |
| Lomo            | `lomo`       | Filme     | -8   | -6   | +0.05 | +34  | +38  | +6  | -10 | +8 | -14 | 6 / 30 / -6 / 0            | -3.2 / 40 / 55            | —                  | 3    |
| Pro-Mist        | `promist`    | Lente     | +8   | +2   | +0.18 | -6   | +2   | +14 | +18 | +6 | +10 | 16 / 10 / 0 / -10          | -0.6 / 52 / 70            | 140 / 70 / 0.95    | —    |
| Halation        | `halation`   | Lente     | +12  | +4   | +0.12 | +10  | +8   | +10 | +6  | +8 | -4  | 8 / 14 / 3 / 0             | -1.2 / 48 / 62            | 165 / 55 / 1.1     | 3    |
| Neon Dream      | `neonlens`   | Lente     | -16  | +14  | +0.12 | +18  | +28  | +10 | +10 | +8 | -8  | 10 / 30 / 8 / 0            | -1.6 / 46 / 60            | 150 / 80 / 1.35    | —    |
| VHS 90s         | `vhs`        | Criativo  | +10  | -4   | +0.10 | -10  | +12  | -8  | +16 | -6 | +18 | 35 / 12 / 0 / -20          | -1.0 / 50 / 60            | 150 / 35 / 0.7     | 12   |
| Sépia Antiga    | `sepia`      | Criativo  | +48  | +6   | +0.05 | +8   | -80  | -6  | +18 | -6 | +16 | 34 / 0 / 0 / 0             | -2.4 / 44 / 75            | —                  | 9    |
| Anime Film      | `animefilm`  | Criativo  | +10  | +2   | +0.08 | +14  | +12  | 0   | +10 | 0  | +4  | 18 / 18 / 2 / 0            | -1.0 / 50 / 60            | 180 / 30 / 0.6     | 3    |

Roundness fica em 0 em todos os looks. Os extras
(Creative/Vignette/Glow/Grain) e o `grad` dos looks também estão duplicados em
`jsx/main.jsx` (`AEC_PRESETS`) e em `index.html` (`LOOK_FX`): mantenha os dois
lados iguais.

### Grad Exposure (aba Grad)

Inspirado no *Grad* do Magic Bullet Looks, é uma exposição em degradê que
cobre a composição inteira (não só a camada selecionada). Cada grad vira uma
camada de ajuste própria — **`AAC Grad Exposure`**, **`AAC Grad Exposure 2`**,
… até 4, empilhadas logo acima da camada selecionada mais alta (o grad 1 fica
no topo da pilha). Cada camada contém:

- um efeito **Lumetri** renomeado para `AAC Grad Exposure`, com **Exposure**
  (`ADBE Lumetri-0011`, de -3 a +3 stops) e **Temperature**
  (`ADBE Lumetri-0007`, de -100 a +100; positivo esquenta, negativo esfria);
- uma **máscara** com *Mask Feather*: no grad **linear** (padrão) é um
  retângulo meio-plano perpendicular à direção (a exposição é 0 de um lado e
  vai até o valor escolhido do outro, com a transição suave definida pela
  largura); no grad **radial/elíptico** é uma **elipse** (eixo maior na direção
  do ângulo, eixo menor 0,72×; centro em `posição + ângulo`) com o feather
  equivalente — vira um spot de luz ou sombra que se dissolve com a transição.
  O comentário da camada guarda os parâmetros, inclusive `shape=0`/`shape=1`.

Controles da aba:

- **Quadro interativo**: mostra a cena ilustrativa com **todos os grads da
  pilha aplicados**; o grad selecionado aparece com a linha central sólida, a
  alça, as linhas tracejadas da transição e a seta. Os outros grads aparecem
  com linhas tracejadas discretas. Arraste no quadro para direcionar o grad
  selecionado: a direção vai do centro até o ponteiro (é o lado que fica mais
  claro ou mais escuro) e a linha central passa pelo ponteiro. No modo
  **radial** o quadro desenha a elipse (contorno e guias) e arrastar move o
  centro (posição + ângulo). O rótulo no canto mostra stops, temperatura e a
  posição na pilha (ex.: `1/2`).
- **Pilha de grads**: cada item mostra o número e um resumo (`+1.0 · 90°`);
  clique no item para editá-lo, no **×** para removê-lo e em **+ Grad** para
  adicionar outro (até 4). O quadro e os sliders sempre editam o grad
  selecionado (destacado em azul).
- **Sliders**:

| Controle    | id do slider | Faixa        | Padrão | Significado |
|-------------|--------------|--------------|--------|-------------|
| Exposição   | `stops`      | -3.0 a +3.0  | +1.0   | stops de exposição (positivo clareia, negativo escurece) |
| Ângulo      | `angle`      | 0° a 359°    | 90°    | sentido em que a exposição aumenta: 0=direita, 90=topo, 180=esquerda, 270=base |
| Posição     | `pos`        | 0% a 100%    | 50%    | centro da transição (linear) ou do spot (radial) ao longo da direção (50% = centro do quadro) |
| Transição   | `width`      | 5% a 100%    | 35%    | largura da transição (diâmetro da luz/sombra no radial), em % da diagonal da composição |
| Temperatura | `temp`       | -100 a +100  | 0      | tingimento do grad: positivo deixa mais quente (laranja), negativo mais frio (azul) |

- **Formato (Linear / Radial)**: o grad selecionado pode ser **linear**
  (padrão: meio-plano; a exposição é 0 de um lado e vai até o valor escolhido
  do outro) ou **radial/elíptico** (uma luz ou sombra circular — elipse com
  eixo maior na direção do ângulo e menor em 0,72× — centrada em
  `posição + ângulo`, que se dissolve com a transição). O formato fica
  guardado em cada grad da pilha.
- **Inverter direção**: no linear gira 180° (troca o lado que clareia/
  escurece); no radial inverte a exposição (luz ↔ sombra).
- **Aplicar grad exposure**: envia a pilha inteira ao AE
  (`aecApplyGradStack(spec)`). As camadas de grad existentes são
  reaproveitadas/renomeadas e as que faltam são criadas; as sobras são
  removidas. A pilha é reposicionada acima da camada selecionada mais alta que
  não seja de grad; se só houver grads selecionados, ela é atualizada no lugar.
  A seleção original é preservada.
- **Remover grads**: remove todas as camadas de grad da composição ativa
  (`aecRemoveGrad()`).
- **Atalhos**: definem o grad selecionado e aplicam a pilha na hora:

| Atalho         | Efeito                                   | stops | ângulo | posição | transição | temp |
|----------------|------------------------------------------|-------|--------|---------|-----------|------|
| ND topo        | escurece o topo (ND grad)                | -1.2  | 90°    | 58%     | 38%       | 0    |
| ND base        | escurece a base                          | -1.0  | 270°   | 58%     | 38%       | 0    |
| Luz de janela  | luz quente suave entrando pela esquerda  | +1.1  | 180°   | 35%     | 50%       | +30  |
| Clarão lateral | clarão quente vindo da direita           | +1.4  | 0°     | 22%     | 55%       | +40  |
| Contraluz      | luz quente descendo do topo              | +1.2  | 90°    | 40%     | 45%       | +25  |
| Noite fria     | topo escuro e frio                       | -1.2  | 90°    | 62%     | 45%       | -35  |

- **Presets de grad**: pilhas prontas que substituem a pilha do editor e são
  aplicadas na hora. Embutidos: **ND Topo**, **Luz de Janela**, **Clarão
  Lateral**, **Duplo Cinema** (ND no topo + luz quente no canto inferior
  direito), **Golden Hour** (luz dourada no canto superior direito + sombra
  fria no inferior esquerdo) e **Noite Azul** (topo escuro e frio + base
  levemente azulada).
- **Presets personalizados**: digite um nome e clique em **Salvar** (ou Enter)
  para guardar a pilha atual; ela aparece na mesma lista com um **×** para
  apagar. Salvar com um nome já existente sobrescreve. Ficam guardados no
  painel (`localStorage`, chave `aecGradPresets_v1`, até 12).

Spec da pilha (usada pela API e pelos looks):

```
stops,angle,position,width,temp,shape;stops,angle,position,width,temp,shape;...
```

Ex.: `-1.1,90,58,40,0;0.8,315,70,45,25,1` (2 grads: ND linear no topo + luz
radial quente no canto). `temp` (5º campo) e `shape` (6º campo) são opcionais
para compatibilidade: `shape` `0` = linear (padrão) e `1` = radial/elíptico; o
painel e `aecGetGrad()` só gravam o `,1` nos grads radiais (os lineares
continuam com 5 campos, e itens com 4 campos valem com `temp = 0`). O máximo é
4 grads; itens extras são ignorados.

Looks com grad embutido (o grad do look é aplicado no lugar da pilha atual;
looks sem grad não alteram os grads):

| Look          | id            | Grad (stops/ângulo/posição/transição/temp[,shape]) |
|---------------|---------------|-----------------------------------------------------|
| Shinkai Skies | `shinkai`     | 1 grad: `0.7,45,35,55,20` |
| Sunset Anime  | `animesunset` | 1 grad: `0.9,270,28,50,35` |
| Noite Neon    | `neonnight`   | 1 grad: `-0.7,90,60,45,-25` |
| Blockbuster   | `blockbuster` | 2 grads: `-1,90,58,40,0` + `0.9,35,30,55,30` |
| Day for Night | `dayfornight` | 1 grad: `-0.9,90,62,45,-35` |
| Hero Shot     | `hero`        | 1 grad: `0.9,90,38,50,25` |
| Lomo          | `lomo`        | 1 grad: `-1.1,90,58,38,0` |
| Neon Dream    | `neonlens`    | 1 grad: `1.2,0,22,55,35` |

Comportamento e integração:

- Ao abrir a aba Grad (e ao voltar o foco para o painel), a pilha é lida do AE
  (`aecGetGrad()`): se a composição ativa já tiver grads, a pilha, os sliders
  e o quadro mostram os valores aplicados; se não tiver, o editor continua
  como está para você aplicar de novo.
- Os grads são camadas separadas: aplicar presets, looks ou ajustes manuais nas
  camadas não altera os grads (exceto looks com grad embutido), e alterar os
  grads não altera os ajustes das camadas. **Resetar padrão** e **Remover
  efeito** removem todas as camadas de grad.
- A captura de prévia (`aecGrabPreviewStart`/`aecGrabPreviewEnd`) é feita na
  composição original com os efeitos da extensão (Lumetri/extras e camadas de
  grad) desligados só durante a captura e em resolução reduzida no modo
  `fast`; as camadas originais — inclusive as de grad — são restauradas em
  seguida e o PNG temporário é apagado.
- O diagnóstico (`aecDebug`) mostra uma linha por grad (com camada, exposure,
  temp, feather e os parâmetros salvos no comentário da camada) ou
  `Grad exposure: N camada(s)` quando há mais de um.
- Valores fora das faixas são limitados (clamp/arredondamento): stops em
  -3..+3, ângulo normalizado em 0..359, posição em 0..100, transição em 5..100
  e temperatura em -100..+100.
- Compatibilidade: `aecApplyGradExposure(stops, angle, position, width, temp,
  shape)` continua funcionando (`temp` e `shape` são opcionais; `shape` 0 =
  linear, 1 = radial/elíptico) e aplica **um** grad, substituindo a pilha
  anterior; o retorno é o mesmo de antes
  (`OK: grad exposure +S stop(s), angulo A graus, posicao P%, transicao W%.`,
  acrescido de ` (radial)` depois de `W%` quando `shape` = 1 e de
  `, cor +T`/`, cor -T` quando `temp` ≠ 0).

## API do ExtendScript (`jsx/main.jsx`)

```js
aecApplyAnime("soft" | "medium" | "strong")   // também aceita "suave"/"medio"/"forte"
aecApplyAnime("golden" | "sunset" | "retro" | "night" | "winter" | "moody"
            | "tealorange" | "cinema" | "macabre" | "classic" | "pastel"
            | "dreamy" | "vivid" | "neon")    // biblioteca de presets
aecApplyAnime("shinkai" | "animesunset" | "neonnight" | "pastelcandy"
            | "ghibli" | "cel"                // looks Anime (v2.9)
            | "blockbuster" | "dayfornight" | "bleach" | "noir" | "hero"
            | "kodak" | "fuji" | "cinestill" | "polaroid" | "lomo"
            | "promist" | "halation" | "neonlens" | "vhs" | "sepia"
            | "animefilm")                    // looks (cor + extras AAC)
            // com intensidade < 100% a mensagem ganha " (intensidade N%)"
aecListPresets()    // lista "id|label" (um por linha) dos 39 presets disponíveis
aecSetIntensity(pct) // 0..100: força de aecApplyAnime, aecApplyUserPreset, aecApplyState
                    // e aecApplyManual (padrão 100; fora da faixa é limitado a 0..100)
aecGetIntensity()   // porcentagem atual (0..100)
aecUndo()           // desfaz a última aplicação (até 12 níveis): camadas selecionadas,
                    // extras, grads, posição da pilha e seleção; retorna
                    // "OK: desfeito (<rótulo>)." ou "Nada para desfazer."
aecReadSelected()   // lê a 1ª camada selecionada (ignora camadas de grad):
                    // "OK|<spec de 6 seções>|<teve efeito 0/1>|<nome da camada>"
                    // (ou "ERRO: ..."); a spec é a mesma de aecApplyUserPreset
aecApplyManual(temp, tint, exp, con, sat, hi, sh, wh, bk)  // saturação relativa;
                    // os 9 valores são multiplicados pela intensidade atual (aecSetIntensity)
aecApplyManual('{"saturation":15,"contrast":5}')           // objeto simples
aecApplyGradExposure(stops, angle, position, width, temp, shape) // 1 grad (substitui a pilha)
                    // stops -3..+3 | angle 0..359 (0=direita, 90=topo) | position 0..100
                    // width 5..100 (% da diagonal) | temp -100..+100 (opcional, + = quente)
                    // shape (opcional): 0 = linear (padrão), 1 = radial/elíptico
                    // Cria/reaproveita a camada de ajuste "AAC Grad Exposure" acima da
                    // camada selecionada mais alta. Retorna "OK: grad exposure ..." ou "ERRO: ...".
aecApplyGradStack(spec) // pilha de até 4 grads: "stops,angle,position,width,temp[,shape];..."
                    // (temp e shape opcionais em cada item; itens além de 4 são ignorados).
                    // Camadas "AAC Grad Exposure", "AAC Grad Exposure 2", ... na ordem da
                    // pilha (grad 1 no topo). Retorna "OK: ..." ou "ERRO: ...".
aecRemoveGrad()      // remove todas as camadas "AAC Grad Exposure*" da comp ativa
                    // (também entra na pilha do aecUndo)
aecGetGrad()         // pilha da comp ativa: "stops,angle,position,width,temp[,1];..." ou "none"
                    // (o ",1" só aparece nos grads radiais)
aecApplyUserPreset(name, spec) // preset salvo em "Meus presets" (spec: 6 seções "|")
                    // params(9) | creative(5) | vignette(4) | glow(3) | noise | grad
                    // params: temperature,tint,exposure,contrast,saturation,highlights,shadows,whites,blacks
                    // creative: fade,sharpen,vibrance,saturation,tintBalance
                    // vignette: amount,midpoint,roundness,feather | glow: threshold,radius,intensity
                    // "-" = bloco ausente | noise: 0..100 (0 = sem grão)
                    // grad: "stops,angle,pos,width,temp[,shape];..." (shape 1 = radial)
                    // Ex.: "22,-6,0.35,18,24,9,-11,7,-9|-|-|-|0|0.8,35,30,55,30"
                    // Retorna "OK: preset <nome> aplicado em N camada(s)." (+ " (intensidade N%)"
                    // e " Grad: N grad(s) aplicado(s).") ou "ERRO: parametros invalidos." (sem alterar nada)
aecApplyState(label, spec, flags) // aplica o estado completo do painel (spec de 6 seções, mesma de
                    // aecApplyUserPreset), escalado pela intensidade atual (aecSetIntensity):
                    // params + Creative + Vignette + Glow/Grain + grads. É o que o painel usa em
                    // Aplicar ajustes manuais, Variar, Surpreenda-me e na intensidade ao vivo.
                    // flags (opcional, bitmask): 1 = não empilha desfazer; 2 = "ao vivo" (só aplica
                    // se a seleção for a mesma da última aplicação; senão retorna "SKIP: ...")
                    // "-" em creative/vignette/glow/noise = não mexe nos extras AAC da camada;
                    // "-" em grad = não mexe nos grads da comp; com intensidade 0% os grads saem e
                    // o glow/grão são removidos. Retorna "OK: <label> aplicado em N camada(s)"
                    // (+ " (intensidade K%)" e " Grad: N grad(s) aplicado(s).") ou "ERRO: ..."
aecResetDefaults()  // zera ajustes (básico + Creative + Vignette), remove extras AAC e os grads
aecReset()          // remove o efeito e os extras AAC das camadas selecionadas e os grads da comp
                    // (aplicar, resetar e remover entram na pilha do aecUndo)
aecDebug()          // texto de diagnóstico (básico, creative, vignette, extras e grad)
aecGrabPreviewStart(mode) // inicia a captura assíncrona na comp ativa (mode "fast" = resolução
                    // reduzida ~1000px; "full" = resolução cheia): desliga só os efeitos da
                    // extensão na comp (Lumetri, AAC Glow, AAC Grain e camadas AAC Grad
                    // Exposure), grava o PNG do frame atual em %TEMP% e retorna "OK|<caminho>"
                    // ou "ERRO: ..." (erro sem comp ativa ou se o AE estiver renderizando).
                    // Combine com o polling do PNG e aecGrabPreviewEnd(); um novo Start
                    // restaura a captura pendente anterior antes de começar.
aecGrabPreviewEnd() // restaura efeitos/resolução da captura pendente e apaga o PNG; retorna "OK"
aecGrabPreviewRestore() // restaura a comp pendente sem apagar o PNG (segurança); retorna "OK"
aecGrabPreview()    // atalho síncrono legado: Start("fast") + espera o PNG + End, mantendo o
                    // PNG para o chamador ler; retorna "OK|<caminho>" ou "ERRO: ..."
aecPreviewSignature() // assinatura "id|tempo|nº de camadas" da comp ativa, "none" (sem
                      // comp ativa) ou "rendering" (AE renderizando/pre-renderizando; o
                      // painel não captura nada nesse estado)
```

> A **intensidade** (`aecSetIntensity`) vale para `aecApplyAnime` (presets e
> looks), `aecApplyUserPreset`, `aecApplyState` e `aecApplyManual`: com
> k = pct/100, os 9 sliders, Creative, Vignette (com midpoint/feather indo do
> neutro 50 até o valor), Glow (intensidade), Grain e grads do look (stops e
> temp) são multiplicados por k; threshold/radius do glow e a geometria dos
> grads ficam iguais, e o glow (ou o grad) é omitido se ficar fraco demais
> (intensidade < 0,01 ou stops/temp perto de zero); com k = 0 os grads saem.
> Grads aplicados manualmente (`aecApplyGradStack`, `aecApplyGradExposure`)
> não são escalados.
>
> **Desfazer** (`aecUndo`) vale para aplicar preset/look/preset do usuário,
> ajustes manuais, grads (`aecApplyGradStack`, `aecApplyGradExposure`,
> `aecRemoveGrad`), resetar padrão e remover efeito. Cada snapshot guarda as camadas selecionadas no
> momento (parâmetros, Creative, Vignette, `AAC Glow`, `AAC Grain` e se havia o
> efeito), os grads da composição (com posição e formato) e a seleção; a pilha
> tem até 12 níveis e vive no motor do ExtendScript (reiniciar o AE/painel
> limpa a pilha).
>
> O botão **Aplicar ajustes manuais**, **Variar** e **Surpreenda-me** enviam o
> estado completo do painel via `aecApplyState` (sliders + extras + grads do
> estado atual, escalados pela intensidade). Chamadas diretas a
> `aecApplyManual` continuam alterando apenas os 9 parâmetros básicos do
> Lumetri (multiplicados pela intensidade atual), sem mexer em extras nem
> grads; se um look estiver aplicado, os extras (Creative, Vignette,
> Glow/Grain) continuam até você aplicar outro preset ou clicar em **Resetar
> padrão**. O grad exposure fica em camada(s) de ajuste separada(s) e não é
> afetado por presets, looks ou ajustes manuais (exceto looks com grad
> embutido, que substituem a pilha de grads).

## Solução de problemas

- **"ative uma composicao na timeline"**: clique na timeline/aba da composição
  antes de aplicar.
- **"selecione ao menos uma camada"**: selecione as camadas de vídeo na timeline.
- **"camada nao aceita efeitos"**: câmeras, luzes e nulos não recebem efeitos.
- O painel não abriu: confirme `PlayerDebugMode=1` (passo 1), reinicie o AE e
  verifique se a pasta está em `...\CEP\extensions\ColorCorrectionPanel\CSXS\manifest.xml`.
- O botão **Atualizar extensão** diz que a atualização está indisponível:
  feche e reabra o After Effects (o Node do CEP só é carregado depois de
  reiniciar com o `manifest.xml` novo). Se disser que não conseguiu procurar,
  confira a internet; se disser que a atualização ainda não foi publicada,
  aguarde a publicação no repositório.
- Alternativa sem painel: execute `jsx/main.jsx` via
  **File → Scripts → Run Script File...** e chame as funções pelo console/script.

## Desinstalar

Basta apagar a pasta `ColorCorrectionPanel` da pasta `extensions` e
reiniciar o After Effects.
