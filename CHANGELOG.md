# Changelog

All notable changes to the Branch Files extension will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.0.13] - 2026-02-04

### Added
- Enhanced PR status messages: "local is ahead X commits", "local is behind X commits", "local has diverged X commits"
- Orange icon color for diverged branch state
- More accurate ahead/behind calculation using single git command

### Changed
- PR status now uses `git rev-list --left-right --count` for efficiency
- Only shows status message when commits differ (X > 0)

## [0.0.12] - 2026-02-04

### Added
- Colored icons for all item types (blue commits, purple All Changes, green Staged, etc.)
- Text-based PR status instead of emoji circles

### Removed
- Separator line between commits and status items

### Changed
- PR status shows "up to date" (green) or "local branch is behind X commits" (yellow)

## [0.0.11] - 2026-02-04

### Added
- Copy SHA button (inline) for all commits
- Right-click context menu "Copy SHA" for commits
- Confirmation message when SHA is copied

## [0.0.10] - 2026-02-04

### Fixed
- Unpushed commits detection now works for branches without upstream
- Push command automatically sets upstream for new branches (`-u origin <branch>`)

## [0.0.9] - 2026-02-04

### Added
- Inline action buttons for Local Master (Copy SHA)
- Inline action buttons for Remote Master (Copy SHA, Open on GitHub, Pull & Rebase)
- Push Changes button for PR item (appears when unpushed commits exist)

## [0.0.8] - 2026-02-04

### Added
- Local Master and Remote Master are now expandable
- Shows all changed files at local HEAD and remote HEAD revisions
- Click files under Local Master to view at that revision (read-only)
- Click files under Remote Master to open on GitHub

## [0.0.7] - 2026-02-04

### Added
- History icon on commit files now opens proper diff view
- Shows green (+) additions and red (-) deletions
- Uses VSCode's built-in diff viewer (side-by-side or inline)

### Changed
- File at commit now opens diff between parent and commit (was: just file at commit)

## [0.0.6] - 2026-02-04

### Fixed
- Files now open in read-only view using proper git URIs
- Better integration with VSCode's git extension

## [0.0.5] - 2026-02-04

### Added
- Major performance improvements
- All git commands now run in parallel using Promise.all()
- Debounced refresh (500ms) to reduce unnecessary updates

### Changed
- Removed slow `git fetch` operation on load
- File watcher now only watches git files instead of all files
- Extension loads 3-5x faster

## [0.0.4] - 2026-02-04

### Added
- Git status section at bottom with separator
- Local Master item showing local origin/HEAD SHA with copy command
- Remote Master item showing remote SHA and sync status with pull/rebase button
- PR item showing PR status, opens in browser, or creates new PR

## [0.0.3] - 2026-02-04

### Added
- Rich commit tooltips with full commit message and clickable GitHub links
- GitHub links in commit tooltips (opens in browser)

### Changed
- Improved file display: filename in white, directory path in gray
- Better visual separation of filename and path

## [0.0.2] - 2026-02-04

### Added
- Nested view structure with categories (All Changes, Staged, Unstaged)
- Individual commits showing files grouped under them
- "Open File at Commit" action with history icon
- Different icons for different item types

### Changed
- Files now nested under their respective categories and commits
- Commits are expandable to show files

## [0.0.1] - 2026-02-04

### Added
- Initial release
- Shows files changed on branch vs master/main
- Simple flat list of all changed files
- Click to open files
- Auto-detects master or main as base branch
- Manual refresh button

---

## Legend

- **Added**: New features
- **Changed**: Changes in existing functionality
- **Deprecated**: Soon-to-be removed features
- **Removed**: Removed features
- **Fixed**: Bug fixes
- **Security**: Vulnerability fixes
