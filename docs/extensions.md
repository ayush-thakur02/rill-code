# Skills, plugins and trust boundaries

## Skills

Run `rill --skills` to list the bundled review skill, user skills and configured tools. Create `~/.config/rill/skills/parser-audit/SKILL.md` with the following content.

```md
---
name: parser-audit
description: Trace one input from tokenization through diagnostics.
---
Use the smallest input that distinguishes the two parser branches.
Cite file paths and identify any behavior you could not verify.
```

Use `rill --read-only --skill parser-audit "Inspect empty input"`. Names must match their folders. One selected skill contributes up to 16,000 characters. The bundled review skill enables read-only mode. Other skills are instructions, with no automatic scripts, dependency installation or implicit permission grants.

## Local MCP plugins

Create `~/.config/rill/plugins.json` only for trusted tools. Replace this example with a real executable and its actual input schema.

```json
{
  "docs": {
    "command": "/absolute/path/to/docs-server",
    "args": ["--stdio"],
    "tools": {
      "lookup": "Search local documentation. Input is an object with a string field named query."
    }
  }
}
```

The coder can request `plugin("docs:lookup", {query:"lexer"})`. Rill shows the executable, arguments, tool and payload before launch. Approval permits the result to go back to the provider. One call is allowed per step. Each invocation starts a fresh process, negotiates MCP 2025-06-18 over newline-delimited JSON-RPC, calls the named tool and returns text. The server inherits PATH only. The host attempts to kill the server after 20 seconds. No remote transport, tool auto-discovery, OAuth, streaming progress or persistent session support yet.

## Operating limits

- Use a trusted checkout, trusted provider and dedicated development account. File names, selected source, prior summaries, skill text and tool results can leave the machine. Tracked files may include secrets even with filename exclusions. Review your checkout before running. Do not rely on the filters as a secrets scanner.
- The CLI reads tracked UTF-8 files from the working tree, including uncommitted changes. It excludes hidden paths, common secret names, symlinks, hard-linked files and binaries. Files are capped at 128 KiB. The initial list includes up to 100 paths. The agent can list up to 5,000 and search the first 500 for up to 40 matches. Tool observations are truncated.
- Edits use one exact match, or an empty match to create a new file. Up to 16 files can be pending. Failed JS steps roll back their proposed changes. The reviewer gets up to 50,000 diff characters and can read pending files. The full terminal preview is authoritative.
- Existing contents are rechecked before writing. Multi-file writes are not transactional. Avoid concurrent writers or a checkout controlled by another process. Keep a clean Git checkpoint. Rejecting a preview discards it.
- QuickJS resource controls apply to generated code. They are not an operating-system sandbox. MCP servers and test scripts run as your local user and can access files and networks independently. Never approve an unfamiliar executable or run tests from untrusted code. Local test failure leaves applied edits in place.
- Event files remain until removed. Replay displays recorded metadata only. It cannot resume a run or reconstruct previous content.
