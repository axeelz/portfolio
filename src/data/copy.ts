export const copy = {
  presentation: {
    location: "Paris, France",
  },
  sky: {
    open: "Paint the sky",
    hint: "Ask AI for any sky",
    idle: "Describe a sky, AI paints it",
    placeholder: "a jazz bar at 2am",
    painting: "AI is painting",
    slow: "AI is painting, slower than usual",
    painted: "Painted by AI just for you",
    example: "Example, painted earlier by AI",
    failed: "The AI did not answer, try again",
    spent: "AI is off until tomorrow, try an example",
    submit: "Paint this sky",
    clear: "Back to the normal sky",
  },
  navbar: {
    theme: { dark: "Dark mode", light: "Light mode", system: "System theme" },
  },
  freelance: {
    title: "Freelance",
    pitch:
      "I build websites, apps and tools for teams of any size. You talk directly to the person writing the code.",
    yourProject: "Your project?",
    yourProjectDescription:
      "A website, an app, a tool. I take on a few projects on evenings and weekends.",
  },
  projects: {
    title: "Projects",
    visit: "Visit website",
    source: "See on GitHub",
    more: "More projects on GitHub",
    moreDescription: "Smaller tools and experiments.",
  },
  garden: {
    title: "Garden",
    pitch: "Music, tools and apps I'm enjoying right now.",
    song: "Random song from my playlist",
    tools: "Tools I enjoyed recently",
    builtWith: "What I usually build with",
    dock: "Cool apps in my dock",
    play: "Play",
    pause: "Pause",
    anotherSong: "Another one",
    songError: "Could not load a song. Please try again.",
    playError: "Could not play this preview.",
  },
  contact: {
    navLabel: "Contact",
    title: "Got a project?",
    pitch: "Tell me what you need.",
    copyEmail: "Copy email address",
    copied: "Copied",
    elsewhere: "Elsewhere",
    views: "views",
  },
  notFound: {
    title: "Page not found",
    label: "Error 404",
    lead: "Nothing up here but",
    clouds: "clouds",
    stars: "stars",
    home: "Let's get you back home",
  },
} as const;

type Segment =
  | { text: string }
  | { label: string; section: string }
  | { label: string; href: string };

export const bioParagraph: Segment[] = [
  { text: "I'm a software engineer at " },
  { label: "SNCF Connect & Tech", href: "https://www.sncf-connect-tech.fr/en/" },
  { text: " and on the side I " },
  { label: "freelance", section: "freelance" },
  { text: " and build " },
  { label: "my own apps", section: "projects" },
  { text: "." },
];
