const vscode = require('vscode');
const { exec } = require('child_process');
const path = require('path');
const util = require('util');

const execPromise = util.promisify(exec);

class BranchFilesProvider {
  constructor(workspaceRoot) {
    this.workspaceRoot = workspaceRoot;
    this._onDidChangeTreeData = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChangeTreeData.event;
    this.baseBranch = null;
  }

  refresh() {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element) {
    return element;
  }

  async getChildren(element) {
    if (!this.workspaceRoot) {
      vscode.window.showInformationMessage('No workspace folder open');
      return Promise.resolve([]);
    }

    try {
      // Get base branch if we haven't yet
      if (!this.baseBranch) {
        this.baseBranch = await this.getBaseBranch();
      }

      if (!element) {
        // Root level - return categories and commits
        return await this.getRootItems();
      } else if (element.type === 'category') {
        // Category item - return files based on category type
        return await this.getCategoryFiles(element.categoryType);
      } else if (element.type === 'commit') {
        // Commit item - return files changed in that commit
        return await this.getCommitFiles(element.commitHash);
      } else if (element.type === 'localMaster') {
        // Local master - return all branch files at local HEAD
        return await this.getMasterFiles(element.sha, 'local');
      } else if (element.type === 'remoteMaster') {
        // Remote master - return all branch files at remote HEAD
        return await this.getMasterFiles(element.sha, 'remote');
      }

      return [];
    } catch (error) {
      vscode.window.showErrorMessage(`Error: ${error.message}`);
      return [];
    }
  }

  async getBaseBranch() {
    try {
      const { stdout: remoteBranch } = await execPromise(
        'git symbolic-ref refs/remotes/origin/HEAD',
        { cwd: this.workspaceRoot }
      );
      return remoteBranch.trim().replace('refs/remotes/origin/', '');
    } catch {
      // Try to detect if main exists
      try {
        await execPromise('git rev-parse --verify origin/main', { cwd: this.workspaceRoot });
        return 'main';
      } catch {
        return 'master';
      }
    }
  }

  async getRootItems() {
    const items = [];

    // Run all git commands in parallel for speed
    const [
      allFiles,
      stagedFiles,
      unstagedFiles,
      commits,
      localMasterSha,
      remoteMasterInfo,
      prInfo,
      githubUrl,
      hasUnpushedCommits
    ] = await Promise.all([
      this.getAllBranchFiles(),
      this.getStagedFiles(),
      this.getUnstagedFiles(),
      this.getCommits(),
      this.getLocalMasterSha(),
      this.getRemoteMasterInfo(),
      this.getPRInfo(),
      this.getGitHubUrl(),
      this.hasUnpushedCommits()
    ]);

    // All Changes category
    items.push(new CategoryItem('All Changes', 'all', allFiles.length));

    // Staged Changes category
    if (stagedFiles.length > 0) {
      items.push(new CategoryItem('Staged Changes', 'staged', stagedFiles.length));
    }

    // Unstaged Changes category
    if (unstagedFiles.length > 0) {
      items.push(new CategoryItem('Unstaged Changes', 'unstaged', unstagedFiles.length));
    }

    // Individual commits
    items.push(...commits);

    // Git status items
    items.push(new LocalMasterItem(localMasterSha));
    items.push(new RemoteMasterItem(remoteMasterInfo, githubUrl));
    items.push(new PRItem(prInfo, hasUnpushedCommits));

    return items;
  }

  async getLocalMasterSha() {
    try {
      const { stdout } = await execPromise(
        `git rev-parse origin/${this.baseBranch}`,
        { cwd: this.workspaceRoot }
      );
      return stdout.trim();
    } catch {
      return 'unknown';
    }
  }

  async getRemoteMasterInfo() {
    try {
      // Use git ls-remote to query remote without fetching (much faster)
      const { stdout: remoteSha } = await execPromise(
        `git ls-remote origin ${this.baseBranch}`,
        { cwd: this.workspaceRoot }
      );

      const sha = remoteSha.split('\t')[0];

      // Get local SHA (this will be passed in, but we need it here)
      const { stdout: localShaOutput } = await execPromise(
        `git rev-parse origin/${this.baseBranch}`,
        { cwd: this.workspaceRoot }
      );
      const localSha = localShaOutput.trim();

      // Get ahead/behind count comparing local vs remote
      const { stdout: behindAhead } = await execPromise(
        `git rev-list --left-right --count ${localSha}...${sha}`,
        { cwd: this.workspaceRoot }
      );

      const [behind, ahead] = behindAhead.trim().split('\t').map(Number);

      return { sha, behind, ahead };
    } catch (error) {
      return { sha: 'unknown', behind: 0, ahead: 0 };
    }
  }

