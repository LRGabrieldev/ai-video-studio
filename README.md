<p align="center">
  <img src="docs/assets/hero-banner.svg" alt="AI Video Studio — Herk Edit Kit, HyperFrames e Lemo-Opuscar" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-22%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 22+" />
  <img src="https://img.shields.io/badge/Python-3.11--3.13-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.11-3.13" />
  <img src="https://img.shields.io/badge/FFmpeg-7%2B-007808?style=for-the-badge&logo=ffmpeg&logoColor=white" alt="FFmpeg 7+" />
  <img src="https://img.shields.io/badge/HyperFrames-0.7.109-FF6B00?style=for-the-badge" alt="HyperFrames" />
  <img src="https://img.shields.io/badge/GSAP-3.14.2-88CE02?style=for-the-badge&logo=greensock&logoColor=black" alt="GSAP" />
  <img src="https://img.shields.io/badge/Three.js-WebGL2-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/Playwright-Headless-2EAD33?style=for-the-badge&logo=playwright&logoColor=white" alt="Playwright" />
  <img src="https://img.shields.io/badge/Licen%C3%A7a-MIT%20%2F%20Apache--2.0-38bdf8?style=for-the-badge" alt="Licença" />
</p>

<p align="center">
  <a href="#sobre-o-projeto">Sobre</a> •
  <a href="#interface-visual-local">Interface Visual</a> •
  <a href="#arquitetura-do-pipeline">Arquitetura</a> •
  <a href="#repositórios-e-tecnologias">Repositórios &amp; Stack</a> •
  <a href="#instalação-passo-a-passo">Instalação Completa</a> •
  <a href="#como-criar-seu-vídeo">Como Criar seu Vídeo</a> •
  <a href="#prompts-para-agentes-de-ia">Prompts para IA</a>
</p>

<p align="center">
  <img src="docs/assets/divider.svg" alt="" width="100%" />
</p>

## Sobre o Projeto

O **AI Video Studio** é um ambiente completo, **100% local e determinístico**, para produzir e editar vídeos profissionais usando agentes de IA (**Antigravity**, **Claude Code** e **Codex**).

Ele reúne três ecossistemas abertos em um único fluxo integrado, controlado por uma **interface visual no navegador (`localhost:4545`)**:

1. **Modo Edição de Vídeo Gravado (`Herk Edit Kit + HyperFrames`)**: recebe sua gravação bruta (`.mp4` / `.mov`), transcreve palavra por palavra localmente (`faster-whisper`), remove silêncios e erros/gagueiras com corte preciso em FFmpeg, e monta legendas, B-rolls, zoom/enquadramento e **406 cards animados em HTML + GSAP**.
2. **Modo Filme 100% em Código (`Lemo-Opuscar`)**: gera comerciais, explicativos e animações inteiras a partir de um roteiro em **99 estilos visuais** (como *Blueprint*, *Glass Product Render 3D*, *Watercolor*, *Ukiyo-e*, *Satellite Briefing*), com **Three.js / WebGL2 / Canvas 2D**, trilha sonora e foley procedurais em **NumPy / SciPy** e narração TTS local (**Kokoro / Edge TTS**).
3. **Modo Híbrido**: usa a linguagem visual (`STYLE.md`) de qualquer um dos 99 estilos do Lemo-Opuscar para criar telas explicativas, split-screens e gráficos animados dentro da edição do seu vídeo gravado no HyperFrames.

> **Zero API paga obrigatória:** todo o fluxo principal (transcrição, cortes, renderização HTML/WebGL2/3D, áudio procedural, TTS e masterização em `-14 LUFS`) roda na sua máquina. Chaves externas (ElevenLabs, Kie.ai, OpenAI, Gemini, HeyGen) são opcionais.

<p align="center">
  <img src="docs/assets/divider.svg" alt="" width="100%" />
</p>

## Interface Visual Local

A skill `editar-video` abre um painel web local (`http://localhost:4545`) onde você configura tudo visualmente — modo de produção, vídeo ou roteiro, formato (`9:16` Reels/Shorts ou `16:9` YouTube), layout, presets do Herk Edit Kit, busca interativa nos **99 estilos do Lemo-Opuscar**, cor de destaque e imagens extras — salvando um `edit-config.json` estruturado para o agente executar o pipeline automaticamente.

