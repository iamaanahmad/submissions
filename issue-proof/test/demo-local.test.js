import assert from 'node:assert/strict';
import test from 'node:test';
import { demoReports } from '../scripts/demo-local.js';

test('local walkthrough checks completed, unfinished, reopened, unowned, and edited Jira work', async () => {
  const [ready, blocked, reopenedLink, inactiveOwner, edited] = await demoReports();
  assert.equal(ready.ready, true);
  assert.equal(ready.passed, ready.total);
  assert.equal(ready.checks.length, ready.total);
  assert.match(ready.handoffSummary, /Issue Proof handoff for DEMO-1/);
  assert.equal(blocked.ready, false);
  assert.ok(blocked.passed < blocked.total);
  assert.match(blocked.nextAction, /demo was not uploaded/i);
  assert.equal(blocked.handoffSummary, null);
  assert.equal(reopenedLink.ready, false);
  assert.ok(reopenedLink.passed < reopenedLink.total);
  assert.match(reopenedLink.nextAction, /DEMO-4/);
  assert.equal(reopenedLink.handoffSummary, null);
  assert.ok(reopenedLink.checks.some((check) => check.id === 'blockers' && !check.passed));
  assert.equal(inactiveOwner.ready, false);
  assert.ok(inactiveOwner.passed < inactiveOwner.total);
  assert.match(inactiveOwner.nextAction, /inactive in Jira/i);
  assert.equal(inactiveOwner.handoffSummary, null);
  assert.equal(edited.ready, false);
  assert.match(edited.nextAction, /main Jira issue changed during this check/i);
  assert.equal(edited.handoffSummary, null);
});
