export interface ChallengeTestCase {
  id: string;
  label: string;
  args: unknown[];
  expected: unknown;
}

export interface SvgLayerDef {
  id: string;
  name: string;
  kind: 'backdrop' | 'landscape' | 'character' | 'prop' | 'caption';
  visible: boolean;
  color: string;
  secondaryColor?: string;
  text?: string;
}

export interface StoryChallenge {
  id: string;
  number: number;
  title: string;
  chapterName: string;
  concept: string;
  difficulty: 'Beginner' | 'Easy' | 'Intermediate';
  xp: number;
  estimatedMinutes: number;
  imageUrl?: string;
  accentHex: string;
  storyText: string;
  objective: string;
  functionName: string;
  params: string[];
  starterCode: string;
  solutionCode: string;
  quickSnippets: string[];
  tests: ChallengeTestCase[];
  sceneCaption: string;
  defaultLayers: SvgLayerDef[];
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  xpBonus: number;
  icon: 'lantern' | 'compass' | 'clock' | 'layers' | 'sparkles' | 'trophy';
}

export interface PeerLeaderboardRow {
  uid: string;
  displayName: string;
  avatarInitial: string;
  xp: number;
  solvedCount: number;
  streak: number;
  badgesCount: number;
  isCommunitySeed?: boolean;
}

export const HERO_IMAGE_URL = './src/assets/images/hero_storycode_journey_1797913880853.jpg';

export const BADGE_DEFS: BadgeDef[] = [
  {
    id: 'first-light',
    title: 'First Light',
    description: 'Pass your first unique story challenge.',
    xpBonus: 50,
    icon: 'lantern',
  },
  {
    id: 'logic-explorer',
    title: 'Logic Explorer',
    description: 'Complete 4 unique story chapters.',
    xpBonus: 100,
    icon: 'compass',
  },
  {
    id: 'track-master',
    title: 'Track Master',
    description: 'Finish all 4 chapters in any single language track.',
    xpBonus: 150,
    icon: 'trophy',
  },
  {
    id: 'clean-thinker',
    title: 'Clean Thinker',
    description: 'Score 75%+ clarity on a rubric check.',
    xpBonus: 75,
    icon: 'sparkles',
  },
  {
    id: 'scene-artist',
    title: 'Scene Artist',
    description: 'Customize or export a layered story scene.',
    xpBonus: 50,
    icon: 'layers',
  },
  {
    id: 'streak-keeper',
    title: 'Streak Keeper',
    description: 'Reach a 2-challenge winning streak.',
    xpBonus: 60,
    icon: 'clock',
  },
  {
    id: 'harbor-captain',
    title: 'Polyglot Voyager',
    description: 'Complete 10 or more unique story chapters.',
    xpBonus: 200,
    icon: 'trophy',
  },
  {
    id: 'polyglot-coder',
    title: 'Polyglot Coder',
    description: 'Solve unique chapters in 2 or more languages.',
    xpBonus: 120,
    icon: 'compass',
  },
];

export const COMMUNITY_PEERS: PeerLeaderboardRow[] = [
  {
    uid: 'peer-ananya',
    displayName: 'Ananya K.',
    avatarInitial: 'AK',
    xp: 980,
    solvedCount: 6,
    streak: 9,
    badgesCount: 5,
    isCommunitySeed: true,
  },
  {
    uid: 'peer-diego',
    displayName: 'Diego M.',
    avatarInitial: 'DM',
    xp: 740,
    solvedCount: 5,
    streak: 6,
    badgesCount: 4,
    isCommunitySeed: true,
  },
  {
    uid: 'peer-priya',
    displayName: 'Priya S.',
    avatarInitial: 'PS',
    xp: 560,
    solvedCount: 4,
    streak: 4,
    badgesCount: 3,
    isCommunitySeed: true,
  },
  {
    uid: 'peer-noah',
    displayName: 'Noah T.',
    avatarInitial: 'NT',
    xp: 310,
    solvedCount: 2,
    streak: 3,
    badgesCount: 2,
    isCommunitySeed: true,
  },
  {
    uid: 'peer-mei',
    displayName: 'Mei L.',
    avatarInitial: 'ML',
    xp: 180,
    solvedCount: 1,
    streak: 2,
    badgesCount: 1,
    isCommunitySeed: true,
  },
];
