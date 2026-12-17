import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Terminal,
  Cpu,
  Sparkles,
  ArrowLeftRight,
  Copy,
  Check,
  Download,
  Layers,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { VisualDNA } from '../types/layout';
import { generateUniqueSlide } from '../engine/layoutGenerator';
import { createDefaultContextSpec } from '../engine/contentBank';
import { mirrorElementsHorizontal } from '../engine/canvasMetrics';
import { loadAnyGoogleFont } from '../engine/googleFontsCatalog';
import { SlideCanvas } from './SlideCanvas';

type DocsSection = 'getting-started' | 'installation' | 'mcp' | 'skill' | 'rtl';
type McpClientTab = 'claude' | 'cursor' | 'vscode' | 'windsurf';

interface DocsHubProps {
  deckDNA: VisualDNA;
  onJumpToStudio: () => void;
}

const DOC_NAV: {
  id: DocsSection;
  label: string;
  path: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'getting-started', label: 'Getting Started', path: '/getting-started', Icon: BookOpen },
  { id: 'installation', label: 'Installation & Patterns', path: '/installation', Icon: Terminal },
  { id: 'mcp', label: 'MCP Server', path: '/mcp', Icon: Cpu },
  { id: 'skill', label: 'Agent Skill', path: '/skill', Icon: Sparkles },
  { id: 'rtl', label: 'RTL Support', path: '/rtl', Icon: ArrowLeftRight },
];

const MCP_TOOLS = [
  {
    name: 'list_patterns',
    desc: 'Browse and filter curated presentation patterns by archetype, structure (editorial/bento), or tag.',
  },
  {
    name: 'get_pattern',
    desc: 'Fetch full mathematical topology rules, geometry specs, and metadata for a specific pattern ID.',
  },
  {
    name: 'recommend_deck',
    desc: 'Generate a recommended multi-slide narrative arc (modula_deck_v1 JSON) for any topic & LTR/RTL language.',
  },
  {
    name: 'get_design_tokens',
    desc: 'Retrieve 60-30-10 color systems, Google Font pairings, corner radii, and spacing grids by aesthetic.',
  },
  {
    name: 'validate_deck_json',
    desc: 'Validate AI-generated modula_deck_v1 payloads before importing into Modula Studio or exporting.',
  },
];

const MCP_SNIPPETS: Record<McpClientTab, { label: string; code: string }> = {
  claude: {
    label: 'Claude Code',
    code: `# Stage 1 — Local Stdio MCP (Free, Zero Backend)
claude mcp add modula-mcp -- node mcp/server.mjs

# Stage 2 — Future Commercial Hosted MCP (Drop-in Swap)
claude mcp add --transport http modula-mcp https://api.modula.design/mcp \\
  --header "Authorization: Bearer YOUR_MODULA_LICENSE_KEY"`,
  },
  cursor: {
    label: 'Cursor',
    code: `{
  "mcpServers": {
    "modula-mcp": {
      "command": "node",
      "args": ["./mcp/server.mjs"],
      "env": {
        "MODULA_REGISTRY_URL": "https://mmaulana18.github.io/LayX/registry/index.json"
      }
    }
  }
}`,
  },
  vscode: {
    label: 'VS Code',
    code: `{
  "servers": {
    "modula-mcp": {
      "type": "stdio",
      "command": "node",
      "args": ["mcp/server.mjs"]
    }
  }
}`,
  },
  windsurf: {
    label: 'Windsurf',
    code: `{
  "mcpServers": {
    "modula-mcp": {
      "command": "node",
      "args": ["mcp/server.mjs"]
    }
  }
}`,
  },
};

const SKILL_PREVIEW = `---
name: modula-presentation-system
description: Design and compile editorial presentation decks, bento grids, data visualizations, and RTL layouts using Modula.
---

# Modula Presentation System Skill
- Registry: https://mmaulana18.github.io/LayX/registry/index.json
- Grid: 8px baseline, 60-30-10 color discipline, WCAG AA/AAA contrast
- Export targets: Figma Editable SVG, Native PPTX, High-Res PNG, Print PDF, Local HTML
- Supports LTR & RTL (Cairo / IBM Plex Sans Arabic) + Custom SVG Data Charts`;

