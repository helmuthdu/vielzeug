import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CodexError } from './errors.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** Skill directories shipped in the package, in `skills/<name>/SKILL.md` layout. */
export const SKILLS_ROOT = resolve(__dirname, '../skills');

/** Directories probed, in order, when no `--target` is given. The first existing one wins; if none
 * exist the first entry is created. */
export const SKILL_TARGET_CANDIDATES = ['.agents/skills', '.github/skills', '.claude/skills'] as const;

export class SkillInstallError extends CodexError {}

export interface InstallSkillsOptions {
  /** Project root to probe for target candidates. Default: `process.cwd()`. */
  cwd?: string;
  /** Overwrite an existing skill directory. Default: `false`. */
  force?: boolean;
  /** Skill directory root to copy from. Default: {@link SKILLS_ROOT}. */
  source?: string;
  /** Explicit target skills directory (absolute or relative to `cwd`). Skips autodetection. */
  target?: string;
}

export interface InstalledSkill {
  name: string;
  path: string;
}

export type SkillStatus = 'current' | 'missing' | 'outdated';

export interface SkillCheckResult {
  readonly expectedVersion: string;
  readonly installedVersion?: string;
  readonly name: string;
  readonly path?: string;
  readonly status: SkillStatus;
}

export function listBundledSkills(source = SKILLS_ROOT): readonly string[] {
  if (!existsSync(source)) return [];

  return readdirSync(source, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(source, entry.name, 'SKILL.md')))
    .map((entry) => entry.name)
    .sort();
}

export function resolveSkillTarget(cwd: string, target?: string): string {
  if (target) return resolve(cwd, target);

  const existing = SKILL_TARGET_CANDIDATES.find((candidate) => existsSync(resolve(cwd, candidate)));

  return resolve(cwd, existing ?? SKILL_TARGET_CANDIDATES[0]);
}

export function packageVersion(): string {
  const manifest = JSON.parse(readFileSync(resolve(__dirname, '../package.json'), 'utf8')) as { version?: string };

  return manifest.version ?? '0.0.0';
}

/** Reads `metadata.codex-version` from an installed skill's `SKILL.md` frontmatter. */
export function readInstalledSkillVersion(skillMdPath: string): string | undefined {
  if (!existsSync(skillMdPath)) return undefined;

  const content = readFileSync(skillMdPath, 'utf8');
  const match = /^\s*codex-version:\s*(?:"([^"]+)"|'([^']+)'|(\S+))/m.exec(content);

  return match?.[1] ?? match?.[2] ?? match?.[3];
}

/** Writes or updates `metadata.codex-version` in skill frontmatter before the file is installed. */
export function stampSkillMarkdown(content: string, version: string): string {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(content);

  if (!match) return content;

  let frontmatter = match[1].trimEnd();
  const body = content.slice(match[0].length);
  const versionLine = `  codex-version: "${version}"`;

  if (/^metadata:/m.test(frontmatter)) {
    if (/codex-version:/m.test(frontmatter))
      frontmatter = frontmatter.replace(/^\s*codex-version:\s*.+$/m, versionLine);
    else frontmatter = `${frontmatter}\n${versionLine}`;
  } else {
    frontmatter = `${frontmatter}\nmetadata:\n${versionLine}`;
  }

  return `---\n${frontmatter}\n---\n${body}`;
}

/** Compares bundled skills with the copy in the resolved target directory. */
export function checkSkills(
  options: Pick<InstallSkillsOptions, 'cwd' | 'source' | 'target'> = {},
): readonly SkillCheckResult[] {
  const cwd = options.cwd ?? process.cwd();
  const source = options.source ?? SKILLS_ROOT;
  const expectedVersion = packageVersion();
  const targetRoot = resolveSkillTarget(cwd, options.target);

  return listBundledSkills(source).map((name) => {
    const path = join(targetRoot, name);
    const skillFile = join(path, 'SKILL.md');
    const installedVersion = readInstalledSkillVersion(skillFile);

    if (!installedVersion) return { expectedVersion, name, status: 'missing' as const };
    if (installedVersion !== expectedVersion)
      return { expectedVersion, installedVersion, name, path, status: 'outdated' as const };

    return { expectedVersion, installedVersion, name, path, status: 'current' as const };
  });
}

/** Copies every bundled skill into the resolved target directory and returns what was written. */
export function installSkills(options: InstallSkillsOptions = {}): readonly InstalledSkill[] {
  const cwd = options.cwd ?? process.cwd();
  const source = options.source ?? SKILLS_ROOT;
  const names = listBundledSkills(source);

  if (names.length === 0) throw new SkillInstallError(`no bundled skills found in ${source}`);

  const targetRoot = resolveSkillTarget(cwd, options.target);
  const conflicts = names.filter((name) => existsSync(join(targetRoot, name)));

  if (conflicts.length > 0 && !options.force) {
    throw new SkillInstallError(
      `skill${conflicts.length > 1 ? 's' : ''} already installed: ${conflicts.map((name) => join(targetRoot, name)).join(', ')} (use --force to overwrite)`,
    );
  }

  const version = packageVersion();
  mkdirSync(targetRoot, { recursive: true });

  return names.map((name) => {
    const path = join(targetRoot, name);
    const sourceDir = join(source, name);

    cpSync(sourceDir, path, { force: true, recursive: true });
    writeFileSync(
      join(path, 'SKILL.md'),
      stampSkillMarkdown(readFileSync(join(sourceDir, 'SKILL.md'), 'utf8'), version),
    );

    return { name, path };
  });
}
