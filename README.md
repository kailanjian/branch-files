# Branch Files Extension

Shows all files changed on your current branch compared to master/main, organized by commits and change types.

**For detailed technical documentation, see [SPECIFICATION.md](SPECIFICATION.md)**

## Features

- **Nested View Structure**:
  - **All Changes** - All files changed on branch vs master/main
  - **Staged Changes** - Files staged for commit (if any)
  - **Unstaged Changes** - Files with uncommitted changes (if any)
  - **Individual Commits** - Each commit on your branch with its files nested underneath
    - **Inline button**: Copy SHA (📋)
    - **Right-click**: Copy SHA

- **File Actions**:
  - **Click a file** - Opens the current version (working tree)
  - **History icon button** (on commit files) - Opens a diff view showing changes made in that commit (with green + additions and red - deletions)

- Auto-detects whether your repo uses master or main as the default branch
- Auto-refreshes when files change
- Manual refresh button available

## Usage

1. Open a git repository in VSCode
2. Look for the "Branch Changes" section in the Source Control view (sidebar)
3. Expand any category or commit to see files
4. Click a file to open the current version
5. For files under commits, click the history icon (🕒) to open that file at that commit revision

## Installation

1. Copy this extension to: `~/.vscode/extensions/branch-files/`
2. Reload VSCode (`Cmd+Shift+P` → "Reload Window")
3. The extension will activate automatically

## Requirements

- Git must be installed and available in your PATH
- Must be working in a git repository

## Tips

- The "All Changes" category shows all files modified between your branch and origin/master
- Commits are listed in reverse chronological order (newest first)
- The history icon only appears for files under commit items

## Git Status Section

At the bottom of the view (separated by a line), you'll see:

- **Local Master** - Shows the SHA of your local origin/HEAD
  - **Inline button**: Copy SHA (📋)
  - **Expandable**: Shows all changed files at local HEAD revision
  - Click files to open them in read-only view at that revision
- **Remote Master** - Shows the SHA of remote origin/HEAD
  - Shows sync status (↓ behind / ↑ ahead)
  - **Inline buttons**:
    - Copy SHA (📋)
    - Open on GitHub (opens commit on GitHub)
    - Pull and Rebase (☁️↓)
  - **Expandable**: Shows all changed files at remote HEAD revision
  - Click files to open them on GitHub at that revision
- **PR** - Pull request status for current branch
  - Shows PR number with text status:
    - Green "up to date" when in sync with remote
    - Blue "local is ahead X commits" when you have commits not pushed to PR
    - Yellow "local is behind X commits" when PR has commits you don't have
    - Orange "local has diverged X commits" when both have different commits
  - Click to open PR in browser
  - **Inline buttons**:
    - Create PR (if no PR exists)
    - Push Changes (☁️↑) - appears when you have unpushed commits

## Release Notes

### 0.0.13

- **Enhanced PR status**:
  - Now shows "local is ahead X commits" (blue) when you have unpushed commits
  - Shows "local is behind X commits" (yellow) when PR has commits you don't have
  - Shows "local has diverged X commits" (orange) when branches have diverged
  - Only shows status message when there's a difference (X > 0)
  - More accurate representation of branch state vs remote PR

### 0.0.12

- **Improved UI**:
  - Removed separator line for cleaner look
  - Added colors to all icons:
    - Commits: Blue
    - All Changes: Purple
    - Staged Changes: Green
    - Unstaged Changes: Orange
    - Local Master: Yellow
    - Remote Master: Blue
    - PR: Green (up to date), Yellow (behind), Gray (no PR), Red (error)
- **Better PR status**:
  - Shows text status instead of emoji circles
  - Green "up to date" when in sync
  - Yellow "local branch is behind X commits" with actual count when out of sync

### 0.0.11

- **Added copy SHA to commits**:
  - Inline copy button (📋) appears next to each commit
  - Right-click on commits to copy SHA from context menu
  - Shows confirmation message with short SHA when copied

### 0.0.10

- **Fixed unpushed commits detection**:
  - Now detects unpushed commits even for branches without upstream configured
  - Push button appears for new branches that need their first push
  - Push command automatically sets upstream (`-u origin <branch>`) for new branches

### 0.0.9

- **Added inline action buttons to status items**:
  - Local Master: Copy SHA button
  - Remote Master: Copy SHA, Open on GitHub, and Pull & Rebase buttons
  - PR: Push Changes button (appears when you have unpushed commits)
- Improved PR status detection to show push button when needed

### 0.0.8

- **Local Master and Remote Master are now expandable**
- Shows all changed files at local HEAD and remote HEAD revisions
- Click files under Local Master to view them in read-only mode at that revision
- Click files under Remote Master to open them on GitHub at that revision

### 0.0.7

- History icon now opens a proper diff view showing changes made in that commit
- Shows additions in green (+) and deletions in red (-) like standard git diff
- Uses VSCode's built-in diff viewer with side-by-side or inline view

### 0.0.6

- Fixed file opening to use read-only git URIs

### 0.0.5

- **Major performance improvements**:
  - All git commands now run in parallel (much faster loading)
  - Removed slow `git fetch` operation on every load
  - File watcher now only watches git files instead of all files
  - Added debouncing to reduce unnecessary refreshes
- Extension now loads 3-5x faster

### 0.0.4

- Added git status section at bottom with separator
- Local Master item shows local origin/HEAD SHA with copy command
- Remote Master shows remote SHA and sync status with pull/rebase button
- PR item shows PR status, opens in browser, or creates new PR

### 0.0.3

- Improved file display: filename in white, directory path in gray
- Rich commit tooltips with full commit message
- GitHub links in commit tooltips (clickable!)

### 0.0.2

- Added nested view with categories (All Changes, Staged, Unstaged)
- Show individual commits with files grouped under them
- Added "Open File at Commit" action with history icon
- Improved icons for different item types

### 0.0.1

Initial release - simple list of changed files
