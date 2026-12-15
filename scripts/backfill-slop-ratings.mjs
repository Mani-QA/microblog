import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const THROAT_CLEARING_RE =
  /\b(?:in today's|it's worth noting|it is worth noting|let's dive in|let us dive in|in conclusion|in summary|to summarize|first and foremost|at the end of the day|in this article|in this post|before we begin|without further ado)\b/gi;
const SUMMARY_SCAFFOLDING_RE =
  /\b(?:here's why|here is why|what it means|why this matters|why it matters|the bottom line|the catch|worth watching|the takeaway|in short,|the real story|here's the thing)\b/gi;
const EMPHASIS_CRUTCHES_RE =
  /\b(?:undeniably|transformative|revolutionary|game-changer|game changer|let that sink in|it's important to note|needless to say|crucial|pivotal|seamlessly|groundbreaking|unprecedented|remarkably|extraordinarily|striking|noticeably)\b/gi;
const JARGON_RE =
  /\b(?:paradigm|synergy|leverage|delve|tapestry|landscape|ecosystem|unlock|elevate|foster|navigate|holistic|robust|streamline|harness|spearhead|demystify|stacks up)\b/gi;
const FALSE_AGENCY_RE =
  /\b(?:the data reveals|the code tells|the numbers speak|the architecture demands|the market whispers|history teaches us)\b/gi;
const BINARY_CONTRAST_RE =
  /\b(?:not just\b[^.!?]{0,80}\bbut\b|it's not\b[^.!?]{0,60}\bit's\b|it is not\b[^.!?]{0,60}\bit is\b)/gi;
const LAZY_EXTREMES_RE = /\b(?:every single|without exception|always and everywhere)\b/gi;
const WH_STARTER_RE = /^(?:Whether|Where|When)\b/;
const PASSIVE_RE = /\b(?:was|were|is|are|been|being)\s+[a-z]+ed\b/gi;
const ADVERB_LY_RE = /\b[a-z]{4,}ly\b/gi;

function clamp10(value) {
  if (!Number.isFinite(value)) return 7;
  return Math.max(1, Math.min(10, Math.round(value)));
}

function roundRating(value) {
  return Math.max(1, Math.min(10, Math.round(value * 10) / 10));
}

function stripMarkdown(markdown) {
  return String(markdown || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}([-*+]|\d+\.)\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/[*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function countMatches(re, text) {
  const m = text.match(re);
  return m ? m.length : 0;
}

function scoreStopSlop(title, markdown) {
  const plain = stripMarkdown(markdown);
  const full = `${title || ''}. ${plain}`;
  const words = plain.split(/\s+/).filter(Boolean);
  const wordCount = Math.max(1, words.length);
  const sentences = plain
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
  const sentenceCount = Math.max(1, sentences.length);
  const paragraphs = String(markdown || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith('#') && !p.startsWith('```'));
  const standaloneShortParagraphs = paragraphs.filter((p) => {
    const pWords = stripMarkdown(p).split(/\s+/).filter(Boolean).length;
    return pWords > 0 && pWords < 10;
  }).length;

  const throatClears = countMatches(THROAT_CLEARING_RE, full);
  const scaffolds = countMatches(SUMMARY_SCAFFOLDING_RE, full);
  const weakOpener = THROAT_CLEARING_RE.test(sentences[0] || '') ? 1.2 : 0;
  THROAT_CLEARING_RE.lastIndex = 0;
  const directness = clamp10(7.9 - throatClears * 1.2 - scaffolds * 0.65 - weakOpener);

  const lengths = sentences.map((s) => s.split(/\s+/).filter(Boolean).length);
  const meanLen = lengths.reduce((a, b) => a + b, 0) / sentenceCount;
  const variance = lengths.reduce((sum, len) => sum + (len - meanLen) ** 2, 0) / sentenceCount;
  const stdDev = Math.sqrt(variance);
  const emDashes = countMatches(/—|--/g, markdown || '');
  const whStarters = sentences.filter((s) => WH_STARTER_RE.test(s)).length;
  const fragments = lengths.filter((len) => len <= 4).length;
  const fragmentRatio = fragments / sentenceCount;
  const cadenceBonus = stdDev >= 6.5 && wordCount >= 180 ? 0.5 : 0;
  const rhythm = clamp10(
    7.8 +
      cadenceBonus -
      ((stdDev < 5.0 && sentenceCount > 4 ? 1.2 : 0) +
        Math.min(3, emDashes * 0.7) +
        Math.min(2, whStarters * 0.6) +
        Math.min(1.5, Math.max(0, standaloneShortParagraphs - 1) * 0.6) +
        (fragmentRatio > 0.3 ? 1.2 : 0)),
  );

  const crutches = countMatches(EMPHASIS_CRUTCHES_RE, full);
  const binaries = countMatches(BINARY_CONTRAST_RE, full);
  const trust = clamp10(7.9 - crutches * 1.0 - binaries * 1.1 - Math.min(1.8, scaffolds * 0.45));

  const jargon = countMatches(JARGON_RE, full);
  const falseAgency = countMatches(FALSE_AGENCY_RE, full);
  const passiveRatio = countMatches(PASSIVE_RE, plain) / sentenceCount;
  const authenticity = clamp10(
    7.8 -
      (jargon * 0.85 +
        falseAgency * 1.2 +
        Math.min(1.5, scaffolds * 0.35) +
        (passiveRatio > 0.22 ? (passiveRatio - 0.22) * 5.5 : 0)),
  );

  const adverbPer100 = (countMatches(ADVERB_LY_RE, plain) / wordCount) * 100;
  const extremes = countMatches(LAZY_EXTREMES_RE, full);
  const density = clamp10(
    7.8 -
      (Math.max(0, adverbPer100 - 1.2) * 0.6 +
        extremes * 1.0 +
        (wordCount < 140 ? 1.2 : wordCount < 250 ? 0.5 : 0)),
  );

  const flags = [];
  if (throatClears > 0) flags.push(`${throatClears} throat-clearing phrase(s)`);
  if (scaffolds > 0) flags.push(`${scaffolds} summary scaffold tell(s)`);
  if (emDashes > 0) flags.push(`${emDashes} em-dash(es)`);
  if (crutches > 0) flags.push(`${crutches} emphasis crutch(es)`);
  if (jargon > 0) flags.push(`${jargon} AI jargon term(s)`);
  if (binaries > 0) flags.push(`${binaries} binary contrast formula(s)`);
  if (standaloneShortParagraphs > 2) flags.push(`${standaloneShortParagraphs} standalone punchline line(s)`);

  const total50 = directness + rhythm + trust + authenticity + density;
  const rating = roundRating(total50 / 5);
  return {
    directness,
    rhythm,
    trust,
    authenticity,
    density,
    total_50: total50,
    rating,
    needs_revision: total50 < 35,
    notes: flags.length
      ? `Stop-slop rubric flags: ${flags.join(', ')}.`
      : 'Baseline technical prose with moderate signal and no flagged phrasing clichés.',
    source: 'heuristic',
    rated_at: new Date().toISOString(),
  };
}

function sqlQuote(str) {
  return `'${String(str).replace(/'/g, "''")}'`;
}

function getArgValue(name, fallback) {
  const idx = process.argv.indexOf(name);
  if (idx >= 0 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  return fallback;
}

function readDevVarSecret() {
  if (process.env.BACKFILL_ADMIN_PASSWORD) return process.env.BACKFILL_ADMIN_PASSWORD;
  const devVarsPath = path.resolve('.dev.vars');
  if (!fs.existsSync(devVarsPath)) return '';
  const content = fs.readFileSync(devVarsPath, 'utf8');
  const vars = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    } else {
      const hashIdx = val.indexOf('#');
      if (hashIdx >= 0) val = val.slice(0, hashIdx).trim();
    }
    vars[key] = val;
  }
  return vars.ADMIN_PASSWORD || vars.BLOG_API_TOKEN || '';
}

async function loginForCookie(evaluateEndpoint) {
  const secret = readDevVarSecret();
  if (!secret) {
    throw new Error('Set BACKFILL_ADMIN_PASSWORD or define ADMIN_PASSWORD in .dev.vars for --ai mode.');
  }
  const origin = new URL(evaluateEndpoint).origin;
  const res = await fetch(`${origin}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: secret }),
  });
  if (!res.ok) {
    throw new Error(`Admin login failed (${res.status}): ${await res.text()}`);
  }
  const setCookie = res.headers.get('set-cookie') || '';
  const match = setCookie.match(/admin_session=([^;]+)/);
  if (!match) {
    throw new Error('No admin_session cookie returned by /api/admin/login');
  }
  return `admin_session=${match[1]}`;
}

async function evaluateViaEndpoint(evaluateEndpoint, cookieHeader, row) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(evaluateEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookieHeader,
        },
        body: JSON.stringify({
          title: row.title,
          content: row.content,
          mode: 'ai',
        }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      }
      const data = await res.json();
      if (!data?.breakdown || !Number.isFinite(Number(data.breakdown.rating))) {
        throw new Error('Malformed breakdown payload');
      }
      return data.breakdown;
    } catch (err) {
      lastError = err;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  throw lastError;
}

const isLocal = process.argv.includes('--local');
const force = process.argv.includes('--force');
const useAi = process.argv.includes('--ai');
const evaluateEndpoint = getArgValue('--endpoint', 'http://127.0.0.1:8788/api/admin/slop/evaluate');
const targetFlag = isLocal ? '--local' : '--remote';
const wranglerJs = path.resolve('node_modules', 'wrangler', 'bin', 'wrangler.js');

function runWrangler(args) {
  return execFileSync(process.execPath, [wranglerJs, ...args], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
}

const querySql = force
  ? 'SELECT id, slug, title, content FROM posts ORDER BY id ASC;'
  : 'SELECT id, slug, title, content FROM posts WHERE slop_rating IS NULL ORDER BY id ASC;';

const rawJson = runWrangler(['d1', 'execute', 'blog-db', targetFlag, '--yes', '--json', '--command', querySql]);
const jsonMatch = rawJson.match(/^\[\s*(\{|$)/m);
const jsonStart = jsonMatch?.index ?? rawJson.indexOf('[');
if (jsonStart < 0) {
  throw new Error(`Could not locate JSON array in wrangler output:\n${rawJson.slice(0, 500)}`);
}
const parsed = JSON.parse(rawJson.slice(jsonStart));
const rows = parsed?.[0]?.results || [];

if (rows.length === 0) {
  console.log(`All posts in ${targetFlag} blog-db match the filter; nothing to update.`);
  process.exit(0);
}

const breakdowns = new Array(rows.length);
if (useAi) {
  const cookieHeader = await loginForCookie(evaluateEndpoint);
  const concurrency = 4;
  let nextIndex = 0;
  let completed = 0;
  let aiCount = 0;

  async function worker() {
    while (true) {
      const idx = nextIndex;
      nextIndex += 1;
      if (idx >= rows.length) return;
      const row = rows[idx];
      try {
        const bd = await evaluateViaEndpoint(evaluateEndpoint, cookieHeader, row);
        breakdowns[idx] = bd;
        if (bd.source === 'ai') aiCount += 1;
      } catch (err) {
        console.warn(`Fallback heuristic for ${row.slug}: ${err instanceof Error ? err.message : String(err)}`);
        breakdowns[idx] = scoreStopSlop(row.title, row.content);
      }
      completed += 1;
      if (completed % 10 === 0 || completed === rows.length) {
        console.log(`Evaluated ${completed}/${rows.length} posts (${aiCount} via Workers AI)...`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, rows.length) }, () => worker()));
  console.log(`Completed AI evaluation pass: ${aiCount}/${rows.length} scored via env.AI.`);
} else {
  for (let i = 0; i < rows.length; i += 1) {
    breakdowns[i] = scoreStopSlop(rows[i]?.title, rows[i]?.content);
  }
}

const statements = rows.map((row, idx) => {
  const idNum = Number(row?.id);
  const breakdown = breakdowns[idx];
  const ratingNum = Number(breakdown?.rating);
  if (!Number.isInteger(idNum) || !Number.isFinite(ratingNum)) {
    throw new Error(`Invalid row or rating at index ${idx}: id=${row?.id} rating=${breakdown?.rating}`);
  }
  return `UPDATE posts SET slop_rating = ${ratingNum}, slop_breakdown = ${sqlQuote(JSON.stringify(breakdown))} WHERE id = ${idNum};`;
});

const tempFile = path.join(os.tmpdir(), `backfill-slop-${Date.now()}.sql`);
fs.writeFileSync(tempFile, statements.join('\n'), 'utf8');

try {
  runWrangler(['d1', 'execute', 'blog-db', targetFlag, '--yes', '--file', tempFile]);
  console.log(`Rated ${rows.length} post(s) in ${targetFlag} blog-db (${useAi ? 'Workers AI + rubric' : 'heuristic rubric'}).`);
} finally {
  fs.rmSync(tempFile, { force: true });
}
