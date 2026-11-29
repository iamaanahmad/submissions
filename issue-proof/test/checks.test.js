import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { assessIssue } from '../src/checks.js';

test('an owner ID containing only spaces cannot clear handoff', () => {
  const report = assessIssue({ key: 'TEAM-1', fields: {
    summary: 'Release checkout', assignee: { accountId: '   ', active: true },
    duedate: '2026-12-01',
    description: 'Acceptance criteria: Five checkout tests passed and the receipt was saved.',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    resolution: { name: 'Fixed' }, issuetype: { subtask: false }, subtasks: [], issuelinks: []
  } }, '2026-11-18');
  assert.equal(report.checks.find((check) => check.id === 'owner').passed, false);
  assert.match(report.nextAction, /Assign someone/);
});

test('a labeled failed tally cannot count as completed acceptance evidence', () => {
  const fields = {
    summary: 'Release checkout', assignee: { accountId: 'owner-1', active: true },
    duedate: '2026-12-01',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    resolution: { name: 'Fixed' }, issuetype: { subtask: false },
    subtasks: [], issuelinks: []
  };
  for (const tally of ['Tests: 1 failure', 'Checks = 2 failures', 'Results: 3 failures']) {
    const report = assessIssue({ key: 'TEAM-1', fields: {
      ...fields, description: `Acceptance criteria: Five tests passed; ${tally}.`
    } }, '2026-11-23');
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, tally);
  }
});

test('a closed issue without completed work cannot pass handoff', () => {
  const fields = {
    summary: 'Release checkout',
    assignee: { accountId: 'owner-1', active: true },
    duedate: '2026-12-01',
    description: 'Acceptance criteria: Five checkout tests passed and the receipt was saved.',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    resolution: { name: 'Fixed' },
    issuetype: { subtask: false }, subtasks: [], issuelinks: []
  };
  const complete = assessIssue({ key: 'TEAM-1', fields }, '2026-11-18');
  assert.equal(complete.relatedWorkCount, 0);
  assert.equal(complete.checks.find((check) => check.id === 'status').passed, true);
  for (const resolution of ['Won\'t Do', 'Won\'t Fix', 'Won\'t Complete', 'Won\'t Implement', 'Will Not Implement', 'Not Done', 'Not Planned', 'Not a Bug', 'By Design', 'Cannot Complete', 'Incomplete', 'Deferred', 'Unresolved', 'Duplicate', 'Can\'t Reproduce', 'Canceled']) {
    const report = assessIssue({ key: 'TEAM-1', fields: { ...fields, resolution: { name: resolution } } }, '2026-11-18');
    assert.equal(report.checks.find((check) => check.id === 'status').passed, false, resolution);
    assert.match(report.nextAction, /closed as/);
  }
  const canceledStatus = assessIssue({ key: 'TEAM-1', fields: {
    ...fields, status: { name: 'Canceled', statusCategory: { key: 'done' } }, resolution: null
  } }, '2026-11-18');
  assert.equal(canceledStatus.checks.find((check) => check.id === 'status').passed, false);
});

test('a reason appended to a dismissed resolution still blocks parent and related work', () => {
  const done = { name: 'Done', statusCategory: { key: 'done' } };
  const fields = {
    summary: 'Release checkout', assignee: { accountId: 'owner-1', active: true },
    duedate: '2026-12-01',
    description: 'Acceptance criteria: Five checkout tests passed and the receipt was saved.',
    status: done, resolution: { name: 'Fixed' }, issuetype: { subtask: false },
    subtasks: [{ key: 'TEAM-2', fields: { status: done, resolution: { name: 'Fixed' } } }],
    issuelinks: [{ type: { inward: 'is blocked by', outward: 'blocks' }, inwardIssue: {
      key: 'TEAM-3', fields: { status: done, resolution: { name: 'Fixed' } }
    } }]
  };
  for (const name of ["Won't Do - no longer needed", 'By Design: intended behavior', 'Duplicate – tracked elsewhere', "Won't Do (out of scope)", 'By Design (expected behavior)', 'Duplicate of TEAM-12', 'Canceled by requester', "Won't Do because the work was dropped"]) {
    const parent = assessIssue({ key: 'TEAM-1', fields: { ...fields, resolution: { name } } }, '2026-11-18');
    assert.equal(parent.checks.find((check) => check.id === 'status').passed, false, name);
    const child = assessIssue({ key: 'TEAM-1', fields: { ...fields,
      subtasks: [{ key: 'TEAM-2', fields: { status: done, resolution: { name } } }]
    } }, '2026-11-18');
    assert.equal(child.checks.find((check) => check.id === 'subtasks').passed, false, name);
    const blocker = assessIssue({ key: 'TEAM-1', fields: { ...fields,
      issuelinks: [{ ...fields.issuelinks[0], inwardIssue: {
        key: 'TEAM-3', fields: { status: done, resolution: { name } }
      } }]
    } }, '2026-11-18');
    assert.equal(blocker.checks.find((check) => check.id === 'blockers').passed, false, name);
  }
  const complete = assessIssue({ key: 'TEAM-1', fields: { ...fields,
    resolution: { name: 'Fixed - released' }
  } }, '2026-11-18');
  assert.equal(complete.passed, complete.total);
});

test('a resolution that still awaits proof blocks parent and related work', () => {
  const done = { name: 'Done', statusCategory: { key: 'done' } };
  const base = {
    summary: 'Release checkout', assignee: { accountId: 'owner-1', active: true },
    duedate: '2026-12-01', description: 'Acceptance criteria: Five checkout tests passed and the receipt was saved.',
    status: done, resolution: { name: 'Fixed' }, issuetype: { subtask: false },
    subtasks: [{ key: 'TEAM-2', fields: { status: done, resolution: { name: 'Fixed' } } }],
    issuelinks: [{ type: { inward: 'is blocked by', outward: 'blocks' }, inwardIssue: {
      key: 'TEAM-3', fields: { status: done, resolution: { name: 'Fixed' } }
    } }]
  };
  for (const name of ['Fixed (pending QA)', 'Resolved - awaiting approval', 'Done: requires verification']) {
    const parent = assessIssue({ key: 'TEAM-1', fields: { ...base, resolution: { name } } }, '2026-11-18');
    assert.equal(parent.checks.find((check) => check.id === 'status').passed, false, name);
    const child = assessIssue({ key: 'TEAM-1', fields: { ...base,
      subtasks: [{ key: 'TEAM-2', fields: { status: done, resolution: { name } } }]
    } }, '2026-11-18');
    assert.equal(child.checks.find((check) => check.id === 'subtasks').passed, false, name);
    const blocker = assessIssue({ key: 'TEAM-1', fields: { ...base,
      issuelinks: [{ ...base.issuelinks[0], inwardIssue: { key: 'TEAM-3', fields: {
        status: done, resolution: { name }
      } } }]
    } }, '2026-11-18');
    assert.equal(blocker.checks.find((check) => check.id === 'blockers').passed, false, name);
  }
  const complete = assessIssue({ key: 'TEAM-1', fields: { ...base,
    resolution: { name: 'Fixed after QA' }
  } }, '2026-11-18');
  assert.equal(complete.passed, complete.total);
});

test('blocked Jira work cannot pass even when its status category is done', () => {
  const complete = { name: 'Done', statusCategory: { key: 'done' } };
  const fields = {
    summary: 'Release checkout', assignee: { accountId: 'owner-1', active: true },
    duedate: '2026-12-01',
    description: 'Acceptance criteria: Five checkout tests passed and the receipt was saved.',
    status: complete, resolution: { name: 'Fixed' }, issuetype: { subtask: false },
    subtasks: [{ key: 'TEAM-2', fields: { status: complete, resolution: { name: 'Fixed' } } }],
    issuelinks: [{ type: { inward: 'is blocked by', outward: 'blocks' }, inwardIssue: {
      key: 'TEAM-3', fields: { status: complete, resolution: { name: 'Fixed' } }
    } }]
  };
  for (const name of ['Blocked', 'Blocked by vendor', 'On Hold', 'On Hold: review', 'Paused', 'Paused - scope change', 'Waiting', 'Waiting for QA']) {
    const parent = assessIssue({ key: 'TEAM-1', fields: { ...fields, status: { name, statusCategory: { key: 'done' } } } }, '2026-11-18');
    assert.equal(parent.relatedWorkCount, 2);
    assert.equal(parent.checks.find((check) => check.id === 'status').passed, false, name);
    const child = assessIssue({ key: 'TEAM-1', fields: { ...fields,
      subtasks: [{ key: 'TEAM-2', fields: { status: { name, statusCategory: { key: 'done' } }, resolution: { name: 'Fixed' } } }]
    } }, '2026-11-18');
    assert.equal(child.checks.find((check) => check.id === 'subtasks').passed, false, name);
    const blocker = assessIssue({ key: 'TEAM-1', fields: { ...fields,
      issuelinks: [{ ...fields.issuelinks[0], inwardIssue: { key: 'TEAM-3', fields: {
        status: { name, statusCategory: { key: 'done' } }, resolution: { name: 'Fixed' }
      } } }]
    } }, '2026-11-18');
    assert.equal(blocker.checks.find((check) => check.id === 'blockers').passed, false, name);
  }
});

