/* Runs the real ArkTS domain source as TypeScript, without replacing business logic.
 * The Preferences API alone is mocked; native rendering and device persistence need
 * an emulator/device and are deliberately not claimed by this runner.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const testDate = process.env.STELLAR_TEST_DATE || new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date());
const ts = require(process.env.STELLAR_TYPESCRIPT || 'typescript');
function loadEts(relative, dependencies = {}) {
  const filename = path.join(root, relative);
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
    fileName: filename.replace(/\.ets$/, '.ts'), reportDiagnostics: true
  });
  const errors = (result.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, 'Domain source must transpile without syntax errors');
  const mod = { exports: {} };
  const req = id => {
    if (Object.prototype.hasOwnProperty.call(dependencies, id)) return dependencies[id];
    throw new Error(`Unexpected dependency: ${id}`);
  };
  new vm.Script(`(function(require,module,exports){${result.outputText}\n})`, { filename })
    .runInThisContext()(req, mod, mod.exports);
  return mod.exports;
}
const exploration = loadEts('entry/src/main/ets/model/ExplorationEngine.ets');
const domain = loadEts('entry/src/main/ets/model/HabitatEngine.ets', { './ExplorationEngine': exploration });
const { HabitatEngine: E, HabitatState, AutomationRule } = domain;
const cases = [];
function check(id, category, title, input, expected, run) {
  let actual = '';
  try {
    actual = String(run());
    cases.push({ id, category, title, input, expected, actual, passed: true });
    process.stdout.write(`PASS ${id} ${title}: ${actual}\n`);
  } catch (error) {
    cases.push({ id, category, title, input, expected, actual: error.message, passed: false });
    process.stdout.write(`FAIL ${id} ${title}: ${error.message}\n`);
  }
}
const dev = (s, id) => E.device(s, id);
// JSON persistence intentionally removes class prototypes; compare domain data.
const data = value => JSON.parse(JSON.stringify(value));
check('N01', '正常', '缺氧规则自动开启供氧', '氧气 17.5%，供氧关闭', '供氧开启；执行次数 +1；产生日志', () => {
  const s = E.fresh(); s.oxygen = 17.5; dev(s, 'oxygen').enabled = false;
  assert.equal(E.evaluate(s), 1); assert.equal(dev(s, 'oxygen').enabled, true);
  assert.equal(s.rules[0].hits, 1); assert.equal(s.events[0].type, 'rule');
  return '供氧=true，hits=1，日志=rule';
});
check('N02', '正常', '规则暂停与恢复', '暂停呼吸守护，氧气 17%，然后重新启用', '暂停时不动作；启用后开启供氧', () => {
  const s = E.fresh(); s.oxygen = 17; dev(s, 'oxygen').enabled = false; s.rules[0].enabled = false;
  assert.equal(E.evaluate(s), 0); assert.equal(dev(s, 'oxygen').enabled, false);
  s.rules[0].enabled = true; assert.equal(E.evaluate(s), 1); assert.equal(dev(s, 'oxygen').enabled, true);
  return '暂停=false，恢复=true';
});
check('N03', '正常', '手动操作接受自动规则修正', '氧气 17%，手动关闭正在运行的供氧', '规则立即重新开启；返回联动反馈', () => {
  const s = E.fresh(); s.oxygen = 17; const result = E.toggleDevice(s, 'oxygen');
  assert.equal(dev(s, 'oxygen').enabled, true); assert.match(result, /自动规则/);
  return '供氧保持开启，返回自动规则同步执行';
});
check('N04', '正常', '高温启动温控后温度下降', '温度 32℃，运行 1 分钟', '温控开启；温度 30.32℃', () => {
  const s = E.fresh(); s.temperature = 32; E.step(s, 1);
  assert.equal(dev(s, 'climate').enabled, true); assert.equal(s.temperature, 30.32);
  return `温控=true，温度=${s.temperature}℃`;
});
check('N05', '正常', '光照决定太阳能输入', '相同初始状态；日照/地影各运行 1 分钟', '日照电量高于地影电量 0.6%', () => {
  const day = E.fresh(), night = E.copy(day); night.daylight = false; E.step(day); E.step(night);
  assert.equal(Math.round((day.battery - night.battery) * 100), 60);
  return `日照=${day.battery}%，地影=${night.battery}%`;
});
check('N06', '正常', '生活模式控制设备', '依次进入晚安、离舱和日常模式', '晚安关灯、地影；离舱关闭植物；日常恢复灯光日照', () => {
  const s = E.fresh(); E.setMode(s, 'sleep'); assert.equal(s.daylight, false); assert.equal(dev(s, 'lights').enabled, false);
  E.setMode(s, 'away'); assert.equal(dev(s, 'garden').enabled, false);
  E.setMode(s, 'home'); assert.equal(s.daylight, true); assert.equal(dev(s, 'lights').enabled, true); assert.equal(dev(s, 'garden').enabled, true);
  return '晚安、离舱、日常设备状态均正确';
});
for (const [code, scenario, target, value] of [
  ['N07', 'oxygen', 'oxygen', 17.5], ['N08', 'heat', 'climate', 32],
  ['N09', 'storm', 'shield', 82]
]) {
  check(code, '正常', `事件演练 ${scenario}`, `${scenario} 事件`, `${target} 自动开启，记录事件与规则`, () => {
    const s = E.fresh(); E.scenario(s, scenario); assert.equal(dev(s, target).enabled, true);
    assert(s.events.some(e => e.type === 'alert')); assert(s.events.some(e => e.type === 'rule'));
    const metric = scenario === 'oxygen' ? 'oxygen' : scenario === 'heat' ? 'temperature' : 'radiation';
    assert.equal(E.value(s, metric), value); return `${target}=true，${metric}=${value}，事件与规则日志齐全`;
  });
}
check('N10', '正常', '地影低电量联动', '注入 eclipse 事件', '电量 18%，地影，植物养护关闭', () => {
  const s = E.fresh(); E.scenario(s, 'eclipse'); assert.equal(s.battery, 18); assert.equal(s.daylight, false); assert.equal(dev(s, 'garden').enabled, false);
  return 'battery=18%，daylight=false，garden=false';
});
check('N11', '回归', '温控达到舒适区后自动停止', '初始 32℃、电量 100%、日照太阳能开启，推进 60 分钟', '至少一次在温度低于 24℃ 时触发舒适即停；60 分钟后温控关闭', () => {
  const s = E.fresh(); s.temperature = 32; s.battery = 100; s.daylight = true; dev(s, 'solar').enabled = true;
  let stoppedBelow24 = false;
  for (let minute = 0; minute < 60; minute++) {
    const wasCooling = dev(s, 'climate').enabled;
    E.step(s, 1);
    if (wasCooling && !dev(s, 'climate').enabled && s.temperature < 24) stoppedBelow24 = true;
  }
  const stops = s.events.filter(e => e.type === 'rule' && e.title === '舒适即停');
  assert.equal(stoppedBelow24, true, 'Cooling must leave its equilibrium and reach the stop threshold');
  assert(stops.length > 0, 'Comfort stop rule must leave an execution log');
  assert.equal(dev(s, 'climate').enabled, false);
  return `低于 24℃ 时停止，舒适即停日志=${stops.length} 条，60 分钟后温控=false，温度=${s.temperature}℃`;
});
check('B01', '边界', '严格低于阈值', '氧气依次为 19.5%、19.49%；供氧关闭', '等于不触发，低于触发', () => {
  const s = E.fresh(); dev(s, 'oxygen').enabled = false; s.oxygen = 19.5;
  assert.equal(E.evaluate(s), 0); s.oxygen = 19.49; assert.equal(E.evaluate(s), 1);
  return '19.5%=不触发；19.49%=触发';
});
check('B02', '边界', '严格高于阈值', '温度依次为 26℃、26.01℃；温控关闭', '等于不触发，高于触发', () => {
  const s = E.fresh(); s.temperature = 26; assert.equal(E.evaluate(s), 0); s.temperature = 26.01; assert.equal(E.evaluate(s), 1);
  return '26℃=不触发；26.01℃=触发';
});
check('B03', '边界', '重复评估不重复执行', '氧气 17%，连续评估 3 次', '仅首次执行，执行次数与事件不重复增加', () => {
  const s = E.fresh(); s.oxygen = 17; dev(s, 'oxygen').enabled = false;
  E.evaluate(s); const count = s.events.length; E.evaluate(s); E.evaluate(s);
  assert.equal(s.rules[0].hits, 1); assert.equal(s.events.length, count); return `hits=1，日志维持 ${count} 条`;
});
check('B04', '边界', '规则冲突采用最后匹配项', '同时满足的开灯、关灯两条规则', '最后的关灯生效，无来回切换与重复日志', () => {
  const s = E.fresh(); s.rules = [new AutomationRule(20, '开灯', 'battery', 'above', 10, 'lights', true), new AutomationRule(21, '关灯', 'battery', 'above', 10, 'lights', false)];
  E.evaluate(s); const count = s.events.length; E.evaluate(s);
  assert.equal(dev(s, 'lights').enabled, false); assert.equal(s.rules[0].hits, 0); assert.equal(s.rules[1].hits, 1); assert.equal(s.events.length, count);
  return 'lights=false，前项 hits=0，后项 hits=1，重复评估无新增';
});
check('B05', '边界', '零电量保护与恢复', '电量 0%，执行规则；打开日照太阳能并运行 1 分钟', '所有耗电设备停止；不能手动开启；太阳能可恢复电量', () => {
  const s = E.fresh(); s.battery = 0; s.oxygen = 17; E.evaluate(s);
  assert.equal(s.devices.filter(d => d.id !== 'solar' && d.enabled).length, 0);
  assert.match(E.toggleDevice(s, 'lights'), /电量已耗尽/); assert.equal(dev(s, 'lights').enabled, false);
  dev(s, 'solar').enabled = true; s.daylight = true; E.step(s);
  assert.equal(s.battery, .6); assert.equal(dev(s, 'oxygen').enabled, true); return '零电设备全停，禁止开灯；充电至 0.6% 后供氧恢复';
});
check('B06', '边界', '数值边界限制', '氧气=50、电量=-3、温度=99、湿度=120、辐射=-1', '依次限制至 30、0、45、100、0', () => {
  const s = E.fresh(); E.setMetric(s, 'oxygen', 50); E.setMetric(s, 'battery', -3); E.setMetric(s, 'temperature', 99); E.setMetric(s, 'humidity', 120); E.setMetric(s, 'radiation', -1);
  assert.deepEqual([s.oxygen,s.battery,s.temperature,s.humidity,s.radiation], [30,0,45,100,0]); return '30、0、45、100、0';
});
check('B07', '边界', '午夜时间进位', '仿真时间 23:59，推进 1 分钟', '时间归零为 00:00，累计分钟 +1', () => {
  const s = E.fresh(); s.minute = 1439; E.step(s, 1); assert.equal(E.time(s), '00:00'); assert.equal(s.elapsed, 1); return '00:00，elapsed=1';
});
check('B08', '边界', '快进与逐分钟一致', '同一初始状态：快进 10 分钟 vs 连续调用 10 次', '所有环境、规则、设备、日志完全一致', () => {
  const a = E.fresh(); E.scenario(a, 'heat'); const b = E.copy(a);
  E.step(a, 10); for(let i=0;i<10;i++) E.step(b); assert.deepEqual(data(a),data(b)); return '两种推进方式完整状态一致';
});
check('B09', '边界', '日志有界与唯一编号', '连续追加 105 条日志', '保留最近 100 条，新记录在前，ID 唯一', () => {
  const s = E.fresh(); for(let i=0;i<105;i++) E.log(s,`记录${i}`,'test'); assert.equal(s.events.length,100);
  assert.equal(s.events[0].title,'记录104'); assert.equal(new Set(s.events.map(e=>e.id)).size,100); return '100 条；最新=记录104；100 个唯一 ID';
});
check('A01', '异常', '无效设备与数值', '不存在设备；NaN、Infinity、未知传感器', '返回错误且不修改有效状态', () => {
  const s = E.fresh(); const before = JSON.stringify(s);
  assert.equal(E.toggleDevice(s,'missing'),'设备不存在'); assert.equal(E.setMetric(s,'oxygen',NaN),false);
  assert.equal(E.setMetric(s,'battery',Infinity),false); assert.equal(E.setMetric(s,'missing',1),false); assert.equal(JSON.stringify(s),before);
  return '错误输入均拒绝，状态未改变';
});
check('A02', '异常', '规则校验', '空白名、未知指标/设备/比较符、非法阈值', '每种非法规则均返回可读错误', () => {
  const rules = [new AutomationRule(1,'  ','oxygen','below',19,'oxygen',true),new AutomationRule(1,'a','bad','below',19,'oxygen',true),new AutomationRule(1,'a','oxygen','below',19,'bad',true),new AutomationRule(1,'a','oxygen','equal',19,'oxygen',true),new AutomationRule(1,'a','oxygen','below',31,'oxygen',true),new AutomationRule(1,'a','temperature','below',4,'climate',true),new AutomationRule(1,'a','battery','below',NaN,'lights',true)];
  rules.forEach(r=>assert.notEqual(E.validateRule(r),'')); assert.equal(E.validateRule(new AutomationRule(2,'正常','oxygen','below',19.5,'oxygen',true)),'');
  return '7 类错误已拒绝，合法规则通过';
});
check('A03', '异常', '损坏或不兼容存档', '非法 JSON、空对象、version=2、氧气=null', 'restore 抛出异常交给 UI 恢复安全初始状态', () => {
  const bad = ['{','{}',JSON.stringify({...E.fresh(),version:2}),JSON.stringify({...E.fresh(),oxygen:null})];
  bad.forEach(t=>assert.throws(()=>E.restore(t))); return '4 类损坏存档均被拒绝';
});
check('A04', '异常', '过滤非法记录与传感器限幅', '合法外壳包含 null 设备/规则/事件、非法规则、氧气 100%', '非法记录过滤、氧气限至 30%，其余数据可恢复', () => {
  const source = E.fresh(); source.oxygen=100; source.devices.push(null); source.rules.push(null,new AutomationRule(33,'坏规则','oxygen','below',100,'oxygen',true));source.events.push(null);
  const restored=E.restore(JSON.stringify(source));assert.equal(restored.oxygen,30);assert.equal(restored.rules.length,6);assert.equal(restored.events.length,1);return '氧气=30%，规则=6，事件=1';
});
check('A05', '异常', '无效快进与未知事件', '步数 -1、NaN；未知事件 unknown', '完整状态不改变', () => {
  const s=E.fresh();const before=JSON.stringify(s);E.step(s,-1);E.step(s,NaN);E.scenario(s,'unknown');assert.equal(JSON.stringify(s),before);return '状态保持不变';
});
check('P01', '持久化', '完整状态序列化恢复', '调整设备/规则、注入高温、快进 10 分钟、暂停后 JSON 保存恢复', '所有领域字段完整一致', () => {
  const s=E.fresh();E.setMode(s,'sleep');E.scenario(s,'heat');E.step(s,10);s.running=false;s.rules[0].enabled=false;
  const restored=E.restore(JSON.stringify(s));assert.deepEqual(data(restored),data(s));return '环境、设备、规则、计数、日志与暂停状态一致';
});
let backing=new Map(), flushCount=0, failFlush=false;
const mockPreferences={getPreferencesSync:()=>{
  const pending=new Map(backing);
  return {getSync:(k,fallback)=>pending.has(k)?pending.get(k):fallback,putSync:(k,v)=>pending.set(k,v),flush:async()=>{
    if(failFlush)throw Error('mock disk full');backing=new Map(pending);flushCount++;
  }};
}};
const {HabitatStorage}=loadEts('entry/src/main/ets/service/HabitatStorage.ets',{'@kit.ArkData':{preferences:mockPreferences},'../model/HabitatEngine':domain});
(async()=>{
  const storage=new HabitatStorage({});
  const empty=storage.load();assert(empty instanceof HabitatState);
  const s=E.fresh();E.scenario(s,'storm');E.step(s,5);s.running=false;
  let storageActual='';
  try {await storage.save(s);const reopened=new HabitatStorage({}).load();assert.deepEqual(data(reopened),data(s));assert.equal(flushCount,1);storageActual='实际 Storage.save/load 已执行；flush=1；新实例读取相同状态';cases.push({id:'P02',category:'Mock持久化',title:'Preferences 保存与重新打开',input:'实际 HabitatStorage + 内存 Preferences Mock；保存风暴后状态并新建存储实例',expected:'save 调用 flush，新实例 load 恢复相同状态',actual:storageActual,passed:true});}
  catch(error){cases.push({id:'P02',category:'Mock持久化',title:'Preferences 保存与重新打开',input:'实际 HabitatStorage + Preferences Mock',expected:'flush 并完整恢复',actual:error.message,passed:false});}
  try {failFlush=true;await assert.rejects(storage.save(s),/mock disk full/);cases.push({id:'P03',category:'Mock持久化',title:'存储失败向 UI 传播',input:'Preferences.flush 抛出 mock disk full',expected:'save 拒绝，使 UI 可以给出保存失败反馈',actual:'save Promise 正确拒绝，未吞掉异常',passed:true});}
  catch(error){cases.push({id:'P03',category:'Mock持久化',title:'存储失败向 UI 传播',input:'Mock flush 错误',expected:'Promise 拒绝',actual:error.message,passed:false});}
  const passed=cases.filter(t=>t.passed).length;
  const cell=t=>String(t).replace(/\|/g,'\\|').replace(/\r?\n/g,' ');
  const lines=['# 星际小屋核心逻辑测试记录','',`测试日期：${testDate}（Asia/Shanghai）。`,`本次结果：${passed} / ${cases.length} 通过。`,'',
    '此记录由 `scripts/test-engine.cjs` 执行后自动生成。运行器直接读取并转译项目中的 `HabitatEngine.ets` 与 `HabitatStorage.ets`；未复制业务算法。存储测试仅将系统 Preferences 接口替换为可控的内存 Mock，用于核查实际存储服务的保存、flush、重新创建实例读取与异常传播。',
    '', '本次测试不等同于真机或模拟器测试，不证明 ArkUI 实际排版、原生 Preferences 磁盘落盘或应用进程重启；这些项目需要另行进行设备验证。', '',
    '复现方式：使用 Node.js 执行 `scripts/test-engine.cjs`。脚本默认读取本机 DevEco Studio 5.1.0.849 内置 TypeScript；其他环境可设置 `STELLAR_TYPESCRIPT` 为 TypeScript 包的绝对路径。', '',
    '| 编号 | 类型 | 测试项 | 输入 | 预期结果 | 实际结果 | 结论 |','|---|---|---|---|---|---|---|',
    ...cases.map(t=>`| ${[t.id,t.category,t.title,t.input,t.expected,t.actual,t.passed?'通过':'失败'].map(cell).join(' | ')} |`), '',
    '## 人工设备验证步骤','',
    '1. 在 DevEco Studio 完成签名并运行到可用模拟器或真机。',
    '2. 暂停仿真，调整氧气、温度、电量；操作设备开关；新建一条规则并查看联动日志。',
    '3. 关闭应用进程后重新启动，核对环境数值、设备状态、自定义规则、日志和暂停状态。',
    '4. 在环境实验室分别注入四种事件，观察设备状态、数值变化与日志，录制真实操作证据。',
    '', '以上人工步骤在本运行器中未执行，未计入通过数量。',''];
  fs.mkdirSync(path.join(root,'docs'),{recursive:true});fs.writeFileSync(path.join(root,'docs/测试记录.md'),lines.join('\n'));
  fs.writeFileSync(path.join(root,'docs/test-results.json'),JSON.stringify({date:testDate,scope:'host-domain-and-preferences-mock',passed,total:cases.length,cases},null,2));
  console.log(`${passed}/${cases.length} passed; docs/测试记录.md and docs/test-results.json written.`);
  if(passed!==cases.length)process.exitCode=1;
})();
