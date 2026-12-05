import { assessIssue, localToday } from '../src/checks.js';
import { fetchIssue } from '../src/issue-request.js';
import { handoffStatus } from '../src/handoff-status.js';
import { handoffSummary } from '../src/handoff-summary.js';

// Synthetic Jira data for reviewing the checker before an Atlassian account is connected.
const baseIssue = {
  id: '10001',
  key: 'DEMO-1',
  fields: {
    summary: 'Publish the judge walkthrough',
    description: 'Acceptance criteria: Five checks passed; the demo was uploaded and checked.',
    assignee: { accountId: 'demo-owner', displayName: 'Demo owner', active: true },
    duedate: '2026-12-20',
    issuetype: { subtask: false },
    subtasks: [],
    issuelinks: [],
    status: { name: 'Done', statusCategory: { key: 'done' } },
    resolution: { name: 'Done' }
  }
};

const blockedIssue = {
  ...baseIssue,
  id: '10002',
  key: 'DEMO-2',
  fields: {
    ...baseIssue.fields,
    summary: 'Send the judge walkthrough',
    description: 'Acceptance criteria: Five checks passed, but the demo was not uploaded.',
    status: { name: 'In progress', statusCategory: { key: 'indeterminate' } },
    resolution: null
  }
};

const staleLinkedIssue = {
  ...baseIssue,
  id: '10003',
  key: 'DEMO-3',
  fields: {
    ...baseIssue.fields,
    summary: 'Release the Jira change',
    issuelinks: [{
      type: { inward: 'is blocked by', outward: 'blocks' },
      inwardIssue: {
        id: '10004', key: 'DEMO-4',
        fields: { status: { name: 'Done', statusCategory: { key: 'done' } } }
      }
    }]
  }
};

const inactiveOwnerIssue = {
  ...baseIssue,
  id: '10005',
  key: 'DEMO-5',
  fields: {
    ...baseIssue.fields,
    summary: 'Hand off the finished Jira change',
    assignee: { accountId: 'former-owner', displayName: 'Former owner', active: false }
  }
};

const changedDuringCheckIssue = {
  ...baseIssue,
  id: '10006',
  key: 'DEMO-6'
};

export async function demoReports() {
  const today = new Date();
  const target = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
  const dueDate = localToday(target);
  const scenarios = [
    ['Ready handoff', baseIssue],
    ['Missing demo proof', blockedIssue],
    ['Reopened linked blocker', staleLinkedIssue],
    ['Inactive owner', inactiveOwnerIssue],
    ['Edited during check', changedDuringCheckIssue]
  ];
  return Promise.all(scenarios.map(async ([scenario, fixture]) => {
    const issue = { ...fixture, fields: { ...fixture.fields, duedate: dueDate } };
    let parentReads = 0;
    const requestJira = async (path) => ({
      ok: true,
      json: async () => path.includes('/issue/DEMO-4?')
        ? {
          id: '10004', key: 'DEMO-4',
          fields: { status: { name: 'In progress', statusCategory: { key: 'indeterminate' } }, resolution: null }
        }
        : (() => {
          const current = structuredClone(issue);
          parentReads += 1;
          if (scenario === 'Edited during check' && parentReads > 1) {
            current.fields.summary = 'Changed while Issue Proof checked it';
          }
          return current;
        })()
    });
    let result;
    try {
      result = assessIssue(await fetchIssue(requestJira, issue.id, 15000, issue.id), localToday(today));
    } catch (error) {
      if (scenario !== 'Edited during check') throw error;
      return { scenario, issue: issue.key, ready: false, nextAction: error.message,
        checks: [], handoffSummary: null };
    }
    const checkedAtMs = Date.now();
    const report = {
      ...result, checkedAtMs, checkedAtMonotonicMs: performance.now(),
      checkedDay: localToday(today), checkedManually: true,
      contextIssueId: issue.id, contextIssueKey: issue.key,
      checkedAt: new Date(checkedAtMs).toISOString()
    };
    const status = handoffStatus(report, {
      currentIssueId: issue.id, currentIssueKey: issue.key,
      today: localToday(today), now: checkedAtMs, monotonicNow: performance.now()
    });
    return {
      scenario,
      issue: issue.key,
      passed: result.passed,
      total: result.total,
      ready: status.ready,
      nextAction: status.nextAction,
      checks: result.checks,
      handoffSummary: handoffSummary(report, status)
    };
  }));
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  console.log(JSON.stringify({ synthetic: true, reports: await demoReports() }, null, 2));
}
