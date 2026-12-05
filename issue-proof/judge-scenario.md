# Issue Proof judge scenario

This guide gives judges a repeatable Jira Cloud check after Issue Proof is installed. A live installation and judge access are still pending. The local walkthrough uses simulated Jira replies and does not prove this scenario in a Jira site.

## Prepare a sample issue

Use a Jira Cloud project where you can create issues, assign an active member, set a due date, link issues, and complete work. Keep these as sample records, not customer work. Open the panel as a Jira user who can edit the sample issue; Atlassian hides issue-panel buttons from viewers without edit permission.

1. Create a task named **Ship the sample status page**. Assign it to an active project member and set a due date in the future.
2. Put this text in its description:

   ```text
   Acceptance criteria
   - The status page displays the current service state.
   - The page shows a checked update time after a refresh.
   ```

3. Create a second task named **Confirm the sample service state**. Link it as an issue that **blocks** the status page task. Confirm Jira shows the blocking direction on the status page task.
4. Leave both tasks open. Open the status page task and select its **Issue Proof** panel. Select **Check again**. The panel should name the open blocker and withhold a passing handoff.
5. Move the blocker to a completed Jira status with a completion resolution. Select **Check again** on the status page task. The blocker check should pass, while the parent status check still blocks handoff.
6. Verify the sample page yourself. Then replace the two planned acceptance items with truthful completed results, such as "The status page displayed the current service state during my check" and "A refresh showed the checked update time." Do not enter these results until the sample actually passes.
7. Move the status page task to a completed Jira status with a completion resolution. Select **Check again**. The panel should show a passing handoff summary and identify the checked blocker.
8. Reopen the blocker. Select **Check again**. The passing handoff must disappear, and the panel should name the reopened blocker.

Jira projects differ in workflow names and issue-link settings. Use the project's completed status and a real completion resolution. If a workflow cannot set those fields, record the exact Jira state instead of claiming a passing result. A missing owner, past due date on open work, incomplete acceptance result, or unreadable Jira reply also blocks handoff.

## Capture entry proof

Record the Jira issue key, the installation link, and screenshots of the blocked, passing, and reopened states. Show the same live flow in a public video under five minutes. Do not submit a simulated local run as live Jira proof. The [Codegeist rules](https://codegeist2026.devpost.com/rules) require a working Forge app, judge installation access, and a public demo video.