<p align="center">
  <img src="docs/assets/studio-ui-demo.gif" alt="Demonstração animada da interface visual local editar-video" width="96%" />
</p>

<p align="center">
  <img src="docs/assets/divider.svg" alt="" width="100%" />
</p>

## Arquitetura do Pipeline

<p align="center">
  <img src="docs/assets/architecture-pipeline.svg" alt="Arquitetura completa do pipeline de vídeo" width="100%" />
</p>

<p align="center">
  <img src="docs/assets/divider.svg" alt="" width="100%" />
</p>

## Repositórios e Tecnologias

### 1. Repositórios que compõem este estúdio

| Repositório | Link | Licença | Função no Estúdio |
| --- | --- | --- | --- |
| **ai-video-studio** *(este repo)* | https://github.com/LRGabrieldev/ai-video-studio | MIT + Notices | Workspace unificado com a interface `editar-video`, scripts, validadores e skills prontas. |
| **Herk Edit Kit** *(base upstream)* | https://github.com/nateherkai/herk-edit-kit | MIT / Use Permission | Pipeline de edição talking-head (long-form & short-form), cortes por transcrição, 406 cards (`style-library/`) e templates (`style-templates/`). |
| **HyperFrames** | https://github.com/heygen-com/hyperframes | Apache-2.0 | Motor de vídeo baseado em HTML/CSS/GSAP (`hyperframes@0.7.109`), Studio de preview, linter de layout/contraste WCAG e 11 skills oficiais ([skills-lock.json](skills-lock.json)). |
| **Lemo-Opuscar** *(biblioteca externa)* | https://github.com/lemomo-ai/lemo-opuscar | Ver repo upstream | Biblioteca clonada em `~/lemo-opuscar` com **99 estilos cinematográficos em código**, renderizador multi-worker em Playwright, DSP de áudio/foley e módulo TTS/ASR. |
| **Google Fonts & Inter** | https://github.com/google/fonts · https://github.com/rsms/inter | SIL OFL 1.1 | Fontes abertas baixadas localmente em cada projeto para renderização 100% determinística e offline. |

### 2. Stack tecnológica completa por camada

| Camada | Tecnologias | Onde é usada |
| --- | --- | --- |
| **Runtimes & CLI** | Node.js `>= 22`, npm, Python `3.11–3.13`, `uv` / `venv`, Git, Git Bash (`sh`) | Orquestração de scripts, instalação de dependências e automação `build.sh` / `mux.sh`. |
| **Interface Local** | Servidor HTTP nativo Node.js (`ui-server.js`, porta `4545`), HTML/CSS/JS Vanilla | Seleção visual de modo, formato, estilo e geração do `edit-config.json`. |
| **Composição & Animação** | HTML5, CSS3 (tokens & glassmorphism), SVG, **GSAP `3.14.2`**, **Three.js `^0.170.0`**, WebGL2, Shaders GLSL, Canvas 2D | Motion graphics determinísticos (`window.__timelines`) no HyperFrames e cenas 2D/3D PBR no Lemo-Opuscar. |
| **Renderização Headless** | **HyperFrames CLI** (`puppeteer-core`, Hono, esbuild, PostCSS, Sharp, Fontkit, `onnxruntime-node`) e **Playwright** (`playwright-core` + `chromium-headless-shell`) | Captura determinística frame a frame sem drift e preview interativo no navegador. |
| **Vídeo & Pós-Produção** | **FFmpeg `7+`**, **FFprobe** | Cortes de silêncio/erros, muxing H.264 + AAC 48 kHz, normalização `loudnorm` (`-14 LUFS`, `-1.5 dBTP`) e extração de frames para auditoria. |
| **Áudio Procedural & Visão** | **NumPy**, **SciPy**, **SoundFile**, **SoXr**, **Pillow**, **fontTools**, **Numba** *(opcional)* | Síntese de trilhas e foley em Python (`mix.py`, `score.py`), ducking sob voz e contact sheets (`sheet.py`). |
| **Transcrição (ASR) & Voz (TTS)** | **`faster-whisper`** (`av<19`), **`kokoro-onnx`**, **`edge-tts`** | Transcrição local com timestamps por palavra (PT-BR/EN) e narração sintética. |
| **QA & Validação** | `node --test`, `preflight.mjs`, `validate-plan.mjs`, `validate-footage.mjs`, `hyperframes lint / check --json`, `readcheck.mjs` | Verificação de sincronia, contraste WCAG AA, overflow, cobertura de cena e ausência de frames pretos. |

