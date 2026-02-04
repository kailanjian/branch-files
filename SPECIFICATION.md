# Branch Files Extension - Functional Specification

Version: 0.0.12
Last Updated: 2026-02-04

## Overview

The Branch Files extension provides a comprehensive view of git branch changes, commits, and status information in the VSCode Source Control sidebar.

---

## UI Structure

### Root View: "Branch Changes"
Located in the Source Control (SCM) sidebar panel.

### Item Hierarchy

1. **All Changes** (Expandable Category)
2. **Staged Changes** (Expandable Category, conditional)
3. **Unstaged Changes** (Expandable Category, conditional)
4. **Individual Commits** (Expandable, one per commit)
5. **Local Master** (Expandable Status Item)
6. **Remote Master** (Expandable Status Item)
7. **PR** (Status Item)

---

## Detailed Component Specifications

### 1. All Changes Category

**Visual:**
- Icon: `git-branch` (Purple color)
- Label: "All Changes"
- Description: "X file(s)" where X is the count
- Collapsible: Yes (default collapsed)

**Behavior:**
- Shows all files changed on current branch vs `origin/master` or `origin/main`
- Auto-detects base branch (master vs main) using `git symbolic-ref refs/remotes/origin/HEAD`
- Uses git command: `git diff --name-only origin/{baseBranch}...HEAD`

**Children:**
- File items (see File Item specification)

### 2. Staged Changes Category

**Visual:**
- Icon: `git-commit` (Green color)
- Label: "Staged Changes"
- Description: "X file(s)"
- Collapsible: Yes (default collapsed)

**Behavior:**
- **Conditional Display**: Only appears when there are staged files
- Shows files staged for commit
- Uses git command: `git diff --cached --name-only`

**Children:**
- File items (see File Item specification)

### 3. Unstaged Changes Category

**Visual:**
- Icon: `edit` (Orange color)
- Label: "Unstaged Changes"
- Description: "X file(s)"
- Collapsible: Yes (default collapsed)

**Behavior:**
- **Conditional Display**: Only appears when there are unstaged files
- Shows files with uncommitted changes
- Uses git command: `git diff --name-only`

**Children:**
- File items (see File Item specification)

### 4. Commit Items

**Visual:**
- Icon: `git-commit` (Blue color)
- Label: Commit message (subject line)
- Description: Relative time (e.g., "2 days ago")
- Collapsible: Yes (default collapsed)

**Tooltip:**
- Format:
  ```
  **{shortHash}** - {message}

  {body if present}

  [View on GitHub](url) if GitHub URL available
  ```
- Uses Markdown rendering
- Link is clickable (opens in browser)

**Behavior:**
- Lists commits on current branch not in `origin/{baseBranch}`
- Uses git command: `git log origin/{baseBranch}..HEAD --format="%H|%s|%ar|%b%x1e"`
- Commits displayed in reverse chronological order (newest first)
- Uses record separator (`\x1e`) to handle multiline commit bodies

**Inline Actions:**
- Copy SHA button (📋 icon) - copies full commit hash to clipboard

**Context Menu:**
- "Copy SHA" - copies full commit hash to clipboard

**Children:**
- File items showing files changed in that commit

### 5. File Items

**Visual:**
- Icon: File icon (based on file type)
- Label: Filename (white text)
- Description: Directory path (gray text, de-emphasized)
  - Only shown if file is not in root directory
  - Format: `path/to/directory`

**Tooltip:**
- Shows full relative path from workspace root

**Click Behavior:**
Depends on context:

#### a) Files in Categories (All/Staged/Unstaged)
- Opens current version of file in editor

#### b) Files under Commits
- Default click: Opens current version of file
- History icon (🕒) button: Opens diff view
  - Left side: File at parent commit (`commit^`)
  - Right side: File at this commit
  - Shows additions (green +) and deletions (red -)
  - Title format: `{filename} ({shortHash}^ ↔ {shortHash})`
  - Read-only view

#### c) Files under Local Master
- Opens file at local `origin/HEAD` revision
- Read-only git URI view
- Command: `branchFiles.openFileAtRef`

