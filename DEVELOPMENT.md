# Development Guide - Branch Files Extension

**For AI Assistants**: This guide helps you pick up development and make changes safely.

## Quick Start

### Current Setup
- **Extension Location**: `~/vscode-extensions/branch-files/` (source)
- **Installed Location**: `~/.vscode/extensions/branch-files/` (active in VSCode)
- **Main File**: `extension.js` (no build step required)
- **No Dependencies**: Pure VSCode API + Node.js built-ins

### Making Changes

1. **Edit files** in `~/vscode-extensions/branch-files/`
2. **Deploy changes**:
   ```bash
   rm -rf ~/.vscode/extensions/branch-files && \
   cp -r ~/vscode-extensions/branch-files ~/.vscode/extensions/
   ```
3. **Reload VSCode**: `Cmd+Shift+P` → "Reload Window"
4. **Test** in the Branch Changes view (Source Control sidebar)

### Testing Your Changes

```bash
# Navigate to a git repository (e.g., PST)
cd ~/src/payments_systems_testing

# Open VSCode
code .

# View the extension
# 1. Click Source Control icon in sidebar
# 2. Look for "Branch Changes" section
# 3. Test the feature you changed
```

---

## Project Structure

```
branch-files/
├── extension.js           # Main extension code (ALL logic here)
├── package.json          # Extension manifest & commands
├── README.md            # User-facing documentation
├── SPECIFICATION.md     # Complete feature specs (READ THIS FIRST!)
├── DEVELOPMENT.md       # This file
├── .gitignore          # Git ignore rules
└── .vscodeignore       # Extension packaging ignore rules
```

### Key Files

#### `extension.js`
- **Single file** containing all extension logic
- No build process, no bundling
- Structure:
  - `BranchFilesProvider` class - Main tree data provider
  - Item classes: `CategoryItem`, `CommitItem`, `FileItem`, etc.
  - `activate()` function - Registers commands and providers
  - Helper functions

#### `package.json`
- Extension metadata
- Command definitions
- Menu contributions (inline buttons, context menus)
- Activation events

#### `SPECIFICATION.md`
- **MUST READ** before making changes
- Complete documentation of all features
- Behavior specifications
- Testing checklist

---

## Development Workflow

### Before Making Changes

1. **Read SPECIFICATION.md** to understand current behavior
2. **Identify what to change** in `extension.js`
3. **Update package.json** if adding/removing commands
4. **Plan your testing** approach

### Making Changes

```bash
# 1. Edit the files
vim ~/vscode-extensions/branch-files/extension.js

# 2. Deploy to VSCode
rm -rf ~/.vscode/extensions/branch-files && \
cp -r ~/vscode-extensions/branch-files ~/.vscode/extensions/

# 3. Reload VSCode (in VSCode)
# Cmd+Shift+P → "Reload Window"

# 4. Test in a git repo
cd ~/src/payments_systems_testing
```

### After Making Changes

1. **Test thoroughly** (see Testing Checklist below)
2. **Update SPECIFICATION.md** if behavior changed
3. **Update README.md** if user-facing changes
4. **Bump version** in `package.json`
5. **Update version history** in SPECIFICATION.md
6. **Commit changes** with descriptive message

---

## Common Tasks

### Adding a New Command

1. **Define command in `package.json`**:
   ```json
   {
     "command": "branchFiles.myNewCommand",
     "title": "My New Command",
     "icon": "$(icon-name)"
   }
   ```

2. **Register command in `extension.js`**:
   ```javascript
   context.subscriptions.push(
     vscode.commands.registerCommand('branchFiles.myNewCommand', async (item) => {
       // Your logic here
     })
   );
   ```

3. **Add to menu (optional)** in `package.json`:
   ```json
   {
     "command": "branchFiles.myNewCommand",
     "when": "view == branchFiles && viewItem == myItemType",
     "group": "inline"
   }
   ```

### Adding a New Tree Item Type

