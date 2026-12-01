// The boss factory (tied to Phaser): id -> controller. The metadata lives in defs.ts. The `Record<BossId, ...>`
// requires one line per boss. For a new boss, see docs/16-guia-de-extensao.md.
import type { MainScene } from '../../../scenes/MainScene';
import type { BossId } from '../../stages/types';
import type { BossBase } from './BossBase';
import { BelladonnaController } from './belladonna/BelladonnaController';
import { ChimeraController } from './chimera/ChimeraController';
import { LionController } from './lion/LionController';
import { MandrakeController } from './mandrake/MandrakeController';
import { OuroborosController } from './ouroboros/OuroborosController';

const FACTORIES: Record<BossId, (scene: MainScene) => BossBase> = {
  belladonna: s => new BelladonnaController(s),
  mandrake: s => new MandrakeController(s),
  chimera: s => new ChimeraController(s),
  lion: s => new LionController(s),
  ouroboros: s => new OuroborosController(s),
};

export function createBoss(id: BossId, scene: MainScene): BossBase {
  return FACTORIES[id](scene);
}
