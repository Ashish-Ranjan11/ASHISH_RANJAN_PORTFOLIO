export type Chapter = { no: string; word: string; org: string; role: string; cutout: string; caption: string; /** the story, up to its last word */ text: string; /** that last word, which jumps to the next chapter */ leaps: string };

/** If you change a word here, print the pages again: python3 tools/book/render.py */
export const CHAPTERS: Chapter[] = [
  {
    no: "one", word: "Argue", org: "Reverbs", role: "Co-Lead, the Debating & Literary Club of SMIT", cutout: "/shop/pop-mic.webp", caption: "In which everybody disagrees",
    text: "I co-lead Reverbs, the debating and literary club at SMIT. Most evenings there end in an argument, which is the whole idea. It taught me to have my reasons ready before anyone asks for them. Some things, though, are easier to explain with a", leaps: "picture.",
  },
  {
    no: "two", word: "Frame", org: "CINEMATES", role: "Executive Director, Design, SMIT", cutout: "/shop/pop-film.webp", caption: "In which the lights go down",
    text: "At CINEMATES I look after design: the posters, the look of the club, whatever goes on the wall before a screening. A poster has about two seconds to make you stop walking. Then it has to win over a complete", leaps: "stranger.",
  },
  {
    no: "three", word: "Persuade", org: "Model UN & debate", role: "Delegate and speaker", cutout: "/shop/pop-gavel.webp", caption: "In which somebody has to agree",
    text: "Model UN hands you a country and tells you to defend it, whether you agree with it or not. So you learn the other side's case first, then stand up and talk. I test my own models the same way, by arguing against them. Right, back on the", leaps: "shelf.",
  },
];
