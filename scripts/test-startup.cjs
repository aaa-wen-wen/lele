/* Regression for the actual EntryAbility source. Only HarmonyOS kit APIs are mocked.
 * This verifies startup ordering/error containment, not device rendering or native APIs.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const ts = require(process.env.STELLAR_TYPESCRIPT || 'typescript');
const testDate = process.env.STELLAR_TEST_DATE || new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date());
const sourceFile = path.join(root, 'entry/src/main/ets/entryability/EntryAbility.ets');
const source = fs.readFileSync(sourceFile, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  fileName: sourceFile.replace(/\.ets$/, '.ts'), reportDiagnostics: true
});
assert.equal((compiled.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
const cases = [];
const escaped = [];
const onUnhandled = reason => escaped.push(reason instanceof Error ? reason.message : String(reason));
process.on('unhandledRejection', onUnhandled);
// Let the callback's fire-and-forget async styling complete and surface rejections.
async function settle() { for (let i = 0; i < 4; i++) await new Promise(resolve => setImmediate(resolve)); }
function setup(options = {}) {
  const order = [], logs = [], styles = [];
  let callback;
  const mainWindow = {
    setWindowBackgroundColor(value) {
      order.push('background'); styles.push({ method: 'background', value });
      if (options.backgroundThrows) throw new Error('This window state is abnormal.');
    },
    setWindowSystemBarProperties(value) {
      order.push('systemBars'); styles.push({ method: 'systemBars', value });
      if (options.barsThrow) throw new Error('System bar synchronous failure');
      if (options.barsReject) return Promise.reject(new Error('System bar asynchronous failure'));
      return Promise.resolve();
    }
  };
  function getWindow() {
    order.push('getWindow');
    if (options.getWindowThrows) throw new Error('Main window is not available');
    return mainWindow;
  }
  const stage = {
    loadContent(page, fn) { order.push('loadContent'); assert.equal(page, 'pages/Index'); callback = fn; },
    getMainWindowSync: getWindow,
    getMainWindow() {
      if (options.getWindowRejects) { order.push('getWindow'); return Promise.reject(new Error('Get main window rejected')); }
      try { return Promise.resolve(getWindow()); } catch (error) { return Promise.reject(error); }
    }
  };
  class UIAbility {
    constructor() {
      this.context = { getApplicationContext: () => ({ setColorMode: mode => { order.push('colorMode'); assert.equal(mode, 'dark'); } }) };
    }
  }
  const hilog = {};
  for (const level of ['info', 'error', 'warn', 'debug', 'fatal']) {
    hilog[level] = (...args) => logs.push({ level, text: args.map(v => String(v)).join(' ') });
  }
  const dependencies = {
    '@kit.AbilityKit': { UIAbility, ConfigurationConstant: { ColorMode: { COLOR_MODE_DARK: 'dark' } } },
    '@kit.PerformanceAnalysisKit': { hilog },
    '@kit.ArkUI': { window: {} }
  };
  const module = { exports: {} };
  const requireMock = id => {
    if (Object.prototype.hasOwnProperty.call(dependencies, id)) return dependencies[id];
    throw Error(`Unexpected dependency: ${id}`);
  };
  new vm.Script(`(function(require,module,exports){${compiled.outputText}\n})`, { filename: sourceFile })
    .runInThisContext()(requireMock, module, module.exports);
  const ability = new module.exports.default();
  return {
    ability, stage, order, logs, styles,
    complete(error = { code: 0 }) {
      assert.equal(typeof callback, 'function', 'loadContent must register a completion callback');
      order.push(error.code ? 'loadFailure' : 'loadSuccess'); callback(error);
    }
  };
}
async function check(id, title, input, expected, run) {
  const before = escaped.length;
  try {
    const actual = await run(); await settle();
    assert.equal(escaped.length, before, `Unhandled promise rejection: ${escaped.slice(before).join('; ')}`);
    cases.push({ id, title, input, expected, actual, passed: true });
    console.log(`PASS ${id} ${title}: ${actual}`);
  } catch (error) {
    await settle(); cases.push({ id, title, input, expected, actual: error.message, passed: false });
    console.log(`FAIL ${id} ${title}: ${error.message}`);
  }
}
function assertLoggedFailure(h) {
  assert(h.logs.some(l => l.level === 'error' || l.level === 'warn'), 'Failure should leave an error/warn log');
}
(async () => {
  await check('S01', '正常启动与页面加载顺序', '真实 EntryAbility + 正常窗口 Mock；手动触发成功回调',
    '先 loadContent，成功回调后才获取窗口并设置背景和系统栏；不抛异常', async () => {
      const h = setup(); h.ability.onCreate({}, {}); h.ability.onWindowStageCreate(h.stage);
      assert(h.order.includes('loadContent')); assert.equal(h.styles.length, 0); assert.equal(h.order.includes('getWindow'), false);
      h.complete(); await settle();
      assert(h.order.indexOf('loadContent') < h.order.indexOf('loadSuccess'));
      assert(h.order.indexOf('loadSuccess') < h.order.indexOf('getWindow'));
      assert.equal(h.styles.filter(s => s.method === 'background').length, 1);
      assert.equal(h.styles.filter(s => s.method === 'systemBars').length, 1);
      assert.equal(h.styles.find(s => s.method === 'background').value, '#0B1420');
      return '页面先加载；成功后背景与系统栏各设置 1 次';
    });
  await check('S02', '等待加载时不接触窗口样式', 'loadContent 回调保持待定，等待异步任务',
    'loadContent 已调用；窗口获取与样式 API 均未调用', async () => {
      const h = setup(); h.ability.onWindowStageCreate(h.stage); await settle();
      assert.deepEqual(h.order, ['loadContent']); assert.equal(h.styles.length, 0);
      return '等待回调期间仅调用 loadContent';
    });
  await check('S03', '背景样式同步异常不阻断页面', '成功回调后 setWindowBackgroundColor 抛出 This window state is abnormal.',
    '页面已加载；异常被记录且不逃逸', async () => {
      const h = setup({ backgroundThrows: true }); assert.doesNotThrow(() => h.ability.onWindowStageCreate(h.stage));
      assert(h.order.includes('loadContent')); assert.doesNotThrow(() => h.complete()); await settle(); assertLoggedFailure(h);
      return 'loadContent 已调用；窗口异常被捕获并记录';
    });
  await check('S04', '系统栏样式同步异常被捕获', '成功回调后 setWindowSystemBarProperties 同步抛错',
    '页面加载成功；错误不会逃出回调', async () => {
      const h = setup({ barsThrow: true }); h.ability.onWindowStageCreate(h.stage); assert.doesNotThrow(() => h.complete());
      await settle(); assertLoggedFailure(h); assert(h.order.indexOf('loadContent') < h.order.indexOf('systemBars'));
      return '系统栏同步错误被记录，未阻止页面加载';
    });
  await check('S05', '系统栏异步拒绝被处理', 'setWindowSystemBarProperties 返回 rejected Promise',
    '异步错误被记录；无 unhandledRejection', async () => {
      const h = setup({ barsReject: true }); h.ability.onWindowStageCreate(h.stage); h.complete(); await settle(); assertLoggedFailure(h);
      return '系统栏 Promise 拒绝已处理，无未捕获拒绝';
    });
  await check('S06', '获取主窗口异常被处理', '成功回调后窗口获取 API 抛错',
    '已调用页面加载；无样式操作；窗口获取失败被记录', async () => {
      const h = setup({ getWindowThrows: true }); h.ability.onWindowStageCreate(h.stage); assert.doesNotThrow(() => h.complete());
      await settle(); assert.equal(h.styles.length, 0); assertLoggedFailure(h);
      return '页面加载不受影响，窗口获取错误被记录';
    });
  await check('S07', '页面加载失败不执行样式', 'loadContent 回调返回 code=1001、message=Mock load failure',
    '记录加载错误；不获取窗口、不设置样式', async () => {
      const h = setup(); h.ability.onWindowStageCreate(h.stage); h.complete({ code: 1001, message: 'Mock load failure' }); await settle();
      assert.equal(h.order.includes('getWindow'), false); assert.equal(h.styles.length, 0);
      assert(h.logs.some(l => l.level === 'error' && l.text.includes('1001')));
      return '加载错误 1001 已记录，未执行任何窗口样式';
    });
  const passed = cases.filter(t => t.passed).length;
  const cell = value => String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
  const lines = ['# 星际小屋启动回归测试', '', `测试日期：${testDate}（Asia/Shanghai）。`, `结果：${passed} / ${cases.length} 通过。`, '',
    '本测试直接读取并转译 `entry/src/main/ets/entryability/EntryAbility.ets`，仅替换 HarmonyOS Kit API 为可控制的 Mock。验证真实启动代码对页面加载顺序、窗口状态异常和异步拒绝的处理，避免窗口装饰失败阻断主页面加载。', '',
    '本测试属于宿主机回归测试，不代表真实模拟器或真机启动、页面排版和系统栏效果已验证。实际设备证据须单独记录。', '',
    '复现：使用 Node.js 执行 `scripts/test-startup.cjs`。默认读取本机 DevEco Studio 内置 TypeScript；可用 `STELLAR_TYPESCRIPT` 指定包路径，用 `STELLAR_TEST_DATE` 覆盖日期。', '',
    '| 编号 | 测试项 | 输入 | 预期结果 | 实际结果 | 结论 |', '|---|---|---|---|---|---|',
    ...cases.map(t => `| ${[t.id, t.title, t.input, t.expected, t.actual, t.passed ? '通过' : '失败'].map(cell).join(' | ')} |`), '',
    '异步检查在每个用例后等待事件循环任务完成，并监听 `unhandledRejection`；出现任何未处理的 Promise 拒绝都会使对应测试失败。', ''];
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs/启动回归测试.md'), lines.join('\n'));
  fs.writeFileSync(path.join(root, 'docs/startup-test-results.json'), JSON.stringify({ date: testDate, scope: 'host-entry-ability-kit-mock', passed, total: cases.length, cases }, null, 2));
  console.log(`${passed}/${cases.length} passed; startup regression evidence written.`);
  process.removeListener('unhandledRejection', onUnhandled);
  if (passed !== cases.length) process.exitCode = 1;
})();
