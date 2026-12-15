import { HttpError } from './http';

export const STOP_SLOP_MODEL_PRIMARY = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
export const STOP_SLOP_MODEL_FALLBACK = '@cf/zai-org/glm-4.7-flash';

export interface StopSlopBreakdown {
  directness: number;
  rhythm: number;
  trust: number;
  authenticity: number;
  density: number;
  total_50: number;
  rating: number;
  needs_revision: boolean;
  notes: string;
  source: 'ai' | 'heuristic' | 'manual';
  model?: string;
  rated_at: string;
}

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

function clamp10(value: number): number {
  if (!Number.isFinite(value)) return 7;
  return Math.max(1, Math.min(10, Math.round(value)));
}

function roundRating(value: number): number {
  return Math.max(1, Math.min(10, Math.round(value * 10) / 10));
}

function stripMarkdownForScoring(markdown: string): string {
  return markdown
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

function countMatches(re: RegExp, text: string): number {
  const matches = text.match(re);
  return matches ? matches.length : 0;
}

export function buildBreakdownFromDimensions(
  dims: {
    directness: number;
    rhythm: number;
    trust: number;
    authenticity: number;
    density: number;
  },
  options: {
    notes: string;
    source: 'ai' | 'heuristic' | 'manual';
    model?: string;
    rated_at?: string;
  },
): StopSlopBreakdown {
  const directness = clamp10(dims.directness);
  const rhythm = clamp10(dims.rhythm);
  const trust = clamp10(dims.trust);
  const authenticity = clamp10(dims.authenticity);
  const density = clamp10(dims.density);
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
    notes: options.notes.trim() || 'Evaluated via stop-slop 5-dimension rubric.',
    source: options.source,
    model: options.model,
    rated_at: options.rated_at || new Date().toISOString(),
  };
}

export function scoreWithStopSlopHeuristic(title: string, markdown: string): StopSlopBreakdown {
  const plain = stripMarkdownForScoring(markdown);
  const full = `${title}. ${plain}`;
  const words = plain.split(/\s+/).filter(Boolean);
  const wordCount = Math.max(1, words.length);
  const sentences = plain
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
  const sentenceCount = Math.max(1, sentences.length);

  // 1. Directness: throat-clearing openers & meta-commentary
  const throatClears = countMatches(THROAT_CLEARING_RE, full);
  const firstSentence = sentences[0] || '';
  const weakOpener = THROAT_CLEARING_RE.test(firstSentence) ? 1.5 : 0;
  THROAT_CLEARING_RE.lastIndex = 0;
  const directness = clamp10(9.5 - throatClears * 1.4 - weakOpener);

  // 2. Rhythm: sentence length variation, em dashes, Wh- starters, dramatic fragments
  const lengths = sentences.map((s) => s.split(/\s+/).filter(Boolean).length);
  const meanLen = lengths.reduce((a, b) => a + b, 0) / sentenceCount;
  const variance =
    lengths.reduce((sum, len) => sum + (len - meanLen) ** 2, 0) / sentenceCount;
  const stdDev = Math.sqrt(variance);
  const emDashes = countMatches(/—|--/g, markdown);
  const whStarters = sentences.filter((s) => WH_STARTER_RE.test(s)).length;
  const fragments = lengths.filter((len) => len <= 4).length;
  const fragmentRatio = fragments / sentenceCount;
  const rhythmPenalty =
    (stdDev < 3.5 && sentenceCount > 4 ? 1.5 : 0) +
    Math.min(3, emDashes * 0.7) +
    Math.min(2, whStarters * 0.6) +
    (fragmentRatio > 0.35 ? 1.5 : 0);
  const rhythm = clamp10(9.2 - rhythmPenalty);

  // 3. Trust: emphasis crutches & binary contrast formulas
  const crutches = countMatches(EMPHASIS_CRUTCHES_RE, full);
  const binaries = countMatches(BINARY_CONTRAST_RE, full);
  const trust = clamp10(9.4 - crutches * 1.1 - binaries * 1.2);

  // 4. Authenticity: corporate jargon, false agency, passive voice ratio
  const jargon = countMatches(JARGON_RE, full);
  const falseAgency = countMatches(FALSE_AGENCY_RE, full);
  const passiveMatches = countMatches(PASSIVE_RE, plain);
  const passiveRatio = passiveMatches / sentenceCount;
  const authPenalty =
    jargon * 0.9 +
    falseAgency * 1.3 +
    (passiveRatio > 0.25 ? (passiveRatio - 0.25) * 6 : 0);
  const authenticity = clamp10(9.4 - authPenalty);

  // 5. Density: -ly adverb density, lazy extremes, very short/bloated filler
  const adverbs = countMatches(ADVERB_LY_RE, plain);
  const adverbPer100 = (adverbs / wordCount) * 100;
  const extremes = countMatches(LAZY_EXTREMES_RE, full);
  const densityPenalty =
    Math.max(0, adverbPer100 - 1.5) * 0.65 +
    extremes * 1.1 +
    (wordCount < 60 ? 1.2 : 0);
  const density = clamp10(9.3 - densityPenalty);

  const flags: string[] = [];
  if (throatClears > 0) flags.push(`${throatClears} throat-clearing phrase(s)`);
  if (emDashes > 0) flags.push(`${emDashes} em-dash(es)`);
  if (crutches > 0) flags.push(`${crutches} emphasis crutch(es)`);
  if (jargon > 0) flags.push(`${jargon} AI jargon term(s)`);
  if (binaries > 0) flags.push(`${binaries} binary contrast formula(s)`);

  const notes = flags.length
    ? `Stop-slop rubric flags: ${flags.join(', ')}.`
    : 'Clean, direct prose with low AI-slop signal.';

  return buildBreakdownFromDimensions(
    { directness, rhythm, trust, authenticity, density },
    { notes, source: 'heuristic' },
  );
}