  async getPRInfo() {
    try {
      // Get current branch name
      const { stdout: branchName } = await execPromise(
        'git branch --show-current',
        { cwd: this.workspaceRoot }
      );

      const branch = branchName.trim();

      // Check if PR exists using gh CLI
      const { stdout: prData } = await execPromise(
        `gh pr list --head ${branch} --json number,url,headRefOid --limit 1`,
        { cwd: this.workspaceRoot }
      );

      const prs = JSON.parse(prData);

      if (prs.length === 0) {
        return { exists: false, branch };
      }

      const pr = prs[0];

      // Get local HEAD sha
      const { stdout: localSha } = await execPromise(
        'git rev-parse HEAD',
        { cwd: this.workspaceRoot }
      );

      const localShaValue = localSha.trim();
      const inSync = pr.headRefOid === localShaValue;

      // Calculate ahead/behind counts
      let commitsAhead = 0;
      let commitsBehind = 0;

      if (!inSync) {
        try {
          // Get both ahead and behind in one command
          const { stdout: aheadBehind } = await execPromise(
            `git rev-list --left-right --count ${localShaValue}...${pr.headRefOid}`,
            { cwd: this.workspaceRoot }
          );
          const [ahead, behind] = aheadBehind.trim().split('\t').map(n => parseInt(n, 10));
          commitsAhead = ahead || 0;
          commitsBehind = behind || 0;
        } catch {
          commitsAhead = 0;
          commitsBehind = 0;
        }
      }

      return {
        exists: true,
        number: pr.number,
        url: pr.url,
        inSync,
        commitsAhead,
        commitsBehind,
        branch
      };
    } catch {
      // gh CLI might not be installed or not authenticated
      return { exists: false, error: true };
    }
  }

  async getAllBranchFiles() {
    const { stdout } = await execPromise(
      `git diff --name-only origin/${this.baseBranch}...HEAD`,
      { cwd: this.workspaceRoot }
    );
    return stdout.trim().split('\n').filter(f => f.length > 0);
  }

  async getStagedFiles() {
    try {
      const { stdout } = await execPromise(
        'git diff --cached --name-only',
        { cwd: this.workspaceRoot }
      );
      return stdout.trim().split('\n').filter(f => f.length > 0);
    } catch {
      return [];
    }
  }

  async getUnstagedFiles() {
    try {
      const { stdout } = await execPromise(
        'git diff --name-only',
        { cwd: this.workspaceRoot }
      );
      return stdout.trim().split('\n').filter(f => f.length > 0);
    } catch {
      return [];
    }
  }

  async getCommits() {
    try {
      // Get GitHub URL once
      const githubUrl = await this.getGitHubUrl();

      // Use %x1e (record separator) to delimit commits, since body can contain newlines
      const { stdout } = await execPromise(
        `git log origin/${this.baseBranch}..HEAD --format="%H|%s|%ar|%b%x1e"`,
        { cwd: this.workspaceRoot }
      );

      const commits = stdout
        .trim()
        .split('\x1e') // Split by record separator
        .filter(entry => entry.trim().length > 0)
        .map(entry => {
          const lines = entry.trim().split('\n');
          const firstLine = lines[0];
          const parts = firstLine.split('|');

          const hash = parts[0];
          const subject = parts[1];
          const time = parts[2];

          // Body is everything after the first line (after the first | delimited section)
          // Join remaining parts and lines
          const bodyFirstLine = parts.slice(3).join('|');
          const bodyRest = lines.slice(1).join('\n');
          const body = (bodyFirstLine + '\n' + bodyRest).trim();

          return new CommitItem(hash, subject, time, body, githubUrl);
        });

      return commits;
    } catch {
      return [];
    }
  }

