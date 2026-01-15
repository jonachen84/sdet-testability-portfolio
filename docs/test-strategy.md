# Test strategy
This repo is designed around a test pyramid:
- Unit tests: business logic and invariants
- Component tests: HTTP service + faked dependencies
- Contract tests: boundary expectations for payment provider
- E2E tests: minimal smoke checks only
