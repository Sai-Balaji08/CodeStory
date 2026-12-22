import type { SvgLayerDef } from '../data/challenges';

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHex(color: string, fallback = '#059669'): string {
  return /^#[0-9a-fA-F]{3,8}$/.test(color.trim()) ? color.trim() : fallback;
}

export function toggleLayerVisibility(layers: SvgLayerDef[], layerId: string): SvgLayerDef[] {
  return layers.map((layer) =>
    layer.id === layerId ? { ...layer, visible: !layer.visible } : layer,
  );
}

export function moveLayerOrder(
  layers: SvgLayerDef[],
  layerId: string,
  direction: 'up' | 'down',
): SvgLayerDef[] {
  const idx = layers.findIndex((l) => l.id === layerId);
  if (idx === -1) return layers;
  const target = direction === 'up' ? idx + 1 : idx - 1;
  if (target < 0 || target >= layers.length) return layers;
  const copy = [...layers];
  const [item] = copy.splice(idx, 1);
  copy.splice(target, 0, item);
  return copy;
}

export function updateLayerColor(
  layers: SvgLayerDef[],
  layerId: string,
  color: string,
): SvgLayerDef[] {
  return layers.map((layer) =>
    layer.id === layerId ? { ...layer, color: safeHex(color, layer.color) } : layer,
  );
}

export function updateLayerText(
  layers: SvgLayerDef[],
  layerId: string,
  text: string,
): SvgLayerDef[] {
  return layers.map((layer) =>
    layer.id === layerId ? { ...layer, text: text.slice(0, 48) } : layer,
  );
}

export type SceneTheme =
  | 'arch'
  | 'bridge'
  | 'clock'
  | 'orchard'
  | 'lighthouse'
  | 'harbor'
  | 'lab'
  | 'mountain';

function resolveTheme(challengeId: string, theme?: SceneTheme): SceneTheme {
  if (theme) return theme;
  if (challengeId.includes('orchard') || challengeId.includes('market')) return 'orchard';
  if (challengeId.includes('lighthouse') || challengeId.includes('beacon')) return 'lighthouse';
  if (challengeId.includes('harbor') || challengeId.includes('ferry') || challengeId.includes('fleet')) return 'harbor';
  if (challengeId.includes('bridge') || challengeId.includes('train') || challengeId.includes('rail')) return 'bridge';
  if (challengeId.includes('clock') || challengeId.includes('vault') || challengeId.includes('gate-clock')) return 'clock';
  if (challengeId.includes('lab') || challengeId.includes('airlock') || challengeId.includes('sensor') || challengeId.includes('rover') || challengeId.includes('drone')) return 'lab';
  if (challengeId.includes('mountain') || challengeId.includes('ridge') || challengeId.includes('summit') || challengeId.includes('trail') || challengeId.includes('alpine')) return 'mountain';
  return 'arch';
}