export const DocsHub: React.FC<DocsHubProps> = ({ deckDNA, onJumpToStudio }) => {
  const [section, setSection] = useState<DocsSection>('getting-started');
  const [mcpClient, setMcpClient] = useState<McpClientTab>('claude');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [rtlDemoDir, setRtlDemoDir] = useState<'ltr' | 'rtl'>('rtl');

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  // Interactive Live LTR <-> RTL slide preview for the RTL documentation page
  const rtlPreviewSlide = useMemo(() => {
    if (rtlDemoDir === 'rtl') {
      loadAnyGoogleFont('Cairo');
    }
    const base = generateUniqueSlide(
      {
        canvasMode: 'presentation',
        archetype: 'cover',
        structure: 'bento',
        proportionSystem: 'golden',
        bentoCount: 4,
        bentoHeader: 'top',
        focalPreference: 'typography',
        contextSpec: {
          ...createDefaultContextSpec(),
          customTitle:
            rtlDemoDir === 'rtl'
              ? 'نظام تصميم العروض التقديمية المعياري'
              : 'Modular Editorial Presentation System',
        },
        dna: {
          ...deckDNA,
          headingFont: rtlDemoDir === 'rtl' ? 'Cairo' : deckDNA.headingFont,
          bodyFont: rtlDemoDir === 'rtl' ? 'Cairo' : deckDNA.bodyFont,
        },
      },
      [],
      'rtl-docs-preview',
      false,
      4042
    );

    if (rtlDemoDir === 'rtl') {
      return {
        ...base,
        direction: 'rtl' as const,
        elements: mirrorElementsHorizontal(base.elements, 1920, 'rtl'),
      };
    }
    return { ...base, direction: 'ltr' as const };
  }, [deckDNA, rtlDemoDir]);

  const CodeBlock: React.FC<{ id: string; title?: string; code: string }> = ({
    id,
    title,
    code,
  }) => (
    <div className="rounded-lg border border-border bg-subtle overflow-hidden">
      <div className="px-3.5 py-2 border-b border-border flex items-center justify-between bg-surface">
        <span className="font-studio-mono text-[11px] font-medium text-fg-muted">
          {title || 'Command / JSON'}
        </span>
        <button
          type="button"
          onClick={() => handleCopy(id, code)}
          className="h-6 px-2 rounded border border-border bg-bg hover:border-fg text-[11px] font-medium text-fg flex items-center gap-1 transition-colors"
        >
          {copiedId === id ? (
            <>
              <Check className="w-3 h-3 text-success" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3.5 text-[12px] font-studio-mono text-fg overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );

  return (
    <div className="flex-1 flex min-h-0 overflow-hidden bg-bg">
      {/* Left Docs Navigation Sidebar */}
      <aside className="w-[244px] shrink-0 border-r border-border bg-bg p-4 flex flex-col justify-between overflow-y-auto">
        <div className="space-y-4">
          <div className="px-2">
            <div className="font-studio-display text-[13px] font-bold text-fg">
              Modula Ecosystem
            </div>
            <p className="text-[11.5px] text-fg-subtle mt-0.5">
              Architecture, MCP, Skills &amp; RTL
            </p>
          </div>

          <nav className="space-y-1">
            {DOC_NAV.map(({ id, label, Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSection(id)}
                  className={`w-full h-9 px-2.5 rounded-md flex items-center gap-2.5 text-[12.5px] transition-colors ${
                    active
                      ? 'bg-surface border border-border text-fg font-semibold shadow-xs'
                      : 'text-fg-muted hover:text-fg hover:bg-subtle border border-transparent font-medium'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-border space-y-2">
          <button
            type="button"
            onClick={onJumpToStudio}
            className="w-full h-8.5 px-3 rounded-md bg-inverse text-inverse-fg text-[12px] font-medium hover:opacity-90 transition-opacity"
          >
            Open Studio Canvas
          </button>
          <a
            href="./registry/index.json"
            target="_blank"
            rel="noreferrer"
            className="w-full h-8 px-3 rounded-md border border-border bg-surface hover:border-fg text-fg text-[11.5px] font-medium flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>View registry/index.json</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </aside>

      {/* Main Documentation Content Area */}
      <main className="flex-1 overflow-y-auto px-8 lg:px-14 py-10">
        <div className="max-w-[820px] mx-auto space-y-8">
          {/* SECTION 1: GETTING STARTED */}
          {section === 'getting-started' && (
            <>
              <header className="space-y-2 pb-6 border-b border-border">
                <div className="font-studio-mono text-[11px] font-semibold text-select-text uppercase tracking-wider">
                  /getting-started
                </div>
                <h1 className="font-studio-display text-[30px] font-bold tracking-tight text-fg">
                  Getting Started with Modula
                </h1>
                <p className="text-[14.5px] text-fg-muted leading-relaxed">
                  Modula is a copy-and-export presentation design system built for designers,
                  founders, and AI coding agents. Every slide enforces 8px geometry, 60-30-10 color
                  harmony, WCAG AA/AAA contrast, and clean native vector exports to Figma, PPTX,
                  PDF, PNG, and offline HTML.
                </p>
              </header>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-border bg-surface space-y-1.5">
                  <div className="text-[13px] font-semibold text-fg">
                    1. Custom Canvas Sizes &amp; Ratios
                  </div>
                  <p className="text-[12.5px] text-fg-muted leading-relaxed">
                    Design for 16:9 decks, 4:3 reports, 1:1 social carousels, 4:5 LinkedIn slides,
                    9:16 stories, A4 documents, or exact custom dimensions in{' '}
                    <code className="font-studio-mono text-fg">px / pt / cm / mm</code>.
                  </p>
                </div>

                <div className="p-4 rounded-lg border border-border bg-surface space-y-1.5">
                  <div className="text-[13px] font-semibold text-fg">
                    2. Elastic Auto-Layout Canvas
                  </div>
                  <p className="text-[12.5px] text-fg-muted leading-relaxed">
                    Click any box to edit copy inline, adjust typography across all 1,700+ Google
                    Fonts, or drag any of 8 handles with <strong>Fix Auto Layout</strong> enabled so
                    neighboring shapes reflow automatically.
                  </p>
                </div>

                <div className="p-4 rounded-lg border border-border bg-surface space-y-1.5">
                  <div className="text-[13px] font-semibold text-fg">
                    3. Smart Data Viz &amp; Custom SVG Charts
                  </div>
                  <p className="text-[12.5px] text-fg-muted leading-relaxed">
                    Edit live tables for Bar, Line, Area, Donut, and Funnel charts—or upload your
                    own Figma SVG chart with automatic shape binding and palette synchronization.
                  </p>
                </div>

                <div className="p-4 rounded-lg border border-border bg-surface space-y-1.5">
                  <div className="text-[13px] font-semibold text-fg">
                    4. AI-Native MCP &amp; Agent Skill
                  </div>
                  <p className="text-[12.5px] text-fg-muted leading-relaxed">
                    Connect Claude Code, Cursor, VS Code, or Windsurf directly to Modula&rsquo;s
                    Pattern Registry via Model Context Protocol (MCP) and{' '}
                    <code className="font-studio-mono text-fg">SKILL.md</code>.
                  </p>
                </div>
              </div>
            </>
          )}

          {/* SECTION 2: INSTALLATION & EXPANDING THE PATTERN LIBRARY */}
          {section === 'installation' && (
            <>
              <header className="space-y-2 pb-6 border-b border-border">
                <div className="font-studio-mono text-[11px] font-semibold text-select-text uppercase tracking-wider">
                  /installation
                </div>
                <h1 className="font-studio-display text-[30px] font-bold tracking-tight text-fg">
                  Installation &amp; Expanding Your Pattern Library
                </h1>
                <p className="text-[14.5px] text-fg-muted leading-relaxed">
                  Modula runs 100% statically on GitHub Pages today with zero runtime backend costs,
                  while keeping a clean, extensible Pattern Registry so you can continuously add
                  new human-crafted layouts over time.
                </p>
              </header>

              <div className="space-y-3">
                <h2 className="font-studio-display text-[17px] font-semibold text-fg flex items-center gap-2">
                  <Layers className="w-4 h-4 text-select-text" />
                  <span>How to Add New Layouts to Your Library</span>
                </h2>
                <ol className="list-decimal pl-5 space-y-2 text-[13.5px] text-fg-muted leading-relaxed">
                  <li>
                    Compose and refine any layout inside <strong>Studio Canvas</strong> (adjust
                    boxes, typography, charts, and proportions).
                  </li>
                  <li>
                    Click <strong>Save Pattern</strong> in the bottom-left utility rail to download
                    a ready-to-use <code className="font-studio-mono text-fg">.pattern.json</code>{' '}
                    specification.
                  </li>
                  <li>
                    Append that spec into{' '}
                    <code className="font-studio-mono text-fg">src/engine/patternRegistry.ts</code>{' '}
                    (and <code className="font-studio-mono text-fg">public/registry/index.json</code>
                    ). Both the Pattern Library UI and the MCP server expose it immediately.
                  </li>
                </ol>
              </div>

              <CodeBlock
                id="install-pattern-json"
                title="Example Human-Crafted Pattern Spec"
                code={`{
  "id": "custom-executive-kpi-bento",
  "title": "Executive KPI + Chart Bento",
  "category": "infographic",
  "canvasMode": "presentation",
  "archetype": "infographic",
  "structure": "bento",
  "proportionSystem": "golden",
  "bentoCount": 5,
  "bentoHeader": "top",
  "tags": ["KPI", "Data Viz", "Bento", "Executive"]
}`}
              />

              <CodeBlock
                id="install-registry-fetch"
                title="Direct Static Registry Fetch (Zero Backend Required)"
                code={`curl -s https://mmaulana18.github.io/LayX/registry/index.json | jq '.patterns | length'`}
              />
            </>
          )}

          {/* SECTION 3: PROTOCOL-FIRST MCP SERVER */}
          {section === 'mcp' && (
            <>
              <header className="space-y-2 pb-6 border-b border-border">
                <div className="font-studio-mono text-[11px] font-semibold text-select-text uppercase tracking-wider">
                  /mcp
                </div>
                <h1 className="font-studio-display text-[30px] font-bold tracking-tight text-fg">
                  Modula MCP Server (Protocol-First)
                </h1>
                <p className="text-[14.5px] text-fg-muted leading-relaxed">
                  Connect AI coding assistants directly to Modula&rsquo;s pattern catalog, 60-30-10
                  design tokens, and deck validator. Built with a{' '}
                  <strong>Protocol-First architecture</strong>: free local stdio today, seamless
                  commercial HTTP + License Key upgrade tomorrow.
                </p>
              </header>

              {/* 5 Standard MCP Tools */}
              <div className="space-y-3">
                <h2 className="font-studio-display text-[17px] font-semibold text-fg">
                  5 Standard MCP Tools
                </h2>
                <div className="rounded-lg border border-border overflow-hidden divide-y divide-border bg-surface">
                  {MCP_TOOLS.map((tool) => (
                    <div
                      key={tool.name}
                      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4"
                    >
                      <code className="font-studio-mono text-[12px] font-semibold text-select-text sm:w-44 shrink-0">
                        {tool.name}
                      </code>
                      <span className="text-[12.5px] text-fg-muted">{tool.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Client Config Switcher */}
              <div className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="font-studio-display text-[17px] font-semibold text-fg">
                    Client Setup
                  </h2>
                  <div className="flex items-center gap-1 p-0.5 bg-subtle rounded-md border border-border">
                    {(Object.keys(MCP_SNIPPETS) as McpClientTab[]).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setMcpClient(tab)}
                        className={`px-2.5 py-1 text-[11.5px] font-medium rounded transition-colors ${
                          mcpClient === tab
                            ? 'bg-surface text-fg shadow-xs'
                            : 'text-fg-muted hover:text-fg'
                        }`}
                      >
                        {MCP_SNIPPETS[tab].label}
                      </button>
                    ))}
                  </div>
                </div>
                <CodeBlock
                  id={`mcp-${mcpClient}`}
                  title={`${MCP_SNIPPETS[mcpClient].label} Configuration`}
                  code={MCP_SNIPPETS[mcpClient].code}
                />
              </div>

              {/* Future Commercial Backend Migration Blueprint */}
              <div className="p-4 rounded-lg border border-border bg-surface space-y-2">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-fg">
                  <ShieldCheck className="w-4 h-4 text-success" />
                  <span>Future Launch Upgrade Path (Stage 1 → Stage 2)</span>
                </div>
                <p className="text-[12.5px] text-fg-muted leading-relaxed">
                  Because the 5 tool contracts and JSON schemas in{' '}
                  <code className="font-studio-mono text-fg">mcp/server.mjs</code> are already
                  standardized, launching your commercial backend later only requires hosting the
                  exact same tool handlers behind a Streamable HTTP endpoint (
                  <code className="font-studio-mono text-fg">POST /mcp</code>) with Bearer License
                  Key validation—zero breaking changes for users or AI agents.
                </p>
              </div>
            </>
          )}

          {/* SECTION 4: AGENT SKILL */}
          {section === 'skill' && (
            <>
              <header className="space-y-2 pb-6 border-b border-border">
                <div className="font-studio-mono text-[11px] font-semibold text-select-text uppercase tracking-wider">
                  /skill
                </div>
                <h1 className="font-studio-display text-[30px] font-bold tracking-tight text-fg">
                  Modula Agent Skill (<code className="font-studio-mono">SKILL.md</code>)
                </h1>
                <p className="text-[14.5px] text-fg-muted leading-relaxed">
                  Teach Claude Code, Codex, Cursor, and Windsurf Modula&rsquo;s exact layout
                  grammar, 60-30-10 color tokens, RTL mirroring, and{' '}
                  <code className="font-studio-mono text-fg">modula_deck_v1</code> output schema in
                  a single command.
                </p>
              </header>

              <CodeBlock
                id="skill-cli"
                title="Install Modula Skill"
                code={`npx skills add mmaulana18/LayX`}
              />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-studio-display text-[16px] font-semibold text-fg">
                    SKILL.md Reference
                  </h2>
                  <a
                    href="./SKILL.md"
                    download="SKILL.md"
                    className="h-7.5 px-2.5 rounded-md border border-border bg-surface hover:border-fg text-[11.5px] font-medium text-fg flex items-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download SKILL.md</span>
                  </a>
                </div>
                <CodeBlock id="skill-preview" title="public/SKILL.md" code={SKILL_PREVIEW} />
              </div>
            </>
          )}

          {/* SECTION 5: RTL SUPPORT (WITH LIVE INTERACTIVE SLIDE PREVIEW) */}
          {section === 'rtl' && (
            <>
              <header className="space-y-2 pb-6 border-b border-border">
                <div className="font-studio-mono text-[11px] font-semibold text-select-text uppercase tracking-wider">
                  /rtl
                </div>
                <h1 className="font-studio-display text-[30px] font-bold tracking-tight text-fg">
                  Right-to-Left (RTL) Presentation Support
                </h1>
                <p className="text-[14.5px] text-fg-muted leading-relaxed">
                  Modula mirrors slide element coordinates mathematically (
                  <code className="font-studio-mono text-fg">x&apos; = W - (x + w)</code>), switches
                  writing direction to <code className="font-studio-mono text-fg">dir=&quot;rtl&quot;</code>,
                  loads Arabic Google Fonts (<code className="font-studio-mono text-fg">Cairo</code>,{' '}
                  <code className="font-studio-mono text-fg">IBM Plex Sans Arabic</code>), and syncs
                  RTL flags into Figma SVG, HTML, PDF, and native PowerPoint PPTX exports.
                </p>
              </header>

              {/* Interactive Live LTR <-> RTL Switcher Preview */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-studio-display text-[16px] font-semibold text-fg">
                    Live Direction Preview
                  </h2>
                  <div className="flex items-center gap-1 p-0.5 bg-subtle rounded-md border border-border">
                    <button
                      type="button"
                      onClick={() => setRtlDemoDir('ltr')}
                      className={`px-3 py-1 text-[11.5px] font-medium rounded transition-colors ${
                        rtlDemoDir === 'ltr'
                          ? 'bg-surface text-fg shadow-xs'
                          : 'text-fg-muted hover:text-fg'
                      }`}
                    >
                      LTR (English)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRtlDemoDir('rtl')}
                      className={`px-3 py-1 text-[11.5px] font-medium rounded transition-colors ${
                        rtlDemoDir === 'rtl'
                          ? 'bg-surface text-fg shadow-xs'
                          : 'text-fg-muted hover:text-fg'
                      }`}
                    >
                      RTL (العربية)
                    </button>
                  </div>
                </div>

                <div className="rounded-lg overflow-hidden border border-border shadow-md bg-surface">
                  <SlideCanvas slide={rtlPreviewSlide} interactive={false} />
                </div>
              </div>

              <CodeBlock
                id="rtl-json"
                title="RTL Slide Configuration in Modula"
                code={`{
  "direction": "rtl",
  "headingFont": "Cairo",
  "bodyFont": "IBM Plex Sans Arabic",
  "dimensions": { "width": 1920, "height": 1080, "unit": "px", "ratioLabel": "16:9" }
}`}
              />
            </>
          )}
        </div>
      </main>
    </div>
  );
};
