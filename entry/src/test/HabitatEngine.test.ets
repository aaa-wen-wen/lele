import { describe, it, expect } from '@ohos/hypium';
import { HabitatEngine, AutomationRule, VoyageEvent } from '../main/ets/model/HabitatEngine';

// Native Hypium suite. The host runner documents separate executed evidence.
export default function habitatEngineTest() {
  describe('HabitatEngine', () => {
    it('oxygen_rule_switches_device_and_counts_once', 0, () => {
      const state = HabitatEngine.fresh();
      state.oxygen = 17.5;
      HabitatEngine.device(state, 'oxygen').enabled = false;
      expect(HabitatEngine.evaluate(state)).assertEqual(1);
      expect(HabitatEngine.device(state, 'oxygen').enabled).assertEqual(true);
      expect(state.rules[0].hits).assertEqual(1);
      expect(HabitatEngine.evaluate(state)).assertEqual(0);
      expect(state.rules[0].hits).assertEqual(1);
    });

    it('strict_threshold_does_not_trigger_at_equality', 0, () => {
      const state = HabitatEngine.fresh();
      state.oxygen = 19.5;
      HabitatEngine.device(state, 'oxygen').enabled = false;
      expect(HabitatEngine.evaluate(state)).assertEqual(0);
      state.oxygen = 19.49;
      expect(HabitatEngine.evaluate(state)).assertEqual(1);
    });

    it('disabled_rule_is_ignored', 0, () => {
      const state = HabitatEngine.fresh();
      state.oxygen = 17;
      state.rules[0].enabled = false;
      HabitatEngine.device(state, 'oxygen').enabled = false;
      expect(HabitatEngine.evaluate(state)).assertEqual(0);
      expect(HabitatEngine.device(state, 'oxygen').enabled).assertEqual(false);
    });

    it('last_matching_rule_resolves_conflict', 0, () => {
      const state = HabitatEngine.fresh();
      state.rules = [
        new AutomationRule(21, '开灯', 'battery', 'above', 10, 'lights', true),
        new AutomationRule(22, '关灯', 'battery', 'above', 10, 'lights', false)
      ];
      HabitatEngine.evaluate(state);
      expect(HabitatEngine.device(state, 'lights').enabled).assertEqual(false);
      expect(state.rules[0].hits).assertEqual(0);
      expect(state.rules[1].hits).assertEqual(1);
      expect(HabitatEngine.evaluate(state)).assertEqual(0);
    });

    it('power_protection_recovers_from_solar', 0, () => {
      const state = HabitatEngine.fresh();
      state.battery = 0;
      state.oxygen = 17;
      HabitatEngine.evaluate(state);
      expect(HabitatEngine.power(state)).assertEqual(0);
      HabitatEngine.toggleDevice(state, 'lights');
      expect(HabitatEngine.device(state, 'lights').enabled).assertEqual(false);
      HabitatEngine.step(state);
      expect(state.battery).assertEqual(0.6);
      expect(HabitatEngine.device(state, 'oxygen').enabled).assertEqual(true);
    });

    it('high_temperature_scenario_cools_after_step', 0, () => {
      const state = HabitatEngine.fresh();
      HabitatEngine.scenario(state, 'heat');
      expect(state.temperature).assertEqual(32);
      expect(HabitatEngine.device(state, 'climate').enabled).assertEqual(true);
      HabitatEngine.step(state);
      expect(state.temperature).assertEqual(30.32);
    });

    it('cooling_can_reach_comfort_stop_threshold', 0, () => {
      const state = HabitatEngine.fresh();
      state.temperature = 32;
      state.battery = 100;
      state.daylight = true;
      HabitatEngine.device(state, 'solar').enabled = true;
      HabitatEngine.step(state, 60);
      expect(HabitatEngine.device(state, 'climate').enabled).assertEqual(false);
      expect(state.events.filter((event: VoyageEvent) => event.type === 'rule' && event.title === '舒适即停').length > 0).assertEqual(true);
    });

    it('invalid_sensor_input_does_not_change_state', 0, () => {
      const state = HabitatEngine.fresh();
      expect(HabitatEngine.setMetric(state, 'oxygen', Number.NaN)).assertEqual(false);
      expect(HabitatEngine.setMetric(state, 'unknown', 10)).assertEqual(false);
      expect(state.oxygen).assertEqual(21.4);
      HabitatEngine.setMetric(state, 'battery', -5);
      expect(state.battery).assertEqual(0);
    });

    it('midnight_wraps_to_zero', 0, () => {
      const state = HabitatEngine.fresh();
      state.minute = 1439;
      HabitatEngine.step(state);
      expect(HabitatEngine.time(state)).assertEqual('00:00');
      expect(state.elapsed).assertEqual(1);
    });

    it('serialized_state_restores_domain_data', 0, () => {
      const state = HabitatEngine.fresh();
      HabitatEngine.scenario(state, 'storm');
      HabitatEngine.step(state, 5);
      state.running = false;
      const restored = HabitatEngine.restore(JSON.stringify(state));
      expect(JSON.stringify(restored)).assertEqual(JSON.stringify(state));
      expect(restored.running).assertEqual(false);
    });

    it('corrupt_save_is_rejected', 0, () => {
      let rejected = false;
      try { HabitatEngine.restore('{'); } catch (_) { rejected = true; }
      expect(rejected).assertEqual(true);
    });
  });
}
