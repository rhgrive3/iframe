import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const zip = new URL('../ECCB04FD-1B0D-48F6-A560-614EEDDB5E59.zip', import.meta.url);

test('temporary: inspect Granblue ZIP CAPTCHA/timer implementation', () => {
  const dir = mkdtempSync(join(tmpdir(), 'gbzip-'));
  try {
    execFileSync('unzip', ['-q', zip.pathname, '-d', dir]);
    const files = [];
    const walk = d => {
      for (const name of readdirSync(d)) {
        const p = join(d, name);
        const s = statSync(p);
        if (s.isDirectory()) walk(p); else files.push(p);
      }
    };
    walk(dir);
    console.log('=== ZIP FILES ===');
    for (const p of files) console.log(`${p.slice(dir.length + 1)} ${statSync(p).size}`);
    const patterns = [
      /pop-c-a-i/ig, /captcha/ig, /画像認証/ig, /認証画面/ig,
      /setTimeout/ig, /setInterval/ig, /Date\.now/ig, /performance\.now/ig,
      /expires?/ig, /expiration/ig, /timeout/ig, /timer/ig, /ttl/ig,
      /google\.com/ig, /3600000|1800000|900000|600000|300000|180000|120000|60000|30000/ig
    ];
    for (const p of files) {
      let text;
      try { text = readFileSync(p, 'utf8'); } catch { continue; }
      for (const re of patterns) {
        re.lastIndex = 0;
        let m;
        let n = 0;
        while ((m = re.exec(text)) && n++ < 50) {
          const a = Math.max(0, m.index - 1800), b = Math.min(text.length, m.index + 3000);
          console.log(`=== MATCH ${p.slice(dir.length + 1)} ${m[0]} @${m.index} ===`);
          console.log(text.slice(a, b).replaceAll('\n', ' '));
          if (re.lastIndex === m.index) re.lastIndex++;
        }
      }
    }
    assert.ok(files.length > 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