#### d) Files under Remote Master
- Opens file on GitHub at remote HEAD revision
- URL format: `https://github.com/{user}/{repo}/blob/{sha}/{path}`
- Command: `branchFiles.openFileOnGitHub`

### 6. Local Master Item

**Visual:**
- Icon: `database` (Yellow color)
- Label: "Local Master"
- Description: Short SHA (8 characters)
- Collapsible: Yes (default collapsed)

**Tooltip:**
- Format: `Local origin/HEAD: {fullSHA}`

**Behavior:**
- Shows SHA of local `origin/{baseBranch}`
- Uses git command: `git rev-parse origin/{baseBranch}`

**Inline Actions:**
- Copy SHA button (📋 icon)

**Context Menu:**
- "Copy SHA"

**Children:**
- All changed files at local HEAD revision
- Click to open read-only view at that revision

### 7. Remote Master Item

**Visual:**
- Icon: `cloud` (Blue color)
- Label: "Remote Master"
- Description:
  - Format: `{shortSHA}` if in sync
  - Format: `{shortSHA} - ↓X ↑Y` if out of sync
    - ↓X = commits behind
    - ↑Y = commits ahead
- Collapsible: Yes (default collapsed)

**Tooltip:**
- Format: `Remote origin/HEAD: {fullSHA}\n{behind} behind, {ahead} ahead`

**Behavior:**
- Shows SHA of remote `origin/{baseBranch}`
- Uses git command: `git ls-remote origin {baseBranch}` (no fetch, faster)
- Calculates ahead/behind: `git rev-list --left-right --count {localSHA}...{remoteSHA}`

**Inline Actions:**
- Copy SHA button (📋 icon)
- Open on GitHub button (GitHub icon) - opens commit page on GitHub
- Pull and Rebase button (☁️↓ icon)

**Context Menu:**
- "Copy SHA"

**Children:**
- All changed files at remote HEAD revision
- Click to open on GitHub at that revision

### 8. PR Item

**Visual:**
- Icon: `git-pull-request` with color based on status:
  - **Green**: Up to date
  - **Blue**: Ahead of remote
  - **Yellow**: Behind remote
  - **Orange**: Diverged from remote
  - **Gray**: No PR exists
  - **Red**: Error (gh CLI unavailable)

**Label:** "PR" or "PR (gh CLI unavailable)"

**Description:**
- If no PR: `"No PR"`
- If up to date: `"#{number} - up to date"`
- If ahead only: `"#{number} - local is ahead X commit(s)"` (blue icon)
- If behind only: `"#{number} - local is behind X commit(s)"` (yellow icon)
- If diverged: `"#{number} - local has diverged X commit(s)"` (orange icon, where X = ahead + behind)
- If error: No description

**Tooltip:**
- If in sync: `PR #{number} - In sync with remote`
- If ahead: `PR #{number} - X commit(s) ahead of remote`
- If behind: `PR #{number} - X commit(s) behind remote`
- If diverged: `PR #{number} - X ahead, Y behind`

**Behavior:**
- Uses GitHub CLI: `gh pr list --head {branch} --json number,url,headRefOid --limit 1`
- Compares local HEAD with PR's `headRefOid`
- If out of sync, calculates ahead/behind: `git rev-list --left-right --count {localSHA}...{prSHA}`
  - Returns two numbers: `{ahead}\t{behind}`
  - Ahead = commits in local not in PR
  - Behind = commits in PR not in local
- Determines status:
  - Both ahead and behind > 0 → diverged (show total)
  - Only ahead > 0 → local is ahead
  - Only behind > 0 → local is behind
  - Both = 0 → up to date
- **Requires**: GitHub CLI (`gh`) installed and authenticated

**Click Behavior:**
- Opens PR in browser (if PR exists)

**Inline Actions:**
- If no PR: "Create PR" button - runs `gh pr create --web`
- If has unpushed commits: "Push Changes" button (☁️↑ icon)

**Context Value:**
- `prError` - gh CLI unavailable
- `prNone` - no PR exists
- `prExists` - PR exists, no unpushed commits
- `prExistsUnpushed` - PR exists with unpushed commits