test('a green Jira status with no resolution cannot clear handoff', () => {
  const fields = {
    summary: 'Release checkout',
    assignee: { accountId: 'owner-1', active: true },
    duedate: '2026-12-01',
    description: 'Acceptance criteria: Five checkout tests passed and the receipt was saved.',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    resolution: null,
    issuetype: { subtask: false }, subtasks: [], issuelinks: []
  };
  const report = assessIssue({ key: 'TEAM-1', fields }, '2026-11-18');
  assert.equal(report.checks.find((check) => check.id === 'status').passed, false);
  assert.match(report.nextAction, /still marks this issue unresolved/);
  const resolved = assessIssue({ key: 'TEAM-1', fields: {
    ...fields, resolution: { name: 'Fixed' }
  } }, '2026-11-18');
  assert.equal(resolved.passed, resolved.total);
});

test('Jira completed category accepts finished work but still rejects abandoned work', () => {
  const fields = {
    summary: 'Release checkout',
    assignee: { accountId: 'owner-1', active: true },
    duedate: '2026-12-01',
    description: 'Acceptance criteria: Five checkout tests passed and the receipt was saved.',
    status: { name: 'Closed', statusCategory: { key: 'completed' } },
    resolution: { name: 'Fixed' },
    issuetype: { subtask: false },
    subtasks: [{ key: 'TEAM-2', fields: {
      status: { name: 'Closed', statusCategory: { key: 'completed' } }, resolution: { name: 'Fixed' }
    } }],
    issuelinks: [{ type: { inward: 'is blocked by', outward: 'blocks' }, inwardIssue: {
      key: 'TEAM-3', fields: {
        status: { name: 'Closed', statusCategory: { key: 'completed' } }, resolution: { name: 'Fixed' }
      }
    } }]
  };
  const complete = assessIssue({ key: 'TEAM-1', fields }, '2026-11-18');
  assert.equal(complete.passed, complete.total);
  assert.match(complete.checks.find((check) => check.id === 'subtasks').detail, /Checked subtasks: TEAM-2/);
  assert.match(complete.checks.find((check) => check.id === 'blockers').detail, /Checked blocking issues: TEAM-3/);
  const abandoned = assessIssue({ key: 'TEAM-1', fields: {
    ...fields,
    issuelinks: [{ ...fields.issuelinks[0], inwardIssue: {
      ...fields.issuelinks[0].inwardIssue,
      fields: { ...fields.issuelinks[0].inwardIssue.fields, resolution: { name: 'Abandoned' } }
    } }]
  } }, '2026-11-18');
  assert.equal(abandoned.checks.find((check) => check.id === 'blockers').passed, false);
});

