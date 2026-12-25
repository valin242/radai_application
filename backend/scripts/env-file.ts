import fs from 'fs';

/**
 * Read KEY=value pairs from an env file. Returns {} if the file does not exist.
 */
export function readEnvFile(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) return {};
  return parseEnv(fs.readFileSync(filePath, 'utf8'));
}

export function parseEnv(text: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (match) values[match[1]] = match[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return values;
}

/**
 * Return `text` with each key in `values` set. Existing lines are replaced in place; other
 * lines, including comments and keys this function was not given, are left exactly as they are.
 */
export function setEnvValues(text: string, values: Record<string, string>): string {
  const remaining = new Map(Object.entries(values));
  const lines = text.split(/\r?\n/).map((line) => {
    const key = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/)?.[1];
    if (!key || !(key in values)) return line;
    remaining.delete(key);
    return `${key}=${values[key]}`;
  });
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  for (const [key, value] of remaining) lines.push(`${key}=${value}`);
  return lines.join('\n') + '\n';
}

/**
 * Apply `values` to an env file, creating it from `templatePath` if needed.
 * An existing file is copied to a timestamped backup before any of its values change.
 *
 * @returns the backup path, or null if no backup was needed
 */
export function updateEnvFile(
  filePath: string,
  templatePath: string,
  values: Record<string, string>
): string | null {
  const exists = fs.existsSync(filePath);
  const before = fs.readFileSync(exists ? filePath : templatePath, 'utf8');
  const after = setEnvValues(before, values);
  if (exists && after === before) return null;

  let backupPath: string | null = null;
  if (exists) {
    const current = parseEnv(before);
    const overwrites = Object.keys(values).some((k) => current[k] && current[k] !== values[k]);
    if (overwrites) {
      backupPath = `${filePath}.backup-${new Date().toISOString().replace(/[:.]/g, '-')}`;
      fs.copyFileSync(filePath, backupPath);
    }
  }
  fs.writeFileSync(filePath, after);
  return backupPath;
}
