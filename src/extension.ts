import * as vscode from 'vscode';
import { parse } from 'yaml';

interface LintIssue {
  line: number; col: number; endCol: number;
  message: string; severity: vscode.DiagnosticSeverity; code: string;
}

function checkUnpinnedActions(text: string): LintIssue[] {
  const issues: LintIssue[] = [];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const match = line.match(/uses:\s*['"]?([^'"#\s]+)/);
    if (match) {
      const action = match[1];
      const ref = action.split('@')[1];
      if (ref && ref.length !== 40 && !ref.includes('sha256:')) {
        issues.push({
          line: i, col: line.indexOf(action), endCol: line.indexOf(action) + action.length,
          message: `Action '${action}' not pinned to SHA. Mutable tags = supply chain risk.`,
          severity: vscode.DiagnosticSeverity.Warning, code: 'WL001',
        });
      }
    }
  });
  return issues;
}

function checkDeprecated(text: string): LintIssue[] {
  const issues: LintIssue[] = [];
  const lines = text.split('\n');
  const deprecated = [
    { pattern: '::set-output', fix: '$GITHUB_OUTPUT' },
    { pattern: '::save-state', fix: '$GITHUB_STATE' },
    { pattern: '::set-env', fix: '$GITHUB_ENV' },
  ];
  lines.forEach((line, i) => {
    for (const dep of deprecated) {
      if (line.includes(dep.pattern)) {
        issues.push({
          line: i, col: 0, endCol: line.length,
          message: `Deprecated: '${dep.pattern}'. Use ${dep.fix} instead.`,
          severity: vscode.DiagnosticSeverity.Warning, code: 'WL002',
        });
      }
    }
  });
  return issues;
}

function checkPRTarget(doc: any, text: string): LintIssue[] {
  const issues: LintIssue[] = [];
  if (doc?.on?.pull_request_target) {
    const lines = text.split('\n');
    const triggerLine = lines.findIndex(l => l.includes('pull_request_target'));
    if (triggerLine >= 0 && text.includes('actions/checkout') && text.includes('head.sha')) {
      issues.push({
        line: triggerLine, col: 0, endCol: lines[triggerLine].length,
        message: 'pull_request_target + checkout of PR head = exploitable. Untrusted code gets write permissions.',
        severity: vscode.DiagnosticSeverity.Error, code: 'WL003',
      });
    }
  }
  return issues;
}

function checkSecretExposure(text: string): LintIssue[] {
  const issues: LintIssue[] = [];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    if (line.match(/echo\s.*\$\{\{.*secrets\./) && !line.includes('add-mask')) {
      issues.push({
        line: i, col: 0, endCol: line.length,
        message: 'Possible secret leak. Echoing secrets without masking exposes them in logs.',
        severity: vscode.DiagnosticSeverity.Error, code: 'WL005',
      });
    }
  });
  return issues;
}

let diagnostics: vscode.DiagnosticCollection;

export function activate(ctx: vscode.ExtensionContext) {
  diagnostics = vscode.languages.createDiagnosticCollection('workflow-linter');
  ctx.subscriptions.push(diagnostics);
  ctx.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(lint),
    vscode.workspace.onDidSaveTextDocument(lint),
    vscode.workspace.onDidChangeTextDocument(e => lint(e.document)),
  );
  vscode.workspace.textDocuments.forEach(lint);
}

function lint(doc: vscode.TextDocument) {
  if (doc.languageId !== 'yaml' || !doc.uri.fsPath.includes('.github/workflows')) {
    diagnostics.delete(doc.uri); return;
  }
  const text = doc.getText();
  let parsed: any;
  try { parsed = parse(text); } catch { return; }
  if (!parsed) return;

  const all = [
    ...checkUnpinnedActions(text),
    ...checkDeprecated(text),
    ...checkPRTarget(parsed, text),
    ...checkSecretExposure(text),
  ];

  diagnostics.set(doc.uri, all.map(issue => {
    const d = new vscode.Diagnostic(
      new vscode.Range(issue.line, issue.col, issue.line, issue.endCol),
      issue.message, issue.severity
    );
    d.code = issue.code; d.source = 'Workflow Linter';
    return d;
  }));
}

export function deactivate() { diagnostics?.dispose(); }