1. **Create class in `extension.js`**:
   ```javascript
   class MyNewItem extends vscode.TreeItem {
     constructor(data) {
       super(label, collapsibleState);
       this.type = 'myNewType';
       this.contextValue = 'myNewType';
       this.iconPath = new vscode.ThemeIcon('icon-name', new vscode.ThemeColor('charts.blue'));
       // Add other properties
     }
   }
   ```

2. **Add to `getChildren()` logic** in `BranchFilesProvider`

3. **Update context menus** in `package.json` if needed

### Changing Icon Colors

Available theme colors:
- `charts.blue`
- `charts.green`
- `charts.orange`
- `charts.yellow`
- `charts.red`
- `charts.purple`
- `charts.gray`

Usage:
```javascript
this.iconPath = new vscode.ThemeIcon('icon-name', new vscode.ThemeColor('charts.blue'));
```

### Adding Inline Buttons

1. **Add command** (see above)
2. **Add to menu** in `package.json`:
   ```json
   {
     "command": "branchFiles.myCommand",
     "when": "view == branchFiles && viewItem == myItemType",
     "group": "inline"
   }
   ```

---

## Testing Checklist

### Quick Smoke Test
- [ ] Extension loads without errors
- [ ] View appears in Source Control sidebar
- [ ] Categories and commits are visible
- [ ] Can click and open files
- [ ] Inline buttons appear and work

### Full Test (from SPECIFICATION.md)
See the "Testing Checklist" section in SPECIFICATION.md for comprehensive tests.

### Test Repositories

**Primary Test Repo**: `~/src/payments_systems_testing`
- Has commits on branch
- Has remote tracking
- Good for testing all features

**Create Test Scenarios**:
```bash
# New branch with no upstream
cd ~/src/payments_systems_testing
git checkout -b test-feature
# Make commits
# Test: Push button should appear

# Branch with PR
# Create PR on GitHub
# Test: PR status should show

# Diverged branch
git push
# Make local commits
# Make commits on GitHub
# Test: Should show "diverged"
```

---

## Debugging

### View Extension Logs

1. Open DevTools: `Cmd+Shift+P` → "Developer: Toggle Developer Tools"
2. Check Console tab for errors
3. Look for extension activation messages

### Common Issues

**Extension not loading:**
- Check `package.json` syntax
- Verify extension.js has no syntax errors
- Check activation events

**Commands not appearing:**
- Verify `contextValue` matches menu `when` clause
- Check command is registered in `activate()`
- Reload VSCode

**Icons not showing:**
- Check icon name is valid (see VSCode icon list)
- Verify ThemeIcon syntax

**Git commands failing:**
- Test git command in terminal first
- Check cwd is set correctly
- Verify repository is valid

### Quick Debug Snippets

```javascript
// Add console.log for debugging
console.log('Branch Files: Debug message', data);

// Check if in git repo
console.log('Workspace root:', this.workspaceRoot);

// Log git command output
const { stdout } = await execPromise('git status', { cwd: this.workspaceRoot });
console.log('Git status:', stdout);
```

---

## Architecture Notes

### Why Single File?
- Simple deployment (no build step)
- Easy to understand and modify
- No dependencies to manage
- Fast reload during development

### Performance Optimizations

1. **Parallel git commands** in `getRootItems()`
   - Uses `Promise.all()` to run all queries at once
   - Much faster than sequential

2. **No git fetch**
   - Uses `git ls-remote` instead
   - Queries remote without downloading data

3. **Debounced refresh** (500ms)
   - Batches rapid file changes
   - Reduces unnecessary updates

4. **Targeted file watching**
   - Only watches `.git/{HEAD,refs/**,index}`
   - Ignores non-git file changes

### Key Design Decisions

1. **Tree Provider Pattern**
   - VSCode's native tree view API
   - Supports lazy loading (expandable items)
   - Handles refresh automatically

