# Trilhas com identidade: arquitetura do piloto

> **Em uma frase:** em vez de sortear notas dentro de uma escala, cada trilha passa a ser um motivo composto e escrito como dados, com variação controlada e timbres próprios. O piloto cobre Torre, Retorno e Belladona.

Proposta aprovada; o piloto está implementado (ver "Ordem de entrega").

## Diagnóstico (verificado no código)

- `src/audio/tracks.ts` sorteia cada nota (`generateBar`) dentro de uma escala. A variação vem só do sorteio, não de motivos.
- Seis faixas: `nocturno` (menu e carta), `alambique`, `ecos`, `duelo`, `jardim` e `vesperas` (final).
- Ecos aparece em 9 das 20 fases; `duelo` nas 4 fases finais de capítulo; `jardim` em todo o Retorno.
- Timbres: `synth.ts` usa só senoide e triângulo, com envelopes lentos.
- Andamentos entre 54 e 80 BPM, todos lentos.
- O teste `tests/tracks.test.ts` confere andamento e registro, mas não confere se duas faixas soam diferentes.

## Piloto: o que muda

| Alvo | Identidade | Andamento | Timbre principal | Motivo |
|---|---|---|---|---|
| Torre (perigo) | ostinato tenso em modo frígio, pulsação marcada | 96 | cordas pinçadas (Karplus-Strong) e tambor de ruído filtrado | célula de 3 notas repetida com um salto de segunda menor |
| Retorno (esperança) | melodia maior, ascendente, com resolução na tônica | 72 | harpa (Karplus-Strong) e flauta | frase de 4 compassos que sobe e pousa na tônica |
| Belladona (duelo elegante) | cravo em compasso ternário, melodia sinuosa | 88 | cravo (pulso curto com brilho) | tema de 8 compassos em menor, com cromatismo ascendente |

Os três são diferentes em andamento, em compasso, em timbre e em contorno melódico, e isso precisa ser verificável por teste.

## Arquitetura proposta

1. **Motivos como dados.** Cada trilha vira um objeto com `motivo` (lista de `{ grau, duração, pausa }`), `variações` (inversão, retrogrado, transposição por grau) e `ordem` (qual variação em cada compasso). O sorteio sai do caminho: a semente escolhe só entre variações já escritas.
2. **Timbres separados.** Um módulo `audio/instruments.ts` com um timbre por função: `pluckString` (Karplus-Strong), `harpsichord`, `drum`. Cada um é uma fábrica de nós do WebAudio, sem regra de jogo. Os timbres atuais de `synth.ts` continuam para o que já existe.
3. **Trilha pura.** `tracks.ts` continua sem Phaser nem WebAudio: gera eventos (`NoteEvent`) a partir da trilha e da semente. Isso mantém os testes simples.
4. **Contrato de trilha.** `tests/tracks.test.ts` ganha: cada trilha do piloto tem andamento, compasso e timbre distintos; o motivo tem ao menos uma variação; duas sementes geram eventos diferentes mas com o mesmo contorno.
5. **Escuta fora do jogo.** Um script de desenvolvimento (`scripts/renderTrack.ts`) renderiza cada trilha com `OfflineAudioContext` e grava um WAV em `scratchpad`, para você ouvir no seu player.

## Adaptação das fases

- `SCENE_TRACKS` e `STAGES[].track` continuam como estão para as partes que não são do piloto. As fases da Torre, do Retorno e o duelo da Belladona passam a apontar para as trilhas novas.
- Vale, Biblioteca e Observatório continuam com as faixas atuais até o próximo ciclo.

## Riscos

- **Clipping e vozes.** Karplus-Strong usa poucos nós por nota, mas um acorde com cinco cordas soando ao mesmo tempo pode passar de 16 vozes no celular. Medição antes de fechar: contar nós ativos e checar `AnalyserNode` em pico.
- **Mudança de trilha no meio.** Trocar de trilha continua com fade. A sincronia por compasso fica para o próximo ciclo, pois exige o relógio do `AudioContext` no agendador.
- **Agendador.** `LOOKAHEAD_S` e o `setInterval` não mudam. Só se houver problema medido.
- **Sensação.** Nenhum teste confirma que a Torre soa tensa. Isso depende de você ouvir os WAVs.

## Arquivos que serão tocados

- Novos: `src/audio/instruments.ts`, `scripts/renderTrack.ts`, `docs/27-trilhas-piloto.md` (este).
- Alterados: `src/audio/tracks.ts`, `src/audio/sounds.ts` (apenas o timbre escolhido), `src/game/stages/chapters/tower.ts`, `src/game/stages/chapters/return.ts`, `src/game/entities/bosses/` (faixa da Belladona), `tests/tracks.test.ts`.
- Não alterados nesta rodada: `AudioEngine.ts` (agendador), `synth.ts`.

## Ordem de entrega

1. Aprovação deste documento. (feito)
2. Karplus-Strong e a trilha da Torre, com o WAV para você ouvir. Feito; aguarda a sua escuta.
3. Retorno (harpa e flauta): feito. Faixa `retorno` (72 BPM, fá maior, estilo `motif` com duas frases escritas que sobem e pousam na tônica), nas fases 17 a 20. A flauta é a mesma do menu.
4. Belladona (cravo): feito. Faixa `belladona` (88 BPM, 3/4 com `meter: 6`, ré menor harmônico, tema de 8 compassos com subida cromática), no Duelo da Torre e na Arena contra ela.
5. Teste de contrato: feito (`tests/tracks.test.ts`, "piloto"; vozes e notas por segundo em `tests/audioLoad.test.ts`, que agora respeita o compasso). **Falta só a medição num celular de verdade.**

Como ficou: o cravo é a corda de Karplus-Strong com `stretch` baixo (brilho que dura) e queda curta, mais uma oitava acima mais fraca (registro de 4 pés); a harpa é a mesma corda com queda longa (`PLUCK_TIMBRES` em `audio/instruments.ts`). O estilo `motif` não sorteia notas: a semente só escolhe qual frase toca em cada volta. WAVs de referência em `docs/audio/`. A faixa `jardim` saiu das fases e fica no código para a próxima rodada.

## O que só você decide

- Se a Torre deve ser em 96 BPM ou mais lenta (a intenção é tensão sem pressa).
- Se a Belladona fica no cravo ou se prefere cordas.
- Se o Retorno pode ter a mesma flauta do menu, para conectar o início e o fim.