<p align="center">
  <img src="docs/assets/divider.svg" alt="" width="100%" />
</p>

## Instalação Passo a Passo

<p align="center">
  <img src="docs/assets/terminal-quickstart.svg" alt="Fluxo rápido de instalação no terminal" width="96%" />
</p>

Siga os passos abaixo na ordem para montar um ambiente idêntico ao meu, instalando as ferramentas de sistema e as dependências de cada repositório.

> ### Importante: mesmo baixando direto do GitHub (ZIP ou `git clone`), você ainda precisa instalar dependências!
>
> O GitHub guarda apenas o **código-fonte, skills, templates e scripts** (~8 MB) — pastas pesadas como `node_modules/`, ambientes Python `.venv/`, binários do navegador e modelos de IA **não vêm no download**. Veja o resumo do que já vem pronto e do que precisa ser baixado na sua máquina:
>
> | Item | Já vem no ZIP / Clone? | O que você precisa fazer |
> | --- | :---: | --- |
> | Skills, scripts, UI `editar-video`, 406 cards e templates | ✅ Sim | Nada — já estão prontos na pasta extraída. |
> | **Node.js 22+**, **FFmpeg 7+** (`ffmpeg`/`ffprobe`) e **Chrome** | ❌ Não | Instalar no sistema (**Passo 1**). Obrigatórios para rodar qualquer vídeo. |
> | **Pacotes Node** (`HyperFrames`, `GSAP`, `Playwright`, `Puppeteer`) | ❌ Não | Rodar `npm ci` dentro da pasta extraída (**Passo 2**). Obrigatório mesmo baixando o ZIP. |
> | **Python 3.11–3.13** + **`faster-whisper`** *(transcrição local PT-BR)* | ❌ Não | Instalar apenas se quiser transcrever grátis na sua máquina (o modelo Whisper ~500 MB baixa sozinho no 1º uso). |
> | **Lemo-Opuscar** *(99 estilos em código + Three.js + NumPy/SciPy + Kokoro)* | ❌ Não | Instalar apenas se quiser criar filmes 100% em código (**Passo 3**, via script automático ou ZIP à parte). |
> | **Git** *(+ Git Bash no Windows)* | ❌ Não | **Opcional** para editar vídeos gravados (funciona 100% pelo ZIP). Recomendado para o `setup.sh`/`mux.sh` do Lemo-Opuscar. |

### Passo 1 — Instalar Pré-requisitos de Sistema

- **Mínimo para editar vídeos gravados (baixando o ZIP, sem Git):** **Node.js 22+**, **FFmpeg 7+** (com `ffprobe`) e **Google Chrome / Chromium**.
- **Completo (incluindo transcrição local `faster-whisper` e filmes 100% em código `Lemo-Opuscar`):** adicione **Python 3.11–3.13** (ou **uv**) e **Git** (no Windows, o Git traz o **Git Bash**, necessário para os scripts `.sh` do Lemo-Opuscar).

<details open>
<summary><strong>Windows (PowerShell com winget)</strong></summary>

```powershell
# 1. Node.js 22+, Git (inclui Git Bash), FFmpeg 7+, Python 3.12 e uv
winget install OpenJS.NodeJS.LTS
winget install Git.Git
winget install Gyan.FFmpeg
winget install Python.Python.3.12
winget install astral-sh.uv

# Reabra o PowerShell para atualizar o PATH e valide:
node -v
ffmpeg -version
ffprobe -version
python --version
uv --version
```

</details>

<details>
<summary><strong>macOS (Homebrew)</strong></summary>

```bash
brew install node@22 git ffmpeg python@3.12 uv

# Valide no terminal:
node -v && ffmpeg -version | head -n 1 && python3 --version && uv --version
```

</details>

<details>
<summary><strong>Linux (Ubuntu / Debian)</strong></summary>

```bash
sudo apt update
sudo apt install -y git ffmpeg python3.12 python3.12-venv curl

# Node.js 22+ (via NodeSource ou nvm) e uv
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
curl -LsSf https://astral.sh/uv/install.sh | sh
```

</details>