### 9. Unpushed Commits Detection

**Logic:**
The "Push Changes" button appears on the PR item when:

1. **Branch has upstream**:
   - Check: `git rev-parse --abbrev-ref {branch}@{upstream}`
   - If exists: `git log @{u}..HEAD --oneline` has output

2. **Branch has no upstream** (new branch):
   - Check: `git log origin/{baseBranch}..HEAD --oneline` has output
   - This detects branches that need their first push

**Push Behavior:**
- If branch has upstream: `git push`
- If no upstream: `git push -u origin {branch}` (sets upstream)

---

## Performance Optimizations

### 1. Parallel Execution
All git commands in `getRootItems()` run in parallel using `Promise.all()`:
- getAllBranchFiles()
- getStagedFiles()
- getUnstagedFiles()
- getCommits()
- getLocalMasterSha()
- getRemoteMasterInfo()
- getPRInfo()
- getGitHubUrl()
- hasUnpushedCommits()

### 2. No Git Fetch
Remote master info uses `git ls-remote` instead of `git fetch` for speed.

### 3. Debounced Refresh
File watcher refresh is debounced (500ms) to prevent excessive updates.

### 4. Targeted File Watching
Only watches git-related files: `**/.git/{HEAD,refs/**,index}`
Does NOT watch all files (`**/*`)

---

## Commands

### User-Invocable Commands

| Command ID | Title | Icon | Description |
|------------|-------|------|-------------|
| `branchFiles.refresh` | Refresh Branch Files | $(refresh) | Manually refresh the view |
| `branchFiles.openFile` | Open File | - | Open current version of file |
| `branchFiles.openFileAtCommit` | Open File at Commit | $(history) | Open diff view for commit |
| `branchFiles.copySha` | Copy SHA | - | Copy Local Master SHA |
| `branchFiles.copyCommitSha` | Copy SHA | $(copy) | Copy commit SHA |
| `branchFiles.copyRemoteSha` | Copy SHA | $(copy) | Copy Remote Master SHA |
| `branchFiles.pullRebase` | Pull and Rebase | $(cloud-download) | Pull with rebase |
| `branchFiles.createPR` | Create PR | $(git-pull-request-create) | Create PR via gh CLI |
| `branchFiles.openPR` | Open PR | - | Open PR in browser |
| `branchFiles.pushChanges` | Push Changes | $(cloud-upload) | Push commits to remote |
| `branchFiles.openRemoteMasterOnGitHub` | Open on GitHub | $(github) | Open Remote Master on GitHub |
| `branchFiles.openFileAtRef` | Open File at Ref | - | Open file at specific ref |
| `branchFiles.openFileOnGitHub` | Open File on GitHub | - | Open file on GitHub |

### Internal Commands
- File click handlers
- Git operations
- Clipboard operations

---

## Git URI Scheme

Files at specific commits use VSCode's `git:` URI scheme:

```javascript
git:{path}?{encodedJSON}
```

Where encodedJSON contains:
```json
{
  "path": "/absolute/path/to/file",
  "ref": "commit-sha"
}
```

This provides:
- Read-only view
- Git decorations
- Proper syntax highlighting
- Native VSCode integration

---

## Diff View Format

When opening file at commit (history icon):

```
vscode.diff(leftUri, rightUri, title)
```

- **leftUri**: File at `commit^` (parent)
- **rightUri**: File at `commit`
- **title**: `{filename} ({shortHash}^ ↔ {shortHash})`

Shows:
- Green lines with `+` for additions
- Red lines with `-` for deletions
- Side-by-side or inline (user preference)

---

## GitHub Integration

### URL Detection
Parses `git config --get remote.origin.url`:
- SSH format: `git@github.com:user/repo.git`
- HTTPS format: `https://github.com/user/repo.git`
- Extracts: `https://github.com/user/repo`

### GitHub URLs Used

1. **Commit URL**: `{baseUrl}/commit/{sha}`
   - Used by: Commit tooltips, Remote Master "Open on GitHub"

2. **File Blob URL**: `{baseUrl}/blob/{sha}/{relativePath}`
   - Used by: Remote Master file clicks

