export type ThemeMode = "light" | "dark";

export interface ThemePalette {
  background: string;
  surface: string;
  surfaceRaised: string;
  surfaceHover: string;
  sidebar: string;
  border: string;
  borderStrong: string;
  text: string;
  heading: string;
  muted: string;
  primary: string;
  primaryHover: string;
  primarySoft: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
  shadow: string;
}

export interface AppTheme {
  id: string;
  name: string;
  description: string;
  light: ThemePalette;
  dark: ThemePalette;
}

export const THEMES: AppTheme[] = [
  {
    id: "signal", name: "Signal Bloom", description: "Indigo, coral, and amber — the signature Fletch palette.",
    light: { background:"#f6f7fb",surface:"#ffffff",surfaceRaised:"#ffffff",surfaceHover:"#f0f1f8",sidebar:"#eeeff7",border:"#dfe2ec",borderStrong:"#c8cddd",text:"#4b5062",heading:"#171a2b",muted:"#858a9d",primary:"#4d4bd7",primaryHover:"#3e3abf",primarySoft:"#ecebff",accent:"#ff626b",success:"#159a78",warning:"#e99525",danger:"#dc485b",shadow:"rgba(31,35,66,.12)" },
    dark: { background:"#15151d",surface:"#1d1d28",surfaceRaised:"#242431",surfaceHover:"#2a2a39",sidebar:"#191923",border:"#303141",borderStrong:"#404258",text:"#c7c8d3",heading:"#f7f6fb",muted:"#828396",primary:"#8884ff",primaryHover:"#a09dff",primarySoft:"#2b294d",accent:"#ff727a",success:"#48cba5",warning:"#f8b84f",danger:"#ff7180",shadow:"rgba(0,0,0,.35)" },
  },
  {
    id: "tide", name: "Northern Tide", description: "Calm ocean blues with crisp mint status colors.",
    light: { background:"#f3f7f8",surface:"#ffffff",surfaceRaised:"#ffffff",surfaceHover:"#eaf2f4",sidebar:"#e7f0f2",border:"#d4e1e4",borderStrong:"#b8cdd1",text:"#40565d",heading:"#112d35",muted:"#789097",primary:"#087f8c",primaryHover:"#066a75",primarySoft:"#dff3f4",accent:"#e06c55",success:"#16866f",warning:"#c98623",danger:"#c94852",shadow:"rgba(19,62,72,.12)" },
    dark: { background:"#102126",surface:"#172b31",surfaceRaised:"#1c343b",surfaceHover:"#213d45",sidebar:"#0d1c20",border:"#29444c",borderStrong:"#385a64",text:"#bdd0d4",heading:"#edf8f8",muted:"#6e8e95",primary:"#55c4cf",primaryHover:"#71d6df",primarySoft:"#1c4147",accent:"#f09077",success:"#5bd0b1",warning:"#e8b764",danger:"#ef7c86",shadow:"rgba(0,0,0,.34)" },
  },
  {
    id: "orchard", name: "Paper Orchard", description: "Warm paper surfaces with botanical green and plum.",
    light: { background:"#f8f5ef",surface:"#fffdf9",surfaceRaised:"#ffffff",surfaceHover:"#f1ece3",sidebar:"#f0ebe1",border:"#e2d9ca",borderStrong:"#cdbfaa",text:"#5e574d",heading:"#29231e",muted:"#92887b",primary:"#4d7c63",primaryHover:"#38644e",primarySoft:"#e2eee7",accent:"#9b5572",success:"#4d8468",warning:"#bc792f",danger:"#bd4e5d",shadow:"rgba(65,50,34,.12)" },
    dark: { background:"#201d1b",surface:"#2b2724",surfaceRaised:"#332e2a",surfaceHover:"#3b3530",sidebar:"#1b1917",border:"#463e38",borderStrong:"#5b5048",text:"#d7cec2",heading:"#fff8ed",muted:"#93877a",primary:"#8fc4a4",primaryHover:"#a7d5b8",primarySoft:"#2d4739",accent:"#d58aaa",success:"#8bc8a4",warning:"#e3ae68",danger:"#e9808a",shadow:"rgba(0,0,0,.36)" },
  },
  {
    id: "mono", name: "Studio Mono", description: "Neutral, high-clarity workspace with electric blue focus.",
    light: { background:"#f5f5f6",surface:"#ffffff",surfaceRaised:"#ffffff",surfaceHover:"#ededf0",sidebar:"#e9e9ec",border:"#d9d9de",borderStrong:"#bfc0c8",text:"#4c4d55",heading:"#18191e",muted:"#85868f",primary:"#2867d8",primaryHover:"#1f54b5",primarySoft:"#e4edff",accent:"#7157c8",success:"#228367",warning:"#bd7922",danger:"#cb4655",shadow:"rgba(30,32,40,.12)" },
    dark: { background:"#16171a",surface:"#202126",surfaceRaised:"#27282e",surfaceHover:"#2d2f35",sidebar:"#121316",border:"#35373e",borderStrong:"#494c55",text:"#c8c9ce",heading:"#f4f4f5",muted:"#82848c",primary:"#6ea0ff",primaryHover:"#8ab3ff",primarySoft:"#263655",accent:"#a995ee",success:"#61c9a5",warning:"#ebb25d",danger:"#f17481",shadow:"rgba(0,0,0,.4)" },
  },
  { id:"sakura",name:"Sakura Blush",description:"Soft cherry blossom pink with romantic berry accents.",light:{background:"#fff7fa",surface:"#ffffff",surfaceRaised:"#ffffff",surfaceHover:"#fcecf3",sidebar:"#fbeaf1",border:"#efd5e0",borderStrong:"#dfb9c9",text:"#684e5b",heading:"#361c29",muted:"#a0808f",primary:"#d84f83",primaryHover:"#bd3c6f",primarySoft:"#fde1ec",accent:"#9b6bd6",success:"#3c9b7b",warning:"#d58a36",danger:"#cf4059",shadow:"rgba(112,51,79,.13)"},dark:{background:"#251820",surface:"#321f29",surfaceRaised:"#3b2632",surfaceHover:"#462d3a",sidebar:"#1f141b",border:"#583748",borderStrong:"#71475b",text:"#e6cbd8",heading:"#fff3f8",muted:"#a5798f",primary:"#ff82b2",primaryHover:"#ff9fc4",primarySoft:"#512b3e",accent:"#c69af4",success:"#72cfad",warning:"#efb66e",danger:"#ff7788",shadow:"rgba(0,0,0,.38)"}},
  { id:"lavender",name:"Lavender Lace",description:"Dreamy lilac surfaces with periwinkle and orchid details.",light:{background:"#faf8ff",surface:"#ffffff",surfaceRaised:"#ffffff",surfaceHover:"#f1edfb",sidebar:"#f0ecfa",border:"#ddd5ef",borderStrong:"#c3b5df",text:"#5d5470",heading:"#2b2141",muted:"#9185a8",primary:"#7d61c8",primaryHover:"#674bb2",primarySoft:"#ebe3ff",accent:"#d161a0",success:"#438e78",warning:"#c88932",danger:"#c94e6c",shadow:"rgba(70,51,111,.13)"},dark:{background:"#1e1929",surface:"#292238",surfaceRaised:"#332a45",surfaceHover:"#3b3150",sidebar:"#181420",border:"#493c60",borderStrong:"#604e7b",text:"#d8cee8",heading:"#faf6ff",muted:"#8f82a6",primary:"#b49aff",primaryHover:"#c6b2ff",primarySoft:"#413363",accent:"#ed8ac1",success:"#75c8ab",warning:"#eab366",danger:"#f17c96",shadow:"rgba(0,0,0,.38)"}},
  { id:"peach",name:"Peach Sorbet",description:"Warm peach, apricot, and raspberry with a cheerful finish.",light:{background:"#fff8f3",surface:"#ffffff",surfaceRaised:"#ffffff",surfaceHover:"#faeee6",sidebar:"#f9ece3",border:"#ecd7c9",borderStrong:"#d9bba8",text:"#6b574b",heading:"#39251d",muted:"#9a8172",primary:"#ef7f63",primaryHover:"#d9664c",primarySoft:"#ffe4d9",accent:"#d64d86",success:"#478e70",warning:"#c98227",danger:"#ce4857",shadow:"rgba(104,62,40,.13)"},dark:{background:"#261b18",surface:"#33231f",surfaceRaised:"#3d2a25",surfaceHover:"#47312b",sidebar:"#201613",border:"#594039",borderStrong:"#735249",text:"#e7d1c7",heading:"#fff7f2",muted:"#a17f70",primary:"#ff9a7e",primaryHover:"#ffb19a",primarySoft:"#54342c",accent:"#f279aa",success:"#79c59f",warning:"#edb266",danger:"#f2737e",shadow:"rgba(0,0,0,.38)"}},
  { id:"rosepine",name:"Rose Pine",description:"Muted rose, foam, and iris inspired by a quiet evening.",light:{background:"#faf4ed",surface:"#fffaf3",surfaceRaised:"#ffffff",surfaceHover:"#f4ede4",sidebar:"#f2e9e1",border:"#dfdad9",borderStrong:"#c9c0c2",text:"#575279",heading:"#1f1d2e",muted:"#9893a5",primary:"#286983",primaryHover:"#1f5368",primarySoft:"#e0edef",accent:"#907aa9",success:"#56949f",warning:"#d58b33",danger:"#b4637a",shadow:"rgba(55,45,72,.12)"},dark:{background:"#191724",surface:"#1f1d2e",surfaceRaised:"#26233a",surfaceHover:"#2a273f",sidebar:"#12101c",border:"#403d52",borderStrong:"#57526e",text:"#e0def4",heading:"#f2e9e1",muted:"#817c9c",primary:"#9ccfd8",primaryHover:"#b3dde4",primarySoft:"#29424a",accent:"#c4a7e7",success:"#9ccfd8",warning:"#f6c177",danger:"#eb6f92",shadow:"rgba(0,0,0,.4)"}},
  { id:"cyber",name:"Cyber Lime",description:"Electric lime and cyan over a precise technical workspace.",light:{background:"#f5f8f3",surface:"#ffffff",surfaceRaised:"#ffffff",surfaceHover:"#edf3e9",sidebar:"#eaf1e6",border:"#d7e0d2",borderStrong:"#b7c7af",text:"#4a5848",heading:"#172015",muted:"#7f907b",primary:"#4b8f20",primaryHover:"#377315",primarySoft:"#e1f2d6",accent:"#008f9c",success:"#378b69",warning:"#bc7b1f",danger:"#c94653",shadow:"rgba(39,70,31,.12)"},dark:{background:"#101510",surface:"#182019",surfaceRaised:"#202921",surfaceHover:"#263128",sidebar:"#0b100c",border:"#354237",borderStrong:"#48594b",text:"#c5d4c4",heading:"#f2ffe9",muted:"#748775",primary:"#9be15d",primaryHover:"#b3f178",primarySoft:"#2b4620",accent:"#54dbe4",success:"#72d0a4",warning:"#e9b75c",danger:"#f27480",shadow:"rgba(0,0,0,.42)"}},
  { id:"nord",name:"Nord Frost",description:"Arctic blue-gray with restrained frost and aurora colors.",light:{background:"#f0f3f7",surface:"#ffffff",surfaceRaised:"#ffffff",surfaceHover:"#e5e9f0",sidebar:"#e8edf3",border:"#d8dee9",borderStrong:"#b8c2d1",text:"#3b4252",heading:"#2e3440",muted:"#6f7a8b",primary:"#5e81ac",primaryHover:"#4c6f91",primarySoft:"#e1e9f3",accent:"#b48ead",success:"#5f8f72",warning:"#b98835",danger:"#bf616a",shadow:"rgba(46,52,64,.12)"},dark:{background:"#2e3440",surface:"#3b4252",surfaceRaised:"#434c5e",surfaceHover:"#465066",sidebar:"#252a34",border:"#4c566a",borderStrong:"#657087",text:"#d8dee9",heading:"#eceff4",muted:"#8993a4",primary:"#88c0d0",primaryHover:"#9bd0dc",primarySoft:"#3a5663",accent:"#b48ead",success:"#a3be8c",warning:"#ebcb8b",danger:"#bf616a",shadow:"rgba(0,0,0,.38)"}},
  { id:"solarized",name:"Solarized",description:"Classic precision with cyan, blue, and golden highlights.",light:{background:"#fdf6e3",surface:"#fffdf2",surfaceRaised:"#ffffff",surfaceHover:"#f5eedc",sidebar:"#f3ead5",border:"#e4dcc4",borderStrong:"#cfc3a4",text:"#586e75",heading:"#073642",muted:"#87989b",primary:"#268bd2",primaryHover:"#1a6fb0",primarySoft:"#dcecf2",accent:"#6c71c4",success:"#2aa198",warning:"#b58900",danger:"#dc322f",shadow:"rgba(62,70,60,.12)"},dark:{background:"#002b36",surface:"#073642",surfaceRaised:"#0b414e",surfaceHover:"#0d4653",sidebar:"#001f27",border:"#1a5260",borderStrong:"#276a79",text:"#93a1a1",heading:"#eee8d5",muted:"#658188",primary:"#268bd2",primaryHover:"#3a9be0",primarySoft:"#124c61",accent:"#6c71c4",success:"#2aa198",warning:"#b58900",danger:"#dc322f",shadow:"rgba(0,0,0,.4)"}},
  { id:"gruvbox",name:"Gruvbox",description:"Earthy retro contrast with warm amber and aqua accents.",light:{background:"#f9f5d7",surface:"#fbf8ef",surfaceRaised:"#ffffff",surfaceHover:"#f0ebd2",sidebar:"#eee7c9",border:"#d5c4a1",borderStrong:"#bdae93",text:"#504945",heading:"#282828",muted:"#7c6f64",primary:"#076678",primaryHover:"#09545f",primarySoft:"#dce8dc",accent:"#8f3f71",success:"#427b58",warning:"#b57614",danger:"#9d0006",shadow:"rgba(60,48,37,.13)"},dark:{background:"#1d2021",surface:"#282828",surfaceRaised:"#32302f",surfaceHover:"#3c3836",sidebar:"#191b1c",border:"#504945",borderStrong:"#665c54",text:"#ebdbb2",heading:"#fbf1c7",muted:"#928374",primary:"#83a598",primaryHover:"#9ab8aa",primarySoft:"#344947",accent:"#d3869b",success:"#8ec07c",warning:"#fabd2f",danger:"#fb4934",shadow:"rgba(0,0,0,.42)"}},
  { id:"forest",name:"Everforest",description:"Moss, jade, and warm cream for a calm natural workspace.",light:{background:"#f8f5f0",surface:"#fdfcf8",surfaceRaised:"#ffffff",surfaceHover:"#f0ece4",sidebar:"#ece8df",border:"#d8d2c4",borderStrong:"#beb6a6",text:"#4f5b52",heading:"#2d353b",muted:"#859289",primary:"#3a94c5",primaryHover:"#2d7ca6",primarySoft:"#deedf1",accent:"#df69ba",success:"#35a77c",warning:"#d79525",danger:"#f85552",shadow:"rgba(49,64,56,.12)"},dark:{background:"#1e2326",surface:"#272e2d",surfaceRaised:"#313937",surfaceHover:"#37413e",sidebar:"#181e1d",border:"#475258",borderStrong:"#5b676b",text:"#d3c6aa",heading:"#e6e2cc",muted:"#859289",primary:"#7fbbb3",primaryHover:"#93c8bf",primarySoft:"#304945",accent:"#d699b6",success:"#83c092",warning:"#dbbc7f",danger:"#e67e80",shadow:"rgba(0,0,0,.4)"}},
  { id:"arctic",name:"Arctic Ice",description:"Bright glacial surfaces and clean crystalline blue focus.",light:{background:"#f4f9fc",surface:"#ffffff",surfaceRaised:"#ffffff",surfaceHover:"#eaf4f8",sidebar:"#e7f2f7",border:"#d2e4ec",borderStrong:"#b5d0dc",text:"#45616d",heading:"#173442",muted:"#78939f",primary:"#1687b5",primaryHover:"#0f6f98",primarySoft:"#dceff7",accent:"#6c72d9",success:"#288c78",warning:"#ca8528",danger:"#cd4b60",shadow:"rgba(27,75,96,.12)"},dark:{background:"#10242d",surface:"#17313c",surfaceRaised:"#1d3b48",surfaceHover:"#234653",sidebar:"#0c1c23",border:"#2b5260",borderStrong:"#3d6877",text:"#c4dce4",heading:"#effcff",muted:"#7695a0",primary:"#59c5ed",primaryHover:"#77d2f2",primarySoft:"#214b5d",accent:"#9fa8ff",success:"#67cfb3",warning:"#efb767",danger:"#f17588",shadow:"rgba(0,0,0,.4)"}},
  { id:"midnight",name:"Midnight Neon",description:"Deep navy with vivid violet, cyan, and magenta signals.",light:{background:"#f5f6fb",surface:"#ffffff",surfaceRaised:"#ffffff",surfaceHover:"#eceffa",sidebar:"#e9ecf7",border:"#d8dced",borderStrong:"#bcc3dc",text:"#4d5470",heading:"#171d38",muted:"#8188a4",primary:"#5a55d6",primaryHover:"#4640bd",primarySoft:"#e6e5ff",accent:"#d34ca5",success:"#218d7c",warning:"#c88724",danger:"#d04363",shadow:"rgba(35,40,89,.13)"},dark:{background:"#0e1020",surface:"#171a2d",surfaceRaised:"#1e2238",surfaceHover:"#252a43",sidebar:"#0a0c18",border:"#303653",borderStrong:"#454c70",text:"#c8cbed",heading:"#f5f4ff",muted:"#73799d",primary:"#8b83ff",primaryHover:"#a39dff",primarySoft:"#302d5c",accent:"#ff70c8",success:"#54dcc5",warning:"#ffc064",danger:"#ff6985",shadow:"rgba(0,0,0,.45)"}},
];

export function applyTheme(theme: AppTheme, mode: ThemeMode): void {
  const root = document.documentElement;
  const palette = theme[mode];
  root.dataset.theme = theme.id;
  root.dataset.mode = mode;
  for (const [key, value] of Object.entries(palette)) {
    root.style.setProperty(`--${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`, value);
  }
  root.style.colorScheme = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", palette.primary);
}