test('cancelled child work and duplicate blockers do not count as complete', () => {
  const fields = {
    summary: 'Release checkout',
    assignee: { accountId: 'owner-1', active: true },
    duedate: '2026-12-01',
    description: 'Acceptance criteria: Five checkout tests passed and the receipt was saved.',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    issuetype: { subtask: false },
    subtasks: [{ key: 'TEAM-2', fields: {
      status: { name: 'Done', statusCategory: { key: 'done' } }, resolution: { name: "Won't Do" }
    } }],
    issuelinks: [{ type: { inward: 'is blocked by', outward: 'blocks' }, inwardIssue: {
      key: 'TEAM-3', fields: { status: { name: 'Done', statusCategory: { key: 'done' } }, resolution: { name: 'Duplicate' } }
    } }]
  };
  const report = assessIssue({ key: 'TEAM-1', fields }, '2026-11-18');
  assert.equal(report.checks.find((check) => check.id === 'subtasks').passed, false);
  assert.equal(report.checks.find((check) => check.id === 'blockers').passed, false);
  assert.match(report.checks.find((check) => check.id === 'subtasks').detail, /TEAM-2/);
  assert.match(report.checks.find((check) => check.id === 'blockers').detail, /TEAM-3/);
  assert.match(report.checks.find((check) => check.id === 'subtasks').detail, /TEAM-2 \(Done \/ Won't Do\)/);
  assert.match(report.checks.find((check) => check.id === 'blockers').detail, /TEAM-3 \(Done \/ Duplicate\)/);
  assert.equal(report.passed < report.total, true);
});

test('missing demo and release actions cannot count as completed evidence', () => {
  for (const result of [
    'Five tests passed, but the demo was not uploaded.',
    'Five tests passed, but the release was not published.',
    'Five tests passed, but the demo was never uploaded.',
    'Five tests passed, but the release is still not published.',
    'Five tests passed, but the handoff has never been delivered.',
    "Five tests passed, but the build wasn't deployed.",
    "Five tests passed, but the handoff hasn't been delivered."
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: Five tests passed; the demo was uploaded and checked.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('missing judge media cannot pass acceptance', () => {
  for (const result of [
    'Five tests passed, but the video was not recorded.',
    "Five tests passed, but the video wasn't uploaded.",
    "Five tests passed, but the screenshot hasn't been attached."
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
});

test('failed delivery cannot hide behind passing checks', () => {
  for (const result of [
    'Five tests passed, but demo upload failed.',
    'Five tests passed; the deployment was unsuccessful.',
    'Five tests passed; release build is incomplete.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: Five tests passed; demo upload completed and was checked.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('missing judge proof cannot hide behind passing checks', () => {
  for (const result of [
    'Five tests passed; video not uploaded.',
    'Five tests passed; screenshot not attached.',
    'Five tests passed; demo link is broken.',
    'Five tests passed; the published build is unavailable.',
    'Five tests passed; no judge installation link exists.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: Five tests passed; the demo link was checked.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('zero failed results do not hide real failures or block completed evidence', () => {
  for (const result of [
    'Five tests passed and zero tests failed.',
    'Five tests passed and no tests failed.',
    'Five tests passed; tests failed: 0.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true, result);
  }
  const mixed = assessIssue({ fields: {
    description: 'Acceptance criteria: Five tests passed; zero tests failed; one receipt missing.'
  } });
  assert.equal(mixed.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('promised results cannot count as completed acceptance proof', () => {
  for (const result of [
    'Five tests passed, and the receipt will be saved.',
    'The release report should be generated after review.',
    'The buyer confirmation is going to be delivered.',
    'Three checks must pass before handoff.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: Five tests passed and the receipt was saved.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('standalone scenarios cannot turn promised results into completed evidence', () => {
  for (const description of [
    'Given a saved order, when payment is captured, then the receipt will be saved.',
    'Given a saved order\nWhen payment is captured\nThen the receipt should be generated.'
  ]) {
    const report = assessIssue({ fields: { description } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, description);
  }
  const complete = assessIssue({ fields: {
    description: 'Given a saved order, when payment is captured, then the receipt was saved.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('every result ratio must be complete before acceptance passes', () => {
  for (const result of [
    '3 of 3 tests passed; 1 of 2 receipts saved.',
    '2/2 checks completed; 0/0 reports delivered.',
    '5 of 5 cases passed; 2 of 3 results verified.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: 3 of 3 tests passed; 2 of 2 receipts saved.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('unfinished delivery does not count as acceptance proof', () => {
  for (const result of [
    'Buyer receipt generation is in progress.',
    'Release upload is still underway.',
    'Final delivery remains incomplete.',
    'The receipt job was not started.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: Buyer receipt was saved and reopened successfully.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('missing deliverables cannot hide behind passing tests', () => {
  for (const result of [
    'Five tests passed, but the receipt was not saved.',
    'Five tests passed; receipt not sent.',
    'Five tests passed; report has not been generated.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: Five tests passed and the receipt was saved.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('contracted missing deliverables cannot count as handoff proof', () => {
  for (const result of [
    "Five tests passed, but the receipt wasn't saved.",
    "Five tests passed; the report hasn't been generated.",
    "Five tests passed; receipts aren't delivered.",
    'Five tests passed; the receipt wasn’t recorded.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: Five tests passed and the receipt was saved.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('test suite errors cannot count as acceptance proof', () => {
  for (const result of [
    'Checkout suite: 5 passed, 1 error.',
    'Checkout suite: 5 passed; errors: 1.',
    'One checkout test errored while five passed.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria: Checkout suite: 5 passed, 0 errors.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('zero result tallies cannot count as acceptance proof', () => {
  for (const result of [
    'Checkout tests passed: 0.',
    'Buyer checks completed = zero.',
    'Buyer receipts saved: 0.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria: Checkout tests passed: 5 and buyer receipts saved: 1.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('a single excepted check cannot count as complete acceptance proof', () => {
  for (const result of [
    'All buyer checks pass except a single checkout case.',
    'The receipt tests passed but not an additional buyer scenario.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: All buyer checks passed and the receipt was saved.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('unrun checks cannot count as acceptance proof', () => {
  for (const result of [
    'Checkout suite: 5 passed, 1 test not run.',
    'Checkout suite: 5 passed; checks not run: 2.',
    'Checkout suite: five passed, one scenario not executed.',
    'Checkout suite: 5 passed, two tests untested.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria: Checkout suite: 5 tests passed, 0 checks not run.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('rejects failed acceptance tallies without a test noun', () => {
  for (const result of [
    'Checkout suite: 5 passed, 1 failed.',
    'Checkout suite: pass 5, fail 1.',
    'Checkout suite: 5 passed; failed: 1.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria: Checkout suite: 5 passed, 0 failed.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('uses the viewer calendar day when judging a Jira due date', () => {
  const script = `import { assessIssue } from './src/checks.js';
    const RealDate = Date;
    globalThis.Date = class extends RealDate {
      constructor(...args) { super(...(args.length ? args : ['2026-11-14T00:30:00Z'])); }
    };
    const report = assessIssue({ fields: { duedate: '2026-11-13', status: { statusCategory: { key: 'indeterminate' } } } });
    process.stdout.write(String(report.checks.find((check) => check.id === 'deadline').passed));`;
  for (const [timezone, expected] of [['America/Los_Angeles', 'true'], ['Asia/Kolkata', 'false']]) {
    const run = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: new URL('..', import.meta.url).pathname,
      env: { ...process.env, TZ: timezone },
      encoding: 'utf8'
    });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, expected, timezone);
  }
});

test('checks every acceptance section before reporting handoff evidence', () => {
  const description = 'Acceptance criteria: Buyer receives a saved receipt.\n\n## Definition of done\n- Receipt review is pending approval.';
  const report = assessIssue({ fields: { description } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  assert.equal(acceptance.passed, false);
  assert.match(acceptance.detail, /pending approval/);

  const empty = assessIssue({ fields: {
    description: 'Acceptance criteria: Buyer receives a saved receipt.\n\n## Definition of done'
  } });
  assert.equal(empty.checks.find((check) => check.id === 'acceptance').passed, false);

  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: Buyer receives a saved receipt.\n\n## Definition of done\n- The owner confirms the receipt is visible.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not accept a failed Given When Then result', () => {
  const failed = [
    'Given a saved order, when payment is captured, then one receipt check fails.',
    'Given a saved order, when payment is captured, then zero receipts were sent.',
    'Given a saved order\nWhen payment is captured\nThen one receipt check fails.'
  ];
  for (const description of failed) {
    const report = assessIssue({ fields: { description } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, description);
  }
  const complete = assessIssue({ fields: {
    description: 'Given a saved order, when payment is captured, then buyer receives a receipt.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('reports complete evidence without claiming release approval', () => {
  const report = assessIssue({ key: 'DEMO-7', fields: {
    summary: 'Ship the fix', status: { name: 'Done', statusCategory: { key: 'done' } }, assignee: { accountId: 'abc', displayName: 'Amaan' },
    duedate: '2026-12-01', description: { content: [{ content: [{ text: 'Acceptance criteria: buyer sees receipt' }] }] },
    subtasks: [{ fields: { status: { statusCategory: { key: 'done' } } } }]
  } }, '2026-11-07');
  assert.equal(report.passed, 5);
  assert.match(report.nextAction, /Review the actual work/);
  assert.match(report.note, /not a release approval/);
});

test('does not count pending approval as completed acceptance evidence', () => {
  const report = assessIssue({ key: 'DEMO-80', fields: {
    description: { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Acceptance criteria: Pending approval from the release owner.' }] }
    ] }
  } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  assert.equal(acceptance.passed, false);
  assert.match(acceptance.detail, /Pending approval/);
});

test('does not count awaiting verification as completed acceptance evidence', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria: Awaiting verification from the release owner.'
  } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  assert.equal(acceptance.passed, false);
  assert.match(acceptance.detail, /Awaiting verification/);
});

test('does not count acceptance results awaiting QA or sign-off', () => {
  for (const result of ['Awaiting QA on the buyer flow.', 'Needs UAT before release.', 'Pending sign-off from the owner.']) {
    const report = assessIssue({ fields: {
      description: `Acceptance criteria: ${result}`
    } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
});

test('does not count a failed product result as finished acceptance proof', () => {
  for (const result of [
    'Buyer did not receive a receipt after payment.',
    'The handoff failed to save the target date.',
    'The report could not show the final result.'
  ]) {
    const report = assessIssue({ fields: { description: 'Acceptance criteria: ' + result } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: Buyer receives a receipt after payment.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count a mostly passing result as complete acceptance proof', () => {
  for (const result of [
    'All buyer checks passed except one.',
    'All buyer checks pass except one.',
    'The receipt tests pass except for 2.',
    'Release scenarios complete but not three.',
    'Receipt tests passed except for 2.',
    'Release scenarios completed but not three.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
});

test('does not count written failed counts as finished acceptance proof', () => {
  for (const result of [
    'Two checkout tests failed after payment.',
    'Three failed buyer checks remain open.',
    'All receipt checks failed in staging.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
});

test('does not count present-tense failures as finished acceptance proof', () => {
  for (const result of [
    'One checkout test fails after payment.',
    'Two buyer checks fail before release.',
    'Receipt checks fail: 1 after checkout.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
});

test('does not count an incomplete check count as finished acceptance proof', () => {
  for (const result of [
    'Only 2 of 5 checks succeed after the release review.',
    '3/5 tests pass in the buyer flow.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: All 5 of 5 checks succeed after the release review.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count missing output as finished acceptance proof', () => {
  for (const result of [
    'The receipt is missing after payment.',
    'The report remains unavailable for the owner.',
    'The confirmation was absent after checkout.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria: The receipt is visible after payment.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count pending or failed output as finished acceptance proof', () => {
  for (const result of [
    'Buyer receipt pending after payment.',
    'The report is still incomplete for the owner.',
    'Confirmation records failed to save after checkout.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria: Buyer receipt appears after payment.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count a negated delivery as finished acceptance proof', () => {
  for (const result of [
    'No receipt was generated after checkout.',
    'No report was delivered to the owner.',
    'Zero confirmation records were saved for the buyer.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: A receipt was generated after checkout.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count approval or tests still needed as acceptance evidence', () => {
  for (const result of ['Needs approval from the release owner.', 'Not yet tested with a buyer.']) {
    const report = assessIssue({ fields: {
      description: `Acceptance criteria: ${result}`
    } });
    const acceptance = report.checks.find((check) => check.id === 'acceptance');
    assert.equal(acceptance.passed, false, result);
    assert.match(acceptance.detail, /Replace every placeholder or vague acceptance item/);
  }
});

test('does not count ongoing approval or verification as finished evidence', () => {
  for (const result of [
    'Release approval is in progress.',
    'Buyer verification outstanding.',
    'Release approval remains pending with the owner.',
    'Buyer verification remains in progress after checkout.'
  ]) {
    const report = assessIssue({ fields: {
      description: `Acceptance criteria: ${result}`
    } });
    const acceptance = report.checks.find((check) => check.id === 'acceptance');
    assert.equal(acceptance.passed, false, result);
    assert.match(acceptance.detail, /Replace every placeholder or vague acceptance item/);
  }
});

test('does not count pending or required proof when the status follows the evidence name', () => {
  for (const result of [
    'Release approval pending.',
    'Buyer verification is required.',
    'Refund tests are needed.'
  ]) {
    const report = assessIssue({ fields: {
      description: `Acceptance criteria: ${result}`
    } });
    const acceptance = report.checks.find((check) => check.id === 'acceptance');
    assert.equal(acceptance.passed, false, result);
  }
});

test('does not count failed or denied acceptance proof as a finished result', () => {
  for (const result of [
    'Buyer verification failed after checkout.',
    'Release approval was denied by the owner.',
    'Refund tests failed in staging.',
    'Receipt was not verified by the buyer.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
});

test('does not count blocked or impossible checks as finished acceptance proof', () => {
  for (const result of [
    'Buyer verification remains open after checkout.',
    'Release approval is blocked by the owner.',
    'Refund tests still need a live provider.',
    'The team could not verify the receipt.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
});

test('does not count incomplete or ungranted proof as a finished result', () => {
  for (const result of [
    'Release approval has not been granted by the owner.',
    'Buyer verification is incomplete after checkout.',
    'Refund tests have not passed in staging.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
});

test('does not count incomplete sign-off or revoked approval as finished proof', () => {
  for (const result of [
    'Release sign-off is incomplete for this version.',
    'Buyer approval was revoked after the test.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
});

test('does not count expired or withdrawn approval as finished proof', () => {
  for (const result of [
    'Release approval expired before handoff.',
    'Security sign-off was withdrawn after the review.',
    'The release owner canceled approval for this version.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const passed = assessIssue({ fields: {
    description: 'Acceptance criteria: The release owner approved this version.'
  } });
  assert.equal(passed.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count work waiting for a review or blocked by QA', () => {
  for (const result of [
    'Waiting for security review before handoff.',
    'Blocked by final QA on the payment flow.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria: The buyer receives a receipt after payment.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count review or verification that has not started or is underway', () => {
  for (const result of [
    'Security review has not started for this release.',
    'Buyer verification is underway after checkout.',
    'Final QA never completed for the payment flow.',
    'Release sign-off is in progress with the owner.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
});

test('names missing evidence and unfinished subtasks', () => {
  const report = assessIssue({ key: 'DEMO-8', fields: {
    summary: 'Draft work', description: { content: [{ content: [{ text: 'A short description' }] }] },
    subtasks: [{ key: 'DEMO-8A', fields: { status: { statusCategory: { key: 'indeterminate' } } } }]
  } });
  assert.equal(report.passed, 0);
  assert.match(report.nextAction, /Assign someone/);
  assert.match(report.checks.find((check) => check.id === 'subtasks').detail, /Finish DEMO-8A before handoff/);
});

test('recognizes custom Jira dependency links in the correct direction', () => {
  const report = assessIssue({ key: 'DEMO-50', fields: {
    issuelinks: [
      { type: { outward: 'requires', inward: 'is required by' }, outwardIssue: {
        key: 'DEMO-51', fields: { status: { statusCategory: { key: 'indeterminate' } } }
      } },
      { type: { outward: 'requires', inward: 'is required by' }, inwardIssue: {
        key: 'DEMO-52', fields: { status: { statusCategory: { key: 'indeterminate' } } }
      } }
    ]
  } });
  const blockers = report.checks.find((check) => check.id === 'blockers');
  assert.equal(blockers.passed, false);
  assert.match(blockers.detail, /DEMO-51/);
  assert.doesNotMatch(blockers.detail, /DEMO-52/);
});

test('blocks handoff for open Jira checklist items outside acceptance criteria', () => {
  const report = assessIssue({ key: 'DEMO-30', fields: {
    assignee: { accountId: 'abc', active: true },
    duedate: '2026-12-01',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    description: { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Acceptance criteria: Buyer receives a receipt after checkout.' }] },
      { type: 'heading', content: [{ type: 'text', text: 'Implementation notes' }] },
      { type: 'taskList', content: [
        { type: 'taskItem', attrs: { state: 'DONE' }, content: [{ type: 'text', text: 'Review copy' }] },
        { type: 'taskItem', attrs: { state: 'TODO' }, content: [{ type: 'text', text: 'Verify refund path' }] }
      ] }
    ] }
  } }, '2026-11-09');
  const checklist = report.checks.find((check) => check.id === 'checklist');
  assert.equal(checklist.passed, false);
  assert.match(checklist.detail, /Verify refund path/);
  assert.doesNotMatch(checklist.detail, /Review copy/);
  assert.equal(report.passed, 4);
  assert.equal(report.total, 5);
});

test('blocks an unchecked pasted checklist outside acceptance criteria', () => {
  const report = assessIssue({ key: 'DEMO-31', fields: {
    assignee: { accountId: 'abc' }, duedate: '2026-12-01',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    description: { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Acceptance criteria: Buyer sees the receipt after checkout.' }] },
      { type: 'heading', content: [{ type: 'text', text: 'Handoff checklist' }] },
      { type: 'paragraph', content: [{ type: 'text', text: '- [x] Review the copy' }] },
      { type: 'paragraph', content: [{ type: 'text', text: '- [ ] Verify the refund path' }] }
    ] }
  } }, '2026-11-09');
  const checklist = report.checks.find((check) => check.id === 'checklist');
  assert.equal(checklist.passed, false);
  assert.match(checklist.detail, /Verify the refund path/);
  assert.doesNotMatch(checklist.detail, /Review the copy/);
});

test('checks an unfinished item in a Jira description table', () => {
  const report = assessIssue({ key: 'DEMO-36', fields: {
    assignee: { accountId: 'abc' }, duedate: '2026-12-01',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    description: { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Acceptance criteria: Buyer sees a receipt after checkout.' }] },
      { type: 'table', content: [{ type: 'tableRow', content: [
        { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Handoff' }] }] },
        { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '[ ] Verify the refund path' }] }] }
      ] }] }
    ] }
  } }, '2026-11-09');
  const checklist = report.checks.find((check) => check.id === 'checklist');
  assert.equal(checklist.passed, false);
  assert.match(checklist.detail, /Verify the refund path/);
});

test('ignores unchecked examples in code while checking real Jira tasks', () => {
  const report = assessIssue({ key: 'DEMO-32', fields: {
    assignee: { accountId: 'abc' }, duedate: '2026-12-01',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    description: { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Acceptance criteria: Buyer sees the receipt after checkout.' }] },
      { type: 'codeBlock', content: [{ type: 'text', text: '- [ ] Example only' }] },
      { type: 'taskList', content: [
        { type: 'taskItem', attrs: { state: 'TODO' }, content: [{ type: 'text', text: 'Verify the actual receipt' }] }
      ] }
    ] }
  } }, '2026-11-09');
  const checklist = report.checks.find((check) => check.id === 'checklist');
  assert.equal(checklist.passed, false);
  assert.match(checklist.detail, /Verify the actual receipt/);
  assert.doesNotMatch(checklist.detail, /Example only/);
});

test('does not block handoff for unchecked examples inside code blocks', () => {
  const report = assessIssue({ key: 'DEMO-33', fields: {
    assignee: { accountId: 'abc' }, duedate: '2026-12-01',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    description: { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Acceptance criteria: Buyer sees the receipt after checkout.' }] },
      { type: 'codeBlock', content: [{ type: 'text', text: '- [ ] Example only' }] }
    ] }
  } }, '2026-11-09');
  assert.equal(report.checks.some((check) => check.id === 'checklist'), false);
  assert.equal(report.passed, report.total);
});

test('ignores inline code examples while keeping real acceptance and checklist work', () => {
  const report = assessIssue({ fields: {
    assignee: { accountId: 'abc' }, duedate: '2026-12-01',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    description: { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Acceptance criteria: Example only passes.', marks: [{ type: 'code' }] }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Acceptance criteria: Buyer receives the receipt after checkout.' }] },
      { type: 'paragraph', content: [{ type: 'text', text: '- [ ] Example only', marks: [{ type: 'code' }] }] },
      { type: 'paragraph', content: [{ type: 'text', text: '- [ ] Verify the actual receipt' }] }
    ] }
  } }, '2026-11-09');
  const checklist = report.checks.find((check) => check.id === 'checklist');
  assert.match(checklist.detail, /Verify the actual receipt/);
  assert.doesNotMatch(checklist.detail, /Example only/);
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('ignores pasted Markdown code fences but keeps real checklist work', () => {
  const report = assessIssue({ key: 'DEMO-34', fields: {
    description: '```md\nAcceptance criteria: Example only passes.\n- [ ] Example only\n```\nAcceptance criteria: Buyer receives the receipt after checkout.\n- [ ] Verify the actual receipt',
    assignee: { accountId: 'abc' }, duedate: '2026-12-01',
    status: { name: 'Done', statusCategory: { key: 'done' } }
  } }, '2026-11-09');
  const checklist = report.checks.find((check) => check.id === 'checklist');
  assert.equal(checklist.passed, false);
  assert.match(checklist.detail, /Verify the actual receipt/);
  assert.doesNotMatch(checklist.detail, /Example only/);
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('does not close a pasted code fence when its marker has trailing text', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria: Buyer receives a receipt after checkout.\n```md\n``` still an example\n- [ ] Example only\n```\n- [ ] Verify the actual receipt',
    assignee: { accountId: 'abc' }, duedate: '2026-12-01',
    status: { name: 'Done', statusCategory: { key: 'done' } }
  } }, '2026-11-09');
  const checklist = report.checks.find((check) => check.id === 'checklist');
  assert.equal(checklist.passed, false);
  assert.match(checklist.detail, /Verify the actual receipt/);
  assert.doesNotMatch(checklist.detail, /Example only/);
});

test('ignores inline Markdown examples but keeps real checklist work', () => {
  const report = assessIssue({ key: 'DEMO-35', fields: {
    description: '`Acceptance criteria: Example only passes.`\nAcceptance criteria: Buyer receives the receipt after checkout.\n`- [ ] Example only`\n- [ ] Verify the actual receipt',
    assignee: { accountId: 'abc' }, duedate: '2026-12-01',
    status: { name: 'Done', statusCategory: { key: 'done' } }
  } }, '2026-11-09');
  const checklist = report.checks.find((check) => check.id === 'checklist');
  assert.equal(checklist.passed, false);
  assert.match(checklist.detail, /Verify the actual receipt/);
  assert.doesNotMatch(checklist.detail, /Example only/);
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('ignores quoted code examples while keeping quoted unfinished work', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria: Buyer receives a receipt after checkout.\n> ```md\n> - [ ] Example only\n> ```\n> - [ ] Verify the actual receipt',
    assignee: { accountId: 'abc' }, duedate: '2026-12-01',
    status: { name: 'Done', statusCategory: { key: 'done' } }
  } }, '2026-11-09');
  const checklist = report.checks.find((check) => check.id === 'checklist');
  assert.equal(checklist.passed, false);
  assert.match(checklist.detail, /Verify the actual receipt/);
  assert.doesNotMatch(checklist.detail, /Example only/);
});

test('ignores a pasted fence spread across Jira paragraphs', () => {
  const paragraph = (text) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
  const report = assessIssue({ fields: {
    description: { type: 'doc', content: [
      paragraph('```md'),
      paragraph('Acceptance criteria: Example only passes.'),
      paragraph('```'),
      paragraph('Acceptance criteria: Buyer receives the receipt after checkout.')
    ] }
  } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  assert.equal(acceptance.passed, true);
  assert.match(acceptance.detail, /1 written result/);
});

test('blocks handoff when the recorded Jira owner is inactive', () => {
  const report = assessIssue({ key: 'DEMO-14', fields: {
    assignee: { accountId: 'former-user', displayName: 'Former owner', active: false },
    duedate: '2026-12-01',
    description: 'Acceptance criteria: buyer receives a receipt after checkout',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    subtasks: [{ fields: { status: { statusCategory: { key: 'done' } } } }]
  } }, '2026-11-08');
  assert.equal(report.passed, 4);
  assert.match(report.nextAction, /Assign an active owner/);
  assert.equal(report.checks.find((check) => check.id === 'owner').passed, false);
});

test('an inactive account without an assignee ID does not count as an owner', () => {
  const report = assessIssue({ fields: {
    assignee: { displayName: 'Former owner', active: false }
  } });
  assert.equal(report.checks.find((check) => check.id === 'owner').passed, false);
  assert.match(report.nextAction, /Assign someone/);
});

test('closed work outside scope cannot pass handoff or unblock a parent', () => {
  const done = { name: 'Done', statusCategory: { key: 'done' } };
  for (const resolution of ['Out of Scope', 'Obsolete', 'Abandoned', 'Not Planned', 'Cannot Complete']) {
    const report = assessIssue({ key: 'DEMO-60', fields: {
      assignee: { accountId: 'owner', active: true }, duedate: '2026-12-01',
      description: 'Acceptance criteria: Buyer can download the receipt after checkout.',
      status: done, resolution: { name: resolution },
      subtasks: [{ key: 'DEMO-61', fields: { status: done, resolution: { name: resolution } } }]
    } }, '2026-11-18');
    assert.equal(report.checks.find((check) => check.id === 'status').passed, false, resolution);
    assert.equal(report.checks.find((check) => check.id === 'subtasks').passed, false, resolution);
    assert.match(report.nextAction, /Finish DEMO-61/);
  }
});

test('mixed pass and failure summaries cannot count as acceptance proof', () => {
  for (const result of [
    '5 checks passed, 1 failed.',
    'Five tests passed; two failed.',
    '1 failed, 5 checks passed.'
  ]) {
    const report = assessIssue({ key: 'DEMO-FAIL', fields: {
      description: `Acceptance criteria: ${result}`
    } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
});

test('names the first vague result when every acceptance item is vague', () => {
  const report = assessIssue({ key: 'DEMO-40', fields: {
    description: 'Acceptance criteria:\n- TBD\n- Pending review',
    status: { name: 'Done', statusCategory: { key: 'done' } }
  } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  assert.equal(acceptance.passed, false);
  assert.match(acceptance.detail, /Start with: TBD/);
});

test('does not accept a generic completion claim as a testable result', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria:\n- Buyer receives a receipt after checkout.\n- Works as expected',
    status: { name: 'Done', statusCategory: { key: 'done' } }
  } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  assert.equal(acceptance.passed, false);
  assert.match(acceptance.detail, /Start with: Works as expected/);
});

test('a checked box cannot turn a vague acceptance claim into evidence', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria:\n- [x] Works as expected\n- [x] Buyer receives a receipt after checkout.'
  } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  assert.equal(acceptance.passed, false);
  assert.match(acceptance.detail, /Works as expected/);
});

test('rejects an overdue target date without requiring optional subtasks', () => {
  const report = assessIssue({ key: 'DEMO-9', fields: {
    assignee: { accountId: 'abc' },
    duedate: '2026-11-06',
    description: 'Acceptance criteria: buyer sees a receipt',
    subtasks: []
  } }, '2026-11-07');
  assert.equal(report.passed, 2);
  assert.match(report.checks.find((check) => check.id === 'deadline').detail, /has passed/);
  assert.match(report.nextAction, /2026-11-06 due date has passed/);
  assert.equal(report.checks.some((check) => check.id === 'subtasks'), false);
});

test('an ordinary completed issue can pass without creating child subtasks', () => {
  const report = assessIssue({ key: 'DEMO-15', fields: {
    summary: 'Update the checkout label',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    assignee: { accountId: 'abc', active: true },
    duedate: '2026-12-01',
    description: 'Acceptance criteria: Buyer sees the updated checkout label.'
  } }, '2026-11-08');
  assert.equal(report.passed, 4);
  assert.equal(report.total, 4);
  assert.equal(report.checks.some((check) => check.id === 'subtasks'), false);
});

test('does not count an empty acceptance heading as evidence', () => {
  const report = assessIssue({ fields: {
    description: { content: [{ content: [{ text: 'Acceptance criteria:' }] }] }
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
  assert.match(report.checks.find((check) => check.id === 'acceptance').detail, /specific result/);
});

test('does not count a Jira code example as acceptance evidence', () => {
  const codeBlock = { type: 'codeBlock', content: [{ type: 'text', text: 'Given a buyer has paid when they open history then a receipt appears.' }] };
  const underHeading = assessIssue({ fields: { description: { type: 'doc', content: [
    { type: 'heading', content: [{ type: 'text', text: 'Acceptance criteria' }] }, codeBlock
  ] } } });
  const standalone = assessIssue({ fields: { description: { type: 'doc', content: [codeBlock] } } });
  const headingInCode = assessIssue({ fields: { description: { type: 'doc', content: [
    { type: 'codeBlock', content: [{ type: 'text', text: 'Acceptance criteria: Buyer receives a receipt after checkout.' }] }
  ] } } });
  assert.equal(underHeading.checks.find((check) => check.id === 'acceptance').passed, false);
  assert.equal(standalone.checks.find((check) => check.id === 'acceptance').passed, false);
  assert.equal(headingInCode.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('reads acceptance criteria under a pasted Markdown heading', () => {
  const report = assessIssue({ fields: {
    description: '## Acceptance criteria\n- Buyer receives a receipt after checkout.\n- Buyer can download it from order history.'
  } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  assert.equal(acceptance.passed, true);
  assert.match(acceptance.detail, /2 written results/);
});

test('reads concrete results under success criteria and done when headings', () => {
  for (const heading of ['Success criteria', 'Done when']) {
    const report = assessIssue({ fields: {
      description: `## ${heading}\n- Buyer receives a receipt after checkout.`
    } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true, heading);
  }
});

test('does not accept an empty done when heading', () => {
  const report = assessIssue({ fields: { description: 'Done when:\nImplementation notes: add a receipt.' } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('stops pasted Markdown criteria at the next heading', () => {
  const report = assessIssue({ fields: {
    description: '## Acceptance criteria\n- Buyer receives a receipt after checkout.\n## Implementation\n- TODO: add receipt storage.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not treat placeholder acceptance criteria as a result', () => {
  for (const placeholder of ['to be determined', 'not applicable', 'coming soon']) {
    const report = assessIssue({ fields: {
      description: { type: 'doc', content: [{ type: 'paragraph', content: [
        { type: 'text', text: `Acceptance criteria: ${placeholder}` }
      ] }] }
    } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, placeholder);
  }
});

test('does not let a later scenario override placeholder acceptance criteria', () => {
  const report = assessIssue({ fields: {
    description: { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Acceptance criteria: TBD' }] },
      { type: 'heading', content: [{ type: 'text', text: 'Implementation notes' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Given a local mock when the test runs then the fixture returns a response.' }] }
    ] }
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('accepts a specific Given When Then scenario on separate Jira paragraphs', () => {
  const report = assessIssue({ fields: { description: { type: 'doc', content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'Given a buyer has paid for an order' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'When they open their order history' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Then they can download the receipt' }] }
  ] } } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('rejects an unfinished multi-line scenario', () => {
  const report = assessIssue({ fields: { description: [
    'Given a buyer has paid for an order',
    'When they open their order history',
    'Then the receipt flow is TBD'
  ].join('\n') } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('does not count an unfinished note inside a longer acceptance result', () => {
  const report = assessIssue({ fields: {
    description: { type: 'doc', content: [
      { type: 'heading', content: [{ type: 'text', text: 'Acceptance criteria' }] },
      { type: 'bulletList', content: [
        { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Buyer receives a receipt after checkout.' }] }] },
        { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'The retry flow is TBD after provider review.' }] }] }
      ] }
    ] }
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('does not count pending decisions as completed acceptance evidence', () => {
  for (const unfinished of ['TBC', 'WIP', 'to be confirmed', 'pending review', '???']) {
    const report = assessIssue({ fields: {
      description: `Acceptance criteria:\n- Buyer receives a receipt after checkout.\n- Refund behavior is ${unfinished}`
    } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, unfinished);
  }
});

test('does not pass an unchecked plain-text acceptance item', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria:\n- [ ] Buyer can download the receipt.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('does not hide an unchecked Jira line break inside a checked result', () => {
  const report = assessIssue({ fields: { description: { type: 'doc', content: [
    { type: 'paragraph', content: [
      { type: 'text', text: 'Acceptance criteria: Buyer receives a receipt after checkout.' },
      { type: 'hardBreak' },
      { type: 'text', text: '- [ ] Buyer can download the receipt from order history.' }
    ] }
  ] } } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  assert.equal(acceptance.passed, false);
  assert.match(acceptance.detail, /Finish Buyer can download the receipt/);
});

test('counts two complete Jira results separated by a line break', () => {
  const report = assessIssue({ fields: { description: { type: 'doc', content: [
    { type: 'paragraph', content: [
      { type: 'text', text: 'Acceptance criteria:' },
      { type: 'hardBreak' },
      { type: 'text', text: 'Buyer receives a receipt after checkout.' },
      { type: 'hardBreak' },
      { type: 'text', text: 'Buyer can download it from order history.' }
    ] }
  ] } } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  assert.equal(acceptance.passed, true);
  assert.match(acceptance.detail, /2 written results/);
});

test('does not pass an unfinished Jira task item under acceptance criteria', () => {
  const report = assessIssue({ fields: { description: { type: 'doc', content: [
    { type: 'heading', content: [{ type: 'text', text: 'Acceptance criteria' }] },
    { type: 'taskList', content: [
      { type: 'taskItem', attrs: { state: 'DONE' }, content: [{ type: 'text', text: 'Buyer receives a receipt after checkout.' }] },
      { type: 'taskItem', attrs: { state: 'TODO' }, content: [{ type: 'text', text: 'Buyer can reopen the receipt from order history.' }] }
    ] }
  ] } } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
  assert.match(report.checks.find((check) => check.id === 'acceptance').detail, /Finish Buyer can reopen the receipt/);
});

test('names the unfinished plain-text acceptance item', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria:\n- [x] Buyer sees the receipt.\n- [ ] Buyer can download the receipt.'
  } });
  assert.match(report.checks.find((check) => check.id === 'acceptance').detail, /Finish Buyer can download the receipt/);
});

test('does not pass a calendar date that does not exist', () => {
  const report = assessIssue({ fields: { duedate: '2026-02-30' } }, '2026-01-01');
  assert.equal(report.checks.find((check) => check.id === 'deadline').passed, false);
});

test('does not count a scenario with an unfinished result', () => {
  const report = assessIssue({ fields: {
    description: 'Given a buyer has paid when they open orders then the receipt flow is TODO.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('accepts a standalone specific Given When Then scenario', () => {
  const report = assessIssue({ fields: {
    description: 'Given a buyer has paid when they open orders then they can download their receipt.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('a completed scenario cannot hide a failed standalone scenario', () => {
  const report = assessIssue({ fields: {
    description: 'Given a buyer has paid when they open orders then they can download their receipt.\nGiven a buyer has paid when they open billing then one receipt check fails.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('a failed technical example does not block completed acceptance', () => {
  const report = assessIssue({ fields: {
    description: 'Given a buyer has paid when they open orders then they can download their receipt.\nImplementation notes:\nGiven a mock buyer when the stub runs then one receipt check fails.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count an implementation example as acceptance evidence', () => {
  for (const description of [
    'Implementation notes: Given a mock buyer when a stub runs then a fake receipt appears.',
    '## Implementation notes\nGiven a mock buyer when a stub runs then a fake receipt appears.'
  ]) {
    const report = assessIssue({ fields: { description } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
  }
});

test('does not treat a later section as acceptance evidence', () => {
  const report = assessIssue({ fields: {
    description: { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Acceptance criteria:' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Implementation notes: update the API and deploy it.' }] }
    ] }
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('does not borrow implementation steps as acceptance evidence', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria:\nImplementation: Add a download button to the order page.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('does not count a later Jira heading as acceptance evidence', () => {
  const report = assessIssue({ fields: {
    description: { type: 'doc', content: [
      { type: 'heading', content: [{ type: 'text', text: 'Acceptance criteria' }] },
      { type: 'heading', content: [{ type: 'text', text: 'Deployment notes' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Ship after review.' }] }
    ] }
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('accepts a specific result on the acceptance line', () => {
  const report = assessIssue({ fields: {
    description: { type: 'doc', content: [{ type: 'paragraph', content: [
      { type: 'text', text: 'Acceptance criteria: Buyer can download a receipt after checkout.' }
    ] }] }
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('keeps styled Jira text together inside an acceptance heading and result', () => {
  const report = assessIssue({ fields: {
    description: { type: 'doc', content: [
      { type: 'paragraph', content: [
        { type: 'text', text: 'Accept', marks: [{ type: 'strong' }] },
        { type: 'text', text: 'ance criteria: Buyer can down' },
        { type: 'text', text: 'load a receipt after checkout.', marks: [{ type: 'em' }] }
      ] }
    ] }
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('accepts a specific result below an acceptance heading', () => {
  const report = assessIssue({ fields: {
    description: { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Acceptance criteria:' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Buyer can download a receipt after checkout.' }] }
    ] }
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('keeps a labeled result inside acceptance criteria', () => {
  const report = assessIssue({ fields: {
    description: { type: 'doc', content: [
      { type: 'heading', content: [{ type: 'text', text: 'Acceptance criteria' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'API response: buyer can download a receipt after checkout.' }] }
    ] }
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('stops acceptance results at a later notes section', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria:\nImplementation notes: buyer can download a receipt after checkout.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('does not use an unpunctuated notes heading as acceptance evidence', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria:\nRelease notes\nBuyer can download a receipt after checkout.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('accepts a Jira heading followed by a bullet result', () => {
  const report = assessIssue({ fields: {
    description: { type: 'doc', content: [
      { type: 'heading', content: [{ type: 'text', text: 'Acceptance criteria' }] },
      { type: 'bulletList', content: [{ type: 'listItem', content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Buyer can download a receipt after checkout.' }] }
      ] }] }
    ] }
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not pass a list with one specific result and one placeholder', () => {
  const report = assessIssue({ fields: {
    description: { type: 'doc', content: [
      { type: 'heading', content: [{ type: 'text', text: 'Acceptance criteria' }] },
      { type: 'bulletList', content: [
        { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'TBD' }] }] },
        { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Buyer can download a receipt after checkout.' }] }] }
      ] }
    ] }
  } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  assert.equal(acceptance.passed, false);
  assert.match(acceptance.detail, /Replace every placeholder/);
  assert.match(acceptance.detail, /Start with: TBD/);
});

test('does not borrow a result from a later heading', () => {
  const report = assessIssue({ fields: {
    description: { type: 'doc', content: [
      { type: 'heading', content: [{ type: 'text', text: 'Acceptance criteria' }] },
      { type: 'bulletList', content: [
        { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'TBD' }] }] }
      ] },
      { type: 'heading', content: [{ type: 'text', text: 'Implementation notes' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Buyer can download a receipt after checkout.' }] }
    ] }
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false);
});

test('names the unfinished Jira checklist item after a completed item', () => {
  const report = assessIssue({ fields: {
    description: { type: 'doc', content: [
      { type: 'heading', content: [{ type: 'text', text: 'Acceptance criteria' }] },
      { type: 'taskList', content: [
        { type: 'taskItem', attrs: { state: 'DONE' }, content: [
          { type: 'text', text: 'Buyer can review the order.' }
        ] },
        { type: 'taskItem', attrs: { state: 'TODO' }, content: [
          { type: 'text', text: 'Buyer can download a receipt.' }
        ] }
      ] }
    ] }
  } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  assert.equal(acceptance.passed, false);
  assert.match(acceptance.detail, /Buyer can download a receipt/);
  assert.doesNotMatch(acceptance.detail, /Buyer can review the order/);
});

test('does not count a pasted unchecked acceptance result as complete evidence', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria:\n- [ ] Buyer can download a receipt after checkout.'
  } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  assert.equal(acceptance.passed, false);
  assert.match(acceptance.detail, /Buyer can download a receipt/);
  assert.equal(report.checks.find((check) => check.id === 'checklist').passed, false);
});

test('blocks numbered unchecked checklist items in acceptance and handoff notes', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria:\n1. [x] Buyer can review the order.\n2) [ ] Buyer can download a receipt.\nImplementation notes:\n3. [ ] Verify the refund path.'
  } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  const checklist = report.checks.find((check) => check.id === 'checklist');
  assert.equal(acceptance.passed, false);
  assert.match(acceptance.detail, /Buyer can download a receipt/);
  assert.equal(checklist.passed, false);
  assert.match(checklist.detail, /Buyer can download a receipt/);
  assert.match(checklist.detail, /1 more checklist item/);
});

test('blocks pasted empty-square checklist items in Jira descriptions', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria:\n☑ Buyer can review the order.\n☐ Buyer can download a receipt.\nImplementation notes:\n□ Verify the refund path.'
  } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  const checklist = report.checks.find((check) => check.id === 'checklist');
  assert.equal(acceptance.passed, false);
  assert.match(acceptance.detail, /Buyer can download a receipt/);
  assert.match(checklist.detail, /Buyer can download a receipt/);
  assert.match(checklist.detail, /1 more checklist item/);
  assert.doesNotMatch(checklist.detail, /Buyer can review the order/);
});

test('blocks unchecked work inside pasted blockquotes', () => {
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria:\n> - [x] Buyer can review the order.\n> - [ ] Buyer can download a receipt.\nImplementation notes:\n> [ ] Verify the refund path.'
  } });
  const acceptance = report.checks.find((check) => check.id === 'acceptance');
  const checklist = report.checks.find((check) => check.id === 'checklist');
  assert.equal(acceptance.passed, false);
  assert.match(acceptance.detail, /Buyer can download a receipt/);
  assert.equal(checklist.passed, false);
  assert.match(checklist.detail, /Buyer can download a receipt/);
  assert.match(checklist.detail, /1 more checklist item/);
});

test('does not demand child subtasks from a Jira subtask', () => {
  const report = assessIssue({ key: 'DEMO-10', fields: {
    issuetype: { name: 'Sub-task', subtask: true },
    status: { name: 'Done', statusCategory: { key: 'done' } },
    assignee: { accountId: 'abc' },
    duedate: '2026-12-01',
    description: 'Acceptance criteria: buyer sees a receipt',
    subtasks: []
  } }, '2026-11-07');
  assert.equal(report.total, 4);
  assert.equal(report.passed, 4);
  assert.equal(report.checks.some((check) => check.id === 'subtasks'), false);
  assert.match(report.nextAction, /All 4 checks/);
});

test('does not show full handoff evidence for an open issue', () => {
  const report = assessIssue({ key: 'DEMO-13', fields: {
    summary: 'Ship the fix', status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
    assignee: { accountId: 'abc' }, duedate: '2026-12-01',
    description: 'Acceptance criteria: buyer sees a receipt after checkout',
    subtasks: [{ fields: { status: { statusCategory: { key: 'done' } } } }]
  } }, '2026-11-08');
  assert.equal(report.passed, 4);
  assert.equal(report.total, 5);
  assert.match(report.nextAction, /Move the issue to a done status/);
});

test('keeps a completed issue’s original target date as evidence', () => {
  const issue = { fields: {
    duedate: '2026-11-01',
    status: { name: 'Done', statusCategory: { key: 'done' } }
  } };
  const completed = assessIssue(issue, '2026-11-09');
  assert.equal(completed.checks.find((check) => check.id === 'deadline').passed, true);
  assert.match(completed.checks.find((check) => check.id === 'deadline').detail, /2026-11-01 was the target date/);

  issue.fields.status = { name: 'In Progress', statusCategory: { key: 'indeterminate' } };
  const open = assessIssue(issue, '2026-11-09');
  assert.equal(open.checks.find((check) => check.id === 'deadline').passed, false);
  assert.match(open.checks.find((check) => check.id === 'deadline').detail, /due date has passed/);
});

test('flags only unresolved issues that block this issue', () => {
  const report = assessIssue({ key: 'DEMO-11', fields: {
    issuelinks: [
      { type: { inward: 'is blocked by', outward: 'blocks' }, inwardIssue: {
        key: 'DEMO-4', fields: { status: { statusCategory: { key: 'indeterminate' } } }
      } },
      { type: { inward: 'is blocked by', outward: 'blocks' }, outwardIssue: {
        key: 'DEMO-12', fields: { status: { statusCategory: { key: 'indeterminate' } } }
      } },
      { type: { inward: 'is blocked by', outward: 'blocks' }, inwardIssue: {
        key: 'DEMO-3', fields: { status: { statusCategory: { key: 'done' } } }
      } }
    ]
  } });
  assert.match(report.checks.find((check) => check.id === 'blockers').detail, /DEMO-4/);
  assert.doesNotMatch(report.checks.find((check) => check.id === 'blockers').detail, /DEMO-12|DEMO-3/);
});

test('keeps resolved blocking issues visible as checked evidence', () => {
  const report = assessIssue({ key: 'DEMO-16', fields: {
    assignee: { accountId: 'abc', active: true },
    duedate: '2026-12-01',
    description: 'Acceptance criteria: Buyer can download a receipt after checkout.',
    status: { name: 'Done', statusCategory: { key: 'done' } },
    issuelinks: [{ type: { inward: 'is blocked by', outward: 'blocks' }, inwardIssue: {
      key: 'DEMO-4', fields: { status: { statusCategory: { key: 'done' } } }
    } }]
  } }, '2026-11-08');
  assert.equal(report.total, 5);
  assert.equal(report.passed, 5);
  assert.match(report.checks.find((check) => check.id === 'blockers').detail, /Checked blocking issues: DEMO-4/);
});

test('treats an unresolved depends-on link as a handoff blocker', () => {
  const report = assessIssue({ key: 'DEMO-20', fields: {
    issuelinks: [
      { type: { inward: 'is depended on by', outward: 'depends on' }, outwardIssue: {
        key: 'DEMO-21', fields: { status: { statusCategory: { key: 'indeterminate' } } }
      } },
      { type: { inward: 'is depended on by', outward: 'depends on' }, inwardIssue: {
        key: 'DEMO-22', fields: { status: { statusCategory: { key: 'indeterminate' } } }
      } }
    ]
  } });
  const blocker = report.checks.find((check) => check.id === 'blockers');
  assert.equal(blocker.passed, false);
  assert.match(blocker.detail, /DEMO-21/);
  assert.doesNotMatch(blocker.detail, /DEMO-22/);
});

test('recognizes custom Jira blocked-by and depends-upon labels without reversing links', () => {
  const report = assessIssue({ key: 'DEMO-25', fields: {
    issuelinks: [
      { type: { inward: 'blocked by', outward: 'blocks' }, inwardIssue: {
        key: 'DEMO-26', fields: { status: { statusCategory: { key: 'indeterminate' } } }
      } },
      { type: { inward: 'is depended upon by', outward: 'depends upon' }, outwardIssue: {
        key: 'DEMO-27', fields: { status: { statusCategory: { key: 'indeterminate' } } }
      } },
      { type: { inward: 'blocked by', outward: 'blocks' }, outwardIssue: {
        key: 'DEMO-28', fields: { status: { statusCategory: { key: 'indeterminate' } } }
      } }
    ]
  } });
  const blocker = report.checks.find((check) => check.id === 'blockers');
  assert.equal(blocker.passed, false);
  assert.match(blocker.detail, /DEMO-26/);
  assert.match(blocker.detail, /DEMO-27/);
  assert.doesNotMatch(blocker.detail, /DEMO-28/);
});

test('reads acceptance results after a dash separator', () => {
  const report = assessIssue({ key: 'DEMO-23', fields: {
    assignee: { accountId: 'abc' },
    duedate: '2026-12-01',
    description: 'Acceptance criteria - Buyer can download a receipt after checkout.',
    status: { name: 'Done', statusCategory: { key: 'done' } }
  } }, '2026-11-09');
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
  assert.equal(report.passed, report.total);
});

test('does not count open review or sign-off as finished acceptance proof', () => {
  for (const result of ['Security review remains open.', 'Release sign-off is pending.']) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    const acceptance = report.checks.find((check) => check.id === 'acceptance');
    assert.equal(acceptance.passed, false, result);
  }
});

test('does not count missing or failed sign-off as finished acceptance proof', () => {
  for (const result of [
    'The release owner has not signed off on the receipt.',
    'Security review failed after the final build.',
    'QA sign-off still needed before handoff.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const passed = assessIssue({ fields: {
    description: 'Acceptance criteria: The release owner signed off on the receipt.'
  } });
  assert.equal(passed.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('rejects numeric zero delivery while allowing a completed receipt', () => {
  for (const result of [
    '0 receipts were delivered to the buyer.',
    '0 final reports were generated for the release.',
    '0 confirmation records were saved in Jira.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const report = assessIssue({ fields: {
    description: 'Acceptance criteria: A receipt was delivered to the buyer after checkout.'
  } });
  assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('zero successful checks cannot count as acceptance proof', () => {
  for (const result of [
    '0 checkout tests passed after release.',
    'Zero buyer scenarios were verified after checkout.',
    'No receipt records were saved in Jira.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
});

test('does not count partial test results as finished acceptance proof', () => {
  for (const result of [
    '2 of 5 checkout tests passed after the release.',
    '3/4 buyer scenarios verified before handoff.',
    'Checkout tests passed: 2/5 after the release.',
    'Buyer receipts delivered: 3 of 4 before handoff.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: 5 of 5 checkout tests passed after the release.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
  const completeReversed = assessIssue({ fields: {
    description: 'Acceptance criteria: Checkout tests passed: 5/5 after the release.'
  } });
  assert.equal(completeReversed.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count numbered failed evidence as finished acceptance proof', () => {
  for (const result of [
    '2 checkout tests failed after the release.',
    '5 of 5 checkout tests passed, but 1 buyer scenario failed.',
    'Receipts missing: 2 after the buyer run.',
    'One checkout test failed after the release.',
    'The release had 1 failed checkout test.',
    'Two checks passed, but 1 buyer scenario did not pass.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
});

test('does not count skipped checks as finished acceptance proof', () => {
  for (const result of [
    'Five checkout tests passed, but 1 buyer scenario was skipped.',
    '2 payment checks skipped after the release.',
    'Tests skipped: 1 after the buyer run.',
    'Five checkout tests passed, but 2 skipped buyer scenarios remain.',
    'Five checkout tests passed; checks skipped, two after the buyer run.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: Five checkout tests passed and a buyer receipt was saved.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count pending or blocked results as finished acceptance proof', () => {
  for (const result of [
    'Five checkout tests passed, 1 buyer check pending.',
    'Five checkout tests passed, 2 scenarios blocked.',
    'Five checkout tests passed; receipts pending: 3.',
    'Five checkout tests passed, one buyer result unverified.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: Five checkout tests passed, 0 scenarios pending.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count failed result ratios as finished acceptance proof', () => {
  for (const result of [
    '2/5 checkout tests failed after the release.',
    '5 of 5 buyer checks failed after the review.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: 5 of 5 buyer checks passed after the review.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count unnumbered failed evidence as finished acceptance proof', () => {
  for (const result of [
    'The buyer check failed after approval.',
    'The confirmation was missing after capture.',
    'The release scenarios did not pass in Jira.',
    'The test is failing after the patch.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: The buyer check passed after approval.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count partial delivery as finished acceptance proof', () => {
  for (const result of [
    '2 of 5 receipts delivered to buyers.',
    '3 out of 4 final reports generated for the release.',
    '1/3 confirmation records saved in Jira.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: 5 of 5 receipts delivered to buyers.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count impossible or empty totals as finished acceptance proof', () => {
  for (const result of [
    '0 of 0 tests passed after the release.',
    '6 of 5 checks passed after the release.',
    '5/4 receipts delivered to buyers.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: 5 of 5 checks passed after the release.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
});

test('does not count unnumbered unrun or skipped checks as acceptance proof', () => {
  for (const result of [
    'Checkout tests were not run.',
    'Buyer checks were skipped.',
    'The checkout test was not executed.',
    'Buyer checks remain untested.'
  ]) {
    const report = assessIssue({ fields: { description: `Acceptance criteria: ${result}` } });
    assert.equal(report.checks.find((check) => check.id === 'acceptance').passed, false, result);
  }
  const complete = assessIssue({ fields: {
    description: 'Acceptance criteria: Checkout tests passed and the buyer receipt was saved.'
  } });
  assert.equal(complete.checks.find((check) => check.id === 'acceptance').passed, true);
  const zeroSkipped = assessIssue({ fields: {
    description: 'Acceptance criteria: Checkout suite: 5 passed, 0 checks skipped.'
  } });
  assert.equal(zeroSkipped.checks.find((check) => check.id === 'acceptance').passed, true);
});
