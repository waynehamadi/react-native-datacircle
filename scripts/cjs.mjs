// dist/cjs: CommonJS for jest and older Metro, which read `require` and `main`. Each source transpiled alone, as Babel
// would, its types the ESM build's (React Native 0.79 and later ship types only Node16 resolution finds, so a
// CommonJS-resolution tsc can't check it). Its own package.json says CommonJS to Node and to TypeScript.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import ts from 'typescript'

const src = new URL('../src/', import.meta.url)
const esm = new URL('../dist/esm/', import.meta.url)
const cjs = new URL('../dist/cjs/', import.meta.url)
mkdirSync(cjs, { recursive: true })
for (const name of readdirSync(src)) {
  if (!/\.tsx?$/.test(name)) continue
  const { outputText } = ts.transpileModule(readFileSync(new URL(name, src), 'utf8'), {
    fileName: name,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  })
  writeFileSync(new URL(name.replace(/\.tsx?$/, '.js'), cjs), outputText)
}
for (const name of readdirSync(esm)) {
  if (name.endsWith('.d.ts')) copyFileSync(new URL(name, esm), new URL(name, cjs))
}
writeFileSync(new URL('package.json', cjs), '{"type": "commonjs"}\n')
