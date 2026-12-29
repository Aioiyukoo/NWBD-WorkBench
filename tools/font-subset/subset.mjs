#!/usr/bin/env node
/**
 * 中文字体子集化：按 charset.txt（+ 可选的源码扫描）从完整字体生成 woff2 子集。
 *
 * 1. 准备完整字体（任选其一）：
 *    - Google Fonts 的可变字体 NotoSansSC[wght].ttf（推荐；一个文件覆盖 400 / 500 / 600）
 *      https://github.com/google/fonts/tree/main/ofl/notosanssc
 *    - 各字重的静态 OTF / TTF（如 NotoSansSC-Regular.otf）
 * 2. 安装依赖：npm install -D subset-font（本包不带 package.json，在使用本包的项目中安装）
 * 3. 生成三个字重（可变字体用 --weight 固定字重）：
 *    node tools/font-subset/subset.mjs --source ~/Downloads/NotoSansSC[wght].ttf --weight 400 --out fonts/NotoSansSC-400.woff2
 *    node tools/font-subset/subset.mjs --source ~/Downloads/NotoSansSC[wght].ttf --weight 500 --out fonts/NotoSansSC-500.woff2
 *    node tools/font-subset/subset.mjs --source ~/Downloads/NotoSansSC[wght].ttf --weight 600 --out fonts/NotoSansSC-600.woff2
 *
 * 参数：
 *   --source <file>     完整字体（ttf / otf / woff / woff2），必填
 *   --out <file>        输出 woff2，默认 fonts/NotoSansSC-<weight>.woff2（相对包根）
 *   --weight <n>        可变字体固定的 wght 值；静态字体可省略
 *   --charset <file>    字表，默认 tools/font-subset/charset.txt
 *   --scan <dir,...>    额外扫描这些目录中 .ts/.tsx/.js/.jsx/.md/.json/.html 文件里的中文与全角标点并入子集
 *   --update-charset    把扫描到、字表中没有的字追加写回 charset.txt（便于提交）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import subsetFont from 'subset-font'

const here = path.dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const opt = (k, d) => {
  const i = args.indexOf(k)
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d
}
const flag = (k) => args.includes(k)

const source = opt('--source')
if (!source) {
  console.error('缺少 --source <完整字体文件>。用法见文件头注释。')
  process.exit(1)
}
const weight = opt('--weight')
const charsetFile = opt('--charset', path.join(here, 'charset.txt'))
const out = opt('--out', path.join(here, '../../fonts', `NotoSansSC-${weight ?? 400}.woff2`))
const scanDirs = (opt('--scan', '') || '').split(',').filter(Boolean)

const readCharset = (file) =>
  fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter((l) => !l.startsWith('#'))
    .join('')
    .replace(/[\n\r\t ]/g, '') // 只去 ASCII 空白；全角空格 U+3000 属于字表

const chars = new Set(readCharset(charsetFile))
for (let c = 0x20; c <= 0x7e; c++) chars.add(String.fromCharCode(c)) // ASCII 始终保留

const walk = (d) =>
  fs.existsSync(d)
    ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' || e.name.startsWith('.') ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
    : []
const added = new Set()
for (const dir of scanDirs) {
  for (const f of walk(dir).filter((f) => /\.(tsx?|jsx?|md|json|html)$/.test(f))) {
    for (const ch of fs.readFileSync(f, 'utf8')) {
      if (/[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/.test(ch) && !chars.has(ch)) {
        chars.add(ch)
        added.add(ch)
      }
    }
  }
}

const text = [...chars].join('')
const input = fs.readFileSync(source)
const t0 = Date.now()
const woff2 = await subsetFont(input, text, {
  targetFormat: 'woff2',
  ...(weight ? { variationAxes: { wght: Number(weight) } } : {}),
})
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, woff2)
console.log(`子集：${chars.size} 个字符（扫描新增 ${added.size}）→ ${out}  ${(woff2.length / 1024).toFixed(0)} KB  ${Date.now() - t0}ms`)

if (flag('--update-charset') && added.size) {
  fs.appendFileSync(charsetFile, `\n# 扫描追加（${new Date().toISOString().slice(0, 10)}，${added.size} 个）\n${[...added].join('')}\n`)
  console.log(`已追加 ${added.size} 个字到 ${charsetFile}`)
}
