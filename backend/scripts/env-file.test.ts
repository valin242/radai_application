import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseEnv, setEnvValues, updateEnvFile } from './env-file';

describe('env files', () => {
  let dir: string;
  let envPath: string;
  let templatePath: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'env-file-'));
    envPath = path.join(dir, '.env');
    templatePath = path.join(dir, '.env.example');
    fs.writeFileSync(templatePath, '# Port\nPORT=\nOTHER=keep\n');
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true });
  });

  it('parses quotes, comments and values containing "="', () => {
    expect(parseEnv('# note\nA="one"\nB=x=y\n\nC=')).toEqual({ A: 'one', B: 'x=y', C: '' });
  });

  it('replaces values in place and appends new ones', () => {
    expect(setEnvValues('# note\nA=1\nB=2\n', { A: '9', C: '3' })).toBe('# note\nA=9\nB=2\nC=3\n');
  });

  it('creates the file from the template', () => {
    expect(updateEnvFile(envPath, templatePath, { PORT: '8000' })).toBeNull();
    expect(fs.readFileSync(envPath, 'utf8')).toBe('# Port\nPORT=8000\nOTHER=keep\n');
  });

  it('backs up an existing file before changing its values, and keeps other keys', () => {
    const original = 'PORT=3000\nOPENAI_API_KEY=secret\n';
    fs.writeFileSync(envPath, original);

    const backup = updateEnvFile(envPath, templatePath, { PORT: '8000' });

    expect(fs.readFileSync(backup!, 'utf8')).toBe(original);
    expect(fs.readFileSync(envPath, 'utf8')).toBe('PORT=8000\nOPENAI_API_KEY=secret\n');
    expect(updateEnvFile(envPath, templatePath, { PORT: '8000' })).toBeNull();
  });
});