> **Por que Python 3.11–3.13?** O pacote `kokoro-onnx` (tier `voice` do Lemo-Opuscar) exige Python `< 3.14`. Instalando `uv`, o próprio script do Lemo-Opuscar cria automaticamente o `.venv` em Python `3.12`.

---

### Passo 2 — Baixar este Repositório (ZIP ou Git) e Instalar Herk Edit Kit + HyperFrames

Você pode obter o projeto de **duas formas** — ambas exigem rodar `npm ci` depois para baixar **HyperFrames `0.7.109`**, **GSAP `3.14.2`** e **Playwright**:

#### Opção A — Via Git *(recomendado para facilitar atualizações)*

```bash
git clone https://github.com/LRGabrieldev/ai-video-studio.git
cd ai-video-studio
```

#### Opção B — Baixando o ZIP direto do GitHub *(sem precisar instalar Git)*

1. Acesse https://github.com/LRGabrieldev/ai-video-studio, clique no botão verde **Code** → **Download ZIP** *(ou baixe direto por [este link](https://github.com/LRGabrieldev/ai-video-studio/archive/refs/heads/main.zip))*.
2. Extraia o arquivo `ai-video-studio-main.zip` em uma pasta simples, **sem espaços nem acentos** no caminho *(ex.: `C:\projetos\ai-video-studio` no Windows ou `~/projetos/ai-video-studio` no macOS/Linux)*.
3. Abra o terminal (**PowerShell** no Windows ou **Terminal** no macOS/Linux) dentro da pasta extraída:

```bash
cd ai-video-studio-main
```

#### Depois de clonar OU extrair o ZIP, instale as dependências Node *(obrigatório)*:

```bash
# 1. Instala exatamente as versões testadas de HyperFrames, GSAP e Playwright (cria node_modules/)
npm ci

# 2. Valida Node 22+, FFmpeg, ffprobe e gera o arquivo .env (vazio) a partir de .env.example
npm run setup

# 3. Diagnostica o navegador/Chrome usado pelo HyperFrames
npx hyperframes doctor

# 4. (Opcional) Instala o binário Chromium do Playwright caso use website-to-hyperframes
npx playwright install chromium

# 5. Valida a suíte de testes de corte e short-form
npm test
```

> **Pronto para editar vídeos gravados!** Mesmo tendo baixado apenas o ZIP (sem Git e sem o Passo 3), após `npm ci` você já pode abrir a interface visual com `npm run studio`, rodar `npm run demo` ou editar seus vídeos gravados com HyperFrames + GSAP.
>
> **Teste rápido sem gravação nem chave de API:** rode `npm run demo`, entre em `video-projects/demo` e execute `npx hyperframes preview` ou `npx hyperframes render --quality draft --output renders/demo.mp4`.

---

### Passo 3 — Instalar o Repositório Lemo-Opuscar *(opcional — somente para os 99 Estilos em Código)*

O Lemo-Opuscar fica fora desta pasta (em `~/lemo-opuscar`) porque possui seus próprios scripts de renderização, dependências 3D e ambiente Python isolado (`.venv`). Ele é dividido em **3 camadas (tiers)** de dependências:

| Tier | O que instala | Quando usar |
| --- | --- | --- |
| **`core`** *(obrigatório)* | **Node:** `playwright-core`, `three`, `chromium-headless-shell` <br> **Python (`.venv`):** `numpy`, `scipy`, `soundfile`, `soxr`, `pillow`, `fonttools` | Renderização de quadros/vídeos 2D & 3D, foley/trilha procedural, legendas `.srt` e contact sheets. |
| **`voice`** *(altamente recomendado)* | **Python (`.venv`):** `kokoro-onnx` (+ pesos `kokoro-v1.0.onnx` e `voices-v1.0.bin`), `edge-tts`, `faster-whisper`, `av<19` | Transcrição local (`faster-whisper`) em PT-BR/EN e narração TTS local/online. |
| **`music`** *(opcional)* | **Python (`.venv`):** `numba` | Síntese física de instrumentos dedilhados (`core/audio/pluck.py`). |

#### Opção A — Instalação automática via `setup.sh` *(usa Git + sparse-checkout — mais leve e rápida)*

