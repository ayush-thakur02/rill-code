# Delivery ledger

Each branch has an acceptance check. Inspect its commits with `git log --graph --oneline --all`.

| Branch | Acceptance | Status |
| --- | --- | --- |
| feat/engine | Blood handles role plans, turn limits, provider payloads and tool decisions | Built · 3 VM tests passed |
| feat/code-mode | Process generated JS in QuickJS, constrain reads and preview edits | Built · preview smoke test |
| feat/terminal | Parallel discovery, coding loop, independent review, trace replay | Built · offline team smoke test |
| feat/extensions | User-selected skills and approved plugin calls | Built · stdio 2025-06-18 subset |
| test/release | Local provider fixtures, negative tests, quickstart | Planned |
