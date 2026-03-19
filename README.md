# 🔍 Workflow Linter — VS Code Extension

Lint GitHub Actions workflow files in real-time. Catch security issues, deprecated commands, and common mistakes before they reach CI.

## Features

- **🔒 Unpinned action detection** — flags mutable tags (supply chain risk)
- **⚠️ Deprecated command warnings** — `set-output`, `save-state`, `set-env`
- **🛡️ Security footgun detection** — `pull_request_target` exploit patterns
- **🔑 Secret exposure warnings** — echoing secrets without masking

## Install

Search "Workflow Linter" in VS Code Extensions, or:
```
ext install ollieb89.workflow-linter
```

## How It Works

Open any file in `.github/workflows/` and issues appear inline with squiggly underlines. Hover for details and fixes.

Zero config. Works immediately.

## Rules

| Code | What | Severity |
|------|------|----------|
| WL001 | Unpinned action (mutable tag) | Warning |
| WL002 | Deprecated GitHub command | Warning |
| WL003 | pull_request_target exploit | Error |
| WL005 | Secret exposure in logs | Error |

## Part of the Toolkit

- [workflow-guardian](https://github.com/marketplace/actions/workflow-guardian) — CI-time workflow linting
- **Workflow Linter** — editor-time workflow linting
- [test-results-reporter](https://github.com/ollieb89/test-results-reporter) — aggregate test results
- [pr-size-labeler](https://github.com/ollieb89/pr-size-labeler) — auto-label PRs by size

## License

MIT
