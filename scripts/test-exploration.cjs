/* Executes the real exploration engine and the real HabitatState migration. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const ts = require(process.env.STELLAR_TYPESCRIPT || 'typescript');
function load(relative, dependencies = {}) {
  const filename = path.join(root, relative);
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    fileName: filename.replace(/\.ets$/, '.ts'),
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
    reportDiagnostics: true
  });
  assert.equal((output.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
  const mod = { exports: {} };
  new vm.Script(`(function(require,module,exports){${output.outputText}\n})`, { filename }).runInThisContext()(
    name => { if (Object.hasOwn(dependencies, name)) return dependencies[name]; throw new Error('Unexpected dependency '+name); }, mod, mod.exports);
  return mod.exports;
}
const moduleExploration = load('entry/src/main/ets/model/ExplorationEngine.ets');
const { ExplorationEngine: X } = moduleExploration;
const { HabitatEngine: H } = load('entry/src/main/ets/model/HabitatEngine.ets', {'./ExplorationEngine':moduleExploration});
const cases = [];
function test(id, kind, title, input, expected, run) {
  try {
    const actual = run();
    cases.push({id,kind,title,input,expected,actual,passed:true});
    console.log('PASS',id,title,actual);
  } catch (error) {
    cases.push({id,kind,title,input,expected,actual:error.message,passed:false});
    console.log('FAIL',id,title,error.message);
  }
}
const data = value => JSON.parse(JSON.stringify(value));
test('E01','正常','新旅程初始化','fresh()','地球、中心位置、已访问地球一次、计数为零',()=>{
  const s=X.fresh();assert.equal(s.destination,'earth');assert.equal(s.spot,'center');assert.deepEqual(s.visited,['earth']);assert.equal(s.steps,0);assert.equal(s.interactions,0);return JSON.stringify(s);
});
test('E02','正常','到达五个交互位置','按 center/window/garden/rest/console 移动','每个有效位置可到达，返回相应对话，位置改变才增加次数',()=>{
  const s=X.fresh();for(const spot of X.spots()){const old=s.steps;const same=s.spot===spot.id;const text=X.move(s,spot.id);assert.equal(s.spot,spot.id);assert.equal(s.steps,old+(same?0:1));assert.equal(text,s.message);assert(text.length>8);}return `最后位置=${s.spot}，移动=${s.steps}次`;
});
test('E03','正常','对话轮换与位置语境','工作台连续交流三次','问候、供氧规则知识、移动提示依次出现',()=>{
  const s=X.fresh();X.move(s,'console');const a=X.talk(s),b=X.talk(s),c=X.talk(s);assert.notEqual(a,b);assert.notEqual(b,c);assert.match(b,/供氧/);assert.equal(s.interactions,3);return `${a} / ${b} / ${c}`;
});
test('E04','正常','目的地知识切换','火星舷窗第2次对话','对话包含火星知识；月球明确为卫星',()=>{
  const s=X.fresh();X.travel(s,'mars');X.move(s,'window');X.talk(s);const text=X.talk(s);assert.match(text,/火星/);assert.match(X.destination('moon').fact,/天然卫星/);return text;
});
test('E05','边界','重复到访不重复计数','地球→月球→火星→土星→火星','已访问目的地为4个唯一项，当前火星',()=>{
  const s=X.fresh();['earth','moon','mars','saturn','mars'].forEach(id=>X.travel(s,id));assert.deepEqual(s.visited,['earth','moon','mars','saturn']);assert.equal(s.destination,'mars');return s.visited.join('、');
});
test('E06','异常','无效目的地不会改存档','travel(state,pluto)','返回错误，原状态完全不变',()=>{
  const s=X.fresh(),old=JSON.stringify(s);const text=X.travel(s,'pluto');assert.equal(JSON.stringify(s),old);assert.match(text,/未开放/);return text;
});
test('E07','异常','无效移动不会改存档','move(state,outside)','返回错误，原状态完全不变',()=>{
  const s=X.fresh(),old=JSON.stringify(s);const text=X.move(s,'outside');assert.equal(JSON.stringify(s),old);assert.match(text,/不能到达/);return text;
});
test('E08','边界','路线包含有效末端并限制场景范围','全部25个 from/to 组合','原地无路径；异地路径落在0..1内并以目标结束',()=>{
  let routes=0;for(const a of X.spots())for(const b of X.spots()){const route=X.route(a.id,b.id);if(a.id===b.id){assert.deepEqual(route,[]);continue;}assert.equal(route.at(-1).id,b.id);route.forEach(p=>{assert(p.x>0&&p.x<1&&p.y>0&&p.y<1);});routes++;}assert.equal(routes,20);return `${routes}条不同位置路线有效`;
});
test('E09','边界','休息区经过通道避开家具','route(rest,window)','包含 aisle 和 center，再到 window',()=>{
  const route=X.route('rest','window');assert.deepEqual(route.map(p=>p.id),['aisle','center','window']);return route.map(p=>p.id).join(' → ');
});
test('E10','异常','无效与原地路线','未知起点、终点、center→center','返回空路线',()=>{
  assert.deepEqual(X.route('missing','window'),[]);assert.deepEqual(X.route('window','missing'),[]);assert.deepEqual(X.route('center','center'),[]);return '全部返回 []';
});
test('E11','持久化','旧版v1存档迁移','已有舱内数据且不包含 exploration','原有状态保留，添加默认探索状态',()=>{
  const old=data(H.fresh());delete old.exploration;old.oxygen=20.7;old.running=false;const restored=H.restore(JSON.stringify(old));assert.equal(restored.oxygen,20.7);assert.equal(restored.running,false);assert.deepEqual(data(restored.exploration),data(X.fresh()));return '氧气20.7%、暂停状态保留，探索初始化为地球';
});
test('E12','持久化','探索完整保存恢复','旅行到土星、植物旁交流，整舱JSON保存恢复','目的地、位置、足迹、对话与计数一致',()=>{
  const s=H.fresh();X.travel(s.exploration,'saturn');X.move(s.exploration,'garden');X.talk(s.exploration);const restored=H.restore(JSON.stringify(s));assert.deepEqual(data(restored),data(s));return JSON.stringify(restored.exploration);
});
test('E13','异常','损坏探索字段降级','未知目的地/位置、NaN计数、无效访问记录与超长对话','回退有效位置、计数归零、访问去重、对话最多160字',()=>{
  const restored=X.restore({destination:'bad',spot:'bad',visited:['moon','moon','pluto',null],interactions:NaN,steps:-8,message:'好'.repeat(180)});assert.equal(restored.destination,'earth');assert.equal(restored.spot,'center');assert.deepEqual(restored.visited,['earth','moon']);assert.equal(restored.steps,0);assert.equal(restored.interactions,0);assert.equal(restored.message.length,160);return '地球/中心，访问=[earth,moon]，计数=0，对话160字';
});
test('E14','边界','计数限幅与整数化','steps=99999999 interactions=3.9','步数最多1000000；交流次数向下取整',()=>{
  const s=X.restore({destination:'mars',spot:'console',visited:[],steps:99999999,interactions:3.9,message:''});assert.equal(s.steps,1000000);assert.equal(s.interactions,3);assert.deepEqual(s.visited,['earth','mars']);X.move(s,'center');assert.equal(s.steps,1000000);return `steps=${s.steps}，interactions=${s.interactions}，visited=${s.visited}`;
});
test('E15','异常','缺失与非对象探索存档','undefined/null/string/number','返回完整默认探索状态',()=>{
  for(const bad of [undefined,null,'bad',12])assert.deepEqual(data(X.restore(bad)),data(X.fresh()));return '4类缺失或错误结构均回退默认值';
});
const passed=cases.filter(c=>c.passed).length;
const date=process.env.STELLAR_TEST_DATE || new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const cell=value=>String(value).replace(/\|/g,'\\|').replace(/\r?\n/g,' ');
fs.mkdirSync(path.join(root,'docs'),{recursive:true});
fs.writeFileSync(path.join(root,'docs/探索测试记录.md'),[
  '# 星际小屋互动探索测试记录','',`测试日期：${date}（Asia/Shanghai）。`, `结果：${passed} / ${cases.length} 通过。`,'',
  '运行器直接转译并执行工程中的 ExplorationEngine.ets 与 HabitatEngine.ets，核查移动、对话、观景目的地、路线及新旧存档兼容。此结果不替代 ArkUI 动画、图像显示和设备持久化验收。','',
  '执行方式：使用 Node.js 运行 scripts/test-exploration.cjs；默认使用本机 DevEco Studio 的 TypeScript，可通过 STELLAR_TYPESCRIPT 指定其他包路径。','',
  '| 编号 | 类型 | 测试项 | 输入 | 预期 | 实际 | 结论 |','|---|---|---|---|---|---|---|',
  ...cases.map(c=>'| '+[c.id,c.kind,c.title,c.input,c.expected,c.actual,c.passed?'通过':'失败'].map(cell).join(' | ')+' |'),''].join('\n'));
fs.writeFileSync(path.join(root,'docs/exploration-test-results.json'),JSON.stringify({date,passed,total:cases.length,scope:'host-exploration-domain-and-save-migration',cases},null,2));
console.log(`${passed}/${cases.length} exploration tests passed.`);
if(passed!==cases.length)process.exitCode=1;