function extractResponseText(result: unknown): string {
  if (!result || typeof result !== 'object') return '';
  const record = result as Record<string, unknown>;
  if (typeof record.response === 'string') return record.response;
  if (Array.isArray(record.choices) && record.choices.length > 0) {
    const first = record.choices[0] as Record<string, unknown>;
    const message = first?.message as Record<string, unknown> | undefined;
    if (typeof message?.content === 'string') return message.content;
  }
  return '';
}

function parseAiJson(raw: string): {
  directness: number;
  rhythm: number;
  trust: number;
  authenticity: number;
  density: number;
  notes: string;
} | null {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
    const directness = Number(parsed.directness);
    const rhythm = Number(parsed.rhythm);
    const trust = Number(parsed.trust);
    const authenticity = Number(parsed.authenticity);
    const density = Number(parsed.density);
    if (
      ![directness, rhythm, trust, authenticity, density].every(
        (n) => Number.isFinite(n) && n >= 1 && n <= 10,
      )
    ) {
      return null;
    }
    const notes = typeof parsed.notes === 'string' ? parsed.notes.slice(0, 300) : '';
    return { directness, rhythm, trust, authenticity, density, notes };
  } catch {
    return null;
  }
}

export async function ratePostWithAI(
  env: Env,
  title: string,
  markdown: string,
): Promise<StopSlopBreakdown> {
  if (!env.AI || typeof env.AI.run !== 'function') {
    return scoreWithStopSlopHeuristic(title, markdown);
  }

  const excerpt = markdown.slice(0, 7500);
  const systemPrompt = `You evaluate technical blog posts using the hardikpandya/stop-slop rubric.
Score each of the 5 dimensions from 1 (heavy AI slop) to 10 (sharp human prose):
1. directness: Statements vs throat-clearing announcements/meta-commentary.
2. rhythm: Varied sentence cadence vs metronomic pacing, em-dashes, Wh- starters, dramatic fragments.
3. trust: Respects reader intelligence vs emphasis crutches ("crucial", "let that sink in") and "Not X, it's Y" binary contrasts.
4. authenticity: Genuine human voice vs corporate jargon ("delve", "landscape", "paradigm") and false agency.
5. density: Cuttable fluff, excessive -ly adverbs, lazy extremes.

Return ONLY valid JSON with integer keys:
{"directness":8,"rhythm":8,"trust":9,"authenticity":8,"density":8,"notes":"One concise sentence summarizing strengths or slop tells."}`;

  const userPrompt = `Title: ${title}\n\nArticle:\n${excerpt}`;

  for (const model of [STOP_SLOP_MODEL_PRIMARY, STOP_SLOP_MODEL_FALLBACK]) {
    try {
      const response = await env.AI.run(model as keyof AiModels, {
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 450,
        temperature: 0.1,
      });
      const text = extractResponseText(response);
      const parsed = parseAiJson(text);
      if (parsed) {
        return buildBreakdownFromDimensions(parsed, {
          notes: parsed.notes || 'Evaluated via Workers AI stop-slop rubric.',
          source: 'ai',
          model,
        });
      }
    } catch {
      // Try fallback model, then deterministic stop-slop scorer.
    }
  }

  return scoreWithStopSlopHeuristic(title, markdown);
}