  async getGitHubUrl() {
    try {
      const { stdout } = await execPromise(
        'git config --get remote.origin.url',
        { cwd: this.workspaceRoot }
      );

      const url = stdout.trim();

      // Convert SSH or HTTPS URL to GitHub web URL
      // SSH: git@github.com:user/repo.git
      // HTTPS: https://github.com/user/repo.git
      let match = url.match(/github\.com[:/](.+?)(?:\.git)?$/);

      if (match) {
        return `https://github.com/${match[1]}`;
      }

      return null;
    } catch {
      return null;
    }
  }

  async hasUnpushedCommits() {
    try {
      // Get current branch
      const { stdout: branchName } = await execPromise(
        'git branch --show-current',
        { cwd: this.workspaceRoot }
      );

      const branch = branchName.trim();

      // Check if branch has upstream
      let hasUpstream = false;
      try {
        await execPromise(
          `git rev-parse --abbrev-ref ${branch}@{upstream}`,
          { cwd: this.workspaceRoot }
        );
        hasUpstream = true;
      } catch {
        hasUpstream = false;
      }

      if (hasUpstream) {
        // Check for unpushed commits vs upstream
        const { stdout } = await execPromise(
          `git log @{u}..HEAD --oneline`,
          { cwd: this.workspaceRoot }
        );
        return stdout.trim().length > 0;
      } else {
        // No upstream - check if this branch has commits not on origin/master
        // This means it's a new branch that needs to be pushed
        try {
          const { stdout } = await execPromise(
            `git log origin/${this.baseBranch}..HEAD --oneline`,
            { cwd: this.workspaceRoot }
          );
          return stdout.trim().length > 0;
        } catch {
          return false;
        }
      }
    } catch {
      return false;
    }
  }

  async getCategoryFiles(categoryType) {
    let files = [];

    if (categoryType === 'all') {
      files = await this.getAllBranchFiles();
    } else if (categoryType === 'staged') {
      files = await this.getStagedFiles();
    } else if (categoryType === 'unstaged') {
      files = await this.getUnstagedFiles();
    }

    return files.map(file => {
      const filePath = path.join(this.workspaceRoot, file);
      return new FileItem(file, filePath, null, categoryType);
    });
  }

  async getCommitFiles(commitHash) {
    try {
      const { stdout } = await execPromise(
        `git show --name-only --format="" ${commitHash}`,
        { cwd: this.workspaceRoot }
      );

      const files = stdout
        .trim()
        .split('\n')
        .filter(f => f.length > 0);

      return files.map(file => {
        const filePath = path.join(this.workspaceRoot, file);
        return new FileItem(file, filePath, commitHash, 'commit');
      });
    } catch {
      return [];
    }
  }

  async getMasterFiles(sha, type) {
    try {
      // Get all files changed on branch vs master
      const allFiles = await this.getAllBranchFiles();

      // Get GitHub URL for remote linking
      const githubUrl = type === 'remote' ? await this.getGitHubUrl() : null;

      return allFiles.map(file => {
        const filePath = path.join(this.workspaceRoot, file);
        return new MasterFileItem(file, filePath, sha, type, githubUrl);
      });
    } catch {
      return [];
    }
  }
}

class CategoryItem extends vscode.TreeItem {
  constructor(label, categoryType, fileCount) {
    super(label, vscode.TreeItemCollapsibleState.Collapsed);
    this.type = 'category';
    this.categoryType = categoryType;
    this.description = `${fileCount} file${fileCount !== 1 ? 's' : ''}`;
    this.contextValue = 'category';

    // Icons for categories
    if (categoryType === 'all') {
      this.iconPath = new vscode.ThemeIcon('git-branch', new vscode.ThemeColor('charts.purple'));
    } else if (categoryType === 'staged') {
      this.iconPath = new vscode.ThemeIcon('git-commit', new vscode.ThemeColor('charts.green'));
    } else if (categoryType === 'unstaged') {
      this.iconPath = new vscode.ThemeIcon('edit', new vscode.ThemeColor('charts.orange'));
    }
  }
}

