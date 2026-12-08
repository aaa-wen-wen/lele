import { ExplorationEngine } from './exploration-engine.js';
// Pure domain logic: the UI, local storage and tests all use this engine.
export class Device {
    constructor(id, name, subtitle, enabled, watts) {
        this.id = '';
        this.name = '';
        this.subtitle = '';
        this.enabled = false;
        this.watts = 0;
        this.id = id;
        this.name = name;
        this.subtitle = subtitle;
        this.enabled = enabled;
        this.watts = watts;
    }
}
export class AutomationRule {
    constructor(id, name, metric, operator, threshold, deviceId, turnOn) {
        this.id = 0;
        this.name = '';
        this.metric = 'oxygen';
        this.operator = 'below';
        this.threshold = 19.5;
        this.deviceId = 'oxygen';
        this.turnOn = true;
        this.enabled = true;
        this.hits = 0;
        this.id = id;
        this.name = name;
        this.metric = metric;
        this.operator = operator;
        this.threshold = threshold;
        this.deviceId = deviceId;
        this.turnOn = turnOn;
    }
}
export class VoyageEvent {
    constructor(id, time, title, detail, type) {
        this.id = 0;
        this.time = '';
        this.title = '';
        this.detail = '';
        this.type = 'system';
        this.id = id;
        this.time = time;
        this.title = title;
        this.detail = detail;
        this.type = type;
    }
}
export class HabitatState {
    constructor() {
        this.version = 1;
        this.exploration = ExplorationEngine.fresh();
        this.oxygen = 21.4;
        this.temperature = 23.6;
        this.battery = 86;
        this.humidity = 48;
        this.radiation = 12;
        this.daylight = true;
        this.running = true;
        this.mode = 'home';
        this.minute = 8 * 60 + 24;
        this.elapsed = 0;
        this.nextId = 100;
        this.devices = [
            new Device('oxygen', '循环供氧', '让每一次呼吸都安心', true, 120),
            new Device('climate', '舱内温控', '刚刚好的舒适温度', false, 180),
            new Device('lights', '氛围照明', '为星际日常留一盏灯', true, 35),
            new Device('garden', '植物养护', '照顾舱里的那一点绿', true, 45),
            new Device('shield', '辐射护盾', '守护窗内的温暖生活', false, 85),
            new Device('solar', '太阳能翼', '收集来自恒星的能量', true, 0)
        ];
        this.rules = [
            new AutomationRule(1, '呼吸守护', 'oxygen', 'below', 19.5, 'oxygen', true),
            new AutomationRule(2, '供氧节能', 'oxygen', 'above', 22.5, 'oxygen', false),
            new AutomationRule(3, '夏日微风', 'temperature', 'above', 26, 'climate', true),
            new AutomationRule(4, '舒适即停', 'temperature', 'below', 24, 'climate', false),
            new AutomationRule(5, '低电量养护暂停', 'battery', 'below', 25, 'garden', false),
            new AutomationRule(6, '宇宙辐射防护', 'radiation', 'above', 55, 'shield', true)
        ];
        this.events = [];
    }
}
export class HabitatEngine {
    static clamp(value, min, max) {
        if (!Number.isFinite(value)) {
            return min;
        }
        return Math.round(Math.min(max, Math.max(min, value)) * 100) / 100;
    }
    static metricName(metric) {
        if (metric === 'oxygen') {
            return '氧气浓度';
        }
        if (metric === 'temperature') {
            return '舱内温度';
        }
        if (metric === 'battery') {
            return '储备电量';
        }
        if (metric === 'humidity') {
            return '空气湿度';
        }
        return '辐射指数';
    }
    static metricUnit(metric) {
        return metric === 'temperature' ? '℃' : metric === 'radiation' ? '' : '%';
    }
    static value(state, metric) {
        if (metric === 'oxygen') {
            return state.oxygen;
        }
        if (metric === 'temperature') {
            return state.temperature;
        }
        if (metric === 'battery') {
            return state.battery;
        }
        if (metric === 'humidity') {
            return state.humidity;
        }
        return state.radiation;
    }
    static device(state, id) {
        for (let i = 0; i < state.devices.length; i++) {
            if (state.devices[i].id === id) {
                return state.devices[i];
            }
        }
        return new Device('', '未知设备', '', false, 0);
    }
    static power(state) {
        let total = 0;
        state.devices.forEach((d) => { if (d.enabled) {
            total += d.watts;
        } });
        return total;
    }
    static time(state) {
        const h = Math.floor(state.minute / 60) % 24;
        const m = Math.floor(state.minute) % 60;
        return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
    }
    static log(state, title, detail, type = 'system') {
        state.events.unshift(new VoyageEvent(state.nextId++, HabitatEngine.time(state), title, detail, type));
        state.events = state.events.slice(0, 100);
    }
    static fresh() {
        const state = new HabitatState();
        HabitatEngine.log(state, '欢迎回到星际小屋', '曙光号生活舱已就绪，开始你的星际日常。');
        return state;
    }
    static copy(state) {
        return JSON.parse(JSON.stringify(state));
    }
    static setMetric(state, metric, value) {
        if (!Number.isFinite(value)) {
            return false;
        }
        if (metric === 'oxygen') {
            state.oxygen = HabitatEngine.clamp(value, 0, 30);
        }
        else if (metric === 'temperature') {
            state.temperature = HabitatEngine.clamp(value, 5, 45);
        }
        else if (metric === 'battery') {
            state.battery = HabitatEngine.clamp(value, 0, 100);
        }
        else if (metric === 'humidity') {
            state.humidity = HabitatEngine.clamp(value, 0, 100);
        }
        else if (metric === 'radiation') {
            state.radiation = HabitatEngine.clamp(value, 0, 100);
        }
        else {
            return false;
        }
        return true;
    }
    static evaluate(state) {
        let changes = 0;
        state.devices.forEach((target) => {
            let winner = -1;
            state.rules.forEach((rule, index) => {
                const current = HabitatEngine.value(state, rule.metric);
                const matched = rule.operator === 'below' ? current < rule.threshold : current > rule.threshold;
                if (rule.enabled && matched && rule.deviceId === target.id) {
                    winner = index;
                }
            });
            if (winner >= 0 && target.enabled !== state.rules[winner].turnOn) {
                const rule = state.rules[winner];
                const current = HabitatEngine.value(state, rule.metric);
                if (rule.turnOn && state.battery <= 0 && rule.deviceId !== 'solar') {
                    return;
                }
                target.enabled = rule.turnOn;
                rule.hits++;
                changes++;
                HabitatEngine.log(state, rule.name, HabitatEngine.metricName(rule.metric) + ' ' + current.toFixed(1) +
                    HabitatEngine.metricUnit(rule.metric) + '，自动' + (rule.turnOn ? '开启' : '关闭') + target.name, 'rule');
            }
        });
        HabitatEngine.enforceEnergy(state);
        return changes;
    }
    static enforceEnergy(state) {
        if (state.battery <= 0) {
            let stopped = false;
            state.devices.forEach((d) => {
                if (d.id !== 'solar' && d.enabled) {
                    d.enabled = false;
                    stopped = true;
                }
            });
            if (stopped) {
                HabitatEngine.log(state, '电池已耗尽', '用电设备已停止，请开启太阳能翼并切换日照以恢复供电。', 'alert');
            }
        }
    }
    static toggleDevice(state, id) {
        const d = HabitatEngine.device(state, id);
        if (d.id === '') {
            return '设备不存在';
        }
        if (!d.enabled && state.battery <= 0 && id !== 'solar') {
            return '电量已耗尽，请先恢复太阳能供电';
        }
        d.enabled = !d.enabled;
        HabitatEngine.log(state, (d.enabled ? '开启' : '关闭') + d.name, '通过设备面板手动操作。', 'manual');
        const changes = HabitatEngine.evaluate(state);
        return changes > 0 ? '操作已处理，自动规则同步执行' : d.name + (d.enabled ? '已开启' : '已关闭');
    }
    static step(state, minutes = 1) {
        const count = Math.floor(HabitatEngine.clamp(minutes, 0, 60));
        for (let i = 0; i < count; i++) {
            HabitatEngine.evaluate(state);
            const oxygenOn = HabitatEngine.device(state, 'oxygen').enabled;
            const climateOn = HabitatEngine.device(state, 'climate').enabled;
            const gardenOn = HabitatEngine.device(state, 'garden').enabled;
            const shieldOn = HabitatEngine.device(state, 'shield').enabled;
            const solarOn = HabitatEngine.device(state, 'solar').enabled;
            state.oxygen = HabitatEngine.clamp(state.oxygen + (oxygenOn ? 0.15 : -0.08), 0, 30);
            state.temperature = HabitatEngine.clamp(state.temperature +
                (climateOn ? (24 - state.temperature) * 0.2 - 0.08 : (state.daylight ? 0.09 : -0.07)), 5, 45);
            state.humidity = HabitatEngine.clamp(state.humidity + (gardenOn ? 0.08 : -0.04), 0, 100);
            state.battery = HabitatEngine.clamp(state.battery +
                (solarOn && state.daylight ? 0.6 : 0) - HabitatEngine.power(state) / 600, 0, 100);
            if (shieldOn) {
                state.radiation = HabitatEngine.clamp(state.radiation - 1.5, 0, 100);
            }
            state.minute = (state.minute + 1) % 1440;
            state.elapsed++;
            HabitatEngine.evaluate(state);
        }
    }
    static setMode(state, mode) {
        state.mode = mode;
        HabitatEngine.device(state, 'lights').enabled = mode === 'home';
        HabitatEngine.device(state, 'garden').enabled = mode !== 'away';
        HabitatEngine.device(state, 'solar').enabled = true;
        if (mode === 'sleep') {
            state.daylight = false;
        }
        if (mode === 'home') {
            state.daylight = true;
        }
        const name = mode === 'sleep' ? '晚安星河' : mode === 'away' ? '安心离舱' : '温暖日常';
        HabitatEngine.log(state, '切换至' + name, '已调整照明、植物养护和太阳能翼，自动规则继续守护。', 'manual');
        HabitatEngine.evaluate(state);
    }
    static scenario(state, scenario) {
        if (scenario === 'oxygen') {
            state.oxygen = 17.5;
            HabitatEngine.device(state, 'oxygen').enabled = false;
        }
        else if (scenario === 'heat') {
            state.temperature = 32;
            HabitatEngine.device(state, 'climate').enabled = false;
        }
        else if (scenario === 'eclipse') {
            state.daylight = false;
            state.battery = 18;
        }
        else if (scenario === 'storm') {
            state.radiation = 82;
            HabitatEngine.device(state, 'shield').enabled = false;
        }
        else {
            return;
        }
        HabitatEngine.log(state, '环境事件已注入', scenario === 'oxygen' ? '氧气泄漏演练：浓度下降至 17.5%。' :
            scenario === 'heat' ? '恒星升温事件：舱温上升至 32℃。' :
                scenario === 'eclipse' ? '进入地影：暂停日照，储备电量降至 18%。' : '太阳风暴：辐射指数上升至 82。', 'alert');
        HabitatEngine.evaluate(state);
    }
    static validateRule(rule) {
        if (rule.name.trim().length === 0) {
            return '请给规则起一个名字';
        }
        const metrics = ['oxygen', 'temperature', 'battery', 'humidity', 'radiation'];
        const devices = ['oxygen', 'climate', 'lights', 'garden', 'shield', 'solar'];
        if (metrics.indexOf(rule.metric) < 0 || devices.indexOf(rule.deviceId) < 0) {
            return '请选择有效的监测项与设备';
        }
        if (rule.operator !== 'below' && rule.operator !== 'above') {
            return '请选择有效的比较条件';
        }
        const min = rule.metric === 'temperature' ? 5 : 0;
        const max = rule.metric === 'temperature' ? 45 : rule.metric === 'oxygen' ? 30 : 100;
        if (!Number.isFinite(rule.threshold) || rule.threshold < min || rule.threshold > max) {
            return '阈值超出有效范围';
        }
        return '';
    }
    // Storage is untrusted: hydrate only the known fields and validate every nested record.
    static restore(text) {
        const source = JSON.parse(text);
        if (!source || source.version !== 1 || !Array.isArray(source.devices) ||
            !Array.isArray(source.rules) || !Array.isArray(source.events)) {
            throw new Error('Invalid saved habitat');
        }
        const state = new HabitatState();
        state.exploration = ExplorationEngine.restore(source.exploration);
        const metrics = ['oxygen', 'temperature', 'battery', 'humidity', 'radiation'];
        metrics.forEach((metric) => {
            const v = HabitatEngine.value(source, metric);
            if (!Number.isFinite(v)) {
                throw new Error('Invalid sensor data');
            }
            HabitatEngine.setMetric(state, metric, v);
        });
        state.daylight = source.daylight === true;
        state.running = source.running === true;
        state.mode = ['home', 'sleep', 'away'].indexOf(source.mode) >= 0 ? source.mode : 'home';
        state.minute = HabitatEngine.clamp(source.minute, 0, 1439);
        state.elapsed = HabitatEngine.clamp(source.elapsed, 0, 10000000);
        state.nextId = Math.max(100, HabitatEngine.clamp(source.nextId, 100, 100000000));
        state.devices.forEach((device) => {
            const saved = source.devices.find((d) => d !== null && d.id === device.id);
            if (saved) {
                device.enabled = saved.enabled === true;
            }
        });
        state.rules = source.rules.slice(0, 20).filter((r) => r !== null && typeof r.name === 'string' && typeof r.id === 'number' &&
            typeof r.turnOn === 'boolean' && HabitatEngine.validateRule(r) === '');
        state.rules.forEach((r) => {
            r.enabled = r.enabled === true;
            r.hits = HabitatEngine.clamp(r.hits, 0, 100000000);
            state.nextId = Math.max(state.nextId, r.id + 1);
        });
        state.events = source.events.slice(0, 100).filter((e) => e !== null && typeof e.id === 'number' && typeof e.time === 'string' &&
            typeof e.title === 'string' && typeof e.detail === 'string' && typeof e.type === 'string');
        state.events.forEach((e) => { state.nextId = Math.max(state.nextId, e.id + 1); });
        HabitatEngine.enforceEnergy(state);
        return state;
    }
}
