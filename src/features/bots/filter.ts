import type { BotDefinition, BotType } from './catalog';

export interface BotFilter {
  type: BotType | 'all';
  /** Only bots with a verified physical path (build guide or deployment). */
  hardware: boolean;
  text: string;
}

export const DEFAULT_BOT_FILTER: BotFilter = { type: 'all', hardware: false, text: '' };

export function filterBots(bots: readonly BotDefinition[], f: BotFilter): BotDefinition[] {
  const words = f.text.toLowerCase().split(/\s+/).filter(Boolean);
  return bots.filter((b) => {
    if (f.type !== 'all' && b.type !== f.type) return false;
    if (f.hardware && b.hardware.status !== 'hardware-deployment' && b.hardware.status !== 'build-guide') return false;
    const hay = [b.slug, b.purpose, b.overview, b.realWorldUse, b.type].join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