class CommitItem extends vscode.TreeItem {
  constructor(commitHash, message, time, body, githubUrl) {
    super(message, vscode.TreeItemCollapsibleState.Collapsed);
    this.type = 'commit';
    this.commitHash = commitHash;
    this.description = time;
    this.contextValue = 'commit';
    this.iconPath = new vscode.ThemeIcon('git-commit', new vscode.ThemeColor('charts.blue'));

    // Create rich tooltip with markdown support
    const shortHash = commitHash.substring(0, 8);
    const tooltipParts = [
      `**${shortHash}** - ${message}`,
      ''
    ];

    if (body) {
      tooltipParts.push(body);
      tooltipParts.push('');
    }

    if (githubUrl) {
      const commitUrl = `${githubUrl}/commit/${commitHash}`;
      tooltipParts.push(`[View on GitHub](${commitUrl})`);
    }

    // Use MarkdownString for rich tooltip
    this.tooltip = new vscode.MarkdownString(tooltipParts.join('\n'));
    this.tooltip.isTrusted = true; // Allow command links
  }
}

class FileItem extends vscode.TreeItem {
  constructor(label, filePath, commitHash, sourceType) {
    // Extract filename and directory
    const fileName = path.basename(label);
    const dirPath = path.dirname(label);

    // Use filename as label (white text)
    super(fileName, vscode.TreeItemCollapsibleState.None);

    this.type = 'file';
    this.filePath = filePath;
    this.commitHash = commitHash;
    this.sourceType = sourceType;
    this.tooltip = label; // Full relative path in tooltip
    this.contextValue = commitHash ? 'fileWithCommit' : 'file';

    // Show directory path in gray to the right (only if not in root)
    if (dirPath && dirPath !== '.') {
      this.description = dirPath;
    }

    // Default command opens current version
    this.command = {
      command: 'branchFiles.openFile',
      title: 'Open File',
      arguments: [this.filePath]
    };

    // Set icon based on file type
    this.resourceUri = vscode.Uri.file(filePath);
    this.iconPath = vscode.ThemeIcon.File;
  }
}

class MasterFileItem extends vscode.TreeItem {
  constructor(label, filePath, sha, type, githubUrl) {
    // Extract filename and directory
    const fileName = path.basename(label);
    const dirPath = path.dirname(label);

    // Use filename as label (white text)
    super(fileName, vscode.TreeItemCollapsibleState.None);

    this.type = 'masterFile';
    this.filePath = filePath;
    this.sha = sha;
    this.masterType = type; // 'local' or 'remote'
    this.githubUrl = githubUrl;
    this.relativePath = label;
    this.tooltip = label; // Full relative path in tooltip
    this.contextValue = 'masterFile';

    // Show directory path in gray to the right (only if not in root)
    if (dirPath && dirPath !== '.') {
      this.description = dirPath;
    }

    // Default command - for local, open at ref; for remote, link to GitHub
    if (type === 'local') {
      this.command = {
        command: 'branchFiles.openFileAtRef',
        title: 'Open File at Ref',
        arguments: [this.filePath, this.sha]
      };
    } else if (type === 'remote' && githubUrl) {
      this.command = {
        command: 'branchFiles.openFileOnGitHub',
        title: 'Open File on GitHub',
        arguments: [githubUrl, this.sha, this.relativePath]
      };
    }

    // Set icon based on file type
    this.resourceUri = vscode.Uri.file(filePath);
    this.iconPath = vscode.ThemeIcon.File;
  }
}

class LocalMasterItem extends vscode.TreeItem {
  constructor(sha) {
    const shortSha = sha.substring(0, 8);
    super('Local Master', vscode.TreeItemCollapsibleState.Collapsed);
    this.type = 'localMaster';
    this.sha = sha;
    this.description = shortSha;
    this.tooltip = `Local origin/HEAD: ${sha}`;
    this.contextValue = 'localMaster';
    this.iconPath = new vscode.ThemeIcon('database', new vscode.ThemeColor('charts.yellow'));
  }
}

