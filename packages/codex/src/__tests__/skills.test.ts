import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  checkSkills,
  installSkills,
  listBundledSkills,
  packageVersion,
  readInstalledSkillVersion,
  resolveSkillTarget,
  SKILLS_ROOT,
  SkillInstallError,
  stampSkillMarkdown,
} from '../skills.js';

let root: string;
let source: string;

function writeSkill(name: string, body = `---\nname: ${name}\n---\n`): void {
  mkdirSync(join(source, name), { recursive: true });
  writeFileSync(join(source, name, 'SKILL.md'), body);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'codex-skills-'));
  source = join(root, 'source');
  mkdirSync(source);
});

afterEach(() => {
  rmSync(root, { force: true, recursive: true });
});

describe('listBundledSkills()', () => {
  it('lists only directories that contain a SKILL.md', () => {
    writeSkill('vielzeug');
    mkdirSync(join(source, 'empty'));

    expect(listBundledSkills(source)).toEqual(['vielzeug']);
  });

  it('ships the vielzeug skill in the package', () => {
    expect(listBundledSkills(SKILLS_ROOT)).toContain('vielzeug');
  });
});

describe('resolveSkillTarget()', () => {
  it('prefers an explicit target', () => {
    expect(resolveSkillTarget(root, 'custom/skills')).toBe(join(root, 'custom/skills'));
  });

  it('picks the first existing candidate directory', () => {
    mkdirSync(join(root, '.claude/skills'), { recursive: true });
    mkdirSync(join(root, '.github/skills'), { recursive: true });

    expect(resolveSkillTarget(root)).toBe(join(root, '.github/skills'));
  });

  it('falls back to .agents/skills when nothing exists', () => {
    expect(resolveSkillTarget(root)).toBe(join(root, '.agents/skills'));
  });
});

describe('stampSkillMarkdown()', () => {
  it('adds metadata.codex-version to frontmatter', () => {
    const stamped = stampSkillMarkdown('---\nname: demo\n---\nbody', '1.2.3');

    expect(stamped).toContain('metadata:');
    expect(stamped).toContain('codex-version: "1.2.3"');
    expect(stamped.endsWith('body')).toBe(true);
  });
});

describe('checkSkills()', () => {
  it('reports missing and outdated installs', () => {
    writeSkill('vielzeug');
    const cwd = join(root, 'project');
    mkdirSync(join(cwd, '.agents/skills/vielzeug'), { recursive: true });
    writeFileSync(
      join(cwd, '.agents/skills/vielzeug/SKILL.md'),
      stampSkillMarkdown('---\nname: vielzeug\n---\n', '0.0.1'),
    );

    expect(checkSkills({ cwd, source })).toEqual([
      {
        expectedVersion: packageVersion(),
        installedVersion: '0.0.1',
        name: 'vielzeug',
        path: join(cwd, '.agents/skills/vielzeug'),
        status: 'outdated',
      },
    ]);

    rmSync(join(cwd, '.agents/skills/vielzeug'), { force: true, recursive: true });
    expect(checkSkills({ cwd, source })).toEqual([
      { expectedVersion: packageVersion(), name: 'vielzeug', status: 'missing' },
    ]);
  });
});

describe('installSkills()', () => {
  it('copies every bundled skill into the autodetected target and stamps codex-version', () => {
    writeSkill('vielzeug');
    const cwd = join(root, 'project');
    mkdirSync(cwd);

    const installed = installSkills({ cwd, source });

    expect(installed).toEqual([{ name: 'vielzeug', path: join(cwd, '.agents/skills/vielzeug') }]);
    const skillBody = readFileSync(join(cwd, '.agents/skills/vielzeug/SKILL.md'), 'utf8');

    expect(skillBody).toContain(`codex-version: "${packageVersion()}"`);
    expect(readInstalledSkillVersion(join(cwd, '.agents/skills/vielzeug/SKILL.md'))).toBe(packageVersion());
  });

  it('refuses to overwrite without force and overwrites with it', () => {
    writeSkill('vielzeug', '---\nname: vielzeug\n---\nnew\n');
    const cwd = join(root, 'project');
    mkdirSync(join(cwd, '.github/skills/vielzeug'), { recursive: true });
    writeFileSync(join(cwd, '.github/skills/vielzeug/SKILL.md'), 'old');

    expect(() => installSkills({ cwd, source })).toThrow(SkillInstallError);
    expect(readFileSync(join(cwd, '.github/skills/vielzeug/SKILL.md'), 'utf8')).toBe('old');

    installSkills({ cwd, force: true, source });

    expect(readFileSync(join(cwd, '.github/skills/vielzeug/SKILL.md'), 'utf8')).toContain(
      `codex-version: "${packageVersion()}"`,
    );
  });

  it('fails when the source has no skills', () => {
    expect(() => installSkills({ cwd: root, source })).toThrow(/no bundled skills/);
    expect(existsSync(join(root, '.agents'))).toBe(false);
  });
});