function renderLayerContent(layer: SvgLayerDef, challengeId: string, theme: SceneTheme): string {
  const primary = safeHex(layer.color, '#059669');
  const secondary = safeHex(layer.secondaryColor ?? '#F59E0B', '#F59E0B');

  switch (layer.kind) {
    case 'backdrop':
      return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
        <defs>
          <linearGradient id="bg-${escapeXml(challengeId)}-${escapeXml(layer.id)}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${primary}" />
            <stop offset="100%" stop-color="${secondary}" />
          </linearGradient>
        </defs>
        <rect width="640" height="360" fill="url(#bg-${escapeXml(challengeId)}-${escapeXml(layer.id)})" />
        <circle cx="520" cy="78" r="34" fill="#FEF3C7" opacity="0.9" />
        <circle cx="110" cy="64" r="3" fill="#FFFFFF" opacity="0.7" />
        <circle cx="240" cy="48" r="2.5" fill="#FFFFFF" opacity="0.65" />
        <circle cx="380" cy="82" r="3" fill="#FFFFFF" opacity="0.7" />
      </g>`;

    case 'landscape':
      if (theme === 'orchard') {
        return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
          <path d="M0 245 Q160 190 320 235 T640 220 L640 360 L0 360 Z" fill="${primary}" />
          <path d="M0 285 Q210 245 420 278 T640 265 L640 360 L0 360 Z" fill="${secondary}" />
          <rect x="82" y="175" width="18" height="65" rx="4" fill="#78350F" />
          <circle cx="91" cy="155" r="34" fill="#22C55E" />
          <rect x="520" y="170" width="18" height="68" rx="4" fill="#78350F" />
          <circle cx="529" cy="150" r="36" fill="#15803D" />
        </g>`;
      }
      if (theme === 'lighthouse') {
        return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
          <path d="M0 265 Q160 245 320 268 T640 258 L640 360 L0 360 Z" fill="${secondary}" />
          <path d="M250 265 L390 265 L368 232 L272 232 Z" fill="#475569" />
          <path d="M294 232 L346 232 L334 118 L306 118 Z" fill="#F8FAFC" stroke="${primary}" stroke-width="3" />
          <rect x="300" y="102" width="40" height="18" rx="3" fill="${primary}" />
          <polygon points="296,102 344,102 320,76" fill="#DC2626" />
        </g>`;
      }
      if (theme === 'harbor') {
        return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
          <path d="M0 240 Q160 225 320 240 T640 232 L640 360 L0 360 Z" fill="${primary}" />
          <rect x="0" y="218" width="175" height="22" rx="4" fill="${secondary}" />
          <rect x="30" y="238" width="14" height="58" fill="#334155" />
          <rect x="132" y="238" width="14" height="58" fill="#334155" />
          <path d="M0 295 Q160 278 320 295 T640 288" stroke="#FFFFFF" stroke-width="3" fill="none" opacity="0.35" />
        </g>`;
      }
      if (theme === 'bridge') {
        return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
          <path d="M0 270 L180 270 L180 360 L0 360 Z" fill="${primary}" />
          <path d="M460 270 L640 270 L640 360 L460 360 Z" fill="${primary}" />
          <rect x="160" y="220" width="320" height="18" rx="4" fill="${secondary}" />
          <path d="M180 220 Q320 120 460 220" stroke="#F8FAFC" stroke-width="4" fill="none" opacity="0.85" />
          <line x1="250" y1="185" x2="250" y2="220" stroke="#F8FAFC" stroke-width="2.5" opacity="0.7" />
          <line x1="320" y1="168" x2="320" y2="220" stroke="#F8FAFC" stroke-width="2.5" opacity="0.7" />
          <line x1="390" y1="185" x2="390" y2="220" stroke="#F8FAFC" stroke-width="2.5" opacity="0.7" />
        </g>`;
      }
      if (theme === 'clock') {
        return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
          <path d="M0 250 Q200 180 360 230 T640 220 L640 360 L0 360 Z" fill="${primary}" />
          <circle cx="385" cy="200" r="88" fill="${secondary}" stroke="#F8FAFC" stroke-width="6" />
          <circle cx="385" cy="200" r="64" fill="none" stroke="#F59E0B" stroke-width="4" stroke-dasharray="10 8" />
          <line x1="385" y1="200" x2="385" y2="152" stroke="#F8FAFC" stroke-width="5" stroke-linecap="round" />
          <line x1="385" y1="200" x2="424" y2="212" stroke="#FDE047" stroke-width="4" stroke-linecap="round" />
        </g>`;
      }
      if (theme === 'lab') {
        return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
          <rect x="0" y="258" width="640" height="102" fill="${secondary}" />
          <rect x="260" y="128" width="290" height="142" rx="14" fill="${primary}" />
          <rect x="292" y="156" width="120" height="62" rx="8" fill="#0F172A" />
          <polyline points="304,198 326,180 348,194 374,168 398,186" stroke="#38BDF8" stroke-width="3.5" fill="none" stroke-linecap="round" />
          <circle cx="468" cy="176" r="14" fill="#38BDF8" opacity="0.85" />
          <circle cx="512" cy="176" r="14" fill="#F97316" opacity="0.85" />
        </g>`;
      }
      if (theme === 'mountain') {
        return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
          <polygon points="40,360 220,120 400,360" fill="${primary}" />
          <polygon points="240,360 440,95 620,360" fill="${secondary}" />
          <polygon points="440,95 392,158 426,152 444,170 468,148 488,160" fill="#F8FAFC" opacity="0.92" />
          <polygon points="220,120 185,172 214,162 232,178 255,168" fill="#F8FAFC" opacity="0.85" />
          <path d="M0 295 Q180 265 360 292 T640 282 L640 360 L0 360 Z" fill="#0F172A" opacity="0.35" />
        </g>`;
      }
      return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
        <path d="M0 248 Q180 185 360 238 T640 218 L640 360 L0 360 Z" fill="${primary}" />
        <path d="M210 280 L210 175 A110 110 0 0 1 430 175 L430 280 L388 280 L388 182 A68 68 0 0 0 252 182 L252 280 Z" fill="${secondary}" />
      </g>`;

    case 'character':
      return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
        <ellipse cx="195" cy="296" rx="34" ry="8" fill="#0F172A" opacity="0.22" />
        <rect x="178" y="220" width="34" height="56" rx="12" fill="${primary}" />
        <rect x="180" y="268" width="11" height="26" rx="4" fill="${secondary}" />
        <rect x="199" y="268" width="11" height="26" rx="4" fill="${secondary}" />
        <circle cx="195" cy="198" r="20" fill="#FDE68A" />
        <path d="M174 192 Q195 168 216 192 Z" fill="${secondary}" />
        <circle cx="189" cy="199" r="2.2" fill="#0F172A" />
        <circle cx="201" cy="199" r="2.2" fill="#0F172A" />
        <path d="M189 207 Q195 212 201 207" stroke="#0F172A" stroke-width="2" fill="none" stroke-linecap="round" />
      </g>`;

    case 'prop':
      if (theme === 'lighthouse') {
        return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
          <polygon points="338,110 640,56 640,164" fill="${primary}" opacity="0.34" />
          <polygon points="302,110 0,68 0,152" fill="${primary}" opacity="0.26" />
          <circle cx="320" cy="110" r="14" fill="${primary}" />
          <circle cx="320" cy="110" r="22" fill="${secondary}" opacity="0.25" />
        </g>`;
      }
      if (theme === 'harbor') {
        return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
          <polygon points="330,242 505,242 480,276 355,276" fill="${primary}" />
          <rect x="380" y="206" width="66" height="36" rx="6" fill="${secondary}" />
          <rect x="394" y="216" width="16" height="14" rx="2" fill="#0EA5E9" />
          <rect x="418" y="216" width="16" height="14" rx="2" fill="#0EA5E9" />
          <line x1="412" y1="184" x2="412" y2="206" stroke="#FFFFFF" stroke-width="4" />
          <circle cx="412" cy="180" r="6" fill="#FDE047" />
        </g>`;
      }
      if (theme === 'lab') {
        return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
          <rect x="328" y="228" width="132" height="30" rx="10" fill="${primary}" />
          <circle cx="358" cy="264" r="14" fill="#1E293B" stroke="${secondary}" stroke-width="4" />
          <circle cx="430" cy="264" r="14" fill="#1E293B" stroke="${secondary}" stroke-width="4" />
          <line x1="394" y1="196" x2="394" y2="228" stroke="#E2E8F0" stroke-width="4" />
          <circle cx="394" cy="190" r="9" fill="${secondary}" />
        </g>`;
      }
      if (theme === 'mountain') {
        return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
          <line x1="440" y1="54" x2="440" y2="96" stroke="#F8FAFC" stroke-width="4" />
          <polygon points="440,56 496,70 440,86" fill="${primary}" />
          <circle cx="145" cy="212" r="14" fill="${secondary}" opacity="0.9" />
          <circle cx="145" cy="212" r="24" fill="${secondary}" opacity="0.22" />
        </g>`;
      }
      return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
        <line x1="252" y1="168" x2="388" y2="168" stroke="#1E293B" stroke-width="2.5" />
        <circle cx="285" cy="192" r="15" fill="${primary}" />
        <circle cx="285" cy="192" r="24" fill="${primary}" opacity="0.22" />
        <circle cx="320" cy="198" r="17" fill="${secondary}" />
        <circle cx="320" cy="198" r="26" fill="${secondary}" opacity="0.22" />
        <circle cx="356" cy="192" r="15" fill="${primary}" />
        <circle cx="356" cy="192" r="24" fill="${primary}" opacity="0.22" />
      </g>`;

    case 'caption': {
      const label = escapeXml((layer.text ?? 'Story Scene').trim() || 'Story Scene');
      return `<g id="layer-${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}">
        <rect x="28" y="302" width="320" height="38" rx="10" fill="${primary}" opacity="0.88" />
        <text x="46" y="326" font-family="Plus Jakarta Sans, sans-serif" font-size="16" font-weight="600" fill="#FFFFFF">${label}</text>
      </g>`;
    }
  }
}

export function buildLayeredSvg(
  challengeId: string,
  layers: SvgLayerDef[],
  theme?: SceneTheme,
): string {
  const resolvedTheme = resolveTheme(challengeId, theme);
  const inner = layers
    .filter((l) => l.visible)
    .map((layer) => renderLayerContent(layer, challengeId, resolvedTheme))
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360" role="img" aria-label="Interactive layered story scene">\n  ${inner}\n</svg>`;
}
