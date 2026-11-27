---
name: editar-video
description: Abre interface visual no navegador para escolher o modo (editar vídeo gravado ou criar vídeo em código), formato e estilo (Herk Edit Kit ou os 99 estilos do Lemo-Opuscar), e produz o vídeo automaticamente usando herk-edit-kit, HyperFrames e Lemo-Opuscar
---

# Editar Vídeo (`editar-video`)

Skill interativa que abre uma interface visual local no navegador (`http://localhost:4545`) para o usuário escolher o **modo de produção**, vídeo ou tema/roteiro, formato, layout, **estilo visual** (os 4 presets do **herk-edit-kit** ou qualquer um dos **99 estilos do Lemo-Opuscar** + estilos personalizados em `~/lemo-my-styles/`), cor de destaque, imagens extras e observações, executando em seguida a edição ou geração completa do vídeo.

## Fluxo obrigatório (siga exatamente esta ordem)

### Passo 1 — Abrir a interface visual e aguardar o usuário
Execute o servidor local da interface no terminal e **aguarde o comando encerrar** (ele abre `http://localhost:4545` no navegador e finaliza automaticamente 1 segundo após o usuário salvar a configuração):

```bash
node .claude/skills/editar-video/ui-server.js
```

> **Windows / Antigravity:** para que o navegador local acesse `http://localhost:4545` e o servidor leia `~/lemo-opuscar` e `~/lemo-my-styles`, execute o servidor fora do sandbox (`BypassSandbox: true`).
> Não avance antes que este comando termine com código `0` e o arquivo `edit-config.json` esteja salvo na raiz do projeto.

### Passo 2 — Ler `edit-config.json`
Leia o arquivo `edit-config.json` gerado na raiz do workspace. Campos principais:
- `mode`: `"herk-edit"` (editar vídeo gravado) ou `"lemo-opuscar"` (criar vídeo 100% em código)
- `videoPath`: caminho do vídeo selecionado (`.mp4` ou `.mov`, preenchido em `mode === "herk-edit"`)
- `topic`, `durationSeconds`, `voiceMode`, `reviewStoryboard`: briefing do filme (preenchidos em `mode === "lemo-opuscar"`)
- `format`: `{ id: "9:16" | "16:9", label, width, height }` (`1080x1920` ou `1920x1080`)
- `layout`: `{ id: "dinamico" | "foco-apresentador", label }` (em `mode === "herk-edit"`)
- `style`: `{ source: "herk-edit-kit" | "lemo-opuscar" | "lemo-my-styles", id, slug, label, category, needs, galleryUrl }`
- `accentColor`: cor hexadecimal de destaque (padrão `#FF6B00`)
- `customImages`: lista de caminhos salvos em `assets/custom/` (se enviadas)
- `notes`: observações livres de edição/produção do usuário

---

## Fluxo A — `mode === "herk-edit"` (Editar Vídeo Gravado)

### Passo A1 — Ler as skills obrigatórias
Antes de tocar em transcrição, cortes ou HTML, leia obrigatoriamente:
- A skill **`hyperframes`** (`.claude/skills/hyperframes/SKILL.md`) e **`hyperframes-cli`** (`.claude/skills/hyperframes-cli/SKILL.md`)
- As skills do `herk-edit-kit` aplicáveis ao vídeo:
  - **`cut-silences`** (`.claude/skills/cut-silences/SKILL.md`) e **`cut-mistakes`** (`.claude/skills/cut-mistakes/SKILL.md`)
  - Se `format.id === "9:16"`: **`short-form-edit`** (`.claude/skills/short-form-edit/SKILL.md`) e `docs/SHORT-FORM.md`
  - Se `format.id === "16:9"`: **`edit-video`** (`.claude/skills/edit-video/SKILL.md`), **`video-storytelling`** (`.claude/skills/video-storytelling/SKILL.md`) e **`hyperframes-video-beats`** (`.claude/skills/hyperframes-video-beats/SKILL.md`)
  - **`style-library`** (`.claude/skills/style-library/SKILL.md`), **`gsap`** (`.claude/skills/gsap/SKILL.md`), **`hyperframes-registry`** (`.claude/skills/hyperframes-registry/SKILL.md`) e **`media-use`** (`.claude/skills/media-use/SKILL.md`)
