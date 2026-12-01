// Story direction during the match (Phaser): each stage's intro card, the passage between stages, the ending
// with friar Anselmo and the bosses' farewells. The texts live in game/story.ts and in the stages (stages/chapters);
// what each boss does when defeated is in the registry (entities/bosses/defs.ts: `after` and `farewell`).
// MainScene creates one of these in create() and only delegates.
import { audio } from '../audio/AudioEngine';
import { SCENE_TRACKS } from '../audio/tracks';
import { markArenaWin, markStageCompleted } from '../storage';
import { showDialogue } from '../ui/dialogue';
import { hideStageIntro, showStageIntro } from '../ui/stageIntro';
import type { MainScene } from '../scenes/MainScene';
import { BOSS_DEFS } from './entities/bosses/defs';
import { introTip } from './objective';
import { LAST_STAGE } from './stages/index';
import { ANSELMO, ENDING_CARDS, PASSAGE_CARDS, type StoryCard } from './story';

export class StoryDirector {
  private bannerOpen = false;

  constructor(private readonly scene: MainScene) {
    // if the stage restarts or the match goes to the menu with the card open, the engraving goes with it
    scene.events.once('shutdown', () => { this.bannerOpen = false; hideStageIntro(); });
  }

  // Stage intro card: number and place, name, a line of story and (if any) the tip.
  // Stays on screen until the player starts (ENTER or a tap): `dismissBanner()`. The stage waits for it.
  showBanner(): void {
    const s = this.scene;
    const def = s.def;
    const head = def.chapter ? `${def.chapter} · ${def.part ?? ''}`.replace(/ · $/, '') : `FASE ${s.stage}`;
    this.bannerOpen = true;
    showStageIntro({
      textures: s.textures,
      stage: s.arena ? 0 : s.stage, // the Arena and the duel use the duel engraving
      head: `${head} · ${def.place.toUpperCase()}`,
      name: def.name,
      story: def.story,
      tip: introTip(def),
      onStart: () => s.endIntro(),
    });
  }

  // Closes the intro card: the stage begins.
  dismissBanner(): void {
    if (!this.bannerOpen) return;
    this.bannerOpen = false;
    hideStageIntro();
  }

  // Passage between stages: Roo reads or hears something (if the stage has cards) and only then moves on.
  passage(): void {
    const cards = PASSAGE_CARDS[this.scene.stage];
    if (cards) void this.talk(cards).then(() => this.scene.advanceStage());
    else this.scene.advanceStage();
  }

  // Conversation cards: the scene stays still during the conversation (nothing happens to Roo).
  private async talk(cards: StoryCard[], button = 'SEGUIR'): Promise<void> {
    this.scene.scene.pause();
    await showDialogue(cards, button);
    this.scene.scene.resume();
  }

  // Ending: friar Anselmo confesses and returns the empty flask; then the last scene in the Cauldron and the end screen.
  async ending(): Promise<void> {
    const s = this.scene;
    audio.playTrack(SCENE_TRACKS.ending);
    const portrait = s.textures.getBase64('anselmo_retrato') || undefined;
    s.scene.pause();
    await showDialogue(ENDING_CARDS.map(c => ({ ...c, portrait: c.speaker === ANSELMO ? portrait : undefined })), 'FIM');
    // last scene: Roo back at the Cauldron (the match stays paused underneath); only then comes "Jornada cumprida"
    s.game.events.once('end:done', () => {
      s.scene.resume();
      s.won = true;
      s.triggerGameOver();
    });
    s.scene.launch('End');
  }

  // Reached the last stage's gate: friar Anselmo waits and the confession closes the story.
  gateReached(): void {
    const s = this.scene;
    s.floatingText(s.player.gridX, s.player.gridY, 'O PORTÃO SE ABRE', '#9be564');
    s.time.delayedCall(900, () => { void this.ending(); });
  }

  // A boss was defeated. In the Arena: only records the win and shows the result (no farewell). In the campaign:
  // the fall, the farewell in cards and then 'next' (on to the next stage) or 'gate' (opens the gate).
  bossDefeated(): void {
    const s = this.scene;
    if (s.gameOver || s.transitioning) return;
    s.transitioning = true;
    const { gridX, gridY } = s.player;
    if (s.arena) {
      markArenaWin(s.arena);
      s.floatingText(gridX, gridY, 'VITÓRIA NA ARENA!', '#9be564', 14, 1400);
      s.time.delayedCall(1800, () => { s.won = true; s.triggerGameOver(); });
      return;
    }
    const boss = s.def.boss ? BOSS_DEFS[s.def.boss] : null;
    s.floatingText(gridX, gridY, `${s.boss?.name ?? 'CHEFE'} DERROTADA!`, '#9be564');
    if (boss?.after === 'gate') {
      // the last boss: after the farewell the gate (where Anselmo waits) opens
      s.time.delayedCall(1600, () => {
        void this.talk(boss.farewell).then(() => { s.transitioning = false; s.openDoor(); });
      });
      return;
    }
    markStageCompleted(s.stage);
    // waits for the fall to finish; then the boss says farewell (cards) and Roo moves on to the next stage
    s.time.delayedCall(1600, () => {
      void this.talk(boss?.farewell ?? []).then(() => s.advanceStage());
    });
  }

  /** Is this the last stage? (its gate closes the story) */
  get isLastStage(): boolean {
    return this.scene.stage >= LAST_STAGE;
  }
}