class RemoteMasterItem extends vscode.TreeItem {
  constructor(info, githubUrl) {
    const shortSha = info.sha.substring(0, 8);
    super('Remote Master', vscode.TreeItemCollapsibleState.Collapsed);
    this.type = 'remoteMaster';
    this.sha = info.sha;
    this.behind = info.behind;
    this.ahead = info.ahead;
    this.githubUrl = githubUrl;

    // Build description showing sync status
    let statusParts = [shortSha];
    if (info.behind > 0 || info.ahead > 0) {
      const parts = [];
      if (info.behind > 0) parts.push(`↓${info.behind}`);
      if (info.ahead > 0) parts.push(`↑${info.ahead}`);
      statusParts.push(parts.join(' '));
    }

    this.description = statusParts.join(' - ');
    this.tooltip = `Remote origin/HEAD: ${info.sha}\n${info.behind} behind, ${info.ahead} ahead`;
    this.contextValue = 'remoteMaster';
    this.iconPath = new vscode.ThemeIcon('cloud', new vscode.ThemeColor('charts.blue'));
  }
}

class PRItem extends vscode.TreeItem {
  constructor(info, hasUnpushedCommits) {
    if (info.error) {
      super('PR (gh CLI unavailable)', vscode.TreeItemCollapsibleState.None);
      this.type = 'pr';
      this.contextValue = 'prError';
      this.iconPath = new vscode.ThemeIcon('error', new vscode.ThemeColor('charts.red'));
      return;
    }

    if (!info.exists) {
      super('PR', vscode.TreeItemCollapsibleState.None);
      this.type = 'pr';
      this.prExists = false;
      this.branch = info.branch;
      this.description = 'No PR';
      this.contextValue = 'prNone';
      this.iconPath = new vscode.ThemeIcon('git-pull-request', new vscode.ThemeColor('charts.gray'));
      return;
    }

    super('PR', vscode.TreeItemCollapsibleState.None);
    this.type = 'pr';
    this.prExists = true;
    this.number = info.number;
    this.url = info.url;
    this.inSync = info.inSync;
    this.hasUnpushedCommits = hasUnpushedCommits;

    // Build description with text status
    let statusText = '';
    let iconColor;
    let tooltipDetail = '';

    if (info.inSync) {
      statusText = 'up to date';
      iconColor = new vscode.ThemeColor('charts.green');
      tooltipDetail = 'In sync with remote';
    } else {
      const ahead = info.commitsAhead || 0;
      const behind = info.commitsBehind || 0;

      if (ahead > 0 && behind > 0) {
        // Diverged - both have different commits
        const total = ahead + behind;
        const commitWord = total === 1 ? 'commit' : 'commits';
        statusText = `local has diverged ${total} ${commitWord}`;
        iconColor = new vscode.ThemeColor('charts.orange');
        tooltipDetail = `${ahead} ahead, ${behind} behind`;
      } else if (ahead > 0) {
        // Only ahead
        const commitWord = ahead === 1 ? 'commit' : 'commits';
        statusText = `local is ahead ${ahead} ${commitWord}`;
        iconColor = new vscode.ThemeColor('charts.blue');
        tooltipDetail = `${ahead} commit(s) ahead of remote`;
      } else if (behind > 0) {
        // Only behind
        const commitWord = behind === 1 ? 'commit' : 'commits';
        statusText = `local is behind ${behind} ${commitWord}`;
        iconColor = new vscode.ThemeColor('charts.yellow');
        tooltipDetail = `${behind} commit(s) behind remote`;
      } else {
        // Both are 0 but not in sync (shouldn't happen, but handle it)
        statusText = 'up to date';
        iconColor = new vscode.ThemeColor('charts.green');
        tooltipDetail = 'In sync with remote';
      }
    }

    this.description = `#${info.number}${statusText ? ' - ' + statusText : ''}`;
    this.tooltip = `PR #${info.number} - ${tooltipDetail}`;

    // Set contextValue based on whether there are unpushed commits
    this.contextValue = hasUnpushedCommits ? 'prExistsUnpushed' : 'prExists';
    this.iconPath = new vscode.ThemeIcon('git-pull-request', iconColor);

    // Command to open PR in browser
    this.command = {
      command: 'branchFiles.openPR',
      title: 'Open PR',
      arguments: [this.url]
    };
  }
}

// Helper function to create Git URI for a specific ref
// Format matches what VSCode's Git extension expects
function toGitUri(uri, ref) {
  // Encode the ref and path for the git scheme
  return vscode.Uri.parse(`git:${uri.path}?${encodeURIComponent(JSON.stringify({
    path: uri.fsPath,
    ref: ref
  }))}`);
}