**No macOS / Linux / Git Bash:**
```bash
# 1. Clona (ou atualiza) ~/lemo-opuscar e verifica ferramentas
sh .agents/skills/lemo-opuscar/scripts/setup.sh

# 2. Instala dependências core + voice (inclui Three.js, Playwright, NumPy/SciPy, faster-whisper e Kokoro)
sh .agents/skills/lemo-opuscar/scripts/setup.sh deps voice

# 3. (Opcional) Adiciona o tier music (Numba)
sh .agents/skills/lemo-opuscar/scripts/setup.sh deps voice music
```

**No Windows (PowerShell, usando o Git Bash incluído no Git):**
```powershell
# 1. Clona (ou atualiza) ~/lemo-opuscar
& "C:\Program Files\Git\bin\sh.exe" .agents/skills/lemo-opuscar/scripts/setup.sh

# 2. Instala core + voice (leva alguns minutos apenas na primeira execução)
& "C:\Program Files\Git\bin\sh.exe" .agents/skills/lemo-opuscar/scripts/setup.sh deps voice
```

#### Opção B — Instalação manual do Lemo-Opuscar via ZIP *(sem usar Git)*

Se você não quiser usar `git` nem para o Lemo-Opuscar:

1. Baixe o ZIP de https://github.com/lemomo-ai/lemo-opuscar/archive/refs/heads/main.zip.
2. Extraia e **renomeie** a pasta extraída (`lemo-opuscar-main`) para `lemo-opuscar` dentro da sua pasta pessoal (`~/lemo-opuscar` no macOS/Linux ou `%USERPROFILE%\lemo-opuscar` no Windows).
3. Dentro da pasta `lemo-opuscar`, instale as dependências Node, o Chromium headless e o ambiente Python:

```bash
cd ~/lemo-opuscar   # Windows PowerShell: cd "$env:USERPROFILE\lemo-opuscar"

# 1. Dependências Node (Three.js + Playwright Core) e Chromium headless
npm install
node node_modules/playwright-core/cli.js install chromium-headless-shell

# 2. Ambiente Python 3.11–3.13 + pacotes core e voice
python -m venv .venv

# Ative o .venv e instale os pacotes (macOS/Linux):
.venv/bin/pip install -r requirements.txt -r requirements-voice.txt

# No Windows (PowerShell), use:
# .venv\Scripts\pip.exe install -r requirements.txt -r requirements-voice.txt
```

> **Notas para quem instala o Lemo-Opuscar via ZIP:**
> - Os modelos de voz offline do **Kokoro** (`kokoro-v1.0.onnx` e `voices-v1.0.bin`) são baixados por `sh tools/fetch.sh voice` (se você usar narração própria ou `edge-tts`, não precisa deles).
> - Os scripts de masterização final (`core/render/mux.sh`) e `build.sh` são shell scripts POSIX; no Windows, ter o **Git Bash** (ou **WSL**) instalado facilita executá-los, embora o agente também consiga chamar o `ffmpeg` diretamente pelo PowerShell.

> **Dica:** Para consultar o código de referência de um estilo específico após escrever seu `TREATMENT.md` (na instalação via Git), baixe somente aquele demo sob demanda com:
> `sh .agents/skills/lemo-opuscar/scripts/setup.sh demo blueprint`
> Você também pode salvar seus próprios estilos customizados em `~/lemo-my-styles/<slug>/` — eles aparecem automaticamente na interface visual!

---

### Passo 4 — Transcrição 100% Local e Gratuita (`faster-whisper`)

Se você instalou o tier `voice` do Passo 3, o **`faster-whisper`** já está pronto dentro do ambiente virtual de `~/lemo-opuscar/.venv`! Ele gera a transcrição JSON com **timestamps por palavra** e filtro **VAD** (em português ou inglês) sem gastar créditos de API.

Exemplo de como transcrever um vídeo localmente para o formato aceito pelos scripts de corte (`cut-silences.mjs` e `cut-mistakes`):

```python
import json
from faster_whisper import WhisperModel

video = "video-projects/meu-video/assets/raw.mp4"
model = WhisperModel("small", device="cpu", compute_type="int8")
segments, info = model.transcribe(video, language="pt", word_timestamps=True, vad_filter=True)

words = []
texts = []
for seg in segments:
    texts.append(seg.text.strip())
    for w in seg.words or []:
        words.append({"text": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)})

payload = {
    "text": " ".join(texts),
    "audio_duration_secs": round(info.duration, 3),
    "words": words,
}
with open("video-projects/meu-video/assets/raw.json", "w", encoding="utf-8") as f:
    json.dump(payload, f, ensure_ascii=False, indent=2)
```

