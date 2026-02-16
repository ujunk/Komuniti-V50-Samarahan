export interface RadioContact {
  id: string;
  timestamp: string; // ISO format
  callsign: string;
  fullName?: string; // Fetched from QRZ
  signalReport: string; // RST
  qth: string; // Location
  gridSquare?: string; // Maidenhead locator
  wx: string; // Weather
  frequency?: string;
  mode?: string;
  notes?: string;
}

export interface QRZConfig {
  username: string;
  password: string;
}

export interface SessionInfo {
  eventName: string;
  ncsCallsign: string;
  ncsName: string;
  myGridSquare?: string; // Station's own grid square
}

export type Theme = 'tactical' | 'kv50s' | 'retro' | 'cyber';

export type Mode = 'SSB' | 'CW' | 'FT8' | 'FM' | 'AM' | 'RTTY';