function activate(context) {
  const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  const branchFilesProvider = new BranchFilesProvider(workspaceRoot);

  vscode.window.registerTreeDataProvider('branchFiles', branchFilesProvider);

  // Refresh command
  context.subscriptions.push(
    vscode.commands.registerCommand('branchFiles.refresh', () => {
      branchFilesProvider.refresh();
    })
  );

  // Open file (current version)
  context.subscriptions.push(
    vscode.commands.registerCommand('branchFiles.openFile', (filePath) => {
      vscode.workspace.openTextDocument(filePath).then(doc => {
        vscode.window.showTextDocument(doc);
      });
    })
  );

  // Open file at specific commit (shows diff view)
  context.subscriptions.push(
    vscode.commands.registerCommand('branchFiles.openFileAtCommit', async (fileItem) => {
      if (!fileItem.commitHash) {
        vscode.window.showErrorMessage('No commit hash available');
        return;
      }

      try {
        // Get the Git extension API
        const gitExtension = vscode.extensions.getExtension('vscode.git');
        if (!gitExtension) {
          vscode.window.showErrorMessage('Git extension not found');
          return;
        }

        const git = gitExtension.isActive ? gitExtension.exports : await gitExtension.activate();
        const gitApi = git.getAPI(1);

        const repository = gitApi.repositories.find(repo =>
          repo.rootUri.fsPath === workspaceRoot
        );

        if (!repository) {
          vscode.window.showErrorMessage('Git repository not found');
          return;
        }

        // Get the file URI
        const fileUri = vscode.Uri.file(fileItem.filePath);
        const fileName = path.basename(fileItem.filePath);
        const shortHash = fileItem.commitHash.substring(0, 8);

        // Create URIs for the file at parent commit and current commit
        const parentCommit = `${fileItem.commitHash}^`;
        const leftUri = toGitUri(fileUri, parentCommit);   // Before (parent)
        const rightUri = toGitUri(fileUri, fileItem.commitHash);  // After (this commit)

        // Open diff view showing changes made in this commit
        await vscode.commands.executeCommand('vscode.diff',
          leftUri,
          rightUri,
          `${fileName} (${shortHash}^ ↔ ${shortHash})`,
          {
            preview: false,
            preserveFocus: false
          }
        );
      } catch (error) {
        vscode.window.showErrorMessage(`Error opening diff: ${error.message}`);
      }
    })
  );

  // Copy SHA command (for local master)
  context.subscriptions.push(
    vscode.commands.registerCommand('branchFiles.copySha', async (item) => {
      await vscode.env.clipboard.writeText(item.sha);
      vscode.window.showInformationMessage(`Copied SHA: ${item.sha.substring(0, 8)}`);
    })
  );

  // Copy commit SHA command
  context.subscriptions.push(
    vscode.commands.registerCommand('branchFiles.copyCommitSha', async (item) => {
      await vscode.env.clipboard.writeText(item.commitHash);
      vscode.window.showInformationMessage(`Copied SHA: ${item.commitHash.substring(0, 8)}`);
    })
  );

  // Pull and rebase command
  context.subscriptions.push(
    vscode.commands.registerCommand('branchFiles.pullRebase', async () => {
      try {
        vscode.window.showInformationMessage('Pulling and rebasing...');
        const { stdout, stderr } = await execPromise(
          'git pull --rebase origin',
          { cwd: workspaceRoot }
        );
        vscode.window.showInformationMessage('Successfully pulled and rebased');
        branchFilesProvider.refresh();
      } catch (error) {
        vscode.window.showErrorMessage(`Pull and rebase failed: ${error.message}`);
      }
    })
  );

  // Create PR command
  context.subscriptions.push(
    vscode.commands.registerCommand('branchFiles.createPR', async () => {
      try {
        vscode.window.showInformationMessage('Creating PR...');
        const { stdout } = await execPromise(
          'gh pr create --web',
          { cwd: workspaceRoot }
        );
        // gh pr create --web opens the browser, so just refresh
        setTimeout(() => branchFilesProvider.refresh(), 2000);
      } catch (error) {
        vscode.window.showErrorMessage(`Failed to create PR: ${error.message}`);
      }
    })
  );

  // Open PR command
  context.subscriptions.push(
    vscode.commands.registerCommand('branchFiles.openPR', async (url) => {
      vscode.env.openExternal(vscode.Uri.parse(url));
    })
  );

  // Open file at specific ref (for local master)
  context.subscriptions.push(
    vscode.commands.registerCommand('branchFiles.openFileAtRef', async (filePath, ref) => {
      try {
        const fileUri = vscode.Uri.file(filePath);
        const gitUri = toGitUri(fileUri, ref);

        // Open the document - this will be read-only with git decorations
        await vscode.commands.executeCommand('vscode.open', gitUri, {
          preview: false,
          preserveFocus: false
        });
      } catch (error) {
        vscode.window.showErrorMessage(`Error opening file: ${error.message}`);
      }
    })
  );

  // Open file on GitHub (for remote master)
  context.subscriptions.push(
    vscode.commands.registerCommand('branchFiles.openFileOnGitHub', async (githubUrl, sha, relativePath) => {
      try {
        // Build GitHub URL: https://github.com/user/repo/blob/SHA/path/to/file
        const fileUrl = `${githubUrl}/blob/${sha}/${relativePath}`;
        await vscode.env.openExternal(vscode.Uri.parse(fileUrl));
      } catch (error) {
        vscode.window.showErrorMessage(`Error opening GitHub: ${error.message}`);
      }
    })
  );

  // Open Remote Master on GitHub
  context.subscriptions.push(
    vscode.commands.registerCommand('branchFiles.openRemoteMasterOnGitHub', async (item) => {
      try {
        if (!item.githubUrl) {
          vscode.window.showErrorMessage('GitHub URL not available');
          return;
        }
        const commitUrl = `${item.githubUrl}/commit/${item.sha}`;
        await vscode.env.openExternal(vscode.Uri.parse(commitUrl));
      } catch (error) {
        vscode.window.showErrorMessage(`Error opening GitHub: ${error.message}`);
      }
    })
  );

  // Copy Remote Master SHA
  context.subscriptions.push(
    vscode.commands.registerCommand('branchFiles.copyRemoteSha', async (item) => {
      await vscode.env.clipboard.writeText(item.sha);
      vscode.window.showInformationMessage(`Copied SHA: ${item.sha.substring(0, 8)}`);
    })
  );

  // Push changes
  context.subscriptions.push(
    vscode.commands.registerCommand('branchFiles.pushChanges', async () => {
      try {
        vscode.window.showInformationMessage('Pushing changes...');

        // Get current branch
        const { stdout: branchName } = await execPromise(
          'git branch --show-current',
          { cwd: workspaceRoot }
        );
        const branch = branchName.trim();

        // Check if branch has upstream
        let hasUpstream = false;
        try {
          await execPromise(
            `git rev-parse --abbrev-ref ${branch}@{upstream}`,
            { cwd: workspaceRoot }
          );
          hasUpstream = true;
        } catch {
          hasUpstream = false;
        }

        // Push with or without setting upstream
        if (hasUpstream) {
          await execPromise('git push', { cwd: workspaceRoot });
        } else {
          await execPromise(`git push -u origin ${branch}`, { cwd: workspaceRoot });
        }

        vscode.window.showInformationMessage('Successfully pushed changes');
        branchFilesProvider.refresh();
      } catch (error) {
        vscode.window.showErrorMessage(`Push failed: ${error.message}`);
      }
    })
  );

  // Auto-refresh when git changes occur (debounced to avoid too many refreshes)
  let refreshTimeout;
  const debouncedRefresh = () => {
    if (refreshTimeout) {
      clearTimeout(refreshTimeout);
    }
    refreshTimeout = setTimeout(() => {
      branchFilesProvider.refresh();
    }, 500); // Wait 500ms after last change
  };

  // Watch for git-related changes only (much more efficient than watching all files)
  const gitWatcher = vscode.workspace.createFileSystemWatcher('**/.git/{HEAD,refs/**,index}');
  gitWatcher.onDidChange(debouncedRefresh);
  gitWatcher.onDidCreate(debouncedRefresh);
  gitWatcher.onDidDelete(debouncedRefresh);
  context.subscriptions.push(gitWatcher);
}

function deactivate() {}

module.exports = {
  activate,
  deactivate
};
