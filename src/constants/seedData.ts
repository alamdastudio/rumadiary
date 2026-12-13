import type { AppDataSnapshot } from '../types';
import { DEFAULT_SETTINGS } from './defaults';

/**
 * Clean starting state for Ruma Diary Studio - zero dummy projects, clients, or invoices.
 */
export function createSeedData(): AppDataSnapshot {
  return {
    version: 5,
    clients: [],
    projects: [],
    invoices: [],
    settings: structuredClone(DEFAULT_SETTINGS),
  };
}
