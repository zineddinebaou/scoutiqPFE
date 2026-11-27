import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  AssignmentStatus,
  MatchVenue,
  PipelineStage,
  PlanTier,
  PreferredFoot,
  PriorityLevel,
  PrismaClient,
  RecommendationType,
  ScoutingMode,
  SubscriptionStatus,
} from '@prisma/client';
import bcrypt from 'bcrypt';

const DATA_SOURCE = 'SYNTHETIC_DEMO_SEED';

function loadDatabaseUrl(): string {
  if (!process.env.DATABASE_URL) {
    const envPath = resolve(import.meta.dirname, '../.env');
    if (existsSync(envPath)) {
      process.loadEnvFile(envPath);
    }
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is required to seed.');
  }
  return url;
}

interface RawStatSeed {
  appearances: number;
  starts: number;
  minutesPlayed: number;
  goals: number;
  assists: number;
  expectedGoals: number;
  expectedAssists: number;
  progressivePasses: number;
  progressiveCarries: number;
  pressures: number;
  interceptions: number;
  tacklesWon: number;
  aerialDuelsWon: number;
  aerialDuelsTotal: number;
}

interface PlayerSeedSpec {
  id: string;
  fullName: string;
  birthYear: number;
  birthMonth: number;
  birthDay: number;
  nationality: string;
  primaryPosition: 'CB' | 'LB' | 'RB' | 'CDM' | 'CM' | 'CAM' | 'RW' | 'LW' | 'ST';
  secondaryPositions: string[];
  heightCm: number;
  preferredFoot: PreferredFoot;
  clubId: string;
  competitionId: string;
  marketValueEur: number;
  contractYear: number;
  contractOffsetDays?: number | null;
  stats: RawStatSeed;
}

type PeerGroup = 'CB' | 'FB' | 'DM_CM' | 'AM_W' | 'ST';

