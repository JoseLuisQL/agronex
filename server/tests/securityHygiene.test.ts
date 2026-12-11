// server/tests/securityHygiene.test.ts
// Guardia de higiene de secretos: impide reintroducir credenciales demo conocidas
// o hashes bcrypt precomputados en el codigo, pruebas, documentacion y plantillas.

import { describe, expect, it } from 'bun:test';
import fs from 'fs';
import path from 'path';

const repoRoot = path.resolve(__dirname, '../..');

const skippedDirectories = new Set([
  '.git',
  '.expo',
  '.devin',
  'node_modules',
  'dist',
  'build',
  'coverage',
  'uploads',
]);

const scannedExtensions = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.json',
  '.jsonc',
  '.md',
  '.yml',
  '.yaml',
  '.py',
  '.sql',
  '.example',
  '.txt',
  '.conf',
  '.sh',
]);

function isSkippablePath(relativePath: string): boolean {
  const parts = relativePath.split(path.sep);
  return (
    parts.some((part) => skippedDirectories.has(part)) ||
    parts.some((part) => part === '.env' || part.endsWith('.local'))
  );
}

function collectTextFiles(directory: string, output: string[] = []): string[] {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolutePath = path.join(directory, entry.name);
    const relativePath = path.relative(repoRoot, absolutePath);
    if (isSkippablePath(relativePath)) continue;

    if (entry.isDirectory()) {
      collectTextFiles(absolutePath, output);
      continue;
    }

    const isScannedTextFile =
      scannedExtensions.has(path.extname(entry.name)) || entry.name === 'Dockerfile';
    if (!entry.isFile() || !isScannedTextFile) continue;
    if (fs.statSync(absolutePath).size > 2 * 1024 * 1024) continue;
    output.push(absolutePath);
  }
  return output;
}

describe('Higiene de credenciales del repositorio', () => {
  it('no contiene contraseñas demo ni credenciales conocidas reintroducidas', () => {
    // Los literales se fragmentan para que esta guardia no se marque a sí misma;
    // en tiempo de ejecución reconstruyen exactamente las credenciales prohibidas.
    const prohibitedSecrets = [
      ['Admin', '1234!'].join(''),
      ['Productor', '1234!'].join(''),
      ['Demo', 'Password2026'].join(''),
      ['AdminPassAndarapa', '2026*'].join(''),
      ['PasswordSeguro', '2026*'].join(''),
      ['agronex', 'pass'].join('_'),
      ['DEFAULT', 'DEMO', 'HASH'].join('_'),
    ];
    const offenders: string[] = [];

    for (const file of collectTextFiles(repoRoot)) {
      const content = fs.readFileSync(file, 'utf-8');
      for (const secret of prohibitedSecrets) {
        if (content.includes(secret)) {
          offenders.push(`${path.relative(repoRoot, file)}: credencial prohibida`);
        }
      }
    }

    expect(offenders).toEqual([]);
  });

  it('no contiene hashes bcrypt precomputados reutilizables', () => {
    const bcryptHashPattern = /\$2[aby]\$\d{2}\$[A-Za-z0-9./]{40,}/;
    const offenders: string[] = [];

    for (const file of collectTextFiles(repoRoot)) {
      const content = fs.readFileSync(file, 'utf-8');
      if (bcryptHashPattern.test(content)) {
        offenders.push(path.relative(repoRoot, file));
      }
    }

    expect(offenders).toEqual([]);
  });
});
