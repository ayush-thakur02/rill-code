import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const binary = fileURLToPath(new URL('../bin/rill-core', import.meta.url))
export function core(op, fields = {}) {
  const input = JSON.stringify({
    provider: 'custom',
    model: '',
    effort: 'off',
    role: 'coder',
    task: '',
    context: '',
    step: 0,
    limit: 8,
    team: false,
    ...fields,
    op,
  })
  const run = spawnSync(binary, [], {
    input,
    encoding: 'utf8',
    maxBuffer: 5000000,
    timeout: 10000,
    env: {},
  })
  if (run.error?.code === 'ENOENT')
    throw Error('Build the Blood engine with npm run build')
  if (run.status !== 0)
    throw Error('Blood engine failed. Check input size and build.')
  const result = JSON.parse(run.stdout)
  if (result.error) throw Error(result.error)
  return result
}

export function config(env) {
  const provider = env.RILL_PROVIDER || 'openai'
  const options = {
    openai: ['https://api.openai.com/v1/responses', env.OPENAI_API_KEY],
    anthropic: ['https://api.anthropic.com/v1/messages', env.ANTHROPIC_API_KEY],
    custom: [env.RILL_ENDPOINT, env.RILL_API_KEY],
  }
  if (!Object.hasOwn(options, provider)) throw Error('Unknown provider')
  const [url, key] = options[provider]
  if (!url || !env.RILL_MODEL || (!key && provider !== 'custom'))
    throw Error('Set model, endpoint and provider credentials. See --help.')
  const endpoint = new URL(url)
  if (
    endpoint.username ||
    endpoint.password ||
    !(
      endpoint.protocol === 'https:' ||
      (endpoint.protocol === 'http:' &&
        ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname))
    )
  )
    throw Error('Use HTTPS or local HTTP')
  const effort = env.RILL_EFFORT || (provider === 'custom' ? 'off' : 'max')
  if (!['off', 'low', 'medium', 'high', 'xhigh', 'max'].includes(effort))
    throw Error('Unknown effort level')
  return { provider, model: env.RILL_MODEL, effort, endpoint, key }
}

export async function complete(cfg, turn, transport = fetch) {
  const { provider, model, effort, endpoint, key } = cfg
  const headers = { 'content-type': 'application/json' }
  if (provider === 'anthropic')
    Object.assign(headers, {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    })
  else if (key) headers.authorization = 'Bearer ' + key
  const body = core('request', { ...turn, provider, model, effort })
  const res = await transport(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(180000),
  })
  if (!res.ok)
    throw Error(
      provider +
        ' HTTP ' +
        res.status +
        ' — check model, key, effort and quota',
    )
  const data = await res.json()
  const text =
    provider === 'custom'
      ? data.choices?.[0]?.message?.content
      : provider === 'anthropic'
        ? data.content
            ?.filter((x) => x.type === 'text')
            .map((x) => x.text)
            .join('')
        : data.output
            ?.flatMap((x) => (x.type === 'message' ? x.content : []))
            .filter((x) => x.type === 'output_text')
            .map((x) => x.text)
            .join('')
  if (
    !text ||
    data.status === 'incomplete' ||
    data.stop_reason === 'max_tokens'
  )
    throw Error('Missing or truncated provider output')
  return { text, usage: data.usage }
}
