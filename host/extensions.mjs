import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { parse } from 'yaml'

const dir = join(homedir(), '.config', 'rill')
export function extensions(home = dir) {
  const skills = new Map(),
    tools = new Map()
  const roots = [
    fileURLToPath(new URL('../skills', import.meta.url)),
    join(home, 'skills'),
  ]
  const cfg = join(home, 'plugins.json')
  const plugins = existsSync(cfg) ? JSON.parse(readFileSync(cfg, 'utf8')) : {}
  for (const [namespace, def] of Object.entries(plugins)) {
    if (
      !/^[a-z0-9-]+$/.test(namespace) ||
      !isAbsolute(def.command) ||
      !Array.isArray(def.args) ||
      !def.args.every((x) => typeof x === 'string')
    )
      throw Error('Invalid plugin manifest')
    for (const [name, description] of Object.entries(def.tools)) {
      if (!/^[\w.-]+$/.test(name) || typeof description !== 'string')
        throw Error('Invalid tool manifest')
      tools.set(namespace + ':' + name, { ...def, name, description })
    }
  }
  for (const root of roots)
    if (existsSync(root)) {
      for (const name of readdirSync(root)) {
        const file = join(root, name, 'SKILL.md')
        if (!/^[a-z0-9-]+$/.test(name) || !existsSync(file)) continue
        const match = readFileSync(file, 'utf8').match(
          /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/,
        )
        if (!match) throw Error('Malformed skill ' + name)
        const meta = parse(match[1], { maxAliasCount: 0 })
        if (meta.name !== name || !meta.description || skills.has(name))
          throw Error('Invalid or duplicate skill ' + name)
        skills.set(name, {
          description: meta.description,
          body: match[2].slice(0, 16000),
        })
      }
    }
  return { skills, tools }
}

// Each approved invocation gets a fresh local MCP process and no inherited API keys.
export async function invoke(tools, call, approve) {
  const def = tools.get(call.name)
  if (!def) return 'Unknown tool'
  if (
    !(await approve(
      'Start ' +
        JSON.stringify([def.command, ...def.args]) +
        ' for ' +
        call.name +
        ' ' +
        JSON.stringify(call.args) +
        ' and share its result?',
    ))
  )
    return 'Declined'
  const child = spawn(def.command, def.args, {
    env: { PATH: process.env.PATH },
    stdio: ['pipe', 'pipe', 'ignore'],
    timeout: 20000,
    killSignal: 'SIGKILL',
  })
  const lines = createInterface({ input: child.stdout })
  const input = lines[Symbol.asyncIterator]()
  const send = (msg) =>
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n')
  const receive = async (id) => {
    for (let i = 0; i < 100; i++) {
      const item = await input.next()
      if (item.done || item.value.length > 1000000) break
      const msg = JSON.parse(item.value)
      if (msg.id !== id || msg.method) continue
      if (msg.error || !msg.result) throw Error('MCP request failed')
      return msg.result
    }
    throw Error('MCP server closed or exceeded limits')
  }
  child.on('error', () => lines.close())
  child.stdin.on('error', () => lines.close())
  try {
    send({
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'rill', version: '0.1.0' },
      },
    })
    const hello = await receive(1)
    if (hello.protocolVersion !== '2025-06-18' || !hello.capabilities?.tools)
      throw Error('Incompatible MCP server')
    send({ method: 'notifications/initialized' })
    send({
      id: 2,
      method: 'tools/call',
      params: { name: def.name, arguments: call.args },
    })
    const result = await receive(2)
    return JSON.stringify({
      isError: !!result.isError,
      content: result.content?.filter((x) => x.type === 'text'),
    }).slice(0, 12000)
  } finally {
    lines.close()
    child.kill('SIGKILL')
  }
}
