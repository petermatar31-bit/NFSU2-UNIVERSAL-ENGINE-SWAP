export const PROTAGONIST = {
  name: "Nabil Khoury",
  age: 23,
  home: "Bourj Hammoud, Beirut",
  dayJob: "Apprentice mechanic at a small family garage",
  dream: "Open a proper workshop and give his family a stable life",
  personality: ["Resourceful", "Loyal", "Quietly ambitious"],
  appearance: "Lean young Lebanese man, olive complexion, dark wavy hair, brown eyes, light stubble, tired but determined expression.",
  outfit: "Faded charcoal hoodie under an olive mechanic jacket with a stitched name patch, dark work jeans, worn black sneakers, fingerless mechanic gloves and a red thread bracelet.",
  startingCar: "2004 Peugeot 206 1.4",
  carLook: "Old silver hatchback with a sun-faded hood, mismatched front bumper, one scraped rear quarter and simple steel wheels."
};

export const STORY_CHAPTERS = [
  {
    title: "THE LAST NOTICE",
    location: "Bourj Hammoud · Beirut",
    text: "Nabil Khoury is twenty-three and knows the sound of every tired engine in the garage where he works. By day he repairs other people's cars for a small wage. At home, his mother stretches every lira and his younger sister Mira studies by the kitchen light. A rent notice sits beside the kettle. Nabil has talent, but talent does not pay the bills.",
    subtitle: "In a city that never really sleeps, one young mechanic is running out of time."
  },
  {
    title: "FOUR WHEELS AND A PROMISE",
    location: "Bourj Hammoud",
    text: "After months of saving, Nabil buys a battered 2004 Peugeot 206 from a neighbour. The paint is tired, the bumper does not match, and the radio only works when it feels like it. It is not a dream car. It is the first thing he owns that might take him somewhere.",
    subtitle: "A worn little hatchback. A full tank. One chance."
  },
  {
    title: "AFTER MIDNIGHT",
    location: "Beirut · Mar Mikhael",
    text: "A co-worker tells Nabil about the midnight meets: closed industrial lots, whispered invitations, cash prizes and drivers who treat reputation like currency. Nabil knows the scene is unofficial and the risks are real. But the first prize could clear the rent. He enters one small event, promising himself it will be the last.",
    subtitle: "The night crowd sees a slow car. Nabil sees a way out."
  },
  {
    title: "A NAME ON THE WALL",
    location: "Jounieh Bay",
    text: "Nabil surprises the regulars by driving with patience instead of panic. He learns the routes, earns respect and meets Layla, a photographer who documents the scene. She reminds him that the people cheering tonight will not be there to help if things go wrong. Meanwhile, Rami 'The Falcon' Haddad, the scene's celebrated champion, decides the newcomer is a threat.",
    subtitle: "Respect is earned. Trust is harder."
  },
  {
    title: "THE PRICE OF SPEED",
    location: "Mount Lebanon",
    text: "The prize money grows, but so do the demands. Rami offers Nabil a place in his crew if he will throw a race and help rig the final. Nabil refuses. A bad night costs him his garage job, and the family learns where the money came from. His mother is not impressed by trophies; she asks him what kind of future he is building.",
    subtitle: "Winning every race means nothing if he loses himself."
  },
  {
    title: "THE LEVANT CROWN",
    location: "Beirut · The Final Meet",
    text: "Nabil challenges Rami in the season finale. The race is the biggest night of his life, but the real turning point comes before the engines start: Nabil insists the final be moved to a properly closed course with marshals and safety barriers. The crowd follows. Rami must choose between his reputation and the new rules. Nabil races for the prize, but also for a future where the scene can exist without destroying the people in it.",
    subtitle: "He came looking for quick money. He leaves with a reason to build something better."
  },
  {
    title: "A GARAGE OF HIS OWN",
    location: "Bourj Hammoud",
    text: "The prize and the friends he made help Nabil reopen a small workshop. The Peugeot stays outside, still scratched and still silver. It is a reminder of where he started. The night meets become organised closed-course events, and the next generation has somewhere safer to learn. Nabil has not become rich overnight. He has built a beginning.",
    subtitle: "The road was never the destination. It was the way home."
  }
];

export const RACE_EVENTS = [
  { id:"first-run", name:"FIRST RUN", district:"Beirut · Industrial Quarter", tier:1, reward:1200, timeLimit:105, description:"Prove the old Peugeot belongs in the midnight meet.", route:[[0,-420],[420,-420],[420,0],[0,0]] },
  { id:"corniche-lights", name:"CORNICHE LIGHTS", district:"Beirut · Seafront", tier:1, reward:1800, timeLimit:115, description:"A fast coastal time trial. Keep it clean and hit every checkpoint.", route:[[0,420],[-420,420],[-420,0],[0,0]] },
  { id:"bay-run", name:"BAY RUN", district:"Jounieh Bay", tier:2, reward:2600, timeLimit:125, description:"A technical night run inspired by the curve of the bay.", route:[[420,0],[420,-420],[0,-420],[0,0]] },
  { id:"mountain-line", name:"MOUNTAIN LINE", district:"Baabda · Mount Lebanon", tier:2, reward:3800, timeLimit:140, description:"A flowing foothill route where control matters more than raw power.", route:[[-420,0],[-420,420],[0,420],[0,0]] },
  { id:"mar-mikhael-circuit", name:"MAR MIKHAEL CIRCUIT", district:"Beirut · Mar Mikhael", tier:3, reward:5200, timeLimit:150, description:"The local crews are watching. Complete the four-point city circuit.", route:[[420,0],[420,420],[0,420],[0,0]] },
  { id:"levant-crown", name:"THE LEVANT CROWN", district:"Beirut · Championship Course", tier:4, reward:10000, timeLimit:180, description:"Face Rami in the finale on a closed championship course.", route:[[0,-420],[-420,-420],[-420,0],[0,0]] }
];

export const RIVALS = [
  { name:"Rami “The Falcon” Haddad", role:"Current night-run champion", car:"Black Mitsubishi Lancer Evolution VIII", quote:"A reputation is easy to lose. Try taking mine." },
  { name:"Layla Nassar", role:"Photographer and Nabil's reality check", car:"White Peugeot 206", quote:"The best story is the one where everyone gets home." },
  { name:"Sami “Wrench” Mansour", role:"Garage friend and first crew member", car:"Blue Nissan 240SX", quote:"That Peugeot is held together by hope. Let's make it quick." }
];
