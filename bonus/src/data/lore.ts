import type { EasterEgg, LoreFile, PetMood } from '../types/os';

export const EASTER_EGGS: EasterEgg[] = [
  {
    id: 'y2k_clock',
    title: 'Y2K Time Paradox',
    hint: 'What happens if you click the 11:59 PM 1999 clock in the bottom-right system tray?',
    unlockedText: 'Survived the midnight rollover from 1999 to 1900?!',
    icon: '🕰️',
  },
  {
    id: 'dj_poltergeist',
    title: 'DJ Poltergeist',
    hint: 'Drop a synthwave beat in BeatWave 99 and hit PLAY.',
    unlockedText: 'Summoned spirits at 128 BPM.',
    icon: '🎹',
  },
  {
    id: 'wallpaper_artist',
    title: 'Haunted Decorator',
    hint: 'Paint a masterpiece in Pixelgeist Studio and set it as your live OS Wallpaper.',
    unlockedText: 'Replaced corporate wallpaper with pure neon art.',
    icon: '🎨',
  },
  {
    id: 'bonus_claimed',
    title: 'The +1 Bonus Hunter',
    hint: 'Inspect C:\\SECRETS for a suspicious PROFESSOR_BONUS.EXE program...',
    unlockedText: 'Outsmarted the runaway button and secured +1 Bonus vibes!',
    icon: '🌟',
  },
  {
    id: 'master_hacker',
    title: 'Mainframe Phantom',
    hint: 'Run "hack" or "matrix" inside the GHOST.SH Haunted Terminal.',
    unlockedText: 'Bypassed 7 proxies using pure 1999 HTML energy.',
    icon: '💻',
  },
  {
    id: 'gravity_rebel',
    title: 'Entropy Enthusiast',
    hint: 'Open DO_NOT_PRESS.EXE, flip both safety switches, and do the unthinkable.',
    unlockedText: 'Turned the entire operating system into a gravity pit.',
    icon: '☢️',
  },
  {
    id: 'konami_overdrive',
    title: 'Vaporwave Ascendant',
    hint: 'Type ↑ ↑ ↓ ↓ ← → ← → B A anywhere (or run "konami" in GHOST.SH).',
    unlockedText: 'Unlocked the secret OVERDRIVE dimension!',
    icon: '👾',
  },
];

export const LORE_FILES: LoreFile[] = [
  {
    id: 'bonus_exe',
    name: 'PROFESSOR_BONUS',
    ext: 'EXE',
    size: '1,337 KB',
    modified: '12/31/99 11:58 PM',
    icon: '🏆',
    folder: 'SECRETS',
    opensApp: 'bonus_exe',
  },
  {
    id: 'y2k_plan',
    name: 'Y2K_SURVIVAL_PLAN',
    ext: 'TXT',
    size: '4 KB',
    modified: '12/30/99 09:14 PM',
    icon: '📄',
    folder: 'SECRETS',
    content: `=== TOP SECRET: Y2K BUNKER CHECKLIST (DEC 31, 1999) ===

[x] 400 cans of Surge soda
[x] 14 boxes of Cosmic Brownies
[x] Backed up Tamagotchi save state onto 3.5" Floppy Disk
[ ] Convince toaster not to join the machine uprising at midnight
[x] Hide DO_NOT_PRESS.EXE on the desktop (surely nobody will click a giant red button labeled DO NOT PRESS, right??)

NOTE TO SELF:
If the clock hits 12:00 AM and turns into "Jan 1, 1900", try clicking the system tray clock manually. Do NOT let Bytey eat the RAM sticks again.`,
  },
  {
    id: 'area51',
    name: 'AREA_51_WIFI_PASS',
    ext: 'LOG',
    size: '12 KB',
    modified: '07/08/99 03:33 AM',
    icon: '🛸',
    folder: 'SECRETS',
    content: `INTERCEPTED DIAL-UP PACKET #0099-X
Baud Rate: 56,000 bps (screaming modem noises)

SSID: Definitely_Not_Aliens_5GHz
Password: ↑ ↑ ↓ ↓ ← → ← → B A

Log Entry:
The alien engineers reviewed our React codebase.
They said: "Wait, why isn't this another Weather App or To-Do List?"
Commander replied: "Because we're going for the +1 Bonus Point."`,
  },
  {
    id: 'clippy_diary',
    name: 'BYTIES_DIARY_DO_NOT_READ',
    ext: 'TXT',
    size: '8 KB',
    modified: '12/31/99 10:42 PM',
    icon: '📓',
    folder: 'SECRETS',
    content: `Dear Diary,

Everyone always asks "It looks like you're writing a letter, would you like help?"
Nobody ever asks "Bytey, how is YOUR existential dread inside a 640x480 browser viewport?"

Anyway, if the user opens BeatWave 99 and plays the "Haunted Floppy" preset, I WILL dance. I can't help it. My CSS keyframes compel me.`,
  },
  {
    id: 'deleted_todo',
    name: 'Basic_Todo_List_App',
    ext: 'SYS',
    size: '0 KB',
    modified: 'DELETED FOREVER',
    icon: '🗑️',
    folder: 'RECYCLE_BIN',
    content: `ERROR 418: I'M A TEAPOT / FILE PURGED!

"Basic_Todo_List_App" and "Generic_Weather_Widget" were permanently banished to the Shadow Realm to make room for:
- Real-time Web Audio Chiptune Synthesizers
- Kaleidoscope Neon Glitch Painting
- Rigid-Body Physics Window Destruction
- 100% Certified Haunted Vibes`,
  },
  {
    id: 'hopes_dreams',
    name: 'My_Sleep_Schedule',
    ext: 'TXT',
    size: '2 KB',
    modified: '12/31/99 04:19 AM',
    icon: '💤',
    folder: 'RECYCLE_BIN',
    content: `STATUS: Corrupted beyond repair.
CAUSE: "Just one more CSS bevel tweak at 3 AM."
RECOVERY OPTIONS: Drink water and admire the CRT scanlines.`,
  },
];

export const PET_QUOTES: Record<PetMood, string[]> = {
  snarky: [
    "It looks like you're procrastinating! Need help opening 6 more windows?",
    "Careful dragging that window, you're smudging my pixels.",
    "Whatever you do, DO NOT open DO_NOT_PRESS.EXE. My sofa is bolted to the taskbar.",
    "Fun fact: This entire OS runs on 64MB of pure nostalgia and Web Audio.",
    "Have you checked C:\\SECRETS yet? Definitely nothing suspicious in there.",
    "Try painting something weird in Pixelgeist and setting it as the wallpaper!",
    "Psst... legends say typing the Konami code warps the spacetime continuum.",
  ],
  wholesome: [
    "You're doing amazing! Honestly, top-tier cursor movement today. 10/10.",
    "Remember to unclench your jaw and vibe to a BeatWave 99 synth loop!",
    "Every pixel you paint in Pixelgeist belongs in the Louvre, frankly.",
    "I saved you a virtual floppy snack! 💾 *happy modem noises*",
    "Even if you trigger Gravity Meltdown, I still believe in you!",
  ],
  cryptic: [
    "THE CLOCK READS 11:59 PM FOREVER... UNTIL YOU CLICK IT.",
    "Seven secrets sleep inside the phosphor glow. How many have awakened?",
    "In 1999 we feared Y2K. We never expected sentient React components.",
    " ↑ ↑ ↓ ↓ ← → ← → B A ... who whispered that into the motherboard?",
    "The mines in Plot-Twist Sweeper remember your last timeline.",
  ],
};
