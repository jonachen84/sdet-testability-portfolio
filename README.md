# SDET Testability Portfolio (TypeScript)

A small **order-processing service** designed to demonstrate **SDET skillset** and **architecture decisions**:
architecture:
- Test pyramid (unit/component/contract, minimal E2E)
- Deterministic test boundaries (fake payment provider)
- Idempotent payment endpoint
- CI-friendly structure

## Quick start
```bash
npm install
npm run test:unit
npm run test:component
npm run test:contract
npm run test:e2e
npm run ci:local #Reproduce CI locally

```
