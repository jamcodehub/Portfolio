const U = '/assets/projects/unbound/';
const F = '/assets/projects/5e-utility/';
const D = '/assets/projects/designs/';

// Dashed placeholder slots in the gallery until real screenshots are added.
// To add one: drop the image in public/assets/projects/<folder>/ and replace
// a placeholder with { src: '/assets/projects/<folder>/<file>', label: 'Caption' }.
const placeholders = (n = 3) =>
  Array.from({ length: n }, () => ({ label: 'Screenshot coming soon' }));

export const projects = {
  godotGames: [
    {
      name: 'Unbound',
      category: 'Godot Games',
      description: 'A hardcore pixel-art action RPG where every soul has a mind of its own. Every person you meet is powered by a local AI mind: they remember your name, judge your deeds, gossip with their neighbours and answer whatever you say. No scripted menus, no dialogue trees. Death is permanent.',
      features: [
        'Every NPC runs on a local AI: free-form conversation, memory, moods, romance, quests and personal errands',
        'A procedurally generated world with five lands, villages, towns, castles, crypts and camps, plus weather, seasons and day and night',
        'Hardcore permadeath, with tough dodge-based combat',
        'Sixteen classes, feats, patron gods and backgrounds, each with its own abilities',
        'Morality and divine judgement, bandit raids, a living economy and farming',
        'Six-player online co-op with proximity voice chat',
        'Full controller support',
        'Runs fully on your own PC: no accounts, no cloud AI',
      ],
      techStack: [
        'Godot 4.7 — Game engine',
        'GDScript — Gameplay, NPC brains, networking',
        'Llama 3.2 3B — Local language model for NPC dialogue',
        'Node.js — WebSocket relay for online co-op',
      ],
      video: U + 'trailer-540.mp4',
      videoPoster: U + 'title_screen.jpg',
      gallery: [
        { src: U + 'title_screen.jpg', label: 'Title screen' },
        { src: U + 'talk_to_anyone_ai_conversations.jpg', label: 'Talk to anyone: AI conversations' },
        { src: U + 'quests_from_the_people_you_meet.jpg', label: 'Quests from the people you meet' },
        { src: U + 'fighting_a_wolf_pack.jpg', label: 'Fighting a wolf pack' },
        { src: U + 'wizard_spells.jpg', label: 'Wizard spells' },
        { src: U + 'a_busy_town_at_dusk.jpg', label: 'A busy town at dusk' },
        { src: U + 'a_living_village.jpg', label: 'A living village' },
        { src: U + 'night_with_a_torch.jpg', label: 'Night with a torch' },
        { src: U + 'storm_in_the_forest.jpg', label: 'Storm in the forest' },
        { src: U + 'the_desert.jpg', label: 'The desert' },
        { src: U + 'snowbound_mountains.jpg', label: 'Snowbound mountains' },
        { src: U + 'the_mirewood.jpg', label: 'The Mirewood' },
        { src: U + 'inside_an_inn.jpg', label: 'Inside an inn' },
        { src: U + 'the_dragon_passes_the_inn.jpg', label: 'The dragon passes the inn' },
        { src: U + 'class_creation_campfire.jpg', label: 'Class creation campfire' },
        { src: U + 'choose_your_class.jpg', label: 'Choose your class' },
        { src: U + 'customise_your_hero.jpg', label: 'Customise your hero' },
        { src: U + 'fate_feats_and_patron_gods.jpg', label: 'Fate, feats and patron gods' },
        { src: U + 'quest_journal.jpg', label: 'Quest journal' },
        { src: U + 'loot_and_inventory.jpg', label: 'Loot and inventory' },
      ],
    },
    {
      name: 'Mission to Mars 4.5',
      category: 'Godot Games',
      program: 'Future of Space',
      gallery: placeholders(),
    },
    {
      name: '3D RiverEco Sim',
      category: 'Godot Games',
      program: 'Future of Water / Zoo program',
      gallery: placeholders(),
    },
    {
      name: '3D Platformer 4.5 - Design Sprint',
      category: 'Godot Games',
      program: 'Design Sprint',
      gallery: placeholders(),
    },
  ],
  webGames: [
    {
      name: 'D&D Survivors',
      category: 'Web Based Games',
      description: 'Browser-based survival game inspired by Vampire Survivors with four character classes and sophisticated balance mechanics.',
      features: [
        'Four unique character classes with distinct abilities',
        'Wave-based enemy spawning system',
        'Experience and leveling mechanics',
        'Balanced progression systems',
        'Responsive controls and smooth gameplay',
        'Strategic upgrade choices',
      ],
      gallery: placeholders(),
    },
    {
      name: 'Earth Defender',
      category: 'Web Based Games',
      description: 'A cybersecurity education game inspired by Papers, Please.',
      techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'Electron'],
      gallery: placeholders(),
    },
    {
      name: 'Darknet Operative',
      category: 'Web Based Games',
      description: 'An educational cybersecurity game for learning vulnerability discovery.',
      techStack: ['React', 'Three.js', 'Vite', 'Electron'],
      gallery: placeholders(),
    },
    {
      name: 'Cyber Agents Game',
      category: 'Web Based Games',
      techStack: ['React'],
      gallery: placeholders(),
    },
  ],
  websites: [
    {
      name: '5e Utility',
      category: 'Websites',
      description: '5e Utility is an all-in-one companion for tabletop fantasy campaigns. It brings player tools and Dungeon Master prep into one shared, campaign-based website, helping groups keep character details, session notes, worldbuilding and play aids together. The app has tailored experiences for players and DMs, with shared campaign data keeping everyone on the same page.',
      link: { label: 'Visit 5eutility.com', href: 'https://5eutility.com' },
      features: [
        'Battle Map — Draw maps with ground and object layers, then play together with synchronized tokens, doors, linked stairs, lighting, darkvision and fog of war',
        'Storyboard — Present campaign scenes as an illustrated, book-style sequence',
        'Sessions & Campaign Guide — Plan encounters, NPCs, pacing and hooks, and keep campaign details, NPCs and quests organized',
        'Combat — Track combatants and hit points, and apply damage or healing during encounters',
        'Character, Inventory & Journal — Manage character sheets, equipment, currency and session recaps',
        'Roleplay Assistant — Build a character profile and generate a personalized session plan',
        'DM Board, Lore & Ideas — Privately map campaign ideas and store reference entries',
        'Shared table tools — Dice, rules reference, music cues and themes',
        'Player / DM mode — Switch the same account between player and DM',
      ],
      techStack: [
        'React 19 & Vite — Front end',
        'Node.js & Express — API server',
        'MongoDB & Mongoose — Database',
        'Socket.IO — Real-time battle map sync',
        'Cloudinary — Image hosting',
        'Stripe — Premium plans',
        'Google sign-in — Authentication',
        'Netlify & Render — Hosting',
      ],
      gallery: [
        { src: F + 'storyboard.jpg', label: 'Storyboard' },
        { src: F + 'battle-map-clear.jpg', label: 'Battle Map' },
        { src: F + 'battle-map-fog.jpg', label: 'Battle Map with fog of war' },
        { src: F + 'battle-tracker.jpg', label: 'Combat tracker' },
        { src: F + 'campaign-guide.jpg', label: 'Campaign Guide' },
        { src: F + 'roleplay.jpg', label: 'Roleplay Assistant' },
        { src: F + 'journal.jpg', label: 'Journal' },
        { src: F + 'theme-sorcerer.jpg', label: 'Sorcerer theme' },
        { src: F + 'theme-bloodhunter.jpg', label: 'Blood Hunter theme' },
        { src: F + 'theme-fighter.jpg', label: 'Fighter theme' },
        { src: F + 'theme-monk.jpg', label: 'Monk theme' },
      ],
    },
  ],
  graphicDesign: [
    {
      name: 'Digital Design Portfolio',
      category: 'Digital Design',
      description: 'A showcase of visual design work spanning branding, web design, and digital illustrations.',
      features: [
        'Adobe Illustrator — Vector graphics and logo creation',
        'Adobe Photoshop — Image editing and digital artwork',
        'Microsoft PowerPoint — Presentation design and visual storytelling',
        'AI Tools — AI-assisted design and image generation',
      ],
      skills: [
        'Logo Design — Creating brand identities and visual marks',
        'Website Design — UI/UX mockups and landing page layouts',
        'Digital Illustration — Character art and concept designs',
        'Brand Identity — Cohesive visual systems and style guides',
        'Social Media Graphics — Engaging visual content for platforms',
        'Presentation Design — Professional slides and infographics',
        'Typography — Font pairing and text-based design',
        'Color Theory — Strategic use of color palettes',
      ],
      hasDemo: 'gallery',
      designs: [
        { src: D + 'jersey-black-front.jpg', label: 'Volleyball jersey & logo — front' },
        { src: D + 'jersey-black-back.jpg', label: 'Volleyball jersey — back' },
        { src: D + 'jersey-white-front.jpg', label: 'Nocts Volleyball jersey & logo — front' },
        { src: D + 'jersey-white-back.jpg', label: 'Nocts Volleyball jersey — back' },
      ],
    },
    {
      name: 'Interactive Animation Showcase',
      category: 'Digital Design',
      description: 'A dedicated interactive canvas demonstrating advanced web animation techniques, state management, and scroll-triggered visual effects.',
      features: [
        'Anime.js — Advanced timeline sequencing and keyframes',
        'React Hooks (useRef, useEffect) — Lifecycle and DOM manipulation',
        'Scroll-based triggers and dynamic scaling',
        'Text scrambling and dynamic text splitting',
      ],
      hasDemo: 'animation',
    },
  ],
};

export const categories = [
  { key: 'godotGames',    label: 'Godot Games' },
  { key: 'webGames',      label: 'Web Based Games' },
  { key: 'websites',      label: 'Websites' },
  { key: 'graphicDesign', label: 'Digital Design' },
];

// About Me — listed as text, not as project pages.
export const programDevelopment = [
  {
    group: 'Cybersecurity',
    items: [
      'Darknet Operative — React',
      'Earth Defender — React',
      'Cyber Agents Game — React',
      'CAI cybersecurity tool',
    ],
  },
  {
    group: 'Projects',
    items: [
      'ZooRiverEcoSystem html game',
      'ABB Project',
      'Cyberdeck',
      'WTS Intro to UE5',
      'Smart Watch Arduino',
      'Quest-Board',
      'Godot Projects',
      'Unreal Projects',
    ],
  },
];
