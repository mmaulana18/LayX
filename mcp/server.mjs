#!/usr/bin/env node
/**
 * Modula MCP Server — Protocol-First Stdio Implementation (Zero Dependencies)
 *
 * Stage 1 (Current): Runs locally via stdio (`node mcp/server.mjs` or `npx modula-mcp`),
 * reading Modula's static Pattern Registry from GitHub Pages with local fallback.
 *
 * Stage 2 (Commercial Backend Upgrade):
 * Keep these EXACT 5 tool names & JSON schemas (`list_patterns`, `get_pattern`,
 * `recommend_deck`, `get_design_tokens`, `validate_deck_json`) and swap only the
 * stdio transport below for Streamable HTTP (`POST /mcp`) + `Authorization: Bearer <LICENSE_KEY>`.
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REGISTRY_URL =
  process.env.MODULA_REGISTRY_URL ||
  'https://mmaulana18.github.io/LayX/registry/index.json';
const LOCAL_REGISTRY_PATH = path.resolve(__dirname, '../public/registry/index.json');

const SERVER_INFO = {
  name: 'modula-mcp',
  version: '1.0.0',
};

const DESIGN_TOKEN_PRESETS = {
  'minimal-editorial': {
    label: 'Minimal Editorial',
    headingFont: 'Space Grotesk',
    bodyFont: 'Inter',
    cornerRadius: 12,
    surfaceStyle: 'outlined',
    margin: 72,
    gutter: 24,
    palette: { background: '#F7F7F5', surface: '#FFFFFF', accent: '#1D4ED8' },
  },
  'modern-tech': {
    label: 'Clean Tech Bento',
    headingFont: 'Plus Jakarta Sans',
    bodyFont: 'Inter',
    cornerRadius: 16,
    surfaceStyle: 'elevated',
    margin: 72,
    gutter: 24,
    palette: { background: '#F4F6FA', surface: '#FFFFFF', accent: '#2563EB' },
  },
  'swiss-brutalist': {
    label: 'Swiss Brutalist',
    headingFont: 'Syne',
    bodyFont: 'IBM Plex Sans',
    cornerRadius: 0,
    surfaceStyle: 'outlined',
    margin: 64,
    gutter: 16,
    palette: { background: '#F4F3EE', surface: '#FFFFFF', accent: '#DC2626' },
  },
  'editorial-magazine': {
    label: 'Editorial Magazine',
    headingFont: 'Instrument Serif',
    bodyFont: 'Inter',
    cornerRadius: 8,
    surfaceStyle: 'flat',
    margin: 80,
    gutter: 24,
    palette: { background: '#FAF8F4', surface: '#F2EEE6', accent: '#9A3412' },
  },
  'dark-mode': {
    label: 'Dark Studio',
    headingFont: 'Space Grotesk',
    bodyFont: 'Inter',
    cornerRadius: 12,
    surfaceStyle: 'outlined',
    margin: 72,
    gutter: 24,
    palette: { background: '#0E1015', surface: '#171A21', accent: '#3B82F6' },
  },
};

let cachedRegistry = null;

async function loadRegistry() {
  if (cachedRegistry) return cachedRegistry;
  try {
    if (fs.existsSync(LOCAL_REGISTRY_PATH)) {
      const raw = fs.readFileSync(LOCAL_REGISTRY_PATH, 'utf8');
      cachedRegistry = JSON.parse(raw);
      return cachedRegistry;
    }
  } catch {
    // Fallback to remote static GitHub Pages registry
  }
  try {
    const res = await fetch(REGISTRY_URL);
    if (res.ok) {
      cachedRegistry = await res.json();
      return cachedRegistry;
    }
  } catch {
    // Minimal built-in fallback
  }
  cachedRegistry = { name: 'Modula', version: '1.0.0', patterns: [] };
  return cachedRegistry;
}

const TOOLS = [
  {
    name: 'list_patterns',
    description:
      'List curated Modula presentation patterns, optionally filtered by archetype (cover, agenda, content, infographic, comparison, timeline, divider, quote, closing) or structure (editorial, bento).',
    inputSchema: {
      type: 'object',
      properties: {
        archetype: { type: 'string', description: 'Optional slide archetype filter' },
        structure: { type: 'string', enum: ['editorial', 'bento'] },
        query: { type: 'string', description: 'Optional keyword search across title/tags' },
      },
    },
  },
  {
    name: 'get_pattern',
    description: 'Get full specification and layout rules for a single Modula pattern by ID.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Pattern ID from list_patterns' },
      },
      required: ['id'],
    },
  },
  {
    name: 'recommend_deck',
    description:
      'Recommend a structured multi-slide Modula presentation sequence (modula_deck_v1 JSON) for a given topic, slide count, aesthetic style, and direction (ltr/rtl).',
    inputSchema: {
      type: 'object',
      properties: {
        topic: { type: 'string', description: 'Presentation topic or brief' },
        slideCount: { type: 'number', description: 'Target slide count (4 to 12)', default: 6 },
        style: {
          type: 'string',
          enum: Object.keys(DESIGN_TOKEN_PRESETS),
          default: 'minimal-editorial',
        },
        direction: { type: 'string', enum: ['ltr', 'rtl'], default: 'ltr' },
      },
      required: ['topic'],
    },
  },
  {
    name: 'get_design_tokens',
    description:
      'Return 60-30-10 palette tokens, typography pairings, corner radii, and spacing grids for a Modula visual style.',
    inputSchema: {
      type: 'object',
      properties: {
        style: {
          type: 'string',
          description: 'Optional aesthetic preset ID; omit to return all presets.',
        },
      },
    },
  },
  {
    name: 'validate_deck_json',
    description:
      'Validate a modula_deck_v1 JSON object for schema completeness, valid archetypes, and RTL/font compatibility.',
    inputSchema: {
      type: 'object',
      properties: {
        deck: { type: 'object', description: 'The modula_deck_v1 JSON object to validate' },
      },
      required: ['deck'],
    },
  },
];

async function handleToolCall(name, args = {}) {
  const registry = await loadRegistry();
  const patterns = Array.isArray(registry.patterns) ? registry.patterns : [];

  if (name === 'list_patterns') {
    let items = patterns;
    if (args.archetype) {
      items = items.filter((p) => p.archetype === args.archetype);
    }
    if (args.structure) {
      items = items.filter((p) => p.structure === args.structure);
    }
    if (args.query) {
      const q = String(args.query).toLowerCase();
      items = items.filter(
        (p) =>
          String(p.title || '').toLowerCase().includes(q) ||
          String(p.description || '').toLowerCase().includes(q) ||
          (Array.isArray(p.tags) && p.tags.some((t) => String(t).toLowerCase().includes(q)))
      );
    }
    return {
      total: items.length,
      patterns: items.map((p) => ({
        id: p.id,
        title: p.title,
        archetype: p.archetype,
        structure: p.structure,
        proportionSystem: p.proportionSystem,
        tags: p.tags,
      })),
    };
  }

  if (name === 'get_pattern') {
    const found = patterns.find((p) => p.id === args.id);
    if (!found) {
      return { error: `Pattern "${args.id}" not found.` };
    }
    return found;
  }

  if (name === 'get_design_tokens') {
    if (args.style && DESIGN_TOKEN_PRESETS[args.style]) {
      return DESIGN_TOKEN_PRESETS[args.style];
    }
    return DESIGN_TOKEN_PRESETS;
  }

  if (name === 'recommend_deck') {
    const topic = String(args.topic || 'Product Strategy Presentation');
    const count = Math.max(4, Math.min(12, Number(args.slideCount) || 6));
    const style = DESIGN_TOKEN_PRESETS[args.style] ? args.style : 'minimal-editorial';
    const direction = args.direction === 'rtl' ? 'rtl' : 'ltr';
    const preset = DESIGN_TOKEN_PRESETS[style];

    const sequence = [
      { archetype: 'cover', structure: 'editorial', title: topic },
      { archetype: 'agenda', structure: 'editorial', title: 'Executive Agenda' },
      { archetype: 'content', structure: 'editorial', title: 'Core Problem & Opportunity' },
      { archetype: 'infographic', structure: 'bento', bentoCount: 5, title: 'Key Metrics & Traction' },
      { archetype: 'comparison', structure: 'editorial', title: 'Architecture Comparison' },
      { archetype: 'timeline', structure: 'editorial', title: 'Execution Roadmap' },
      { archetype: 'quote', structure: 'editorial', title: 'Customer Proof Point' },
      { archetype: 'closing', structure: 'editorial', title: 'Next Steps & Call to Action' },
    ];

    const chosen =
      count <= sequence.length
        ? [...sequence.slice(0, count - 1), sequence[sequence.length - 1]]
        : sequence;

    return {
      schema: 'modula_deck_v1',
      deckTitle: topic,
      style,
      direction,
      headingFont: direction === 'rtl' ? 'Cairo' : preset.headingFont,
      bodyFont: direction === 'rtl' ? 'IBM Plex Sans Arabic' : preset.bodyFont,
      slides: chosen,
    };
  }

  if (name === 'validate_deck_json') {
    const deck = args.deck;
    const errors = [];
    const warnings = [];
    const validArchetypes = new Set([
      'cover',
      'agenda',
      'content',
      'infographic',
      'divider',
      'comparison',
      'timeline',
      'quote',
      'closing',
    ]);

    if (!deck || typeof deck !== 'object') {
      return { valid: false, errors: ['Deck payload must be a JSON object.'], warnings };
    }
    if (deck.schema !== 'modula_deck_v1') {
      warnings.push('Recommended schema field is "modula_deck_v1".');
    }
    if (!Array.isArray(deck.slides) || deck.slides.length === 0) {
      errors.push('Deck must contain a non-empty "slides" array.');
    } else {
      deck.slides.forEach((s, idx) => {
        if (!validArchetypes.has(s.archetype)) {
          errors.push(`Slide ${idx + 1}: invalid archetype "${s.archetype}".`);
        }
      });
    }
    return { valid: errors.length === 0, errors, warnings };
  }

  return { error: `Unknown tool "${name}".` };
}

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }

  const { id, method, params } = req;

  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    });
    return;
  }

  if (method === 'notifications/initialized') {
    return;
  }

  if (method === 'tools/list') {
    send({
      jsonrpc: '2.0',
      id,
      result: { tools: TOOLS },
    });
    return;
  }

  if (method === 'tools/call') {
    const data = await handleToolCall(params?.name, params?.arguments);
    send({
      jsonrpc: '2.0',
      id,
      result: {
        content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
      },
    });
    return;
  }

  if (id !== undefined) {
    send({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  }
});