2. **Context Values**
   - Each item type has unique `contextValue`
   - Enables context-specific menus
   - Used for inline button visibility

3. **Git URI Scheme**
   - Uses VSCode's built-in `git:` scheme
   - Provides read-only views
   - Native git decorations

4. **Inline vs Context Menus**
   - Inline buttons: Primary actions (copy, push, etc.)
   - Context menus: Alternative/less common actions

---

## Git Commands Used

Reference of git commands the extension uses:

```bash
# Base branch detection
git symbolic-ref refs/remotes/origin/HEAD
git rev-parse --verify origin/main

# File lists
git diff --name-only origin/{base}...HEAD        # All changes
git diff --cached --name-only                     # Staged
git diff --name-only                              # Unstaged

# Commits
git log origin/{base}..HEAD --format="%H|%s|%ar|%b%x1e"

# Commit files
git show --name-only --format="" {hash}

# File content at ref
git show {hash}:"{path}"

# SHAs
git rev-parse origin/{base}                       # Local master
git ls-remote origin {base}                       # Remote master
git rev-parse HEAD                                # Current HEAD

# Ahead/behind
git rev-list --left-right --count {sha1}...{sha2}

# Upstream detection
git rev-parse --abbrev-ref {branch}@{upstream}

# GitHub URL
git config --get remote.origin.url
```

---

## VSCode API Reference

### Common APIs Used

```javascript
// Tree view
vscode.window.registerTreeDataProvider(viewId, provider)
vscode.TreeItem
vscode.TreeItemCollapsibleState

// Commands
vscode.commands.registerCommand(id, callback)
vscode.commands.executeCommand(id, ...args)

// Clipboard
vscode.env.clipboard.writeText(text)

// Browser
vscode.env.openExternal(vscode.Uri.parse(url))

// Files
vscode.workspace.openTextDocument(uri)
vscode.window.showTextDocument(doc, options)

// Icons
vscode.ThemeIcon(id, color)
vscode.ThemeColor(id)

// Messages
vscode.window.showInformationMessage(msg)
vscode.window.showErrorMessage(msg)

// File watching
vscode.workspace.createFileSystemWatcher(pattern)
```

### Git URI Format

```javascript
// Read-only view at specific ref
const uri = vscode.Uri.parse(`git:${path}?${encodeURIComponent(JSON.stringify({
  path: absolutePath,
  ref: commitHash
}))}`);
```

### Diff View

```javascript
// Side-by-side diff
await vscode.commands.executeCommand('vscode.diff',
  leftUri,
  rightUri,
  'Title',
  options
);
```

---

## Conventions & Standards

### Code Style
- Use `async/await` for asynchronous operations
- Use `try/catch` for error handling
- Use template literals for strings
- Use arrow functions for callbacks
- Use `const` by default, `let` when needed

### Naming
- Classes: PascalCase (`CommitItem`)
- Functions: camelCase (`getCommits`)
- Commands: `branchFiles.camelCase`
- Context values: camelCase (`prExistsUnpushed`)

### Comments
- Explain "why" not "what"
- Document complex git operations
- Mark TODOs with `// TODO:`

### Git Commits
- Use conventional commit format:
  - `feat: Add new feature`
  - `fix: Fix bug description`
  - `docs: Update documentation`
  - `refactor: Refactor code`
  - `perf: Performance improvement`

---

## Deployment

### Local Installation (Current)
```bash
# Deploy to your VSCode
rm -rf ~/.vscode/extensions/branch-files && \
cp -r ~/vscode-extensions/branch-files ~/.vscode/extensions/
```

### Create Distributable Package (Future)
```bash
# Install vsce globally
npm install -g @vscode/vsce

# Package extension
cd ~/vscode-extensions/branch-files
vsce package

# Produces: branch-files-{version}.vsix
# Install with: code --install-extension branch-files-{version}.vsix
```

---

## Future Enhancement Ideas

