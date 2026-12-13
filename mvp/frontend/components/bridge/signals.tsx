/** International Code of Signals: flags (vector), single-letter meanings, Morse and NATO phonetics. */

const R = "#E4002B", B = "#003F87", Y = "#FFD100", K = "#111111", W = "#FFFFFF";

const rect = (x: number, y: number, w: number, h: number, fill: string, key?: string | number) => (
  <rect key={key ?? `${x}${y}${fill}`} x={x} y={y} width={w} height={h} fill={fill} />
);
const hStripes = (colors: string[]) => colors.map((c, i) => rect(0, (40 / colors.length) * i, 60, 40 / colors.length + 0.2, c, i));
const vStripes = (colors: string[]) => colors.map((c, i) => rect((60 / colors.length) * i, 0, 60 / colors.length + 0.2, 40, c, i));
const saltire = (bg: string, fg: string) => [rect(0, 0, 60, 40, bg, "bg"), <path key="x" d="M0 0L60 40M60 0L0 40" stroke={fg} strokeWidth={8} />];
const cross = (bg: string, fg: string) => [rect(0, 0, 60, 40, bg, "bg"), rect(25, 0, 10, 40, fg, "v"), rect(0, 15, 60, 10, fg, "h")];
const centre = (bg: string, fg: string) => [rect(0, 0, 60, 40, bg, "bg"), rect(20, 13.33, 20, 13.34, fg, "c")];

// 60 × 40 viewBox; hoist (mast side) on the left.
const FLAG_ART: Record<string, React.ReactNode> = {
  A: [rect(0, 0, 30, 40, W, "w"), <path key="b" d="M30 0H60L45 20L60 40H30Z" fill={B} />],
  B: <path d="M0 0H60L45 20L60 40H0Z" fill={R} />,
  C: hStripes([B, W, R, W, B]),
  D: [rect(0, 0, 60, 40, Y, "y"), rect(0, 10, 60, 20, B, "b")],
  E: hStripes([B, R]),
  F: [rect(0, 0, 60, 40, W, "w"), <path key="d" d="M30 0L60 20L30 40L0 20Z" fill={R} />],
  G: vStripes([Y, B, Y, B, Y, B]),
  H: vStripes([W, R]),
  I: [rect(0, 0, 60, 40, Y, "y"), <circle key="c" cx={30} cy={20} r={10} fill={K} />],
  J: hStripes([B, W, B]),
  K: vStripes([Y, B]),
  L: [rect(0, 0, 60, 40, Y, "y"), rect(30, 0, 30, 20, K, 1), rect(0, 20, 30, 20, K, 2)],
  M: saltire(B, W),
  N: Array.from({ length: 16 }, (_, i) => rect((i % 4) * 15, Math.floor(i / 4) * 10, 15, 10, (i % 4 + Math.floor(i / 4)) % 2 ? W : B, i)),
  O: [rect(0, 0, 60, 40, Y, "y"), <path key="r" d="M0 0H60V40Z" fill={R} />],
  P: centre(B, W),
  Q: rect(0, 0, 60, 40, Y),
  R: cross(R, Y),
  S: centre(W, B),
  T: vStripes([R, W, B]),
  U: [rect(0, 0, 60, 40, W, "w"), rect(0, 0, 30, 20, R, 1), rect(30, 20, 30, 20, R, 2)],
  V: saltire(W, R),
  W: [rect(0, 0, 60, 40, B, "b"), rect(10, 6.67, 40, 26.66, W, "w"), rect(20, 13.33, 20, 13.34, R, "r")],
  X: cross(W, B),
  Y: [rect(0, 0, 60, 40, Y, "y"), ...[-40, -26, -12, 2, 16, 30, 44, 58].map((x) => <path key={x} d={`M${x} 0L${x + 40} 40`} stroke={R} strokeWidth={7} />)],
  Z: [
    <path key="t" d="M0 0H60L30 20Z" fill={Y} />, <path key="r" d="M60 0V40L30 20Z" fill={B} />,
    <path key="b" d="M0 40H60L30 20Z" fill={R} />, <path key="l" d="M0 0V40L30 20Z" fill={K} />,
  ],
};

export const FLAG_MEANING: Record<string, string> = {
  A: "Diver down, keep well clear at slow speed", B: "Carrying dangerous goods", C: "Yes (affirmative)",
  D: "Keep clear, manoeuvring with difficulty", E: "Altering course to starboard", F: "I am disabled, communicate with me",
  G: "I require a pilot", H: "Pilot on board", I: "Altering course to port", J: "On fire with dangerous cargo, keep clear",
  K: "I wish to communicate with you", L: "Stop your vessel instantly", M: "My vessel is stopped, making no way",
  N: "No (negative)", O: "Man overboard", P: "All persons report on board, about to sail", Q: "Request free pratique",
  R: "No single-letter meaning", S: "Operating astern propulsion", T: "Keep clear, pair trawling",
  U: "You are running into danger", V: "Require assistance", W: "Require medical assistance",
  X: "Stop your intentions, watch for my signals", Y: "Dragging my anchor", Z: "I require a tug",
};

export const EMERGENCY_FLAGS = ["A", "H", "O", "V"];

export const PHONETIC: Record<string, string> = {
  A: "Alfa", B: "Bravo", C: "Charlie", D: "Delta", E: "Echo", F: "Foxtrot", G: "Golf", H: "Hotel", I: "India",
  J: "Juliett", K: "Kilo", L: "Lima", M: "Mike", N: "November", O: "Oscar", P: "Papa", Q: "Quebec", R: "Romeo",
  S: "Sierra", T: "Tango", U: "Uniform", V: "Victor", W: "Whiskey", X: "X-ray", Y: "Yankee", Z: "Zulu",
  0: "Zero", 1: "One", 2: "Two", 3: "Tree", 4: "Fower", 5: "Fife", 6: "Six", 7: "Seven", 8: "Eight", 9: "Niner",
};

export const MORSE: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-",
  L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-",
  W: ".--", X: "-..-", Y: "-.--", Z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-",
  5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.",
};

export function Flag({ letter, size = 48 }: { letter: string; size?: number }) {
  const art = FLAG_ART[letter];
  const label = art ? `Flag ${letter} (${PHONETIC[letter]}): ${FLAG_MEANING[letter]}` : `Numeral ${letter}`;
  return (
    <svg viewBox="0 0 60 40" width={size} height={(size * 2) / 3} role="img" aria-label={label} className="shrink-0 rounded-[3px]">
      <title>{label}</title>
      {art ?? (
        // shortcut: numerals show as a plain tile; draw real numeral pennants if needed.
        <>
          <rect width={60} height={40} fill="#E2E8F0" />
          <text x={30} y={29} textAnchor="middle" fontSize={26} fontWeight={700} fill="#0F172A">{letter}</text>
        </>
      )}
      <rect width={60} height={40} fill="none" stroke="#94A3B8" strokeWidth={1} />
    </svg>
  );
}

/** Read text aloud with the browser's built-in speech engine. */
export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
  return true;
}
