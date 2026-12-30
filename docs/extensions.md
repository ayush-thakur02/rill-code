# Extensions

## Skills

Use `rill --skills` to list user folders and the built-in review profile. Put user instructions in `~/.config/rill/skills/<name>/SKILL.md`. Names use ASCII letters, numbers, hyphen and underscore. Select one with `rill --skill <name> "task"`. The first 16,000 bytes supply instructions. The client does not execute scripts from skills. The review name enables read-only mode.

## Signed MCP manifest

Rill reads one user-level plugin at a time. OpenSSL verifies the exact JSON bytes against a public key pinned outside the repository. Obtain that key independently from a publisher you trust. Pin the publisher key at `~/.config/rill/publisher.pem`. Obtain a directory containing `plugin.json` and its detached `plugin.sig`. Run `rill --install-plugin /absolute/path/to/bundle` and inspect the signed policy before confirming. Rill writes both files together as one atomic `active.json` snapshot. It verifies the signature again when loading. An invalid update preserves the active snapshot. If no snapshot exists, a signed file pair in the configuration directory also works.

```json
{
  "name": "docs",
  "transport": "stdio",
  "target": "/absolute/path/to/trusted-server",
  "args": ["--stdio"],
  "protocol": "2025-11-25",
  "tools": ["lookup"],
  "hooks": []
}
```

Publishers can sign a manifest with an existing OpenSSL-compatible signing key. Keep the private key outside the client and distributed package.

```sh
openssl dgst -sha256 -sign publisher-private.pem -out plugin.sig plugin.json
openssl dgst -sha256 -verify publisher.pem -signature plugin.sig plugin.json
```

The signature authenticates the manifest, including its executable path or URL. It does not authenticate an installed executable or guarantee a server's behavior. Inspect and secure the executable separately. The installer handles policy bundles only. Install the trusted MCP executable separately.

## Discovery, calls and hooks

Run `rill --tools` to approve and inspect the first tools/list page. Only listed policy names are available to the coder. Model-facing names use the form docs:lookup. Calls must be standalone. Approving a call shares its result with the provider. The client displays target, arguments and request before invocation.

- Local stdio supports pinned 2025-06-18 and 2025-11-25 initialization with version and tool capability checks. Select legacy-auto to offer 2025-11-25 and accept either supported legacy version. It also supports stateless 2026-07-28 requests. The process receives a restricted environment. The executable still runs as your user.
- For stateless HTTP use transport http, protocol 2026-07-28 and a full target URL. Optional RILL_MCP_TOKEN goes to that configured target. Prefer HTTPS. The adapter accepts JSON or simple SSE responses that terminate. No OAuth, cross-era protocol fallback or persistent connections.
- Hooks are opt-in. Put before_run, before_apply or after_apply in both hooks and tools. The named tool receives an empty object. Every invocation requires approval. Declining a pre-hook blocks the action. An after_apply failure cannot undo completed edits.
- Read-only and demo sessions disable plugin execution. A missing or invalid signature leaves the extension disabled. Hooks therefore are not an organization-wide enforcement mechanism.

See the [MCP protocol changes](https://modelcontextprotocol.io/specification/2026-07-28/changelog) for the distinction between initialized and stateless requests.
