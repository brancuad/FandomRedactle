import { FandomConfig } from '../types';

export const SUPPORTED_FANDOMS: FandomConfig[] = [
  {
    id: 'atla',
    name: 'Avatar (ATLA)',
    icon: '气',
    apiDomain: 'avatar.fandom.com',
    themeBadge: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    tagline: 'Water. Earth. Fire. Air. The complete lore encyclopedia.'
  },
  {
    id: 'bbus',
    name: 'Big Brother (US)',
    icon: '👁️',
    apiDomain: 'bigbrother.fandom.com',
    themeBadge: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30',
    tagline: 'Expect the unexpected. Houseguests, blindsides, and seasons (US).'
  },
  {
    id: 'bbcan',
    name: 'Big Brother Canada',
    icon: '🍁',
    apiDomain: 'bigbrother.fandom.com',
    themeBadge: 'bg-red-500/10 text-red-400 border-red-500/30',
    tagline: 'The Great White North house. Houseguests, twists, and seasons (BBCAN).'
  },
  {
    id: 'pokemon',
    name: 'Pokémon',
    icon: '⚡',
    apiDomain: 'pokemon.fandom.com',
    themeBadge: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
    tagline: "Gotta catch 'em all! Creatures, trainers, and regions."
  },
  {
    id: 'kingdomhearts',
    name: 'Kingdom Hearts',
    icon: '🗝️',
    apiDomain: 'kingdomhearts.fandom.com',
    themeBadge: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
    tagline: 'May your heart be your guiding key. Lore, Keyblades, and worlds.'
  },
  {
    id: 'finalfantasy',
    name: 'Final Fantasy',
    icon: '⚔️',
    apiDomain: 'finalfantasy.fandom.com',
    themeBadge: 'bg-blue-600/10 text-blue-400 border-blue-500/30',
    tagline: 'Crystals, summons, chocobos, and legendary heroes.'
  },
  {
    id: 'amazingrace',
    name: 'The Amazing Race',
    icon: '✈️',
    apiDomain: 'amazingrace.fandom.com',
    themeBadge: 'bg-amber-600/10 text-amber-400 border-amber-600/30',
    tagline: 'The world is waiting for you. Detours, Roadblocks, and Pit Stops.'
  },
  {
    id: 'broadway',
    name: 'Broadway',
    icon: '🎭',
    apiDomain: 'en.wikipedia.org',
    sourceType: 'wikipedia',
    themeBadge: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
    tagline: 'The bright lights of theatre: musicals, legends, and showstoppers.'
  },
  {
    id: 'disney',
    name: 'Disney',
    icon: '🏰',
    apiDomain: 'en.wikipedia.org',
    sourceType: 'wikipedia',
    themeBadge: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
    tagline: 'When you wish upon a star. Animated classics, Pixar, and legends.'
  },
  {
    id: 'glee',
    name: 'Glee',
    icon: '🎤',
    apiDomain: 'glee.fandom.com',
    themeBadge: 'bg-red-500/10 text-red-400 border-red-500/30',
    tagline: "Don't Stop Believin'. New Directions, showstoppers, slushies, and McKinley High."
  },
  {
    id: 'dragonage',
    name: 'Dragon Age',
    icon: '🐉',
    apiDomain: 'dragonage.fandom.com',
    themeBadge: 'bg-red-700/10 text-red-400 border-red-600/30',
    tagline: 'In War, Victory. In Peace, Vigilance. In Death, Sacrifice. The complete Thedas lore.'
  },
  {
    id: 'onceuponatime',
    name: 'Once Upon a Time',
    icon: '📖',
    apiDomain: 'onceuponatime.fandom.com',
    themeBadge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    tagline: 'All magic comes with a price. Fairy tales, curses, and Storybrooke lore.'
  },
  {
    id: 'powerrangers',
    name: 'Power Rangers',
    icon: '🦸',
    apiDomain: 'powerrangers.fandom.com',
    themeBadge: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
    tagline: "It's Morphin Time! Rangers, Megazords, villains, and every era of RangerWiki."
  }
];
