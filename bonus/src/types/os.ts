export type AppId =
  | 'welcome'
  | 'beatmaker'
  | 'paint'
  | 'minesweeper'
  | 'terminal'
  | 'explorer'
  | 'bonus_exe'
  | 'meltdown'
  | 'trophies';

export interface WindowState {
  id: AppId;
  title: string;
  icon: string;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  zIndex: number;
}

export type EasterEggId =
  | 'y2k_clock'
  | 'dj_poltergeist'
  | 'wallpaper_artist'
  | 'bonus_claimed'
  | 'master_hacker'
  | 'gravity_rebel'
  | 'konami_overdrive';

export interface EasterEgg {
  id: EasterEggId;
  title: string;
  hint: string;
  unlockedText: string;
  icon: string;
}

export type ThemeId = 'vapor99' | 'cyber_matrix' | 'sunset_bliss' | 'overdrive';

export type PetMood = 'snarky' | 'wholesome' | 'cryptic';

export interface LoreFile {
  id: string;
  name: string;
  ext: 'TXT' | 'LOG' | 'EXE' | 'SYS';
  size: string;
  modified: string;
  icon: string;
  folder: 'SECRETS' | 'RECYCLE_BIN';
  content?: string;
  opensApp?: AppId;
}