- **Se `style.source === "lemo-opuscar"` ou `"lemo-my-styles"` (Modo Híbrido):** leia também o `STYLE.md` do estilo escolhido (`~/lemo-opuscar/styles/<slug>/STYLE.md` ou `~/lemo-my-styles/<slug>/STYLE.md`) para usar sua linguagem visual (paleta, tipografia, materiais, ritmo e movimentos característicos) nas telas explicativas, B-rolls animados, split-screens e cards do vídeo HyperFrames!
- Consulte também `MOTION_PHILOSOPHY.md`, `style-library/registry.json`, `style-templates/README.md` e `docs/TOOLS-AND-API-KEYS.md`.

### Passo A2 — Transcrição, cortes (> 0.35s) e montagem HTML/GSAP
1. **Projeto isolado:** Crie uma pasta de projeto (por exemplo via `npm run new-video -- <slug>` em `video-projects/<slug>/`), mantendo o vídeo bruto original preservado.
2. **Transcrição com word timestamps:** Verifique no `.env` e no ambiente local qual provedor está disponível (`ELEVENLABS_API_KEY` via `node scripts/transcribe-elevenlabs.mjs`, OpenAI Whisper, Whisper local ou `npx hyperframes transcribe`, conforme `docs/TOOLS-AND-API-KEYS.md`) e gere a transcrição em JSON com timestamps por palavra.
3. **Corte de pausas > 0.35s:** Execute o `cut-silences` com `--gap 0.35` sobre o vídeo selecionado e sua transcrição:
   ```bash
   node .claude/skills/cut-silences/scripts/cut-silences.mjs <transcript.json> \
     --gap 0.35 --video <video> --out-dir <out-dir> --output <silenced.mp4> --apply
   ```
   Use sempre o vídeo cortado **junto** com o transcript retemporizado (`*.silence-transcript.json`) nas etapas seguintes (e, se aplicável ao fluxo, revise repetições/erros com `cut-mistakes`).
4. **Montagem HTML/GSAP respeitando `edit-config.json`:**
   - **Formato:** Configure `data-width` / `data-height` e CSS para `1080x1920` (`9:16`) ou `1920x1080` (`16:9`).
   - **Estrutura de Layout:**
     - `dinamico`: alterne entre apresentador em tela cheia, tela dividida (split-screen com cards/imagens) e zooms/punch-ins sincronizados com a fala.
     - `foco-apresentador`: mantenha o apresentador em tela cheia com cards flutuantes, lower-thirds e legendas em regiões livres sem cobrir o rosto.
   - **Estilo Visual + Cor de Destaque:**
     - Se `style.source === "herk-edit-kit"`:
       - `dark-grid-glass`: base inspirada em `style-templates/dark-graph-paper-template` + `style-templates/left-glass-popout` e cards da `style-library/`.
       - `clean-tech`: estética clara tecnológica branca/azul com cards limpos e alto contraste.
       - `retro-pixel`: estética gamificada retrô/arcade com tipografia monoespaçada/pixel.
       - `corporate-contrast`: visual corporativo escuro de alto impacto com tipografia forte.
     - Se `style.source === "lemo-opuscar"` ou `"lemo-my-styles"`:
       - Aplique a estética definida no `STYLE.md` escolhido em todos os momentos de motion graphics, telas explicativas, diagramas, lower-thirds e full-screen takeovers (adaptando o visual do estilo para HTML/SVG/Canvas dentro do HyperFrames).
     - Aplique `accentColor` (padrão `#FF6B00`) como token CSS (`--accent`) nos destaques e legendas-chave, preservando legibilidade e harmonia com o estilo escolhido.
   - **Imagens extras (`assets/custom/`):** Se `customImages` tiver arquivos, copie-os ou referencie-os na pasta `assets/` do projeto e integre-os na linha do tempo.
   - **Observações (`notes`):** Cumpra todas as instruções escritas em `notes`.
   - Mantenha o GSAP local (`assets/gsap.min.js`), vídeos principais com áudio via sibling `<audio>` conforme o contrato do `hyperframes`, e animações 100% determinísticas vinculadas a `window.__timelines["<composition-id>"]`.

