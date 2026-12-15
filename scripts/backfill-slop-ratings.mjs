import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const THROAT_CLEARING_RE =
  /\b(?:in today's|it's worth noting|it is worth noting|let's dive in|let us dive in|in conclusion|in summary|to summarize|first and foremost|at the end of the day|in this article|in this post|before we begin|without further ado)\b/gi;
const EMPHASIS_CRUTCHES_RE =
  /\b(?:undeniably|transformative|revolutionary|game-changer|game changer|let that sink in|it's important to note|needless to say|crucial|pivotal|seamlessly|groundbreaking|unprecedented|remarkably|extraordinarily)\b/gi;
const JARGON_RE =
  /\b(?:paradigm|synergy|leverage|delve|tapestry|landscape|ecosystem|unlock|elevate|foster|navigate|holistic|robust|streamline|harness|spearhead|demystify)\b/gi;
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

  const throatClears = countMatches(THROAT_CLEARING_RE, full);
  const weakOpener = THROAT_CLEARING_RE.test(sentences[0] || '') ? 1.5 : 0;
  THROAT_CLEARING_RE.lastIndex = 0;
  const directness = clamp10(9.5 - throatClears * 1.4 - weakOpener);

  const lengths = sentences.map((s) => s.split(/\s+/).filter(Boolean).length);
  const meanLen = lengths.reduce((a, b) => a + b, 0) / sentenceCount;
  const variance = lengths.reduce((sum, len) => sum + (len - meanLen) ** 2, 0) / sentenceCount;
  const stdDev = Math.sqrt(variance);
  const emDashes = countMatches(/—|--/g, markdown || '');
  const whStarters = sentences.filter((s) => WH_STARTER_RE.test(s)).length;
  const fragments = lengths.filter((len) => len <= 4).length;
  const fragmentRatio = fragments / sentenceCount;
  const rhythm = clamp10(
    9.2 -
      ((stdDev < 3.5 && sentenceCount > 4 ? 1.5 : 0) +
        Math.min(3, emDashes * 0.7) +
        Math.min(2, whStarters * 0.6) +
        (fragmentRatio > 0.35 ? 1.5 : 0)),
  );

  const crutches = countMatches(EMPHASIS_CRUTCHES_RE, full);
  const binaries = countMatches(BINARY_CONTRAST_RE, full);
  const trust = clamp10(9.4 - crutches * 1.1 - binaries * 1.2);

  const jargon = countMatches(JARGON_RE, full);
  const falseAgency = countMatches(FALSE_AGENCY_RE, full);
  const passiveRatio = countMatches(PASSIVE_RE, plain) / sentenceCount;
  const authenticity = clamp10(
    9.4 - (jargon * 0.9 + falseAgency * 1.3 + (passiveRatio > 0.25 ? (passiveRatio - 0.25) * 6 : 0)),
  );

  const adverbPer100 = (countMatches(ADVERB_LY_RE, plain) / wordCount) * 100;
  const extremes = countMatches(LAZY_EXTREMES_RE, full);
  const density = clamp10(
    9.3 - (Math.max(0, adverbPer100 - 1.5) * 0.65 + extremes * 1.1 + (wordCount < 60 ? 1.2 : 0)),
  );

  const flags = [];
  if (throatClears > 0) flags.push(`${throatClears} throat-clearing phrase(s)`);
  if (emDashes > 0) flags.push(`${emDashes} em-dash(es)`);
  if (crutches > 0) flags.push(`${crutches} emphasis crutch(es)`);
  if (jargon > 0) flags.push(`${jargon} AI jargon term(s)`);
  if (binaries > 0) flags.push(`${binaries} binary contrast formula(s)`);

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
      : 'Clean, direct prose with low AI-slop signal.',
    source: 'heuristic',
    rated_at: new Date().toISOString(),
  };
}

function sqlQuote(str) {
  return `'${String(str).replace(/'/g, "''")}'`;
}

const isLocal = process.argv.includes('--local');
const force = process.argv.includes('--force');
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
  console.log(`All posts in ${targetFlag} blog-db are already rated.`);
  process.exit(0);
}

const statements = rows.map((row, idx) => {
  const idNum = Number(row?.id);
  const breakdown = scoreStopSlop(row?.title, row?.content);
  if (!Number.isInteger(idNum) || !Number.isFinite(breakdown.rating)) {
    throw new Error(`Invalid row or rating at index ${idx}: rowKeys=${Object.keys(row || {}).join(',')} id=${row?.id} rating=${breakdown.rating}`);
  }
  return `UPDATE posts SET slop_rating = ${breakdown.rating}, slop_breakdown = ${sqlQuote(JSON.stringify(breakdown))} WHERE id = ${idNum};`;
});

const tempFile = path.join(os.tmpdir(), `backfill-slop-${Date.now()}.sql`);
fs.writeFileSync(tempFile, statements.join('\n'), 'utf8');

try {
  runWrangler(['d1', 'execute', 'blog-db', targetFlag, '--yes', '--file', tempFile]);
  console.log(`Rated ${rows.length} post(s) in ${targetFlag} blog-db using stop-slop rubric.`);
} finally {
  fs.rmSync(tempFile, { force: true });
}
