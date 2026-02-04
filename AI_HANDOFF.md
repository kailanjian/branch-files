# AI Assistant Handoff Document

**Date**: 2026-02-04
**Current Version**: 0.0.13
**Status**: Stable, fully functional
**Repository**: `~/vscode-extensions/branch-files/`

---

## For Claude or Other AI Assistants

This document helps you understand the project and pick up development immediately.

### Quick Context

This is a VSCode extension that shows git branch changes in the Source Control sidebar. It displays:
- Files changed on current branch
- Individual commits with diffs
- Git status (local/remote master, PR status)
- Various inline actions (copy SHA, push, open on GitHub, etc.)

**User**: Krikor is a developer working on payments systems at AppFolio, primarily in the PST (Payments Systems Testing) repository at `~/src/payments_systems_testing`.

---

## Essential Reading (In Order)

1. **SPECIFICATION.md** (MOST IMPORTANT)
   - Complete documentation of every feature
   - Exact behavior specifications
   - Testing checklist
   - Read this BEFORE making any changes

2. **DEVELOPMENT.md**
   - How to make changes and deploy
   - Architecture notes
   - Common tasks
   - Debugging tips

3. **extension.js**
   - All code is here (single file)
   - Well-commented
   - ~900 lines total

4. **package.json**
   - Command definitions
   - Menu contributions
   - Extension metadata

---

## Current State

### What Works
✅ All features fully functional
✅ No known bugs
✅ Performance optimized
✅ Well-documented
✅ Git repository initialized

### Recent Changes (v0.0.13)
- Enhanced PR status to show ahead/behind/diverged
- Uses `git rev-list --left-right --count` for accuracy
- Color-coded status: green (up to date), blue (ahead), yellow (behind), orange (diverged)

### What's NOT Implemented
- Multi-workspace support (only monitors first workspace)
- GitLab/Bitbucket integration (GitHub only)
- Configurable base branch (hardcoded to master/main)
- Stash viewing
- File search/filter

---

## How to Continue Development

### Setup (First Time)

```bash
# 1. Navigate to extension
cd ~/vscode-extensions/branch-files

# 2. Check git status
git log --oneline

# 3. Read the docs
cat SPECIFICATION.md | head -100
cat DEVELOPMENT.md | head -100

# 4. Understand current code
vim extension.js
```

### Making Changes

```bash
# 1. Edit files
vim ~/vscode-extensions/branch-files/extension.js

# 2. Deploy to VSCode
rm -rf ~/.vscode/extensions/branch-files && \
cp -r ~/vscode-extensions/branch-files ~/.vscode/extensions/

# 3. In VSCode: Cmd+Shift+P → "Reload Window"

# 4. Test in PST repo
cd ~/src/payments_systems_testing
code .
# Check Source Control sidebar → "Branch Changes"
```

### Committing Changes

```bash
cd ~/vscode-extensions/branch-files

# 1. Update version in package.json
# 2. Update CHANGELOG.md
# 3. Update SPECIFICATION.md if behavior changed

# 4. Commit
git add -A
git commit -m "feat: Description of change"

# 5. Tag version
git tag -a v0.0.X -m "Version description"
```

---

## Architecture Quick Reference

### File Structure
```
extension.js          # ALL logic (single file, no build)
├── BranchFilesProvider  # Main tree data provider
├── Item Classes         # CategoryItem, CommitItem, FileItem, etc.
├── activate()           # Registers commands
└── Helper functions     # toGitUri, etc.

package.json          # Commands, menus, metadata
SPECIFICATION.md      # Complete feature specs
DEVELOPMENT.md        # Development guide
```

### Key Classes

```javascript
BranchFilesProvider    // Main tree provider
  ├── getChildren()    // Returns tree items
  ├── getRootItems()   // Top-level items
  ├── getCommits()     // Commit list
  └── getPRInfo()      // PR status

CategoryItem           // All Changes, Staged, Unstaged
CommitItem            // Individual commit
FileItem              // File in category/commit
LocalMasterItem       // Local master status
RemoteMasterItem      // Remote master status
PRItem                // PR status
```

### Important Patterns

1. **Parallel Execution**: All git commands in `getRootItems()` use `Promise.all()`
2. **No Git Fetch**: Uses `git ls-remote` for speed
3. **Context Values**: Enable/disable menu items based on item type
4. **Git URI Scheme**: `git:{path}?{encodedJSON}` for read-only views
5. **Debounced Refresh**: 500ms delay to batch changes

---

## Testing Strategy

### Primary Test Environment
```bash
cd ~/src/payments_systems_testing
```

This repo has:
- Active branch: `pimHandleMaintenanceWindowsInAchTests`
- Multiple commits
- Good for testing all features

### Quick Test Checklist
```bash
# 1. Open in VSCode
cd ~/src/payments_systems_testing && code .

# 2. Check Source Control sidebar → "Branch Changes"

# 3. Verify visible:
# - All Changes (expandable)
# - Individual commits (blue icons)
# - Local Master (yellow icon)
# - Remote Master (blue icon)
# - PR item with status

# 4. Test actions:
# - Click file → opens in editor
# - Click commit history icon → shows diff
# - Click copy SHA → copies to clipboard
# - Hover → see tooltips
```

### Full Test
See "Testing Checklist" in SPECIFICATION.md (40+ test cases).

---

## Common Requests & How to Handle