*(Caso prefira não instalar o Lemo-Opuscar, basta criar um venv local com `pip install faster-whisper "av<19"` ou usar `npx hyperframes transcribe`.)*

---

### Passo 5 — APIs Externas Opcionais (`.env`)

O arquivo [.env.example](.env.example) lista as integrações opcionais suportadas pelas skills. **Deixe em branco tudo o que você não usar:**

| Variável | Serviço | Para que serve (opcional) |
| --- | --- | --- |
| `ELEVENLABS_API_KEY` | [ElevenLabs](https://elevenlabs.io/app/settings/api-keys) | Transcrição Scribe (`npm run transcribe`), TTS e SFX (`motion-showreel/scripts/sfx.mjs`). |
| `KIE_API_KEY` | [Kie.ai](https://docs.kie.ai/) | Geração de B-roll em vídeo (Kling), imagens (Seedream) e música (Suno). |
| `OPENAI_API_KEY` | [OpenAI](https://platform.openai.com/api-keys) | Alternativa em nuvem via Whisper API (`whisper-1`). |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) | Descrições visuais em `website-to-hyperframes`, Gemini TTS e Lyria em `media-use`. |
| `GROQ_API_KEY` | [Groq](https://console.groq.com/keys) | Transcrição alternativa rápida via Groq Whisper. |
| *(login CLI)* | [HeyGen / HyperFrames](https://developers.heygen.com/cli) | Catálogo gratuito de músicas/assets e vozes via `npx hyperframes auth login`. |

Consulte [docs/TOOLS-AND-API-KEYS.md](docs/TOOLS-AND-API-KEYS.md) para detalhes completos de cada provedor.

<p align="center">
  <img src="docs/assets/divider.svg" alt="" width="100%" />
</p>

## Como Criar seu Vídeo

### Caminho 1 — Interface Visual Interativa *(mais rápido)*

Inicie o servidor local do estúdio:

```bash
npm run studio
# equivale a: node .agents/skills/editar-video/ui-server.js
```

1. O navegador abre automaticamente em **`http://localhost:4545`**.
2. Escolha entre **Editar Vídeo Gravado** (escaneia `.mp4` / `.mov` em `raw-media/` e `assets/`) ou **Criar Vídeo em Código do Zero**.
3. Selecione o formato (`9:16` ou `16:9`), o layout, o estilo visual (presets Herk Edit Kit ou busca nos 99 estilos Lemo-Opuscar), a cor de destaque e observações.
4. Clique em **Iniciar** — a interface grava o `edit-config.json` na raiz e encerra automaticamente para o agente assumir a produção.

---

### Caminho 2 — Pipeline Manual de Edição de Vídeo Gravado (Herk Edit Kit + HyperFrames)

```bash
# 1. Crie uma pasta isolada (preserva o vídeo bruto original)
npm run new-video -- meu-reel

# 2. Coloque sua gravação em:
#    video-projects/meu-reel/assets/raw.mp4

# 3. Transcreva para raw.json (via faster-whisper local ou ElevenLabs: npm run transcribe -- video-projects/meu-reel/assets/raw.mp4)

# 4. Corte silêncios (> 0.35s) gerando silenced.mp4 + raw.silence-transcript.json
node .agents/skills/cut-silences/scripts/cut-silences.mjs \
  video-projects/meu-reel/assets/raw.json \
  --gap 0.35 \
  --video video-projects/meu-reel/assets/raw.mp4 \
  --out-dir video-projects/meu-reel/assets \
  --output video-projects/meu-reel/assets/silenced.mp4 \
  --apply

# 5. Detecte candidatos de erro/gagueira/retake na timeline já cortada
node .agents/skills/cut-mistakes/scripts/find-cut-candidates.mjs \
  video-projects/meu-reel/assets/raw.silence-transcript.json \
  --out-dir video-projects/meu-reel/assets

# 6. Após revisar e salvar approved-cuts.json, aplique os cortes finais
node .agents/skills/cut-mistakes/scripts/apply-cuts.mjs \
  video-projects/meu-reel/assets/raw.silence-transcript.json \
  --cuts video-projects/meu-reel/assets/approved-cuts.json \
  --video video-projects/meu-reel/assets/silenced.mp4 \
  --out-dir video-projects/meu-reel/assets \
  --output video-projects/meu-reel/assets/clean.mp4 \
  --apply

# 7. Valide, pré-visualize no HyperFrames Studio e renderize o MP4 final
node scripts/preflight.mjs video-projects/meu-reel
cd video-projects/meu-reel
npx hyperframes lint
npx hyperframes check --json
npx hyperframes preview
npx hyperframes render --output renders/meu-reel.mp4
```

---

### Caminho 3 — Pipeline de Filme 100% em Código (Lemo-Opuscar)

Para criar um comercial ou explicativo autoral (como *Blueprint* em WebGL2 ou *Glass Product Render* em Three.js 3D) em `video-projects/meu-filme/`:

1. **Tratamento (`TREATMENT.md`)**: defina roteiro, paleta, tipografia, estrutura de planos, trilha e eventos sonoros seguindo `$LIB/styles/<slug>/STYLE.md`.
2. **Cenas em Código (`index.html` + `main.js`)**: implemente o filme determinístico usando `window.__at(t)` (Canvas 2D, SVG, WebGL2 ou Three.js).
3. **Áudio & Legendas (`subs.py`, `music/score.py`, `mix.py`)**: gere legendas `.srt`, trilha/foley procedural com NumPy/SciPy e mix com ducking de voz em `out/mix.wav`.
4. **Validação, Render Multi-Worker e Masterização (`build.sh`)**:

```bash
LIB="$HOME/lemo-opuscar"
HERE="$(pwd)/video-projects/meu-filme"

# 1. Exportar eventos sonoros e validar leitura/legibilidade
node "$LIB/core/render/events.mjs" "$HERE" --size 1080x1920 --out "$HERE/events.json"
node "$LIB/core/render/readcheck.mjs" "$HERE" --size 1080x1920

# 2. Gerar contact sheet de keyframes para inspeção visual antes do render longo
node "$LIB/core/render/still.mjs" "$HERE" 2 10 20 35 --size 1080x1920

# 3. Renderizar vídeo em paralelo (workers Playwright) e masterizar áudio em -14 LUFS
node "$LIB/core/render/video.mjs" "$HERE" --size 1080x1920 --fps 24 --workers 3 --out "$HERE/out/video24.mp4"
sh "$LIB/core/render/mux.sh" "$HERE/out/video24.mp4" "$HERE/out/mix.wav" "$HERE/meu-filme.mp4" 24 4
```

<p align="center">
  <img src="docs/assets/divider.svg" alt="" width="100%" />
</p>

## Prompts para Agentes de IA

Abra esta pasta no **Antigravity**, **Claude Code** ou **Codex** e copie um dos prompts abaixo:

<details open>
<summary><strong>1. Abrir a interface visual para configurar qualquer vídeo</strong></summary>

> Use a skill `editar-video` para abrir a interface no navegador. Aguarde eu escolher o modo, estilo e formato e depois produza o vídeo completo seguindo o `edit-config.json`.

</details>

<details>
<summary><strong>2. Editar um Reel / YouTube Short (9:16) a partir de vídeo gravado</strong></summary>

> Use `short-form-edit` para editar minha gravação em `raw-media/meu-video.mp4` no formato 9:16. Transcreva localmente com `faster-whisper` em português, corte pausas > 0.35s, me mostre os cortes de erros antes de aplicar, adicione motion graphics sincronizados e valide com `hyperframes check --json` e `ffprobe`.

</details>

<details>
<summary><strong>3. Editar um vídeo longo de YouTube (16:9) com cards da Style Library</strong></summary>

> Use `edit-video` na gravação `raw-media/aula.mp4`. Remova silêncios e erros, planeje os beats visuais com `video-storytelling` usando o estilo dark graph paper + cards da `style-library`, revise no Studio e renderize o draft verificado.

</details>

<details>
<summary><strong>4. Criar um comercial 100% em código com Lemo-Opuscar</strong></summary>

> Use `lemo-opuscar` no estilo `blueprint` (ou `glass-product-render`) para criar um comercial de 45 segundos em 9:16 apresentando [seu produto/serviço]. Escreva o `TREATMENT.md`, gere trilha e foley procedurais em Python, valide com `readcheck.mjs` + contact sheets e entregue o MP4 final masterizado em -14 LUFS.

</details>

<p align="center">
  <img src="docs/assets/divider.svg" alt="" width="100%" />
</p>

## Estrutura do Projeto & Catálogo de Skills

```text
ai-video-studio/
├── .agent/skills/editar-video/     # Interface visual local (ui-server.js + catálogo 99 estilos)
├── .agents/skills/                 # 23 skills prontas (Antigravity / Codex)
├── .claude/skills/                 # Skills canônicas sincronizáveis (Claude Code)
├── docs/                           # Guias de workflow, playbook, short-form, API keys e assets do README
├── examples/                       # Starter sintético + fixtures de teste (sem mídia privada)
├── licenses/                       # Licenças upstream (HyperFrames Apache-2.0 e Pipeline Permission)
├── scripts/                        # setup, new-video, preflight, validate-beat-sync, transcribe, check-kit
├── style-library/                  # 406 cards motion-graphics (01-vox-explainer, 02-kallaway, registry.json)
├── style-templates/                # Templates de cena (dark-graph-paper, left-glass-popout)
├── tests/                          # Testes automatizados (editing.test.mjs, short-form.test.mjs)
├── AGENTS.md / CLAUDE.md           # Guia operacional compartilhado entre agentes
├── MOTION_PHILOSOPHY.md            # Gramática de ritmo, câmera e transições
└── package.json                    # Scripts npm e dependências fixadas (HyperFrames, GSAP, Playwright)
```

### Principais Skills Incluídas

| Categoria | Skills |
| --- | --- |
| **Orquestração & UI** | `editar-video`, `edit-video`, `short-form-edit`, `make-a-video`, `lemo-opuscar`, `motion-showreel` |
| **Edição Baseada em Fala** | `cut-silences`, `cut-mistakes` |
| **Direção Visual & Motion** | `video-storytelling`, `hyperframes-video-beats`, `style-library`, `style-sampling`, `gsap` |
| **Motor HyperFrames & Mídia** | `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `slideshow` |
| **Importação & Engenharia Reversa** | `website-to-hyperframes`, `figma`, `reverse-any-video`, `remotion-to-hyperframes` |

<p align="center">
  <img src="docs/assets/divider.svg" alt="" width="100%" />
</p>

## Checklist de Qualidade (Antes de Publicar)

- **Integridade do projeto:** `node scripts/preflight.mjs video-projects/<slug>` e `npm run validate:short-form -- video-projects/<slug>` (para Reels/Shorts).
- **Linter + Runtime + Contraste WCAG:** `npx hyperframes check --json` dentro da pasta do projeto (`0` erros de layout, contraste e runtime).
- **Legibilidade (Lemo-Opuscar):** `node "$LIB/core/render/readcheck.mjs"` + inspeção visual de `still.mjs` / contact sheets.
- **Auditoria do MP4 final:** conferir streams, FPS exato, ausência de drift e loudness (`-14 LUFS` / `-1.5 dBTP`) via `ffprobe` e `ffmpeg -af loudnorm`.

---

## Privacidade, Licenças e Créditos

- **Privacidade por padrão:** o [.gitignore](.gitignore) bloqueia automaticamente `video-projects/`, `raw-media/`, `assets/`, `renders/`, `edit-config.json`, `.env`, vídeos (`.mp4`, `.mov`), áudios (`.wav`, `.mp3`, `.m4a`) e caches locais — garantindo que suas gravações, projetos de clientes e chaves nunca vazem para o Git.
- **Créditos & Licenças Upstream:**
  - Base de edição, templates e cards: **Herk Edit Kit** por Nate Herk — [LICENSE](LICENSE) (MIT) e [licenses/PIPELINE-USE-PERMISSION.txt](licenses/PIPELINE-USE-PERMISSION.txt).
  - Motor de composição HTML → vídeo e skills oficiais: **HyperFrames** por HeyGen — [licenses/HYPERFRAMES-LICENSE](licenses/HYPERFRAMES-LICENSE) (Apache-2.0).
  - Biblioteca de 99 estilos cinematográficos em código: **Lemo-Opuscar** — https://github.com/lemomo-ai/lemo-opuscar.
  - Avisos de terceiros (GSAP, Google Fonts e referências estéticas): [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
