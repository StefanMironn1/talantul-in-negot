# Instalare

Ai nevoie de: Node.js 22.20 sau mai nou (`node -v`), Git, Google Chrome și Codex actualizat, conectat cu contul ChatGPT (imaginile se generează prin el, fără cheie API).

## 1. Pune kitul în proiect

Dezarhivează `kit-talantul.zip` direct în folderul `talantul-in-negot` (în Windows, la „Extract All” alege chiar folderul proiectului). Trebuie să ai `talantul-in-negot/PROMPT.md` și `talantul-in-negot/.codex/agents/`.

## 2. Ramură separată (site-ul real rămâne neatins)

```
git switch main
git pull
git switch -c redesign-carte
npm ci
```

## 3. Skill-uri

```
npx -y skills@latest add https://github.com/greensock/gsap-skills --agent codex --skill gsap-core gsap-timeline gsap-scrolltrigger gsap-react gsap-performance -y
npx -y skills@latest add https://github.com/cloudai-x/threejs-skills --agent codex --skill threejs-react-three-fiber threejs-performance threejs-shaders threejs-interaction threejs-asset-pipeline -y
```

`impeccable` este deja în proiect și `$imagegen` vine cu Codex.

## 4. Biblioteci

```
npm install "@react-three/postprocessing"
npm install -D sharp
```

## 5. Pornește

Deschide Codex în folderul proiectului (`codex` în terminal sau deschide folderul în aplicație) și acceptă „trust”. Verifică:

- `/mcp` arată `playwright` și `context7`
- când scrii `$` apar `impeccable`, `gsap-*`, `threejs-*`

Apoi scrie: `Citește PROMPT.md și urmează-l de la Etapa 1.`

## Dacă ceva nu merge

- Un server MCP nu pornește pe Windows: în `.codex/config.toml` pune `command = "cmd"` și `args = ["/c", "npx", "-y", "@playwright/mcp@latest"]` (la fel pentru context7).
- Playwright nu găsește browserul: `npx playwright install chrome`.
- Agenții nu pornesc: scrie explicit `Spawnează subagentul regizor`.
- Linkul de preview cere login pe telefon: intri cu contul Vercel.