See SPECIFICATION.md "Future Enhancement Ideas" section for detailed suggestions.

Quick ideas:
- Multi-workspace support
- Configurable base branch (not just master/main)
- File search/filter within view
- Stash viewing
- Conflict detection/highlighting
- Custom color schemes
- Saved branch comparisons

---

## Getting Help

### Resources
- [VSCode Extension API](https://code.visualstudio.com/api)
- [Tree View Guide](https://code.visualstudio.com/api/extension-guides/tree-view)
- [Git Documentation](https://git-scm.com/doc)
- [VSCode Icons](https://code.visualstudio.com/api/references/icons-in-labels)

### Understanding Current Code
1. Start with `SPECIFICATION.md` - understand what it does
2. Read `extension.js` top to bottom
3. Look at `package.json` for command/menu structure
4. Test in VSCode to see behavior

### Making Your First Change

Try this simple change to build confidence:

1. **Change commit icon color** from blue to green:
   ```javascript
   // In CommitItem constructor
   this.iconPath = new vscode.ThemeIcon('git-commit', new vscode.ThemeColor('charts.green'));
   ```

2. **Deploy and test**:
   ```bash
   rm -rf ~/.vscode/extensions/branch-files && \
   cp -r ~/vscode-extensions/branch-files ~/.vscode/extensions/
   ```

3. **Reload VSCode** and check commits are now green

4. **Revert** if you want:
   ```javascript
   this.iconPath = new vscode.ThemeIcon('git-commit', new vscode.ThemeColor('charts.blue'));
   ```

---

## Troubleshooting

### "Extension not found"
- Ensure extension is in `~/.vscode/extensions/branch-files/`
- Check `package.json` has correct `name` field
- Reload VSCode

### "Command not found"
- Verify command is registered in `activate()`
- Check command ID matches package.json
- Ensure context matches (if in menu)

### Git commands failing
```bash
# Test git command manually
cd ~/src/payments_systems_testing
git log origin/main..HEAD --format="%H|%s|%ar"

# If it works in terminal but not extension:
# - Check cwd is set: { cwd: this.workspaceRoot }
# - Check for special characters in output
# - Add error logging
```

### Performance issues
- Check if git fetch is running (should not be)
- Verify file watcher pattern is targeted
- Check for infinite refresh loops
- Add console.time/timeEnd around slow operations

---

## Version Management

### Bumping Version

1. Update `package.json`:
   ```json
   "version": "0.0.14"
   ```

2. Update `SPECIFICATION.md` version history:
   ```markdown
   - **0.0.14**: Description of changes
   ```

3. Update `README.md` release notes

4. Commit:
   ```bash
   git add .
   git commit -m "feat: Description of feature (v0.0.14)"
   git tag v0.0.14
   ```

### Semantic Versioning

- **Major** (1.0.0): Breaking changes
- **Minor** (0.1.0): New features (backward compatible)
- **Patch** (0.0.1): Bug fixes

---

## Quick Reference Commands

```bash
# Deploy changes
rm -rf ~/.vscode/extensions/branch-files && cp -r ~/vscode-extensions/branch-files ~/.vscode/extensions/

# Navigate to extension
cd ~/vscode-extensions/branch-files

# Edit main file
vim extension.js

# Test in PST repo
cd ~/src/payments_systems_testing && code .

# View git log for testing
cd ~/src/payments_systems_testing && git log --oneline

# Check extension installation
ls -la ~/.vscode/extensions/branch-files/

# See all commits
git log --oneline --decorate --all --graph
```

---

## Remember

1. **Read SPECIFICATION.md first** - Understand before changing
2. **Test thoroughly** - Use the testing checklist
3. **Update docs** - Keep SPECIFICATION.md in sync
4. **Deploy before testing** - Changes need to be in ~/.vscode/extensions/
5. **Reload VSCode** - Extension code doesn't hot-reload
6. **Commit often** - Small, focused commits are better

Good luck! 🚀
