// Builds the chat prompt so it fits the model's context window.
//
// The full system prompt is about 3,800 tokens before the hobby projects and
// the conversation are added, and the window (shared with other apps on the
// same GPU) is 4,096 including the reply. So each request carries the parts
// that are always needed, then the knowledge sections most relevant to what
// the visitor just asked, then as much recent conversation as fits.

import {
  estimateTokens as estimate,
  promptTokenBudget,
  type OllamaMessage,
} from './ollama';

// This prompt is prose. Measured against Ollama's own count, 4.2 letters per
// token stayed 6% to 33% above the true figure on every section of it.
const estimateTokens = (text: string) => estimate(text, 4.2);

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface HobbyForContext {
  title: string;
  slug: string;
  description: string | null;
  status: string | null;
  tags: string[];
  isLatestCompleted: boolean;
}

/** Sections sent with every request: identity, contact, and the behaviour rules. */
const ALWAYS_HEADINGS = [
  'About Tyler Grant',
  'Contact Information',
  'Guidelines for Responses',
  'CRITICAL: Scope Restrictions',
  'Security Instructions',
];

/**
 * Words that point at a section even when they do not appear in its text.
 * Sections are listed in the order used to fill leftover room on a general
 * question ("tell me about Tyler").
 */
const SECTION_HINTS: [heading: string, hints: string[]][] = [
  [
    'Work Experience',
    [
      'work',
      'job',
      'jobs',
      'experience',
      'career',
      'company',
      'employer',
      'role',
      'resume',
      'hire',
      'hiring',
      'professional',
      'position',
    ],
  ],
  [
    'Technical Skills',
    [
      'skill',
      'skills',
      'tech',
      'stack',
      'language',
      'languages',
      'framework',
      'frameworks',
      'tools',
      'technologies',
      'know',
    ],
  ],
  [
    'Personal Projects',
    [
      'project',
      'projects',
      'built',
      'build',
      'app',
      'apps',
      'portfolio',
      'website',
      'site',
      'demo',
      'receipt',
      'side',
    ],
  ],
  [
    "Tyler's Journey into Software Engineering",
    [
      'journey',
      'started',
      'start',
      'background',
      'story',
      'became',
      'become',
      'why',
      'path',
      'before',
    ],
  ],
  [
    'Education',
    [
      'education',
      'school',
      'degree',
      'university',
      'college',
      'study',
      'studied',
      'graduate',
      'bootcamp',
      'certification',
    ],
  ],
  [
    'What Tyler Is Currently Learning',
    [
      'learning',
      'learn',
      'ai',
      'llm',
      'model',
      'models',
      'gpu',
      'machine',
      'chatbot',
      'ollama',
      'future',
    ],
  ],
  [
    'Self-Hosting Enthusiast',
    [
      'self',
      'host',
      'hosting',
      'hosted',
      'homelab',
      'server',
      'servers',
      'proxmox',
      'docker',
      'infrastructure',
      'network',
    ],
  ],
  [
    'Personal Life & Family',
    [
      'family',
      'wife',
      'kids',
      'children',
      'married',
      'personal',
      'life',
      'live',
      'lives',
      'from',
    ],
  ],
  [
    'Hobbies & Interests',
    [
      'hobby',
      'hobbies',
      'interest',
      'interests',
      'fun',
      'free',
      'outside',
      'woodworking',
      'weekend',
    ],
  ],
  [
    'Hobby Projects',
    ['hobby', 'hobbies', 'woodworking', 'build', 'builds', 'made'],
  ],
];

const HOBBY_HINTS = [
  'hobby',
  'hobbies',
  'woodworking',
  'build',
  'builds',
  'built',
  'made',
  'latest',
  'recent',
  'recently',
  'project',
  'projects',
];

const STOPWORDS = new Set(
  'the and for are but not you all any can had her was one our out has him his how its may new now old see two way who did get let put say she too use what when where which with have this that from they will would there their about could does tyler tylers tell more some than then them were your into just like also been being much very'.split(
    ' '
  )
);

/** Most that earlier turns may take from the prompt budget. */
const HISTORY_TOKEN_ALLOWANCE = 600;

