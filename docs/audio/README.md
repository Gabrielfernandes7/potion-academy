# Áudio de referência

Arquivos de escuta, **não** recursos do jogo: o jogo continua 100% procedural e estes WAVs não entram no build (estão fora de `src/`).

| Arquivo | O que é | Como foi gerado |
|---|---|---|
| `torre-semente-7.wav` | "Perigo na Torre", 96 BPM, 16 compassos (40 s), semente 7 | `npx vite-node scripts/renderTrack.ts torre docs/audio/torre-semente-7.wav 16 7` |
| `retorno-semente-7.wav` | "Volta para Casa", 72 BPM, harpa e flauta, 16 compassos (53 s) | `npx vite-node scripts/renderTrack.ts retorno docs/audio/retorno-semente-7.wav 16 7` |
| `belladona-semente-7.wav` | "Valsa de Belladona", 88 BPM em 3/4, cravo, 16 compassos (33 s) | `npx vite-node scripts/renderTrack.ts belladona docs/audio/belladona-semente-7.wav 16 7` |

Aproximação para escuta: sem reverb nem o filtro da cadeia de saída do jogo. Para julgar o som de verdade, toque a fase 5 (Torre), o Duelo com Belladona ou uma fase do Retorno.
