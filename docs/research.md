# Design notes · 30 December 2026

| Source | Decision for Rill |
| --- | --- |
| [Cloudflare Code Mode](https://blog.cloudflare.com/code-mode-mcp/) and [CodeAct](https://arxiv.org/abs/2402.01030) | Give the model one programmable interface. Let it filter data locally before returning evidence. Keep write authority outside generated code. |
| [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) and [trajectory UI](https://github.com/deepseek-ai/deepseek-harness/tree/master/packages/client/ui-trajectory) | Preserve event order, agent identity, timing and outcomes. Separate host integrations from decisions. |
| [Codex extensions](https://developers.openai.com/plugins) and [Claude Code extensions](https://code.claude.com/docs/en/features-overview) | Use discoverable skill folders, namespaced plugins and explicit tool permissions. |
| [OpenAI multi-agent orchestration](https://developers.openai.com/api/docs/guides/responses-multi-agent) | Start independent reads in parallel. Give one agent ownership of edits and have another review its diff. |
| [Responses](https://developers.openai.com/api/docs/guides/reasoning) and [Messages](https://platform.claude.com/docs/en/build-with-claude/effort) | Effort is model-specific. Pass explicit settings through, allow omission and surface rejected configurations. Never silently lower effort. |
| [Agent Skills](https://agentskills.io/specification) and [MCP transport](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports) | Load skill instructions on demand. Isolate external server lifecycles and require consent. |

These are design references. Rill has its own protocol and does not claim compatibility with every client extension. No performance advantage has been established.
