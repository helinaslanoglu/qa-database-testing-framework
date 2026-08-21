import fs from 'fs';
import path from 'path';
import { test, expect } from '@playwright/test';

function getSourceFiles(rootDir: string): string[] {
  const srcDir = path.resolve(rootDir, 'src');
  const relativeFiles = fs.readdirSync(srcDir, { recursive: true }) as string[];
  return relativeFiles
    .filter((file) => file.endsWith('.ts') || file.endsWith('.sql'))
    .map((file) => path.join(srcDir, file));
}

test.describe('Automated Secret Hygiene & Security Audit @security', () => {
  const rootDir = process.cwd();

  test('SECRET HYGIENE: should verify .gitignore excludes .env files', async () => {
    const gitignorePath = path.resolve(rootDir, '.gitignore');
    expect(fs.existsSync(gitignorePath)).toBe(true);

    const content = fs.readFileSync(gitignorePath, 'utf-8');
    expect(content).toMatch(/^\.env$/m);
    expect(content).toMatch(/test-data\//m);
  });

  test('SECRET HYGIENE: should verify .env.example contains safe placeholders only', async () => {
    const exampleEnvPath = path.resolve(rootDir, '.env.example');
    expect(fs.existsSync(exampleEnvPath)).toBe(true);

    const content = fs.readFileSync(exampleEnvPath, 'utf-8');
    const secretPatterns = [/secret/i, /password\s*=\s*[^<#]/i, /api_key/i, /bearer\s+/i, /sk_live_/i];

    for (const pattern of secretPatterns) {
      expect(content).not.toMatch(pattern);
    }
  });

  test('SECRET HYGIENE: should scan source files to ensure no hardcoded secrets or API tokens', async () => {
    const filesToScan = getSourceFiles(rootDir);
    expect(filesToScan.length).toBeGreaterThan(0);

    const suspiciousTokens = [
      /ghp_[a-zA-Z0-9]{36}/,
      /sk_live_[a-zA-Z0-9]{24}/,
      /AKIA[0-9A-Z]{16}/,
      /-----BEGIN PRIVATE KEY-----/,
    ];

    for (const file of filesToScan) {
      const content = fs.readFileSync(file, 'utf-8');
      for (const token of suspiciousTokens) {
        expect(
          content,
          `Suspicious secret token matched in file: ${path.relative(rootDir, file)}`
        ).not.toMatch(token);
      }
    }
  });
});