function words(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9][a-z0-9+#.-]*/g) ?? [])
    .map((w) => w.replace(/[.-]+$/, ''))
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

interface Section {
  heading: string;
  text: string;
  tokens: number;
  score: number;
  order: number;
}

function scoreSection(
  queryWords: string[],
  body: string,
  hints: string[]
): number {
  const bodyWords = new Set(words(body));
  const hintSet = new Set(hints);
  let score = 0;
  for (const word of new Set(queryWords)) {
    if (hintSet.has(word)) score += 3;
    else if (word.length >= 4 && bodyWords.has(word)) score += 1;
  }
  return score;
}

function hobbyText(hobby: HobbyForContext, index: number): string {
  let text = `### ${index + 1}. ${hobby.title}${hobby.isLatestCompleted ? ' [MOST RECENTLY COMPLETED]' : ''}\n- URL: /hobbies/${hobby.slug}\n`;
  if (hobby.description) text += `${hobby.description}\n`;
  if (hobby.status) text += `- Status: ${hobby.status}\n`;
  if (hobby.tags.length > 0) text += `- Tags: ${hobby.tags.join(', ')}\n`;
  return text;
}

export interface BuiltChatPrompt {
  messages: OllamaMessage[];
  /** Headings of the optional sections that made it in, for logging. */
  included: string[];
  estimatedTokens: number;
}

/**
 * Assemble the messages for one chat request within the prompt budget.
 * `systemPrompt` is the full prompt, split on its "## " headings.
 */
export function buildChatPrompt(input: {
  systemPrompt: string;
  hobbies: HobbyForContext[];
  userContext: string;
  conversation: ChatTurn[];
  budget?: number;
}): BuiltChatPrompt {
  const { systemPrompt, hobbies, userContext, conversation } = input;
  const budget = input.budget ?? promptTokenBudget();

  const latest = conversation[conversation.length - 1];
  const earlier = conversation.slice(0, -1);
  // A follow-up like "tell me more" only makes sense with the question before it.
  const previousUser = [...earlier].reverse().find((m) => m.role === 'user');
  const queryWords = [
    ...words(latest?.content ?? ''),
    ...words(previousUser?.content ?? '').slice(0, 30),
  ];

  const parts = systemPrompt.split(/\n(?=## )/);
  const preamble: string[] = [];
  const optional: Section[] = [];
  for (const part of parts) {
    const heading = part.startsWith('## ')
      ? part.slice(3, part.indexOf('\n')).trim()
      : '';
    if (!heading || ALWAYS_HEADINGS.includes(heading)) {
      preamble.push(part);
      continue;
    }
    const hintIndex = SECTION_HINTS.findIndex(([h]) => h === heading);
    optional.push({
      heading,
      text: part,
      tokens: estimateTokens(part) + 2,
      score: scoreSection(
        queryWords,
        part,
        hintIndex === -1 ? [] : SECTION_HINTS[hintIndex][1]
      ),
      order: hintIndex === -1 ? SECTION_HINTS.length : hintIndex,
    });
  }

  // Hobby projects come from the database. A one-line index is always cheap
  // enough to send; a project's full write-up is sent when it is relevant.
  const hobbyIndex =
    hobbies.length > 0
      ? `## Current Hobby Projects (from database)\nThese are Tyler's hobby projects showcased on the Hobbies page. When discussing a specific project, include a markdown link so visitors can view it (e.g., [Toy Room](/hobbies/toy-room)):\n${hobbies
          .map(
            (h) =>
              `- ${h.title} — /hobbies/${h.slug}${h.status ? ` (${h.status})` : ''}${h.isLatestCompleted ? ' [MOST RECENTLY COMPLETED]' : ''}`
          )
          .join('\n')}`
      : '';
  hobbies.forEach((hobby, index) => {
    const text = hobbyText(hobby, index);
    const titleHit = words(hobby.title).some(
      (w) => w.length >= 4 && queryWords.includes(w)
    );
    optional.push({
      heading: `Hobby project: ${hobby.title}`,
      text: `## Hobby project details\n${text}`,
      tokens: estimateTokens(text) + 8,
      score:
        scoreSection(
          queryWords,
          `${text} ${hobby.tags.join(' ')}`,
          HOBBY_HINTS
        ) +
        (titleHit ? 6 : 0) +
        (hobby.isLatestCompleted &&
        queryWords.some((w) =>
          ['latest', 'recent', 'recently', 'newest', 'last'].includes(w)
        )
          ? 6
          : 0),
      order: SECTION_HINTS.length + 1 + index,
    });
  });

  const fixed = preamble;
  const latestTokens = latest ? estimateTokens(latest.content) + 6 : 0;
  let used =
    estimateTokens(fixed.join('\n')) +
    estimateTokens(hobbyIndex) +
    estimateTokens(userContext) +
    latestTokens +
    // The closing note about omitted sections, plus per-message overhead.
    90;

  const chosen = new Set<Section>();
  const take = (section: Section): boolean => {
    if (chosen.has(section) || used + section.tokens > budget) return false;
    chosen.add(section);
    used += section.tokens;
    return true;
  };

  // 1. Recent conversation, newest first, within its allowance. It goes in
  // before the sections: a follow-up is meaningless without what it follows.
  const history: ChatTurn[] = [];
  let historyTokens = 0;
  for (let i = earlier.length - 1; i >= 0; i--) {
    const cost = estimateTokens(earlier[i].content) + 6;
    if (historyTokens + cost > HISTORY_TOKEN_ALLOWANCE || used + cost > budget)
      break;
    history.unshift(earlier[i]);
    historyTokens += cost;
    used += cost;
  }
  // A conversation has to start with the visitor, not half an exchange.
  while (history.length > 0 && history[0].role !== 'user') {
    used -= estimateTokens(history[0].content) + 6;
    history.shift();
  }

  // 2. Sections the question points at, strongest first.
  const relevant = optional
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order);
  for (const section of relevant) take(section);

  // 3. Whatever else fits, in the general-purpose order.
  for (const section of [...optional].sort((a, b) => a.order - b.order))
    take(section);

  // Keep the sections in the order the original prompt has them.
  const body = optional.filter((s) => chosen.has(s)).map((s) => s.text);
  const omitted = optional.filter((s) => !chosen.has(s)).map((s) => s.heading);
  const guidelineStart = fixed.findIndex((p) =>
    p.startsWith('## Guidelines for Responses')
  );
  const head = guidelineStart === -1 ? fixed : fixed.slice(0, guidelineStart);
  const rules = guidelineStart === -1 ? [] : fixed.slice(guidelineStart);
  const note =
    omitted.length > 0
      ? `## Note\nOnly part of Tyler's background is included above. If the visitor asks about something that is not covered here (${
          omitted.filter((h) => !h.startsWith('Hobby project:')).join(', ') ||
          'other hobby projects'
        }), say you can go into that if they ask about it directly, rather than guessing.`
      : '';

  const system = [...head, ...body, hobbyIndex, ...rules, note]
    .filter(Boolean)
    .join('\n\n')
    .concat(userContext);

  return {
    messages: [
      { role: 'system', content: system },
      ...history,
      ...(latest ? [latest] : []),
    ],
    included: optional.filter((s) => chosen.has(s)).map((s) => s.heading),
    estimatedTokens: used,
  };
}