export function parseManualRating(
  ratingInput: unknown,
  breakdownInput?: unknown,
): { rating: number; breakdown: string | null } {
  const num = typeof ratingInput === 'number' ? ratingInput : Number(ratingInput);
  if (!Number.isFinite(num) || num < 1 || num > 10) {
    throw new HttpError('slop_rating must be a number between 1 and 10', 400, {
      field: 'slop_rating',
    });
  }
  const rating = roundRating(num);

  if (breakdownInput && typeof breakdownInput === 'object' && !Array.isArray(breakdownInput)) {
    const rec = breakdownInput as Record<string, unknown>;
    const d = Number(rec.directness ?? rating);
    const r = Number(rec.rhythm ?? rating);
    const t = Number(rec.trust ?? rating);
    const a = Number(rec.authenticity ?? rating);
    const den = Number(rec.density ?? rating);
    const notes = typeof rec.notes === 'string' ? rec.notes.slice(0, 300) : 'Manual rating.';
    const built = buildBreakdownFromDimensions(
      { directness: d, rhythm: r, trust: t, authenticity: a, density: den },
      { notes, source: 'manual' },
    );
    built.rating = rating;
    built.total_50 = Math.round(rating * 5);
    built.needs_revision = built.total_50 < 35;
    return { rating, breakdown: JSON.stringify(built) };
  }

  const notes = typeof breakdownInput === 'string' ? breakdownInput.trim().slice(0, 300) : 'Manually rated in admin.';
  const roundedDim = clamp10(rating);
  const built = buildBreakdownFromDimensions(
    {
      directness: roundedDim,
      rhythm: roundedDim,
      trust: roundedDim,
      authenticity: roundedDim,
      density: roundedDim,
    },
    { notes: notes || 'Manually rated in admin.', source: 'manual' },
  );
  built.rating = rating;
  built.total_50 = Math.round(rating * 5);
  built.needs_revision = built.total_50 < 35;
  return { rating, breakdown: JSON.stringify(built) };
}

export function parseBreakdownJson(raw: string | null | undefined): StopSlopBreakdown | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StopSlopBreakdown;
    if (typeof parsed.rating === 'number') return parsed;
    return null;
  } catch {
    return null;
  }
}

export function formatSlopRating(rating: number | null | undefined): string | null {
  if (rating === null || rating === undefined) return null;
  const num = Number(rating);
  if (!Number.isFinite(num) || num < 1 || num > 10) return null;
  const rounded = Math.round(num * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}/10` : `${rounded.toFixed(1)}/10`;
}
