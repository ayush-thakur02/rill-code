import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { core, config, complete } from '../host/engine.mjs'
import { execute, workspace } from '../host/workspace.mjs'
import { extensions, invoke } from '../host/extensions.mjs'

function fixture(t) {
  const dir = fs.mkdtempSync(join(os.tmpdir(), 'rill-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  fs.writeFileSync(join(dir, 'hello.txt'), 'old')
  fs.writeFileSync(join(dir, '.env'), 'excluded')
  fs.symlinkSync('hello.txt', join(dir, 'link'))
  const git = (...a) => execFileSync('git', a, { cwd: dir })
  git('init', '-q')
  git('add', '.')
  return { dir, ws: workspace(dir) }
}
for (const provider of ['openai', 'anthropic', 'custom'])
  test(provider + ' request and text extraction', async () => {
    const cfg = config({
      RILL_PROVIDER: provider,
      RILL_MODEL: 'fixture',
      RILL_EFFORT: 'max',
      RILL_ENDPOINT: 'http://localhost/v1/chat/completions',
      OPENAI_API_KEY: 'o-key',
      ANTHROPIC_API_KEY: 'a-key',
      RILL_API_KEY: 'c-key',
    })
    const text = '{"final":"ok"}'
    const { text: out } = await complete(
      cfg,
      { task: 'quote "\n中文' },
      async (url, init) => {
        const body = JSON.parse(init.body)
        assert.equal(init.redirect, 'error')
        assert.equal(body.model, 'fixture')
        assert.ok(
          (body.input ?? body.messages.at(-1).content).includes(
            'quote "\n中文',
          ),
        )
        if (provider === 'openai') {
          assert.equal(init.headers.authorization, 'Bearer o-key')
          assert.equal(body.reasoning.effort, 'max')
          return Response.json({
            output: [
              { type: 'message', content: [{ type: 'output_text', text }] },
            ],
          })
        }
        if (provider === 'anthropic') {
          assert.equal(init.headers['x-api-key'], 'a-key')
          assert.equal(body.thinking.type, 'adaptive')
          assert.equal(body.output_config.effort, 'max')
          return Response.json({
            content: [
              { type: 'thinking', thinking: 'skip' },
              { type: 'text', text },
            ],
          })
        }
        assert.equal(body.reasoning_effort, 'max')
        assert.equal(init.headers.authorization, 'Bearer c-key')
        return Response.json({ choices: [{ message: { content: text } }] })
      },
    )
    assert.equal(out, text)
  })
test('custom endpoint has isolated credentials and optional reasoning', () => {
  assert.throws(() =>
    config({
      RILL_PROVIDER: 'custom',
      RILL_MODEL: 'x',
      RILL_ENDPOINT: 'http://example.org',
    }),
  )
  assert.equal(
    config({
      RILL_PROVIDER: 'custom',
      RILL_MODEL: 'x',
      RILL_ENDPOINT: 'https://example.org',
      OPENAI_API_KEY: 'never',
    }).key,
    undefined,
  )
  assert.ok(!('reasoning_effort' in core('request')))
})
test('workspace preview, conflict detection and write', (t) => {
  const { dir, ws } = fixture(t)
  ws.edit('hello.txt', 'old', 'new')
  assert.match(ws.diff(), /\+new/)
  assert.equal(fs.readFileSync(join(dir, 'hello.txt'), 'utf8'), 'old')
  fs.writeFileSync(join(dir, 'hello.txt'), 'external')
  assert.throws(() => ws.apply(), /Changed/)
  assert.equal(fs.readFileSync(join(dir, 'hello.txt'), 'utf8'), 'external')
  const second = workspace(dir)
  second.edit('src/new.txt', '', 'approved')
  second.apply()
  assert.equal(fs.readFileSync(join(dir, 'src/new.txt'), 'utf8'), 'approved')
})
test('excluded paths, links and traversal', (t) => {
  const { ws } = fixture(t)
  for (const p of [
    '../file',
    '.env',
    '/tmp/something',
    'link',
    'src/../file',
    '.git/config',
    'id_rsa',
  ]) {
    assert.throws(() => ws.read(p))
    assert.throws(() => ws.edit(p, '', 'write'))
  }
})
test('restricted roles, bounded execution and step rollback', async (t) => {
  const { ws } = fixture(t)
  assert.equal(
    (
      await execute(
        ws,
        'reviewer',
        'return [typeof process, typeof edit, typeof fetch]',
      )
    ).output,
    '["undefined","undefined","undefined"]',
  )
  await assert.rejects(
    execute(ws, 'coder', 'edit("file","","a");throw Error("oops")'),
  )
  assert.equal(ws.pending.size, 0)
  await assert.rejects(execute(ws, 'coder', 'while(true){}'))
  assert.equal(
    (await execute(ws, 'scout', 'return search("old")')).output,
    '[["hello.txt",1,"old"]]',
  )
})
test('skill discovery and approved MCP invocation', async (t) => {
  const { dir } = fixture(t)
  const script = join(dir, 'server.cjs')
  fs.writeFileSync(
    script,
    `require('readline').createInterface({input:process.stdin}).on('line',line=>{
 const msg=JSON.parse(line)
 if(msg.id)console.log(JSON.stringify({jsonrpc:'2.0',id:msg.id,result:msg.id===1?
 {protocolVersion:'2025-06-18',capabilities:{tools:{}}}:{content:[{type:'text',text:msg.params.arguments.value}]}}))
 })`,
  )
  fs.writeFileSync(
    join(dir, 'plugins.json'),
    JSON.stringify({
      demo: {
        command: process.execPath,
        args: [script],
        tools: { echo: 'Echo value' },
      },
    }),
  )
  const { skills, tools } = extensions(dir)
  assert.ok(skills.has('review'))
  const call = { name: 'demo:echo', args: { value: 'orange' } }
  assert.equal(await invoke(tools, call, async () => false), 'Declined')
  assert.match(await invoke(tools, call, async () => true), /orange/)
})
test('end-to-end local chat provider, team handoff and replay', async (t) => {
  const { dir } = fixture(t)
  const seen = []
  const server = createServer(async (req, res) => {
    let data = ''
    for await (const chunk of req) data += chunk
    const [sys, user] = JSON.parse(data).messages
    const role = sys.content.split(' ')[0]
    seen.push([role, user.content])
    let action = { final: 'report-' + role }
    if (role === 'Solve' && !user.content.includes('Proposed hello.txt'))
      action = { code: 'return edit("hello.txt","old","updated")' }
    res.end(
      JSON.stringify({
        choices: [{ message: { content: JSON.stringify(action) } }],
      }),
    )
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const env = {
    ...process.env,
    HOME: dir,
    RILL_PROVIDER: 'custom',
    RILL_MODEL: 'fixture',
    RILL_ENDPOINT: 'http://127.0.0.1:' + server.address().port,
  }
  const cli = resolve('host/cli.mjs')
  const proc = spawn(process.execPath, [cli, '--team', 'Update fixture'], {
    env,
    cwd: dir,
  })
  let log = ''
  for (const stream of [proc.stdout, proc.stderr])
    stream.on('data', (d) => (log += d))
  const [status] = await once(proc, 'close')
  assert.equal(status, 0, log)
  assert.equal(seen.length, 5)
  assert.ok(
    seen[2][1].includes('report-Locate') &&
      seen[2][1].includes('report-Design'),
  )
  assert.match(seen.at(-1)[1], /\+updated/)
  assert.equal(fs.readFileSync(join(dir, 'hello.txt'), 'utf8'), 'old')
  const id = log.match(/[a-f0-9-]{36}/)[0]
  const replay = execFileSync(process.execPath, [cli, '--trace', id], {
    env,
    cwd: dir,
    encoding: 'utf8',
  })
  assert.match(replay, /preview only/)
  assert.doesNotMatch(replay, /Update fixture|updated/)
})