---

## Error Handling

### No Git Repository
- Shows info message: "No workspace folder open"
- Returns empty array

### Git Command Failures
- Catches exceptions
- Returns empty arrays or default values
- Shows error messages for user-initiated actions

### GitHub CLI Not Available
- PR item shows "PR (gh CLI unavailable)"
- Red error icon
- Does not block other functionality

### No GitHub Remote
- GitHub features gracefully degrade
- Commit tooltips don't show GitHub links
- Remote Master "Open on GitHub" not available

---

## Auto-Refresh Triggers

View automatically refreshes on:
1. Git HEAD changes (commits, checkouts)
2. Git refs changes (branch operations)
3. Git index changes (staging/unstaging)
4. Manual refresh button click

Refresh is debounced (500ms) to batch rapid changes.

---

## Color Scheme

Uses VSCode theme colors for consistency:

| Item Type | Color |
|-----------|-------|
| Commits | `charts.blue` |
| All Changes | `charts.purple` |
| Staged Changes | `charts.green` |
| Unstaged Changes | `charts.orange` |
| Local Master | `charts.yellow` |
| Remote Master | `charts.blue` |
| PR (up to date) | `charts.green` |
| PR (ahead) | `charts.blue` |
| PR (behind) | `charts.yellow` |
| PR (diverged) | `charts.orange` |
| PR (no PR) | `charts.gray` |
| PR (error) | `charts.red` |

These adapt to user's theme (light/dark).

---

## Context Values (for menu visibility)

| Context Value | Applies To | Visible Commands |
|--------------|------------|------------------|
| `category` | Category items | None |
| `commit` | Commit items | Copy SHA (inline + context) |
| `file` | Files (non-commit) | None |
| `fileWithCommit` | Files under commits | Open at Commit (inline) |
| `masterFile` | Files under Master items | None |
| `localMaster` | Local Master | Copy SHA (inline) |
| `remoteMaster` | Remote Master | Copy SHA, Open GitHub, Pull Rebase (all inline) |
| `prError` | PR error state | None |
| `prNone` | No PR exists | Create PR (inline) |
| `prExists` | PR exists, in sync | None |
| `prExistsUnpushed` | PR exists, has unpushed | Push Changes (inline) |

---

## File Path Display Format

Files shown as:
```
{filename}    {directory/path}
```

Where:
- **Filename**: White text, bold (via tree item label)
- **Directory path**: Gray text, de-emphasized (via description field)
- Directory path only shown if file is not in workspace root
- Full path available in tooltip on hover

Example:
```
ach_success_test.rb    test/capabilities/ach_payment
```

---

## Tooltips

### Commit Tooltip
- Markdown formatted
- Includes short hash, message, body, GitHub link
- Links are clickable
- Format:
  ```markdown
  **a1b2c3d4** - Commit message

  Longer commit body text...

  [View on GitHub](url)
  ```

### File Tooltip
- Shows full relative path from workspace root
- Simple text format

### Status Item Tooltips
- **Local Master**: `Local origin/HEAD: {fullSHA}`
- **Remote Master**: `Remote origin/HEAD: {fullSHA}\n{X} behind, {Y} ahead`
- **PR**: Sync status description

---

## Dependencies

### Required
- Git (in PATH)
- VSCode Git extension (built-in)

### Optional
- GitHub CLI (`gh`) - for PR features
- GitHub remote - for GitHub integration features

### Node Modules
- None (uses built-in VSCode APIs and child_process)

---

## Extension Activation

**Activation Event**: `onView:branchFiles`

Extension activates when:
1. Source Control view is opened
2. Branch Changes view becomes visible

Lazy activation improves VSCode startup time.

---

## Testing Checklist

### Basic Functionality
- [ ] View appears in Source Control sidebar
- [ ] All Changes shows correct file count
- [ ] Staged Changes appears when files staged
- [ ] Unstaged Changes appears when files modified
- [ ] Commits listed in correct order (newest first)
- [ ] File clicks open correct files

