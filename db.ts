// Fix: Import Dexie as the default export.
import Dexie, { type Table } from 'https://esm.sh/dexie';
import { RadioContact } from './types';

export class SamarahanDatabase extends Dexie {
  logs!: Table<RadioContact>;

  constructor() {
    super('SamarahanLoggerDB');
    
    // Using (this as any) to ensure the version() method is accessible regardless of type definition inconsistencies.
    // Removed the 'synced' index from schema.
    (this as any).version(1).stores({
      logs: 'id, timestamp, callsign, mode, signalReport'
    });
  }
}

export const db = new SamarahanDatabase();