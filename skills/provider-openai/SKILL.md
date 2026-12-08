---
name: provider-openai
description: Use this skill when adding or maintaining OpenAI provider adapter logic under the shared provider contract.
---

# Provider OpenAI

## Use This Skill When
- Implementing OpenAI chat generation/streaming in provider adapters.
- Mapping OpenAI response payloads into normalized app format.

## Adapter Contract
- Implement `ChatProviderAdapter` in `internal/providers/provider.go`.
- Provide `Provider()`, `Generate(ctx, request)`, `StreamGenerate(ctx, request)`, and `Healthcheck()` with the interface's Go types.

## Rules
- Do not call OpenAI directly from routes/UI.
- Normalize errors to the app's Go error handling conventions.
- Keep model/provider configuration session-driven.

## Tests
- Unit tests for success path, stream parsing, and error mapping.
