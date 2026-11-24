# Áudio de referência

Arquivos de escuta, **não** recursos do jogo: o jogo continua 100% procedural e estes WAVs não entram no build (estão fora de `src/`).

| Arquivo | O que é | Como foi gerado |
|---|---|---|
| `torre-semente-7.wav` | "Perigo na Torre", 96 BPM, 16 compassos (40 s), semente 7 | `npx vite-node scripts/renderTrack.ts torre docs/audio/torre-semente-7.wav 16 7` |

Aproximação para escuta: sem reverb nem o filtro da cadeia de saída do jogo. Para julgar o som de verdade, toque a fase 4 (Escadaria da Torre).
