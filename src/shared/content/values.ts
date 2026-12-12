/**
 * NSEYA values (spec 5h, copy deck "What we stand for" and "How we work: NSEYA").
 * The five values spell the group's name. `about` is the About page line;
 * `team` is the Careers line, written to the people who join us.
 */
export interface NseyaValue {
  letter: "N" | "S" | "E" | "Y" | "A";
  name: string;
  about: string;
  team: string;
}

export const nseyaValues: NseyaValue[] = [
  { letter: "N", name: "No harm, ever", about: "Everyone home safe and well, every day.", team: "You go home safe and well, every day." },
  {
    letter: "S",
    name: "Simply lean",
    about: "You pay for the work, not for layers of management: one margin, no waste, better every week.",
    team: "No wasted effort, and better every week.",
  },
  { letter: "E", name: "Engineered certainty", about: "We promise what we can measure, and we deliver what we promise.", team: "We do what we promise." },
  {
    letter: "Y",
    name: "Yes to opportunity",
    about: "Half of our people will be graduates who were still waiting for a break, and one in five will come from local young people, apprenticeships and Jobcentre referrals.",
    team: "We open doors and help you grow.",
  },
  { letter: "A", name: "Accountable and open", about: "You see the same numbers we see, every week, and we own our mistakes.", team: "One team, honest numbers, mistakes owned and fixed." },
];

/** One line for PDFs, proposals and email signatures. */
export const nseyaLine = `NSEYA: ${nseyaValues.map((v) => v.name).join(" · ")}`;