### Passo A3 — Validação, Preview e Entrega
1. Na pasta do projeto criado, rode:
   - `node ../../scripts/preflight.mjs .`
   - `npx hyperframes lint`
   - `npx hyperframes check --json`
2. Corrija quaisquer erros ou avisos relevantes de lint, layout, contraste ou sincronização (`node ../../scripts/validate-beat-sync.mjs .` se usar `data-anchor`).
3. Gere snapshots (`npx hyperframes snapshot`) para conferir visualmente os quadros principais.
4. Inicie `npx hyperframes preview` (fora do sandbox se o usuário for abrir no navegador) ou renderize o MP4 final com `npx hyperframes render --output out/<nome>.mp4` e verifique com `ffprobe` + extração de quadros antes de entregar.

---

## Fluxo B — `mode === "lemo-opuscar"` (Criar Vídeo em Código do Zero)

### Passo B1 — Carregar a skill `lemo-opuscar` e a biblioteca
1. Leia `.claude/skills/lemo-opuscar/SKILL.md`.
2. Execute o `setup.sh` da skill para garantir que `~/lemo-opuscar` está atualizado e verificar os pacotes instalados (no Windows PowerShell, use `"C:\Program Files\Git\bin\sh.exe" .claude/skills/lemo-opuscar/scripts/setup.sh`).
3. Leia os guias da biblioteca (`$LIB/AGENTS.md`, `$LIB/DIRECTOR.md`, `$LIB/TECHNIQUE.md`) e o `STYLE.md` completo do estilo escolhido:
   - Se `style.source === "lemo-opuscar"`: `$LIB/styles/<slug>/STYLE.md`
   - Se `style.source === "lemo-my-styles"`: `~/lemo-my-styles/<slug>/STYLE.md`

### Passo B2 — Reaproveitar o briefing preenchido na interface
Use diretamente as definições já salvas em `edit-config.json` (sem perguntar de novo o que já foi respondido):
- **Estilo:** `style.label` (`style.slug`)
- **Tema / Roteiro:** `topic`
- **Duração alvo:** `durationSeconds` segundos
- **Formato / Resolução:** `${format.width}x${format.height}` (`--size 1080x1920` se `9:16`, ou padrão `1920x1080` se `16:9`)
- **Voz / Idioma:** `voiceMode` (`pt-tts`, `en-kokoro`, `music-only` ou `custom-audio`). Se precisar dos pacotes opcionais `voice` ou `music`, rode `setup.sh deps voice` / `setup.sh deps music`.
- **Storyboard:** se `reviewStoryboard === true`, gere os quadros-chave do storyboard e **pare para aprovação do usuário** antes de renderizar o vídeo completo. Se `false`, siga direto até a entrega.
- **Cor de destaque, imagens/logos (`customImages`) e `notes`:** incorpore como insumos do cliente no tratamento (`TREATMENT.md`) e na produção.
- **Estilos marcados com `✦` (`needs` inclui `"image-generation"`):** verifique o gerador de imagens conforme `$LIB/AGENTS.md` antes de iniciar; se faltar, informe o usuário na rodada única de perguntas.

### Passo B3 — Produção e entrega na pasta de projetos
1. Crie o projeto isolado em `video-projects/<slug>/` (minúsculas, números e hífens), mantendo `TREATMENT.md`, `index.html`, `mix.py`, `build.sh`, `CREDITS` e o MP4 final organizados lá dentro.
2. Siga rigorosamente o pipeline do Lemo-Opuscar (`TREATMENT.md` antes de abrir `DEMO.md`, checagem de style frame, contact sheets com `still.mjs` + `sheet.py`, `readcheck.mjs`, render com `video.mjs`, mix de áudio e masterização via `mux.sh`).
3. Entregue o arquivo MP4 final e os demais artefatos listados em `$LIB/DIRECTOR.md` §11, informando os caminhos ao usuário.