### "Add support for X feature"
1. Read SPECIFICATION.md to understand current behavior
2. Check if it conflicts with existing features
3. Plan the implementation
4. Update SPECIFICATION.md with new behavior
5. Implement in extension.js
6. Test thoroughly
7. Update CHANGELOG.md and version

### "Fix bug where X happens"
1. Reproduce the bug in PST repo
2. Add console.log debugging in extension.js
3. Deploy and reload VSCode
4. Check Developer Console for logs
5. Fix the issue
6. Test that it's resolved
7. Commit with "fix:" prefix

### "Change how X looks"
1. Locate the relevant Item class in extension.js
2. Modify icon, color, description, or tooltip
3. Deploy and test
4. Update SPECIFICATION.md if user-visible

### "Make it faster"
1. Identify slow operation (use console.time/timeEnd)
2. Check if git command can be optimized
3. Consider caching if appropriate
4. Test that performance improved
5. Document optimization in commit message

---

## Useful Git Commands

```bash
# View history
git log --oneline --graph --all

# See what changed in commit
git show <commit-hash>

# View diff
git diff

# Undo changes (careful!)
git checkout -- extension.js

# Create branch for experiments
git checkout -b experiment-feature

# Switch back
git checkout master
```

---

## VSCode API Quick Reference

```javascript
// Most commonly used:

vscode.window.registerTreeDataProvider(id, provider)
vscode.commands.registerCommand(id, callback)
vscode.workspace.openTextDocument(uri)
vscode.window.showTextDocument(doc)
vscode.env.clipboard.writeText(text)
vscode.env.openExternal(uri)

// Icons with colors:
new vscode.ThemeIcon('icon-name', new vscode.ThemeColor('charts.blue'))

// Git URI for read-only view:
vscode.Uri.parse(`git:${path}?${encoded}`)

// Diff view:
vscode.commands.executeCommand('vscode.diff', leftUri, rightUri, title)
```

---

## What Krikor Cares About

1. **Stability**: Don't break existing features
2. **Performance**: Keep it fast (no git fetch)
3. **Clarity**: File names in white, paths in gray
4. **Accuracy**: Show exact commit counts (ahead/behind)
5. **Convenience**: Inline buttons for common actions
6. **Documentation**: Keep SPECIFICATION.md updated

---

## Known Quirks & Gotchas

1. **Separator was removed** - No line between commits and status items (visual separation via icons)

2. **Push button logic** - Shows when:
   - Branch has upstream + unpushed commits, OR
   - Branch has no upstream + has commits vs origin/master

3. **PR status colors**:
   - Green = up to date
   - Blue = ahead
   - Yellow = behind
   - Orange = diverged

4. **File click behavior varies**:
   - Category files → open current version
   - Commit files → open current version
   - Commit files (history icon) → open diff view
   - Local Master files → open at that ref (read-only)
   - Remote Master files → open on GitHub

5. **No build step** - Just copy files to ~/.vscode/extensions/

6. **Single workspace** - Only monitors first workspace folder

---

## Emergency Rollback

If something breaks:

```bash
# 1. Revert to last working commit
cd ~/vscode-extensions/branch-files
git log --oneline
git checkout <last-working-commit>

# 2. Redeploy
rm -rf ~/.vscode/extensions/branch-files && \
cp -r ~/vscode-extensions/branch-files ~/.vscode/extensions/

# 3. Reload VSCode
```

---

## Contact Info & Context

**User**: Krikor Ailanjian
**Primary Repo**: `~/src/payments_systems_testing` (PST)
**Company**: AppFolio
**Team**: Payments Infrastructure
**Use Case**: Managing git branches with multiple commits, creating PRs, viewing diffs

**Preferences**:
- Likes detailed specifications
- Prefers inline buttons over context menus
- Values performance (no waiting)
- Appreciates color-coded UI
- Wants accurate information (exact counts, not estimates)

---

## Next Steps (Suggestions)

If you're asked to enhance the extension, consider:

1. **Add search/filter** - Filter files by name in categories
2. **Stash support** - View and apply stashes
3. **Conflict detection** - Highlight files with merge conflicts
4. **Branch comparison** - Compare any two branches (not just vs master)
5. **Configurable base branch** - Let user choose base branch
6. **Multi-repo support** - Handle multiple workspace folders

See "Future Enhancement Ideas" in SPECIFICATION.md for more.

---

## Quick Start Checklist

When you first start working:

- [ ] Read SPECIFICATION.md (at least skim it)
- [ ] Read this document completely
- [ ] Look at extension.js structure
- [ ] Check package.json commands
- [ ] Test extension in PST repo
- [ ] Make a small test change (e.g., change icon color)
- [ ] Deploy and verify it works
- [ ] Understand the dev workflow

---

## Philosophy

This extension follows these principles:

1. **Simplicity** - Single file, no dependencies, no build
2. **Performance** - Parallel commands, no fetch, targeted watching
3. **Clarity** - Color-coded, clear labels, informative tooltips
4. **Convenience** - Inline actions for common tasks
5. **Accuracy** - Exact counts, proper git semantics
6. **Documentation** - Comprehensive specs, testing checklist

Keep these in mind when making changes.

---

## Final Notes

- The extension is **stable and working well**
- All features are **documented in SPECIFICATION.md**
- The codebase is **clean and maintainable**
- Git history is **now tracked**
- You have **everything you need** to continue

Good luck! The extension is in great shape for you to build on. 🚀

---

**Last Updated**: 2026-02-04
**Last Commit**: feat: Initial commit of Branch Files VSCode extension (v0.0.13)
**Git Tag**: v0.0.13
