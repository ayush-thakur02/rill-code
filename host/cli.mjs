#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { parseArgs, stripVTControlCharacters } from 'node:util'
import { createInterface } from 'node:readline/promises'
import { core, config, complete } from './engine.mjs'
import { execute, workspace } from './workspace.mjs'
import { extensions, invoke } from './extensions.mjs'

const clean = (s) =>
  stripVTControlCharacters(String(s)).replace(
    /[\x00-\x08\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,
    '�',
  )
const print = (s) => console.log(clean(s))
const cyan = (s) =>
  process.stdout.isTTY && !process.env.NO_COLOR
    ? '\x1b[36m' + clean(s) + '\x1b[0m'
    : clean(s)
const help = `Rill Code   /   programmable coding assistant

  rill --demo                         offline team walkthrough
  rill --team "Fix the empty result"  scout + plan → code → review
  rill --skill review "Audit parser"  load an instruction pack
  rill --read-only "Inspect tests"   disable edits and plugin calls
  rill --verify blood "Fix parsing"  offer a local test after applying
  rill --skills                       list skills and plugin tools
  rill --trace ID                     replay a local action timeline
  rill --steps 8 "Explain main"       2–32 turns for the coder
  rill                                start interactive mode

Set RILL_PROVIDER=openai|anthropic|custom and RILL_MODEL.
Use OPENAI_API_KEY, ANTHROPIC_API_KEY or RILL_ENDPOINT and optional RILL_API_KEY.
RILL_EFFORT=off|low|medium|high|xhigh|max. Run inside a trusted Git root.
Selected file contents may be sent to the provider. Noninteractive edits are preview-only.`
const state = join(homedir(), '.local', 'state', 'rill')
function show(e) {
  console.log(
    cyan(String(e.ms).padStart(6) + 'ms  ' + e.role.padEnd(9)) +
      clean(e.event + '  ' + e.detail),
  )
}
async function main() {
  const flag = { type: 'boolean' },
    value = { type: 'string' }
  const { values: v, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      demo: flag,
      'read-only': flag,
      verify: value,
      team: flag,
      help: flag,
      skills: flag,
      skill: value,
      trace: value,
      steps: value,
    },
  })
  if (v.help) return print(help)
  if (v.trace !== undefined) {
    if (!/^[a-f0-9-]{36}$/.test(v.trace)) throw Error('Use a session UUID')
    for (const line of fs
      .readFileSync(join(state, v.trace + '.jsonl'), 'utf8')
      .trim()
      .split('\n'))
      show(JSON.parse(line))
    return
  }
  const { skills, tools } = extensions()
  if (v.skills) {
    for (const [name, item] of [...skills, ...tools])
      print(name + '  ' + item.description)
    return
  }
  if (v.skill !== undefined && !skills.has(v.skill))
    throw Error('Unknown skill. Try --skills')
  const readOnly = v['read-only'] || v.skill === 'review'
  if (v.verify !== undefined && !['blood', 'npm'].includes(v.verify))
    throw Error('Use --verify blood or --verify npm')
  if (v.demo && readOnly) throw Error('Demo requires a simulated edit')
  const steps = Number(v.steps ?? 8)
  if (!Number.isInteger(steps) || steps < 2 || steps > 32)
    throw Error('Use 2–32 steps')
  const cfg = v.demo
    ? { provider: 'offline', model: 'demo', effort: 'off' }
    : config(process.env)
  const team = !!(v.team || v.demo)
  const terminal = process.stdin.isTTY && process.stdout.isTTY
  const rl = terminal
    ? createInterface({ input: process.stdin, output: process.stdout })
    : null
  const approve = async (message) =>
    !!rl &&
    !v.demo &&
    (await rl.question(clean(message) + ' [y/N] ')).trim().toLowerCase() === 'y'
  const history = []
  console.log(
    cyan('◆ Rill Code') +
      '   ' +
      clean(
        [cfg.provider, cfg.model, cfg.effort, team ? 'team' : 'solo'].join(
          '  /  ',
        ),
      ),
  )
  async function run(task) {
    const ws = workspace('.')
    const id = crypto.randomUUID(),
      start = Date.now()
    fs.mkdirSync(state, { recursive: true, mode: 0o700 })
    const log = join(state, id + '.jsonl')
    function record(role, event, detail = '', extra = {}) {
      const e = { ms: Date.now() - start, role, event, detail, ...extra }
      fs.appendFileSync(log, JSON.stringify(e) + '\n', { mode: 0o600 })
      show(e)
    }
    record('session', 'started', id)
    let reports = []
    const stages = core('plan', { team })
    async function agent(role) {
      const limit = core('budget', { role, limit: steps })
      const base = [
        skills.get(v.skill)?.body ?? '',
        ...history,
        ...reports,
        role === 'reviewer'
          ? 'Proposed diff:\n' + ws.diff().slice(0, 50000)
          : '',
        readOnly
          ? 'Read-only run. No edits or plugin calls are available. Answer with findings only.'
          : role === 'coder'
            ? [...tools]
                .map(([name, d]) => name + ' ' + d.description)
                .join('\n')
            : '',
        'Tracked paths: ' + JSON.stringify([...ws.paths].slice(0, 100)),
      ].join('\n')
      const trace = []
      record(role, 'started', 'up to ' + limit + ' turns')
      for (let step = 0; step < limit; step++) {
        const turn = {
          role,
          task,
          step,
          limit,
          context: base + '\n' + trace.join('\n').slice(-45000),
        }
        const result = v.demo
          ? { text: JSON.stringify(core('demo', turn)) }
          : await complete(cfg, turn)
        const usage = result.usage
        const tokens = Number(
          usage?.total_tokens ??
            (usage?.input_tokens ?? 0) + (usage?.output_tokens ?? 0),
        )
        record(
          role,
          'response',
          '#' + (step + 1) + (tokens ? ' · ' + tokens + ' tokens' : ''),
          { tokens },
        )
        try {
          const action = core('action', {
            role,
            step,
            limit,
            context: result.text
              .trim()
              .replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/g, ''),
          })
          if (action.final) {
            record(role, 'finished', action.final.length + ' characters')
            print('\n' + role + ' › ' + action.final + '\n')
            return role + ': ' + action.final.slice(0, 12000)
          }
          const { output, plugin } = await execute(
            ws,
            readOnly ? 'reader' : role,
            action.code,
            (name, status) => record(role, 'tool', name + ' ' + status),
          )
          record(
            role,
            'code',
            output.length + ' chars · ' + ws.pending.size + ' pending files',
          )
          trace.push(JSON.stringify({ code: action.code, output }))
          if (plugin) {
            const response = await invoke(tools, plugin, approve)
            record(
              role,
              'plugin',
              tools.has(plugin.name)
                ? plugin.name +
                    ' ' +
                    (response === 'Declined' ? 'declined' : 'returned')
                : 'unknown',
            )
            trace.push(response)
          }
        } catch (e) {
          record(role, 'rejected', 'step ' + (step + 1))
          if (step + 1 === limit) throw e
          trace.push(
            'Invalid step: ' +
              e.message.slice(0, 200) +
              ' Return one JSON action.',
          )
        }
      }
      throw Error('Turn limit reached')
    }
    try {
      for (const stage of stages) {
        if (reports.length)
          record(
            'session',
            'handoff',
            stage.join(' + ') + ' receives ' + reports.length + ' reports',
          )
        const outcomes = await Promise.allSettled(stage.map(agent))
        const bad = outcomes.find((x) => x.status === 'rejected')
        if (bad) throw bad.reason
        reports.push(...outcomes.map((x) => x.value))
      }
      let outcome = 'no edits'
      if (ws.pending.size) {
        const diff = ws.diff()
        print(diff)
        if (clean(diff) !== diff)
          throw Error('Control characters in diff. Refusing to apply.')
        outcome = 'preview only'
        if (await approve('Apply these local changes?')) {
          ws.apply()
          outcome = 'applied'
          record('session', 'edits', outcome)
          if (
            v.verify &&
            (await approve(
              'Run ' +
                v.verify +
                ' test with local user privileges? Only run trusted projects.',
            ))
          ) {
            const res = spawnSync(v.verify, ['test'], {
              timeout: 120000,
              killSignal: 'SIGKILL',
              encoding: 'utf8',
              maxBuffer: 2000000,
              env: {
                PATH: process.env.PATH,
                HOME: homedir(),
                BLOOD_CC: process.env.BLOOD_CC,
              },
            })
            print((res.stdout ?? '') + (res.stderr ?? ''))
            const passed = res.status === 0
            record(
              'session',
              'verification',
              v.verify + ' test ' + (passed ? 'passed' : 'failed'),
            )
            outcome += passed ? ' · tests passed' : ' · tests failed'
            if (!passed) process.exitCode = 1
          }
        }
      }
      record('session', 'complete', outcome)
      history.push([task, ...reports, outcome].join('\n').slice(-12000))
      if (history.length > 3) history.shift()
    } catch (e) {
      record('session', 'failed', 'see terminal')
      throw e
    }
  }
  try {
    if (v.demo) return await run('Propose a greeting in rill-example.txt')
    if (positionals.length) return await run(positionals.join(' '))
    if (!rl) throw Error('Provide a task or use --help')
    print('Type a task, /help, /clear or /quit')
    while (true) {
      const task = (await rl.question(cyan('rill › '))).trim()
      if (task === '/quit') break
      if (task === '/clear') {
        history.length = 0
        continue
      }
      if (task === '/help') {
        print(help)
        continue
      }
      if (task)
        try {
          await run(task)
        } catch (e) {
          print(e.message)
        }
    }
  } finally {
    rl?.close()
  }
}
main().catch((e) => {
  console.error(clean(e.message))
  process.exitCode = 1
})
