// Browser preview shares the exact domain sources with the native HarmonyOS app.
const fs = require('node:fs');
const path = require('node:path');
const ts = require(process.env.STELLAR_TYPESCRIPT || 'typescript');
const root = path.resolve(__dirname, '..');
for (const [source, target] of [['ExplorationEngine', 'exploration-engine.js'], ['HabitatEngine', 'engine.js']]) {
  const filename = path.join(root, 'entry/src/main/ets/model', source + '.ets');
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
    fileName: source + '.ts', reportDiagnostics: true
  });
  if ((result.diagnostics || []).some(d => d.category === ts.DiagnosticCategory.Error)) {
    throw new Error('Cannot transpile ' + source);
  }
  fs.writeFileSync(path.join(root, 'preview', target), result.outputText.replace(/from ['"]\.\/ExplorationEngine['"]/g, "from './exploration-engine.js'"));
  console.log('Updated preview/' + target);
}
