# Remote onboarding

Approved sequence (2026-09-28):

- [x] Home dashboard: explain shared memory, project access, agent setup, first useful prompts; preserve deep links.
- [x] Personal tokens: focused form, named projects, explicit all-project access, 30/90/365-day expiry, optional tool restrictions, one-time secret and revocation.
- [x] Remote setup: client-specific instructions, reachable server address, secret-safe configuration, honest credential verification and activity descriptions.
- [ ] Verify generated configurations with each installed native client; browser verification alone is not a native-client compatibility test.
- [x] Client edition: remote-only build, private token import, dependency boundary, and Apple Silicon/Intel CI archives.
- [x] Public client distribution: client 0.1.0 binaries and checksum-pinned `continuwitty-client` Homebrew formula; anonymous downloads and native install/tests passed.
- [ ] Browser CLI login: single-use pairing, scoped device credentials in Keychain, named server profiles.
- [ ] Native OAuth connectors: compatibility/security review before enabling; test Desktop separately from Claude Code.

Only hosts run the server/database. Direct HTTP-capable agents need no Continuwitty CLI. A host CLI cannot configure another computer. Installation instructions must distinguish existing native agent commands from proposed Continuwitty commands. Browser token tests do not prove agent installation or a persistent connection. Token usage can include manual verification; never infer agent identity from token last-use alone.

Validation: frontend interaction tests, backend gate/evals, Docker acceptance, theme/responsive review, CodeScene safeguard before each phase commit. Preserve session hiding, token authorization, and one-year personal expiry. No schema changes planned for the first delivery.

- [x] Claude Code memory skill and credential-free web download; validation recorded in the implementation log.
