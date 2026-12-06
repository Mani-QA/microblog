export const TAG_ALIASES: Record<string, string> = {
  'multi-agent': 'multi-agent-systems',
  llms: 'llm',
  'agent-sandboxes': 'sandboxing',
};

export const TAG_LABELS: Record<string, string> = {
  'ai-agents': 'AI Agents',
  'coding-agents': 'Coding Agents',
  'multi-agent-systems': 'Multi-Agent Systems',
  'ai-research': 'AI Research',
  'ai-security': 'AI Security',
  'ai-safety': 'AI Safety',
  'code-review': 'Code Review',
  'developer-tools': 'Developer Tools',
  llm: 'LLMs',
  'llm-training': 'LLM Training',
  'llm-training-data': 'LLM Training Data',
  'llm-evaluation': 'LLM Evaluation',
  'llm-inference': 'LLM Inference',
  'llm-architecture': 'LLM Architecture',
  'llm-security': 'LLM Security',
  'llm-pricing': 'LLM Pricing',
  mcp: 'MCP',
  ai: 'AI',
  'ai-math': 'AI Math',
  'ai-for-science': 'AI for Science',
  'ai-hallucination': 'AI Hallucination',
  'ai-coding': 'AI Coding',
  'ai-design': 'AI Design',
  'ai-models': 'AI Models',
  'ai-privacy': 'AI Privacy',
  'ai-governance': 'AI Governance',
  'ai-regulation': 'AI Regulation',
  'ai-benchmarks': 'AI Benchmarks',
  'ai-code-review': 'AI Code Review',
  'ai-productivity': 'AI Productivity',
  'ai-careers': 'AI Careers',
  'ai-builder': 'AI Builder',
  'ai-slop': 'AI Slop',
  'ai-consciousness': 'AI Consciousness',
  'ai-native-services': 'AI-Native Services',
  'ai-patch-diffing': 'AI Patch Diffing',
  'patchwork-agi': 'Patchwork AGI',
  'generative-ai': 'Generative AI',
  'open-source-ai': 'Open Source AI',
  'enterprise-ai': 'Enterprise AI',
  'local-ai': 'Local AI',
  rsa: 'RSA',
  osint: 'OSINT',
  'kv-cache': 'KV Cache',
  d1: 'D1',
  r2: 'R2',
  e2b: 'E2B',
  github: 'GitHub',
  'github-copilot': 'GitHub Copilot',
  openai: 'OpenAI',
  deepmind: 'DeepMind',
  'google-deepmind': 'Google DeepMind',
  'google-gtig': 'Google GTIG',
  javascript: 'JavaScript',
  devops: 'DevOps',
  langchain: 'LangChain',
  microvm: 'MicroVM',
  'cpu-design': 'CPU Design',
  'codex-cli': 'Codex CLI',
  'osc-7577': 'OSC 7577',
  'skill-md': 'SKILL.md',
  agenticppl: 'AgenticPPL',
  'y-combinator': 'Y Combinator',
  'lean-4': 'Lean 4',
  'claude-code': 'Claude Code',
  'juice-1': 'Juice-1',
  'bel-0': 'Bel-0',
  'dr-tulu-2': 'DR Tulu 2',
};

const ACRONYMS = new Set([
  'ai',
  'llm',
  'mcp',
  'api',
  'sql',
  'cli',
  'cpu',
  'gpu',
  'fhe',
  'agi',
  'ui',
  'ux',
  'seo',
  'rss',
  'kv',
  'd1',
  'r2',
  'sdk',
  'rag',
  'rl',
  'rsa',
  'osint',
  'e2b',
  'osc',
]);

export const TAG_DESCRIPTIONS: Record<string, string> = {
  'ai-agents': 'Orchestration, safety, and production systems.',
  'coding-agents': 'Sandboxes, verification loops, and harnesses.',
  'multi-agent-systems': 'Swarms, coordination, and agent org charts.',
  'ai-research': 'Papers, architectures, and empirical findings.',
  'ai-security': 'Threat models, exploits, and defensive infrastructure.',
  'ai-safety': 'Alignment, control, and bounded autonomy.',
  llm: 'Foundation models, inference, and capability frontiers.',
  benchmarks: 'Evaluations, pass rates, and measurement rigor.',
  'code-review': 'Automated review, comprehension debt, and quality gates.',
  'developer-tools': 'CLIs, protocols, and engineering workflows.',
  sandboxing: 'MicroVMs, dynamic workers, and isolated execution.',
  security: 'Zero-trust boundaries, cryptography, and hardening.',
  testing: 'Verification suites, deterministic checks, and evals.',
  cryptography: 'Post-quantum defenses, FHE, and verifiable compute.',
  evals: 'Task harnesses, scoring rubrics, and failure analysis.',
  mcp: 'Model Context Protocol servers, tools, and elicitation.',
  'formal-verification': 'Lean 4, mechanized proofs, and static guarantees.',
  anthropic: 'Claude architectures, tooling, and safety engineering.',
  cloudflare: 'Workers, D1, R2, and edge-native agent infrastructure.',
};

export function normalizeTagSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^#+/, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

  if (!cleaned) return '';
  const aliased = TAG_ALIASES[cleaned] ?? cleaned;
  return aliased.slice(0, 40).replace(/-+$/g, '');
}

export function normalizeTagList(raw: string | string[] | null | undefined): string[] {
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : raw.split(',');
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const slug = normalizeTagSlug(item);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    out.push(slug);
  }
  return out;
}

export function normalizeTagsString(raw: string | string[] | null | undefined): string | null {
  const list = normalizeTagList(raw);
  return list.length ? list.join(', ') : null;
}

export function tagDisplayLabel(slug: string): string {
  const canonical = normalizeTagSlug(slug);
  if (!canonical) return slug.trim();
  const mapped = TAG_LABELS[canonical];
  if (mapped) return mapped;
  return canonical
    .split('-')
    .filter(Boolean)
    .map((part) => {
      if (ACRONYMS.has(part)) return part.toUpperCase();
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(' ');
}

export function tagDescription(slug: string): string {
  const canonical = normalizeTagSlug(slug);
  if (TAG_DESCRIPTIONS[canonical]) return TAG_DESCRIPTIONS[canonical];
  return `Articles and engineering notes on ${tagDisplayLabel(canonical)}.`;
}
