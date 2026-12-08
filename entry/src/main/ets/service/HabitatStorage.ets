import { preferences } from '@kit.ArkData';
import { common } from '@kit.AbilityKit';
import { HabitatEngine, HabitatState } from '../model/HabitatEngine';

export class HabitatStorage {
  private store: preferences.Preferences;
  constructor(context: common.Context) {
    this.store = preferences.getPreferencesSync(context, { name: 'stellar_home_v1' });
  }
  load(): HabitatState {
    const saved = this.store.getSync('habitat', '') as string;
    return saved.length > 0 ? HabitatEngine.restore(saved) : HabitatEngine.fresh();
  }
  async save(state: HabitatState): Promise<void> {
    this.store.putSync('habitat', JSON.stringify(state));
    await this.store.flush();
  }
}