function toPeerGroup(pos: PlayerSeedSpec['primaryPosition']): PeerGroup {
  if (pos === 'CB') return 'CB';
  if (pos === 'LB' || pos === 'RB') return 'FB';
  if (pos === 'CDM' || pos === 'CM') return 'DM_CM';
  if (pos === 'CAM' || pos === 'RW' || pos === 'LW') return 'AM_W';
  return 'ST';
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function computePer90(stats: RawStatSeed) {
  const nineties = stats.minutesPlayed / 90;
  const safeDiv = (val: number) => (nineties > 0 ? round2(val / nineties) : 0);
  const aerialWinPct =
    stats.aerialDuelsTotal > 0
      ? round2((stats.aerialDuelsWon / stats.aerialDuelsTotal) * 100)
      : 0;

  return {
    goalsPer90: safeDiv(stats.goals),
    assistsPer90: safeDiv(stats.assists),
    xgPer90: safeDiv(stats.expectedGoals),
    xaPer90: safeDiv(stats.expectedAssists),
    progressivePassesPer90: safeDiv(stats.progressivePasses),
    progressiveCarriesPer90: safeDiv(stats.progressiveCarries),
    pressuresPer90: safeDiv(stats.pressures),
    interceptionsPer90: safeDiv(stats.interceptions),
    tacklesWonPer90: safeDiv(stats.tacklesWon),
    aerialWinPct,
  };
}

function percentileRank(value: number, peerValues: number[]): number {
  if (peerValues.length <= 1) return 50;
  const below = peerValues.filter((v) => v < value).length;
  const equal = peerValues.filter((v) => v === value).length;
  const raw = ((below + 0.5 * (equal - 1)) / (peerValues.length - 1)) * 100;
  return Math.max(1, Math.min(99, Math.round(raw)));
}

const COMPETITIONS = [
  {
    id: 'seed-comp-alg-l1',
    name: 'Algerian Ligue Professionnelle 1',
    shortName: 'Ligue Pro 1',
    country: 'Algeria',
    tier: 1,
  },
  {
    id: 'seed-comp-caf-cl',
    name: 'CAF Champions League',
    shortName: 'CAF CL',
    country: 'Africa',
    tier: 1,
  },
  {
    id: 'seed-comp-tun-l1',
    name: 'Tunisian Ligue Professionnelle 1',
    shortName: 'Ligue 1 TN',
    country: 'Tunisia',
    tier: 1,
  },
] as const;

const CLUBS = [
  {
    id: 'seed-club-crb',
    name: 'CR Belouizdad',
    shortName: 'CRB',
    country: 'Algeria',
    competitionId: 'seed-comp-alg-l1',
  },
  {
    id: 'seed-club-mca',
    name: 'MC Alger',
    shortName: 'MCA',
    country: 'Algeria',
    competitionId: 'seed-comp-alg-l1',
  },
  {
    id: 'seed-club-usma',
    name: 'USM Alger',
    shortName: 'USMA',
    country: 'Algeria',
    competitionId: 'seed-comp-alg-l1',
  },
  {
    id: 'seed-club-jsk',
    name: 'JS Kabylie',
    shortName: 'JSK',
    country: 'Algeria',
    competitionId: 'seed-comp-alg-l1',
  },
  {
    id: 'seed-club-csc',
    name: 'CS Constantine',
    shortName: 'CSC',
    country: 'Algeria',
    competitionId: 'seed-comp-alg-l1',
  },
  {
    id: 'seed-club-pac',
    name: 'Paradou AC',
    shortName: 'PAC',
    country: 'Algeria',
    competitionId: 'seed-comp-alg-l1',
  },
  {
    id: 'seed-club-est',
    name: 'ES Tunis',
    shortName: 'EST',
    country: 'Tunisia',
    competitionId: 'seed-comp-tun-l1',
  },
] as const;

const PLAYERS: PlayerSeedSpec[] = [
  // CBs (4)
  {
    id: 'seed-player-01',
    fullName: 'Anis Boudjema',
    birthYear: 2004,
    birthMonth: 3,
    birthDay: 14,
    nationality: 'Algeria',
    primaryPosition: 'CB',
    secondaryPositions: ['LB'],
    heightCm: 187,
    preferredFoot: PreferredFoot.LEFT,
    clubId: 'seed-club-mca',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 950000,
    contractYear: 2028,
    stats: {
      appearances: 20,
      starts: 19,
      minutesPlayed: 1710,
      goals: 2,
      assists: 1,
      expectedGoals: 1.6,
      expectedAssists: 0.9,
      progressivePasses: 108,
      progressiveCarries: 36,
      pressures: 192,
      interceptions: 44,
      tacklesWon: 39,
      aerialDuelsWon: 65,
      aerialDuelsTotal: 91,
    },
  },
  {
    id: 'seed-player-02',
    fullName: 'Bilal Hamdani',
    birthYear: 2001,
    birthMonth: 8,
    birthDay: 22,
    nationality: 'Algeria',
    primaryPosition: 'CB',
    secondaryPositions: ['CDM'],
    heightCm: 190,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-crb',
    competitionId: 'seed-comp-caf-cl',
    marketValueEur: 1250000,
    contractYear: 2027,
    stats: {
      appearances: 22,
      starts: 22,
      minutesPlayed: 1980,
      goals: 3,
      assists: 0,
      expectedGoals: 2.1,
      expectedAssists: 0.4,
      progressivePasses: 98,
      progressiveCarries: 24,
      pressures: 180,
      interceptions: 51,
      tacklesWon: 46,
      aerialDuelsWon: 78,
      aerialDuelsTotal: 106,
    },
  },
  {
    id: 'seed-player-03',
    fullName: 'Ibrahim Diakité',
    birthYear: 2003,
    birthMonth: 11,
    birthDay: 5,
    nationality: 'Mali',
    primaryPosition: 'CB',
    secondaryPositions: [],
    heightCm: 189,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-est',
    competitionId: 'seed-comp-tun-l1',
    marketValueEur: 850000,
    contractYear: 2028,
    stats: {
      appearances: 18,
      starts: 17,
      minutesPlayed: 1510,
      goals: 1,
      assists: 1,
      expectedGoals: 1.2,
      expectedAssists: 0.6,
      progressivePasses: 74,
      progressiveCarries: 29,
      pressures: 168,
      interceptions: 35,
      tacklesWon: 34,
      aerialDuelsWon: 52,
      aerialDuelsTotal: 78,
    },
  },
  {
    id: 'seed-player-04',
    fullName: 'Walid Rahmani',
    birthYear: 2006,
    birthMonth: 2,
    birthDay: 9,
    nationality: 'Algeria',
    primaryPosition: 'CB',
    secondaryPositions: ['RB'],
    heightCm: 184,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-csc',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 320000,
    contractYear: 2029,
    stats: {
      appearances: 8,
      starts: 5,
      minutesPlayed: 495,
      goals: 0,
      assists: 0,
      expectedGoals: 0.3,
      expectedAssists: 0.1,
      progressivePasses: 21,
      progressiveCarries: 9,
      pressures: 62,
      interceptions: 11,
      tacklesWon: 10,
      aerialDuelsWon: 14,
      aerialDuelsTotal: 25,
    },
  },

  // Full-Backs LB / RB (4)
  {
    id: 'seed-player-05',
    fullName: 'Nabil Cherif',
    birthYear: 2003,
    birthMonth: 6,
    birthDay: 19,
    nationality: 'Algeria',
    primaryPosition: 'LB',
    secondaryPositions: ['LW'],
    heightCm: 178,
    preferredFoot: PreferredFoot.LEFT,
    clubId: 'seed-club-usma',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 780000,
    contractYear: 2027,
    contractOffsetDays: 75,
    stats: {
      appearances: 19,
      starts: 18,
      minutesPlayed: 1580,
      goals: 1,
      assists: 5,
      expectedGoals: 1.1,
      expectedAssists: 3.9,
      progressivePasses: 96,
      progressiveCarries: 61,
      pressures: 246,
      interceptions: 29,
      tacklesWon: 37,
      aerialDuelsWon: 21,
      aerialDuelsTotal: 39,
    },
  },
  {
    id: 'seed-player-06',
    fullName: 'Wassim Benaceur',
    birthYear: 2005,
    birthMonth: 1,
    birthDay: 27,
    nationality: 'Algeria',
    primaryPosition: 'LB',
    secondaryPositions: ['CB'],
    heightCm: 180,
    preferredFoot: PreferredFoot.LEFT,
    clubId: 'seed-club-pac',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 640000,
    contractYear: 2029,
    stats: {
      appearances: 17,
      starts: 16,
      minutesPlayed: 1410,
      goals: 0,
      assists: 3,
      expectedGoals: 0.7,
      expectedAssists: 2.8,
      progressivePasses: 82,
      progressiveCarries: 52,
      pressures: 230,
      interceptions: 31,
      tacklesWon: 33,
      aerialDuelsWon: 23,
      aerialDuelsTotal: 40,
    },
  },
  {
    id: 'seed-player-07',
    fullName: 'Aymen Trabelsi',
    birthYear: 2002,
    birthMonth: 4,
    birthDay: 11,
    nationality: 'Tunisia',
    primaryPosition: 'RB',
    secondaryPositions: ['RW'],
    heightCm: 179,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-est',
    competitionId: 'seed-comp-caf-cl',
    marketValueEur: 1100000,
    contractYear: 2028,
    stats: {
      appearances: 21,
      starts: 21,
      minutesPlayed: 1845,
      goals: 2,
      assists: 6,
      expectedGoals: 1.4,
      expectedAssists: 4.5,
      progressivePasses: 112,
      progressiveCarries: 73,
      pressures: 288,
      interceptions: 34,
      tacklesWon: 41,
      aerialDuelsWon: 25,
      aerialDuelsTotal: 46,
    },
  },
  {
    id: 'seed-player-08',
    fullName: 'Youcef Meziane',
    birthYear: 2004,
    birthMonth: 9,
    birthDay: 3,
    nationality: 'Algeria',
    primaryPosition: 'RB',
    secondaryPositions: ['CDM'],
    heightCm: 176,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-jsk',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 520000,
    contractYear: 2028,
    stats: {
      appearances: 16,
      starts: 14,
      minutesPlayed: 1260,
      goals: 1,
      assists: 2,
      expectedGoals: 0.8,
      expectedAssists: 1.9,
      progressivePasses: 68,
      progressiveCarries: 42,
      pressures: 210,
      interceptions: 24,
      tacklesWon: 28,
      aerialDuelsWon: 18,
      aerialDuelsTotal: 35,
    },
  },

  // Defensive & Central Midfielders CDM / CM (6)
  {
    id: 'seed-player-09',
    fullName: 'Yacine Benkhelifa',
    birthYear: 2005,
    birthMonth: 5,
    birthDay: 18,
    nationality: 'Algeria',
    primaryPosition: 'CDM',
    secondaryPositions: ['CM'],
    heightCm: 181,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-pac',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 1400000,
    contractYear: 2029,
    stats: {
      appearances: 22,
      starts: 21,
      minutesPlayed: 1890,
      goals: 2,
      assists: 6,
      expectedGoals: 1.8,
      expectedAssists: 4.3,
      progressivePasses: 187,
      progressiveCarries: 58,
      pressures: 382,
      interceptions: 50,
      tacklesWon: 49,
      aerialDuelsWon: 36,
      aerialDuelsTotal: 60,
    },
  },
  {
    id: 'seed-player-10',
    fullName: 'Oussama Belkacem',
    birthYear: 2000,
    birthMonth: 12,
    birthDay: 2,
    nationality: 'Algeria',
    primaryPosition: 'CDM',
    secondaryPositions: ['CB'],
    heightCm: 185,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-crb',
    competitionId: 'seed-comp-caf-cl',
    marketValueEur: 1150000,
    contractYear: 2027,
    stats: {
      appearances: 21,
      starts: 20,
      minutesPlayed: 1760,
      goals: 1,
      assists: 2,
      expectedGoals: 1.1,
      expectedAssists: 2.0,
      progressivePasses: 126,
      progressiveCarries: 32,
      pressures: 360,
      interceptions: 48,
      tacklesWon: 52,
      aerialDuelsWon: 49,
      aerialDuelsTotal: 74,
    },
  },
  {
    id: 'seed-player-11',
    fullName: 'Moussa Coulibaly',
    birthYear: 2002,
    birthMonth: 7,
    birthDay: 30,
    nationality: 'Ivory Coast',
    primaryPosition: 'CDM',
    secondaryPositions: ['CM'],
    heightCm: 183,
    preferredFoot: PreferredFoot.BOTH,
    clubId: 'seed-club-mca',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 920000,
    contractYear: 2028,
    stats: {
      appearances: 18,
      starts: 16,
      minutesPlayed: 1420,
      goals: 1,
      assists: 3,
      expectedGoals: 1.0,
      expectedAssists: 2.4,
      progressivePasses: 102,
      progressiveCarries: 41,
      pressures: 318,
      interceptions: 36,
      tacklesWon: 40,
      aerialDuelsWon: 33,
      aerialDuelsTotal: 54,
    },
  },
  {
    id: 'seed-player-12',
    fullName: 'Sofiane Khelifi',
    birthYear: 2007,
    birthMonth: 4,
    birthDay: 8,
    nationality: 'Algeria',
    primaryPosition: 'CM',
    secondaryPositions: ['CDM', 'CAM'],
    heightCm: 177,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-jsk',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 580000,
    contractYear: 2029,
    stats: {
      appearances: 12,
      starts: 9,
      minutesPlayed: 810,
      goals: 2,
      assists: 2,
      expectedGoals: 1.5,
      expectedAssists: 1.7,
      progressivePasses: 64,
      progressiveCarries: 31,
      pressures: 203,
      interceptions: 16,
      tacklesWon: 21,
      aerialDuelsWon: 13,
      aerialDuelsTotal: 22,
    },
  },
  {
    id: 'seed-player-13',
    fullName: 'Hamza Gharbi',
    birthYear: 2001,
    birthMonth: 10,
    birthDay: 15,
    nationality: 'Tunisia',
    primaryPosition: 'CM',
    secondaryPositions: ['CAM'],
    heightCm: 180,
    preferredFoot: PreferredFoot.LEFT,
    clubId: 'seed-club-est',
    competitionId: 'seed-comp-tun-l1',
    marketValueEur: 1300000,
    contractYear: 2027,
    stats: {
      appearances: 20,
      starts: 19,
      minutesPlayed: 1690,
      goals: 4,
      assists: 5,
      expectedGoals: 3.1,
      expectedAssists: 4.4,
      progressivePasses: 141,
      progressiveCarries: 57,
      pressures: 315,
      interceptions: 26,
      tacklesWon: 31,
      aerialDuelsWon: 22,
      aerialDuelsTotal: 42,
    },
  },
  {
    id: 'seed-player-14',
    fullName: 'Idris Saadi',
    birthYear: 1998,
    birthMonth: 2,
    birthDay: 25,
    nationality: 'Algeria',
    primaryPosition: 'CM',
    secondaryPositions: ['CDM'],
    heightCm: 179,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-usma',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 690000,
    contractYear: 2027,
    stats: {
      appearances: 22,
      starts: 22,
      minutesPlayed: 1940,
      goals: 3,
      assists: 4,
      expectedGoals: 2.2,
      expectedAssists: 3.3,
      progressivePasses: 134,
      progressiveCarries: 46,
      pressures: 344,
      interceptions: 35,
      tacklesWon: 38,
      aerialDuelsWon: 27,
      aerialDuelsTotal: 51,
    },
  },

  // Attacking Midfielders & Wingers CAM / RW / LW (6)
  {
    id: 'seed-player-15',
    fullName: 'Adel Boukhenchouche',
    birthYear: 2004,
    birthMonth: 9,
    birthDay: 12,
    nationality: 'Algeria',
    primaryPosition: 'CAM',
    secondaryPositions: ['CM', 'RW'],
    heightCm: 175,
    preferredFoot: PreferredFoot.LEFT,
    clubId: 'seed-club-pac',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 1200000,
    contractYear: 2028,
    stats: {
      appearances: 21,
      starts: 20,
      minutesPlayed: 1740,
      goals: 7,
      assists: 8,
      expectedGoals: 5.4,
      expectedAssists: 6.7,
      progressivePasses: 136,
      progressiveCarries: 82,
      pressures: 276,
      interceptions: 14,
      tacklesWon: 18,
      aerialDuelsWon: 12,
      aerialDuelsTotal: 29,
    },
  },
  {
    id: 'seed-player-16',
    fullName: 'Mehdi Ben Romdhane',
    birthYear: 2002,
    birthMonth: 3,
    birthDay: 6,
    nationality: 'Tunisia',
    primaryPosition: 'CAM',
    secondaryPositions: ['LW'],
    heightCm: 177,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-est',
    competitionId: 'seed-comp-caf-cl',
    marketValueEur: 1350000,
    contractYear: 2028,
    stats: {
      appearances: 19,
      starts: 18,
      minutesPlayed: 1560,
      goals: 5,
      assists: 6,
      expectedGoals: 4.3,
      expectedAssists: 5.2,
      progressivePasses: 118,
      progressiveCarries: 69,
      pressures: 235,
      interceptions: 12,
      tacklesWon: 15,
      aerialDuelsWon: 14,
      aerialDuelsTotal: 31,
    },
  },
  {
    id: 'seed-player-17',
    fullName: 'Riyad Mansouri',
    birthYear: 2006,
    birthMonth: 1,
    birthDay: 20,
    nationality: 'Algeria',
    primaryPosition: 'RW',
    secondaryPositions: ['CAM', 'LW'],
    heightCm: 174,
    preferredFoot: PreferredFoot.LEFT,
    clubId: 'seed-club-crb',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 1100000,
    contractYear: 2029,
    stats: {
      appearances: 19,
      starts: 16,
      minutesPlayed: 1440,
      goals: 6,
      assists: 6,
      expectedGoals: 4.9,
      expectedAssists: 5.4,
      progressivePasses: 88,
      progressiveCarries: 91,
      pressures: 244,
      interceptions: 11,
      tacklesWon: 16,
      aerialDuelsWon: 10,
      aerialDuelsTotal: 27,
    },
  },
  {
    id: 'seed-player-18',
    fullName: 'Cheikh Diallo',
    birthYear: 2003,
    birthMonth: 11,
    birthDay: 29,
    nationality: 'Senegal',
    primaryPosition: 'RW',
    secondaryPositions: ['ST'],
    heightCm: 179,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-usma',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 860000,
    contractYear: 2028,
    stats: {
      appearances: 20,
      starts: 17,
      minutesPlayed: 1490,
      goals: 7,
      assists: 4,
      expectedGoals: 6.1,
      expectedAssists: 3.2,
      progressivePasses: 64,
      progressiveCarries: 79,
      pressures: 262,
      interceptions: 10,
      tacklesWon: 14,
      aerialDuelsWon: 19,
      aerialDuelsTotal: 42,
    },
  },
  {
    id: 'seed-player-19',
    fullName: 'Tarek Benzarti',
    birthYear: 2005,
    birthMonth: 7,
    birthDay: 4,
    nationality: 'Algeria',
    primaryPosition: 'LW',
    secondaryPositions: ['RW'],
    heightCm: 176,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-mca',
    competitionId: 'seed-comp-caf-cl',
    marketValueEur: 980000,
    contractYear: 2029,
    stats: {
      appearances: 18,
      starts: 15,
      minutesPlayed: 1320,
      goals: 5,
      assists: 5,
      expectedGoals: 4.1,
      expectedAssists: 4.6,
      progressivePasses: 72,
      progressiveCarries: 84,
      pressures: 215,
      interceptions: 9,
      tacklesWon: 13,
      aerialDuelsWon: 11,
      aerialDuelsTotal: 28,
    },
  },
  {
    id: 'seed-player-20',
    fullName: 'Salim Bouzid',
    birthYear: 2008,
    birthMonth: 3,
    birthDay: 10,
    nationality: 'Algeria',
    primaryPosition: 'LW',
    secondaryPositions: ['CAM'],
    heightCm: 172,
    preferredFoot: PreferredFoot.BOTH,
    clubId: 'seed-club-csc',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 410000,
    contractYear: 2029,
    stats: {
      appearances: 9,
      starts: 4,
      minutesPlayed: 405,
      goals: 2,
      assists: 1,
      expectedGoals: 1.4,
      expectedAssists: 1.2,
      progressivePasses: 23,
      progressiveCarries: 27,
      pressures: 76,
      interceptions: 4,
      tacklesWon: 5,
      aerialDuelsWon: 3,
      aerialDuelsTotal: 9,
    },
  },

  // Strikers ST (4)
  {
    id: 'seed-player-21',
    fullName: 'Farès Djahnit',
    birthYear: 2003,
    birthMonth: 5,
    birthDay: 1,
    nationality: 'Algeria',
    primaryPosition: 'ST',
    secondaryPositions: ['RW'],
    heightCm: 184,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-mca',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 1550000,
    contractYear: 2028,
    stats: {
      appearances: 22,
      starts: 21,
      minutesPlayed: 1860,
      goals: 13,
      assists: 3,
      expectedGoals: 11.4,
      expectedAssists: 2.6,
      progressivePasses: 42,
      progressiveCarries: 48,
      pressures: 295,
      interceptions: 8,
      tacklesWon: 11,
      aerialDuelsWon: 48,
      aerialDuelsTotal: 89,
    },
  },
  {
    id: 'seed-player-22',
    fullName: 'Amine Benyahia',
    birthYear: 2001,
    birthMonth: 8,
    birthDay: 16,
    nationality: 'Algeria',
    primaryPosition: 'ST',
    secondaryPositions: [],
    heightCm: 188,
    preferredFoot: PreferredFoot.LEFT,
    clubId: 'seed-club-crb',
    competitionId: 'seed-comp-caf-cl',
    marketValueEur: 1320000,
    contractYear: 2027,
    contractOffsetDays: 120,
    stats: {
      appearances: 20,
      starts: 18,
      minutesPlayed: 1610,
      goals: 10,
      assists: 2,
      expectedGoals: 9.2,
      expectedAssists: 1.8,
      progressivePasses: 33,
      progressiveCarries: 35,
      pressures: 228,
      interceptions: 6,
      tacklesWon: 9,
      aerialDuelsWon: 59,
      aerialDuelsTotal: 97,
    },
  },
  {
    id: 'seed-player-23',
    fullName: 'Boubacar Traoré',
    birthYear: 2004,
    birthMonth: 12,
    birthDay: 19,
    nationality: 'Mali',
    primaryPosition: 'ST',
    secondaryPositions: ['LW'],
    heightCm: 182,
    preferredFoot: PreferredFoot.RIGHT,
    clubId: 'seed-club-jsk',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 890000,
    contractYear: 2028,
    stats: {
      appearances: 19,
      starts: 16,
      minutesPlayed: 1390,
      goals: 8,
      assists: 4,
      expectedGoals: 7.3,
      expectedAssists: 3.1,
      progressivePasses: 38,
      progressiveCarries: 51,
      pressures: 268,
      interceptions: 7,
      tacklesWon: 12,
      aerialDuelsWon: 31,
      aerialDuelsTotal: 64,
    },
  },
  {
    id: 'seed-player-24',
    fullName: 'Zakaria El-Khouni',
    birthYear: 1997,
    birthMonth: 6,
    birthDay: 23,
    nationality: 'Morocco',
    primaryPosition: 'ST',
    secondaryPositions: ['CAM'],
    heightCm: 181,
    preferredFoot: PreferredFoot.BOTH,
    clubId: 'seed-club-csc',
    competitionId: 'seed-comp-alg-l1',
    marketValueEur: 740000,
    contractYear: 2027,
    contractOffsetDays: null,
    stats: {
      appearances: 21,
      starts: 19,
      minutesPlayed: 1650,
      goals: 9,
      assists: 5,
      expectedGoals: 8.6,
      expectedAssists: 4.0,
      progressivePasses: 56,
      progressiveCarries: 40,
      pressures: 212,
      interceptions: 5,
      tacklesWon: 8,
      aerialDuelsWon: 34,
      aerialDuelsTotal: 68,
    },
  },
];

async function main() {
  const adapter = new PrismaPg({ connectionString: loadDatabaseUrl() });
  const prisma = new PrismaClient({ adapter });

  try {
    // 1. Season
    const season = await prisma.season.upsert({
      where: { label: '2025/2026' },
      update: { startYear: 2025, endYear: 2026, isCurrent: true },
      create: {
        id: 'seed-season-2025-26',
        label: '2025/2026',
        startYear: 2025,
        endYear: 2026,
        isCurrent: true,
      },
    });

    // 2. Competitions
    for (const comp of COMPETITIONS) {
      await prisma.competition.upsert({
        where: { id: comp.id },
        update: {
          name: comp.name,
          shortName: comp.shortName,
          country: comp.country,
          tier: comp.tier,
          dataSource: DATA_SOURCE,
          isSynthetic: true,
        },
        create: {
          ...comp,
          dataSource: DATA_SOURCE,
          isSynthetic: true,
        },
      });
    }

    // 3. Clubs
    for (const club of CLUBS) {
      await prisma.club.upsert({
        where: { id: club.id },
        update: {
          name: club.name,
          shortName: club.shortName,
          country: club.country,
          competitionId: club.competitionId,
          dataSource: DATA_SOURCE,
          isSynthetic: true,
        },
        create: {
          ...club,
          dataSource: DATA_SOURCE,
          isSynthetic: true,
        },
      });
    }

    // 4. Precompute per-90s & position-peer percentiles
    const per90ByPlayerId = new Map<string, ReturnType<typeof computePer90>>();
    for (const p of PLAYERS) {
      per90ByPlayerId.set(p.id, computePer90(p.stats));
    }

    const peerBuckets = new Map<PeerGroup, PlayerSeedSpec[]>();
    for (const p of PLAYERS) {
      const group = toPeerGroup(p.primaryPosition);
      const list = peerBuckets.get(group) ?? [];
      list.push(p);
      peerBuckets.set(group, list);
    }

    const now = new Date();

    for (const p of PLAYERS) {
      const sampleSizeSufficient = p.stats.minutesPlayed >= 900;
      const dataConfidence = sampleSizeSufficient
        ? round2(Math.min(0.98, 0.72 + (p.stats.minutesPlayed / 2200) * 0.26))
        : round2(Math.max(0.35, (p.stats.minutesPlayed / 900) * 0.65));

      const resolvedContractExpiresAt =
        p.contractOffsetDays === null
          ? null
          : p.contractOffsetDays !== undefined
            ? new Date(now.getTime() + p.contractOffsetDays * 24 * 60 * 60 * 1000)
            : new Date(Date.UTC(p.contractYear, 5, 30));

      await prisma.player.upsert({
        where: { id: p.id },
        update: {
          fullName: p.fullName,
          dateOfBirth: new Date(Date.UTC(p.birthYear, p.birthMonth - 1, p.birthDay)),
          nationality: p.nationality,
          primaryPosition: p.primaryPosition,
          secondaryPositions: p.secondaryPositions,
          heightCm: p.heightCm,
          preferredFoot: p.preferredFoot,
          currentClubId: p.clubId,
          marketValueEur: p.marketValueEur,
          contractExpiresAt: resolvedContractExpiresAt,
          dataSource: DATA_SOURCE,
          isSynthetic: true,
          dataConfidence,
          dataUpdatedAt: now,
        },
        create: {
          id: p.id,
          fullName: p.fullName,
          dateOfBirth: new Date(Date.UTC(p.birthYear, p.birthMonth - 1, p.birthDay)),
          nationality: p.nationality,
          primaryPosition: p.primaryPosition,
          secondaryPositions: p.secondaryPositions,
          heightCm: p.heightCm,
          preferredFoot: p.preferredFoot,
          currentClubId: p.clubId,
          marketValueEur: p.marketValueEur,
          contractExpiresAt: resolvedContractExpiresAt,
          dataSource: DATA_SOURCE,
          isSynthetic: true,
          dataConfidence,
          dataUpdatedAt: now,
        },
      });

      const group = toPeerGroup(p.primaryPosition);
      const peers = peerBuckets.get(group) ?? [p];
      const ownPer90 = per90ByPlayerId.get(p.id)!;
      const peerMetric = (key: keyof ReturnType<typeof computePer90>) =>
        peers.map((peer) => per90ByPlayerId.get(peer.id)![key]);

      const percentiles = {
        peerGroup: group,
        goalsPer90: percentileRank(ownPer90.goalsPer90, peerMetric('goalsPer90')),
        assistsPer90: percentileRank(ownPer90.assistsPer90, peerMetric('assistsPer90')),
        xgPer90: percentileRank(ownPer90.xgPer90, peerMetric('xgPer90')),
        xaPer90: percentileRank(ownPer90.xaPer90, peerMetric('xaPer90')),
        progressivePassesPer90: percentileRank(
          ownPer90.progressivePassesPer90,
          peerMetric('progressivePassesPer90'),
        ),
        progressiveCarriesPer90: percentileRank(
          ownPer90.progressiveCarriesPer90,
          peerMetric('progressiveCarriesPer90'),
        ),
        pressuresPer90: percentileRank(ownPer90.pressuresPer90, peerMetric('pressuresPer90')),
        interceptionsPer90: percentileRank(
          ownPer90.interceptionsPer90,
          peerMetric('interceptionsPer90'),
        ),
        tacklesWonPer90: percentileRank(
          ownPer90.tacklesWonPer90,
          peerMetric('tacklesWonPer90'),
        ),
        aerialWinPct: percentileRank(ownPer90.aerialWinPct, peerMetric('aerialWinPct')),
      };

      // Explainable position-weighted ScoutIQ composite rating (60–95 range)
      let roleComposite = 50;
      if (group === 'CB') {
        roleComposite =
          percentiles.aerialWinPct * 0.3 +
          percentiles.interceptionsPer90 * 0.25 +
          percentiles.tacklesWonPer90 * 0.25 +
          percentiles.progressivePassesPer90 * 0.2;
      } else if (group === 'FB') {
        roleComposite =
          percentiles.progressiveCarriesPer90 * 0.25 +
          percentiles.xaPer90 * 0.25 +
          percentiles.tacklesWonPer90 * 0.25 +
          percentiles.pressuresPer90 * 0.25;
      } else if (group === 'DM_CM') {
        roleComposite =
          percentiles.progressivePassesPer90 * 0.3 +
          percentiles.interceptionsPer90 * 0.25 +
          percentiles.pressuresPer90 * 0.25 +
          percentiles.progressiveCarriesPer90 * 0.2;
      } else if (group === 'AM_W') {
        roleComposite =
          percentiles.xaPer90 * 0.3 +
          percentiles.progressiveCarriesPer90 * 0.3 +
          percentiles.xgPer90 * 0.2 +
          percentiles.progressivePassesPer90 * 0.2;
      } else {
        roleComposite =
          percentiles.xgPer90 * 0.35 +
          percentiles.goalsPer90 * 0.25 +
          percentiles.xaPer90 * 0.2 +
          percentiles.aerialWinPct * 0.2;
      }

      const samplePenalty = sampleSizeSufficient ? 0 : -6.5;
      const scoutIqRating = round2(
        Math.max(58, Math.min(94, 62 + roleComposite * 0.3 + samplePenalty)),
      );

      await prisma.playerSeasonStat.upsert({
        where: {
          playerId_seasonId_clubId_competitionId: {
            playerId: p.id,
            seasonId: season.id,
            clubId: p.clubId,
            competitionId: p.competitionId,
          },
        },
        update: {
          ...p.stats,
          per90Metrics: ownPer90,
          percentiles,
          scoutIqRating,
          sampleSizeSufficient,
          dataSource: DATA_SOURCE,
          dataConfidence,
          isSynthetic: true,
        },
        create: {
          playerId: p.id,
          seasonId: season.id,
          clubId: p.clubId,
          competitionId: p.competitionId,
          ...p.stats,
          per90Metrics: ownPer90,
          percentiles,
          scoutIqRating,
          sampleSizeSufficient,
          dataSource: DATA_SOURCE,
          dataConfidence,
          isSynthetic: true,
        },
      });
    }

    console.log(
      `Seeded ${COMPETITIONS.length} competitions, 1 season (${season.label}), ${CLUBS.length} clubs, and ${PLAYERS.length} synthetic players (${DATA_SOURCE}).`,
    );

    // 4b. Commercial Annual Subscription Plans (docs/BILLING_ARCHITECTURE.md)
    const subscriptionPlans = [
      {
        code: PlanTier.SCOUT,
        name: 'Scout',
        targetSegment: 'Independent Scouts & Talent Spotters',
        annualPriceEur: 99,
        sortOrder: 1,
        limits: {
          maxMembers: 1,
          maxShortlists: 3,
          maxShortlistPlayers: 30,
          maxPipelineEntries: 15,
          maxReportsPerYear: 50,
          maxAiRequestsPerMonth: 30,
          maxExportsPerYear: 12,
          maxComparePlayers: 2,
        },
        features: {
          csvImport: false,
          aiAssistant: true,
          pipelineKanban: true,
          scoutingReports: true,
          prioritySupport: false,
          customIntegrations: false,
        },
      },
      {
        code: PlanTier.AGENT,
        name: 'Agent',
        targetSegment: 'Licensed Player Agents & Representation Agencies',
        annualPriceEur: 249,
        sortOrder: 2,
        limits: {
          maxMembers: 3,
          maxShortlists: 10,
          maxShortlistPlayers: 100,
          maxPipelineEntries: 50,
          maxReportsPerYear: 150,
          maxAiRequestsPerMonth: 100,
          maxExportsPerYear: 40,
          maxComparePlayers: 4,
        },
        features: {
          csvImport: true,
          aiAssistant: true,
          pipelineKanban: true,
          scoutingReports: true,
          prioritySupport: false,
          customIntegrations: false,
        },
      },
      {
        code: PlanTier.CLUB_STARTER,
        name: 'Club Starter',
        targetSegment: 'Small Clubs & Youth Academies',
        annualPriceEur: 499,
        sortOrder: 3,
        limits: {
          maxMembers: 3,
          maxPrivatePlayers: 50,
          maxShortlists: 3,
          maxShortlistPlayers: 50,
          maxPipelineEntries: 50,
          maxReportsPerYear: 150,
          maxAiRequestsPerMonth: 50,
          maxExportsPerYear: 60,
          maxComparePlayers: 2,
          canExportPdf: false,
        },
        features: {
          csvImport: true,
          pdfExport: false,
          aiAssistant: true,
          pipelineKanban: true,
          scoutingReports: true,
          prioritySupport: false,
          customIntegrations: false,
        },
      },
      {
        code: PlanTier.CLUB_PRO,
        name: 'Club Professional',
        targetSegment: 'Professional Clubs & Multi-Scout Departments',
        annualPriceEur: 999,
        sortOrder: 4,
        limits: {
          maxMembers: 15,
          maxPrivatePlayers: 500,
          maxShortlists: null,
          maxShortlistPlayers: 500,
          maxPipelineEntries: 250,
          maxReportsPerYear: 1200,
          maxAiRequestsPerMonth: 500,
          maxExportsPerYear: 240,
          maxComparePlayers: 4,
          canExportPdf: true,
        },
        features: {
          csvImport: true,
          pdfExport: true,
          aiAssistant: true,
          pipelineKanban: true,
          scoutingReports: true,
          prioritySupport: true,
          customIntegrations: false,
        },
      },
      {
        code: PlanTier.CLUB_ENTERPRISE,
        name: 'Club Enterprise',
        targetSegment: 'Multi-Club Groups, Federations & Custom Deployments',
        annualPriceEur: null,
        sortOrder: 5,
        limits: {
          maxMembers: null,
          maxPrivatePlayers: null,
          maxShortlists: null,
          maxShortlistPlayers: null,
          maxPipelineEntries: null,
          maxReportsPerYear: null,
          maxAiRequestsPerMonth: null,
          maxExportsPerYear: null,
          maxComparePlayers: null,
          canExportPdf: true,
        },
        features: {
          csvImport: true,
          pdfExport: true,
          aiAssistant: true,
          pipelineKanban: true,
          scoutingReports: true,
          prioritySupport: true,
          customIntegrations: true,
        },
      },
    ];

    let clubProPlanId = '';
    for (const planSpec of subscriptionPlans) {
      const upsertedPlan = await prisma.subscriptionPlan.upsert({
        where: { code: planSpec.code },
        update: {
          name: planSpec.name,
          targetSegment: planSpec.targetSegment,
          annualPriceEur: planSpec.annualPriceEur,
          currency: 'EUR',
          billingPeriod: 'ANNUAL',
          limits: planSpec.limits,
          features: planSpec.features,
          isActive: true,
          sortOrder: planSpec.sortOrder,
        },
        create: {
          code: planSpec.code,
          name: planSpec.name,
          targetSegment: planSpec.targetSegment,
          annualPriceEur: planSpec.annualPriceEur,
          currency: 'EUR',
          billingPeriod: 'ANNUAL',
          limits: planSpec.limits,
          features: planSpec.features,
          isActive: true,
          sortOrder: planSpec.sortOrder,
        },
        select: { id: true, code: true },
      });

      if (upsertedPlan.code === PlanTier.CLUB_PRO) {
        clubProPlanId = upsertedPlan.id;
      }
    }

    console.log(
      `Seeded ${subscriptionPlans.length} annual subscription plans (SCOUT -> CLUB_ENTERPRISE).`,
    );

    // 4b. Platform Super Admin Account (idempotent upsert, no club workspace required)
    const superAdminPasswordHash = await bcrypt.hash('Scoutiq123@', 10);
    await prisma.user.upsert({
      where: { email: 'admin@scoutiq.com' },
      update: {
        fullName: 'ScoutIQ Super Admin',
        passwordHash: superAdminPasswordHash,
        isActive: true,
      },
      create: {
        email: 'admin@scoutiq.com',
        fullName: 'ScoutIQ Super Admin',
        passwordHash: superAdminPasswordHash,
        preferredLocale: 'en',
        isActive: true,
      },
    });
    console.log('Seeded Super Admin account: admin@scoutiq.com');

    // 5. Optional Workspace-Private Demo Workflows (only if a workspace + member already exist)
    const existingWorkspace = await prisma.workspace.findFirst({
      orderBy: { createdAt: 'asc' },
      include: {
        members: {
          orderBy: { createdAt: 'asc' },
          take: 1,
        },
      },
    });

    if (existingWorkspace && existingWorkspace.members.length > 0) {
      const workspaceId = existingWorkspace.id;
      const authorId = existingWorkspace.members[0].userId;

      if (clubProPlanId) {
        const now = new Date();
        const oneYearLater = new Date(now);
        oneYearLater.setUTCFullYear(oneYearLater.getUTCFullYear() + 1);

        await prisma.subscription.upsert({
          where: { workspaceId },
          update: {
            planId: clubProPlanId,
            status: SubscriptionStatus.ACTIVE,
            paymentStatus: 'PAID',
          },
          create: {
            workspaceId,
            planId: clubProPlanId,
            status: SubscriptionStatus.ACTIVE,
            startDate: now,
            renewalDate: oneYearLater,
            expiresAt: oneYearLater,
            paymentStatus: 'PAID',
            externalRef: `SEED-SUB-${workspaceId}`,
          },
        });
      }

      const demoShortlist = await prisma.shortlist.upsert({
        where: { id: `seed-shortlist-${workspaceId}` },
        update: {
          name: '2025/26 Priority Targets (Demo)',
          description:
            'Synthetic demo shortlist seeded for initial workspace verification.',
          priority: PriorityLevel.HIGH,
        },
        create: {
          id: `seed-shortlist-${workspaceId}`,
          workspaceId,
          createdById: authorId,
          name: '2025/26 Priority Targets (Demo)',
          description:
            'Synthetic demo shortlist seeded for initial workspace verification.',
          priority: PriorityLevel.HIGH,
        },
      });

      const shortlistCandidates = [
        {
          playerId: 'seed-player-09',
          priority: PriorityLevel.HIGH,
          notes: 'Primary #6 progression target (SYNTHETIC DEMO).',
        },
        {
          playerId: 'seed-player-01',
          priority: PriorityLevel.HIGH,
          notes: 'Left-footed ball-playing CB profile (SYNTHETIC DEMO).',
        },
        {
          playerId: 'seed-player-17',
          priority: PriorityLevel.MEDIUM,
          notes: 'U21 inverted right winger upside (SYNTHETIC DEMO).',
        },
      ];

      for (const item of shortlistCandidates) {
        await prisma.shortlistPlayer.upsert({
          where: {
            shortlistId_playerId: {
              shortlistId: demoShortlist.id,
              playerId: item.playerId,
            },
          },
          update: {
            priority: item.priority,
            notes: item.notes,
          },
          create: {
            workspaceId,
            shortlistId: demoShortlist.id,
            playerId: item.playerId,
            priority: item.priority,
            notes: item.notes,
          },
        });
      }

      const demoReports = [
        {
          id: `seed-report-1-${workspaceId}`,
          playerId: 'seed-player-09',
          matchContext: 'Paradou AC vs CR Belouizdad (Demo)',
          matchDate: new Date('2026-11-20T17:00:00Z'),
          minutesObserved: 90,
          technicalRating: 8.8,
          tacticalRating: 8.6,
          physicalRating: 7.9,
          mentalRating: 8.5,
          overallRating: 8.5,
          strengths:
            'Calm first touch under pressure, vertical line-breaking passing range.',
          weaknesses: 'Can improve recovery sprint speed in wide transitions.',
          summary:
            'SYNTHETIC DEMO REPORT: Strong fit for possession-oriented #6 role.',
          recommendation: RecommendationType.RECOMMEND,
          isApproved: true,
        },
        {
          id: `seed-report-2-${workspaceId}`,
          playerId: 'seed-player-01',
          matchContext: 'MC Alger vs USM Alger (Demo)',
          matchDate: new Date('2026-11-18T19:00:00Z'),
          minutesObserved: 90,
          technicalRating: 8.1,
          tacticalRating: 8.3,
          physicalRating: 8.4,
          mentalRating: 8.0,
          overallRating: 8.2,
          strengths:
            'Dominant aerial timing and progressive diagonal distribution.',
          weaknesses: 'Occasional aggressive step-out leaves channel space.',
          summary:
            'SYNTHETIC DEMO REPORT: Priority left-sided central defender candidate.',
          recommendation: RecommendationType.SHORTLIST,
          isApproved: false,
        },
      ];

      for (const rep of demoReports) {
        await prisma.scoutingReport.upsert({
          where: { id: rep.id },
          update: {
            overallRating: rep.overallRating,
            summary: rep.summary,
            recommendation: rep.recommendation,
            isApproved: rep.isApproved,
          },
          create: {
            ...rep,
            workspaceId,
            authorId,
          },
        });
      }

      const demoPipeline = [
        {
          playerId: 'seed-player-09',
          stage: PipelineStage.SHORTLISTED,
          priority: PriorityLevel.HIGH,
          notes: 'SYNTHETIC DEMO: Cleared video + live match review.',
        },
        {
          playerId: 'seed-player-01',
          stage: PipelineStage.SCOUTING,
          priority: PriorityLevel.HIGH,
          notes: 'SYNTHETIC DEMO: Scheduled second live match observation.',
        },
        {
          playerId: 'seed-player-17',
          stage: PipelineStage.INITIAL_REVIEW,
          priority: PriorityLevel.MEDIUM,
          notes: 'SYNTHETIC DEMO: Statistical breakout flagged in Ligue Pro 1.',
        },
      ];

      for (const entry of demoPipeline) {
        await prisma.pipelineEntry.upsert({
          where: {
            workspaceId_playerId: {
              workspaceId,
              playerId: entry.playerId,
            },
          },
          update: {
            stage: entry.stage,
            priority: entry.priority,
            notes: entry.notes,
          },
          create: {
            workspaceId,
            playerId: entry.playerId,
            stage: entry.stage,
            priority: entry.priority,
            assignedScoutId: authorId,
            notes: entry.notes,
          },
        });
      }

      const demoAssignments = [
        {
          id: `seed-assignment-1-${workspaceId}`,
          playerId: 'seed-player-01',
          title: 'Live Match Observation: Left-Footed Build-Up & Aerial Timing',
          notes:
            'SYNTHETIC DEMO: Evaluate Anis Boudjema against high-pressing opposition in transition.',
          priority: PriorityLevel.HIGH,
          status: AssignmentStatus.IN_PROGRESS,
          dueDate: new Date('2026-12-10T18:00:00Z'),
        },
        {
          id: `seed-assignment-2-${workspaceId}`,
          playerId: 'seed-player-17',
          title: 'Full 90-Min Video & Half-Space Dribbling Review',
          notes:
            'SYNTHETIC DEMO: Assess Riyad Mansouri off-ball pressing triggers and weak-foot finishing.',
          priority: PriorityLevel.MEDIUM,
          status: AssignmentStatus.PENDING,
          dueDate: new Date('2026-12-18T18:00:00Z'),
        },
      ];

      for (const assignment of demoAssignments) {
        await prisma.scoutingAssignment.upsert({
          where: { id: assignment.id },
          update: {
            title: assignment.title,
            notes: assignment.notes,
            priority: assignment.priority,
            status: assignment.status,
            dueDate: assignment.dueDate,
          },
          create: {
            ...assignment,
            workspaceId,
            assignedToUserId: authorId,
            assignedByUserId: authorId,
          },
        });
      }

      const demoMatchLogs = [
        {
          id: `seed-match-log-1-${workspaceId}`,
          playerId: 'seed-player-09',
          opponent: 'CR Belouizdad',
          competition: 'Algerian Ligue Professionnelle 1',
          matchDate: new Date('2026-11-20T17:00:00Z'),
          venue: MatchVenue.HOME,
          scoutingMode: ScoutingMode.LIVE_STADIUM,
          minutesPlayed: 90,
          startedMatch: true,
          matchRating: 8.6,
          tacticalNotes:
            'SYNTHETIC DEMO LOG: Controlled tempo from single-pivot base, 9 progressive passes bypassing first press line.',
        },
        {
          id: `seed-match-log-2-${workspaceId}`,
          playerId: 'seed-player-01',
          opponent: 'USM Alger',
          competition: 'Algerian Ligue Professionnelle 1',
          matchDate: new Date('2026-11-18T19:00:00Z'),
          venue: MatchVenue.AWAY,
          scoutingMode: ScoutingMode.LIVE_STADIUM,
          minutesPlayed: 90,
          startedMatch: true,
          matchRating: 8.1,
          tacticalNotes:
            'SYNTHETIC DEMO LOG: Dominant defending wide left channel, clean left-footed switches to right touchline.',
        },
        {
          id: `seed-match-log-3-${workspaceId}`,
          playerId: 'seed-player-17',
          opponent: 'JS Kabylie',
          competition: 'Algerian Ligue Professionnelle 1',
          matchDate: new Date('2026-11-12T16:30:00Z'),
          venue: MatchVenue.HOME,
          scoutingMode: ScoutingMode.VIDEO_ANALYSIS,
          minutesPlayed: 74,
          startedMatch: true,
          matchRating: 7.7,
          tacticalNotes:
            'SYNTHETIC DEMO LOG: Sharp inside-right half-space carries; subbed at 74 min after heavy pressing workload.',
        },
      ];

      for (const log of demoMatchLogs) {
        await prisma.matchScoutingLog.upsert({
          where: { id: log.id },
          update: {
            opponent: log.opponent,
            competition: log.competition,
            matchDate: log.matchDate,
            venue: log.venue,
            scoutingMode: log.scoutingMode,
            minutesPlayed: log.minutesPlayed,
            startedMatch: log.startedMatch,
            matchRating: log.matchRating,
            tacticalNotes: log.tacticalNotes,
          },
          create: {
            ...log,
            workspaceId,
            scoutUserId: authorId,
          },
        });
      }

      console.log(
        `Seeded demo scouting data for workspace "${existingWorkspace.name}" (${workspaceId}): 1 shortlist (3 players), 2 reports, 3 pipeline entries, 2 assignments, 3 match logs.`,
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
