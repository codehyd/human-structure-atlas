import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

// 只读本地仓库，不联网，也不读取远程地址、环境变量或聊天记录。
function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd();
}

console.log('协作规则见 AGENTS.md。以下 Git 信息来自本机，未核对远程。');
try {
  if (git('rev-parse', '--show-prefix')) {
    throw new Error('目录不是仓库根目录');
  }
  console.log(git('status', '--short', '--branch'));
  console.log(git('log', '-3', '--oneline'));
} catch {
  console.log('当前目录没有可用的 Git 记录，请确认源码版本。');
}

for (const file of ['START-HERE.md', 'STATUS.md']) {
  console.log(readFileSync(new URL('../docs/anatomy-atlas/' + file, import.meta.url), 'utf8'));
}