### Commit Features
- [ ] Copy SHA from commit (inline button)
- [ ] Copy SHA from commit (right-click)
- [ ] Commit tooltip shows full message
- [ ] GitHub link in tooltip works (if GitHub remote exists)
- [ ] History icon on commit files opens diff view
- [ ] Diff view shows correct before/after

### Master Items
- [ ] Local Master shows correct SHA
- [ ] Remote Master shows correct SHA
- [ ] Remote Master shows ahead/behind counts
- [ ] Local Master files open at correct revision
- [ ] Remote Master files open on GitHub
- [ ] Copy SHA works for both

### PR Features
- [ ] No PR: Shows "No PR" with gray icon
- [ ] PR exists & in sync: Shows "up to date" with green icon
- [ ] PR exists & behind: Shows "behind X commits" with yellow icon
- [ ] Click opens PR in browser
- [ ] Create PR button appears when no PR
- [ ] Push button appears when unpushed commits exist
- [ ] Push with -u sets upstream for new branches

### Performance
- [ ] Initial load is fast (< 2 seconds)
- [ ] No git fetch on load
- [ ] Refresh is responsive
- [ ] Multiple rapid changes don't cause lag

### Error Handling
- [ ] Works without gh CLI (PR shows error)
- [ ] Works without GitHub remote
- [ ] Handles empty repositories gracefully
- [ ] Shows appropriate error messages

### UI/UX
- [ ] Icons have correct colors
- [ ] File paths formatted correctly (filename + directory)
- [ ] Tooltips show on hover
- [ ] Inline buttons appear on hover
- [ ] No separator line between sections
- [ ] Description text is gray/de-emphasized

---

## Known Limitations

1. **Single Workspace**: Only monitors first workspace folder
2. **GitHub Only**: GitHub integration only works with GitHub.com (not GitLab, Bitbucket, etc.)
3. **PR Detection**: Requires gh CLI for PR features
4. **Base Branch**: Assumes origin/master or origin/main as base
5. **Remote Master Files**: Opens on GitHub instead of fetching locally (performance trade-off)

---

## Future Enhancement Ideas

(Not currently implemented, suggestions for future development)

1. Multi-workspace support
2. Configurable base branch
3. GitLab/Bitbucket integration
4. Stash viewing
5. Branch comparison selector
6. File search/filter
7. Configurable colors
8. Custom file grouping

---

## Regression Test Scenarios

### Scenario 1: Fresh Branch
1. Create new branch from master
2. Make commits
3. Verify: Commits appear, Push button shows, no PR indicator

### Scenario 2: Existing PR
1. Branch with PR on GitHub
2. Push all commits
3. Verify: PR shows "up to date" with green icon

### Scenario 3: Behind Remote PR
1. Push commits to branch
2. Make additional local commits
3. Verify: PR shows "behind X commits" with yellow icon

### Scenario 4: No GitHub CLI
1. Uninstall or disable gh CLI
2. Verify: PR shows error state, other features work

### Scenario 5: Large Commit Body
1. Commit with multi-paragraph body
2. Verify: Tooltip shows full body, no parsing errors

### Scenario 6: Rapid Git Operations
1. Make multiple quick commits
2. Stage/unstage files rapidly
3. Verify: View updates correctly, no crashes

---

## Version History

- **0.0.13**: Enhanced PR status to show ahead/behind/diverged with accurate counts
- **0.0.12**: Removed separator, added icon colors, improved PR status text
- **0.0.11**: Added commit SHA copying
- **0.0.10**: Fixed unpushed commits detection for new branches
- **0.0.9**: Added inline action buttons to status items
- **0.0.8**: Made Master items expandable with file lists
- **0.0.7**: Added diff view for commit files
- **0.0.6**: Fixed file opening to use read-only git URIs
- **0.0.5**: Major performance improvements
- **0.0.4**: Added git status section (Local/Remote Master, PR)
- **0.0.3**: Improved file display, rich commit tooltips
- **0.0.2**: Added nested view with categories and commits
- **0.0.1**: Initial release

---

## Contact & Support

Extension created for personal use.
Located at: `~/.vscode/extensions/branch-files/`

For issues or enhancements, modify the source and reload VSCode.
