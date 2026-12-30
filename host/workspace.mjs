import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createPatch } from 'diff'
import { getQuickJS } from 'quickjs-emscripten'

const blocked =
  /(^|\/)(\.|node_modules\/|vendor\/|dist\/)|secret|credential|password|token|\.pem$|\.key$|\.p12$|\.pfx$|id_rsa/i
function valid(p) {
  return (
    typeof p === 'string' &&
    p.length > 0 &&
    p.length < 300 &&
    !blocked.test(p) &&
    !/[\\:\x00-\x1f]/.test(p) &&
    !p.split('/').includes('') &&
    path.posix.normalize(p) === p
  )
}
export function workspace(dir) {
  const root = fs.realpathSync(dir)
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 8388608,
    })
  if (git('rev-parse', '--show-prefix').trim())
    throw Error('Start in the Git repository root')
  const paths = new Set(git('ls-files', '-z').split('\0').filter(valid))
  const pending = new Map()
  function disk(p) {
    if (!valid(p)) throw Error('Path excluded')
    let name = root
    for (const part of p.split('/')) {
      name = path.join(name, part)
      const info = fs.lstatSync(name, { throwIfNoEntry: false })
      if (!info) return null
      if (info.isSymbolicLink()) throw Error('Links excluded')
      if (
        name === path.join(root, p) &&
        (!info.isFile() || info.nlink !== 1 || info.size > 131072)
      )
        throw Error('Unsupported file')
    }
    const bytes = fs.readFileSync(name)
    if (bytes.includes(0)) throw Error('Binary file')
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
      bytes,
    )
  }
  function read(p) {
    if (pending.has(p)) return pending.get(p).after
    if (!paths.has(p)) throw Error('Read requires a tracked file')
    const value = disk(p)
    if (value === null) throw Error('Missing file')
    return value
  }
  function edit(p, before, after) {
    if (
      !valid(p) ||
      typeof before !== 'string' ||
      typeof after !== 'string' ||
      after.includes('\0')
    )
      throw Error('Invalid edit')
    if (pending.size >= 16 && !pending.has(p))
      throw Error('File budget exceeded')
    const original = pending.has(p) ? pending.get(p).original : disk(p)
    let result = after
    if (before === '') {
      if (original !== null || paths.has(p) || pending.has(p))
        throw Error('File already exists')
    } else {
      const current = read(p)
      const at = current.indexOf(before)
      if (at < 0 || at !== current.lastIndexOf(before))
        throw Error('Edit needs one unique match')
      result = current.slice(0, at) + after + current.slice(at + before.length)
    }
    if (Buffer.byteLength(result) > 131072) throw Error('Edit too large')
    pending.set(p, { original, after: result })
    return 'Proposed ' + p
  }
  function diff() {
    return [...pending]
      .map(
        ([p, v]) =>
          createPatch(p, v.original ?? '', v.after, 'original', 'proposed', {
            timeout: 500,
          }) ??
          (() => {
            throw Error('Diff too large')
          })(),
      )
      .join('')
  }
  function apply() {
    for (const [p, v] of pending)
      if (disk(p) !== v.original) throw Error('Changed since preview: ' + p)
    for (const [p, v] of pending) {
      const dest = path.join(root, p)
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      if (disk(p) !== v.original) throw Error('Concurrent change: ' + p)
      fs.writeFileSync(dest, v.after, {
        flag: v.original === null ? 'wx' : 'w',
      })
    }
    pending.clear()
  }
  return { paths, pending, read, edit, diff, apply }
}

// Only JSON strings cross the WebAssembly boundary. No Node objects enter the guest.
export async function execute(ws, role, code, audit = () => {}) {
  const QuickJS = await getQuickJS()
  const vm = QuickJS.newContext()
  vm.runtime.setMemoryLimit(24 * 1024 * 1024)
  vm.runtime.setMaxStackSize(512 * 1024)
  const deadline = Date.now() + 1500
  vm.runtime.setInterruptHandler(() => Date.now() > deadline)
  let calls = 0,
    plugin = null
  const checkpoint = new Map(ws.pending)
  const files = () =>
    [...new Set([...ws.paths, ...ws.pending.keys()])].slice(0, 5000)
  const api = {
    files,
    read: ws.read,
    search(query) {
      if (typeof query !== 'string' || !query)
        throw Error('Expected search string')
      const hits = []
      for (const p of files().slice(0, 500)) {
        if (Date.now() > deadline) break
        let value
        try {
          value = ws.read(p)
        } catch {
          continue
        }
        for (const [i, line] of value.split('\n').entries())
          if (line.includes(query)) {
            hits.push([p, i + 1, line.slice(0, 240)])
            if (hits.length >= 40) return hits
          }
      }
      return hits
    },
  }
  if (role === 'coder')
    Object.assign(api, {
      edit: ws.edit,
      plugin(name, args) {
        if (
          plugin ||
          typeof name !== 'string' ||
          !args ||
          Array.isArray(args) ||
          typeof args !== 'object'
        )
          throw Error('Invalid tool call')
        plugin = { name, args }
        return 'Requested'
      },
    })
  try {
    for (const [name, fn] of Object.entries(api)) {
      const handle = vm.newFunction('_' + name, (arg) => {
        if (++calls > 64 || Date.now() > deadline)
          throw Error('Call budget exceeded')
        if (!arg || vm.typeof(arg) !== 'string') throw Error('Invalid argument')
        const raw = vm.getString(arg)
        if (raw.length > 150000) throw Error('Input too large')
        try {
          const args = JSON.parse(raw)
          if (!Array.isArray(args) || args.length > 3)
            throw Error('Invalid argument list')
          const result = fn(...args)
          audit(name, 'ok')
          return vm.newString(JSON.stringify(result))
        } catch (e) {
          audit(name, 'refused')
          throw Error(e.message.slice(0, 180))
        }
      })
      vm.setProp(vm.global, '_' + name, handle)
      handle.dispose()
    }
    const bindings = Object.keys(api)
      .map(
        (n) =>
          'const ' + n + '=(...a)=>JSON.parse(_' + n + '(JSON.stringify(a)));',
      )
      .join('\n')
    const result = vm.evalCode(
      '"use strict";\n' +
        bindings +
        '\nJSON.stringify((function(){\n' +
        code +
        '\n})() ?? null)',
    )
    if (result.error) {
      result.error.dispose()
      throw Error(
        'Code Mode failed. Check paths, unique matches and resource limits.',
      )
    }
    const output = vm.getString(result.value)
    result.value.dispose()
    return { output: output.slice(0, 12000), plugin }
  } catch (e) {
    ws.pending.clear()
    for (const [p, v] of checkpoint) ws.pending.set(p, v)
    throw e
  } finally {
    vm.dispose()
  }
}
