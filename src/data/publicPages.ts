import { PASSPHRASE_WORDS } from './datasets.ts';
import { GENERATOR_MAP } from './seoCatalog.ts';
import { TEST_ADDRESS_NOTICE } from '../utils/testAddress.ts';

export const SITE_NAME = 'RandomKit';

/** Content revision for sitemap lastmod. Update when public copy changes. */
export const CONTENT_REVISION = '2026-12-03';

export const PASSPHRASE_WORD_COUNT = PASSPHRASE_WORDS.length;

export interface PublicFaq {
  question: string;
  answer: string;
  links?: PublicLink[];
}

export interface PublicLink {
  href: string;
  label: string;
}

export interface PublicNote {
  title: string;
  paragraphs: string[];
}

export interface PublicPage {
  path: string;
  title: string;
  description: string;
  h1: string;
  /** Short line shown on the page and used as the meta description. */
  lead: string;
  /** Answer-first paragraph. JSON-LD descriptions copy this string. */
  summary: string;
  stepsTitle: string;
  steps: string[];
  limitsTitle: string;
  limits: string[];
  notes?: PublicNote[];
  faqs: PublicFaq[];
  related: PublicLink[];
  /** Optional homepage group. Tools without a group stay in the main list. */
  group?: string;
  kind: 'home' | 'tool' | 'article' | 'legal';
  indexable: boolean;
  ogType: 'website' | 'article';
}

const methodsLink: PublicLink = { href: '/methods', label: 'How the draws work' };
const privacyLink: PublicLink = { href: '/privacy', label: 'Privacy' };
const aboutLink: PublicLink = { href: '/about', label: 'About' };

function tool(path: string, label: string): PublicLink {
  return { href: path, label };
}

export const PUBLIC_PAGES: PublicPage[] = [
  {
    path: '/',
    title: 'RandomKit — fair list shuffles, teams, dice, passwords, and form-test data',
    description:
      'Shuffle a list, split teams, roll dice, make a password, or generate fictional form-test data in your browser. Fresh draws use Web Crypto. A seed link repeats the same result.',
    h1: 'Fair random draws you can replay',
    lead: 'Browser tools for lists, teams, dice, decisions, passwords, and form-test data, with a seed you can share.',
    summary:
      'RandomKit runs shuffles, giveaway draws, team splits, dice, decisions, and passwords in your browser. A fresh draw reads randomness from Web Crypto. A link with ?seed= repeats that draw when the inputs are the same. The giveaway draw can lock a digest of the list before the seed is chosen. The list or password you type is not uploaded. A separate form-test tool builds fictional addresses for QA. Those rows are not real residences and are not raffle draws.',
    stepsTitle: 'How a draw works',
    steps: [
      'Pick a tool and enter the list or settings you actually want to use.',
      'Run the draw, then copy the result or export CSV when the tool offers it.',
      'Share the seed link only if the other person has the same inputs and should see the same result.',
    ],
    limitsTitle: 'What a seed does not prove',
    limits: [
      'Seeded replay uses a deterministic generator: an FNV-1a hash of the seed, then Mulberry32. It is not a second cryptographic draw.',
      'A seed published after the result is visible does not prove the draw was committed in advance. Agree the inputs and the seed first when the result matters.',
      'These tools are free to use in the browser. There is no account.',
    ],
    faqs: [
      {
        question: 'Does RandomKit store my list or password?',
        answer:
          'No. The calculation happens in your browser. The host receives the page request, including the URL and any ?seed= query. Your list is not part of that URL unless you put it there.',
      },
      {
        question: 'Which pages are the public tools?',
        answer:
          'The homepage links the verifiable giveaway draw, list randomizer, team generator, pair generator, Secret Santa, draft order, password generator, dice roller, random numbers, decision maker, and test address generator, plus a methods page that documents the algorithms.',
      },
      {
        question: 'Are these real addresses?',
        answer:
          'No. The test-address tool builds fictional form data in your browser. City and region names can be real administrative names, and the postal code matches that place in the built-in table. The street and the house number are invented. A row is not a residence, it is not mailable, and it is not for KYC or for opening an account on a third-party service. The methods page describes the rules.',
        links: [
          { href: '/generators/test-address', label: 'Test address generator' },
          { href: '/methods', label: 'How form-test addresses are built' },
        ],
      },
    ],
    related: [tool('/generators/test-address', 'Test address generator'), methodsLink, aboutLink, privacyLink],
    kind: 'home',
    indexable: true,
    ogType: 'website',
  },
  {
    path: '/generators/list-randomizer',
    title: 'List randomizer — Fisher-Yates shuffle with a shareable seed | RandomKit',
    description:
      'Shuffle lines you paste with Fisher-Yates. Drop blanks, optionally remove duplicates, keep the top N, and replay the order with a seed.',
    h1: 'List randomizer',
    lead: 'Shuffle any lines you paste. Every order is equally likely, and a seed repeats the result.',
    summary:
      'Paste one item per line. RandomKit shuffles them with Fisher-Yates so each permutation is equally likely. A fresh shuffle takes its seed from Web Crypto. Open the same seed with the same lines to get the same order again.',
    stepsTitle: 'Steps',
    steps: [
      'Paste names, tasks, or options, one per line.',
      'Turn duplicate removal on or off, and optionally keep only the first N rows of the shuffled list.',
      'Shuffle, then copy the rows, export CSV, or copy the seed URL.',
    ],
    limitsTitle: 'Limits',
    limits: [
      'Blank lines are dropped. Duplicate removal is case-insensitive and keeps the first spelling.',
      'The seed does not include your list. Someone else needs the same lines and the same seed to replay it.',
      'The shuffle is uniform over permutations. It does not weight some lines more than others.',
    ],
    faqs: [
      {
        question: 'Why not sort with Math.random()?',
        answer:
          'A comparator that returns a new random number is not a uniform shuffle. Fisher-Yates swaps each position i with a random index from 0 through i, so every permutation has the same chance.',
      },
      {
        question: 'Can I replay a giveaway?',
        answer:
          'Use the verifiable giveaway draw. That page locks a digest before the draw, then a proof link replays the winners from the seed and the same list. A seed on this shuffler only repeats an order. It does not lock the list first, and it does not prove you chose the seed before you looked.',
      },
    ],
    related: [
      tool('/generators/giveaway-draw', 'Verifiable giveaway draw'),
      tool('/generators/team-generator', 'Team generator'),
      tool('/generators/pair-generator', 'Pair generator'),
      tool('/generators/secret-santa', 'Secret Santa'),
      methodsLink,
    ],
    kind: 'tool',
    indexable: true,
    ogType: 'website',
  },
  {
    path: '/generators/giveaway-draw',
    title: 'Verifiable giveaway draw — lock a list, pick winners, share a proof | RandomKit',
    description:
      'Paste or upload a list, lock a digest, then draw winners and runners-up. Replay the result with the seed and the same list. RandomKit does not upload your entries.',
    h1: 'Verifiable giveaway draw',
    lead:
      'Paste or upload a list, lock a digest, then draw winners and runners-up. Replay the result with the seed and the same list. RandomKit does not upload your entries.',
    summary:
      'Paste one name per line, or a UTF-8 CSV with an optional name or name and weight header. Locking freezes a canonical list and shows its SHA-256 digest. Drawing then takes a fresh seed from Web Crypto and shuffles tickets with Fisher-Yates. A proof link carries the digest, the settings, the seed, and the drawn names. It does not carry the full list. Replay checks that this seed and this locked list produce these results. It does not prove the digest was published first.',
    stepsTitle: 'Steps',
    steps: [
      'Paste one entry per line, or upload a UTF-8 text or CSV file. The file is read in the browser and is not uploaded.',
      'Choose how many winners and runners-up you need. Turn duplicate removal on or off, and turn weighted tickets on only if a positive integer weight should buy extra tickets.',
      'Lock the list. The page shows the SHA-256 digest and freezes the entries and settings. Draw stays off until that lock exists.',
      'Draw. The page reads a fresh seed from Web Crypto, then uses FNV-1a, Mulberry32, and Fisher-Yates. Copy the result, download a proof file, or copy a proof link.',
      'To replay, open the proof link or paste the proof file and supply the same list. The page checks the digest, then the seed, then the names.',
    ],
    limitsTitle: 'Limits',
    limits: [
      'More than 10000 valid entries is rejected. Above 2000 entries the page warns that the draw can be slow. The expanded ticket pool is capped at 100000 tickets.',
      'Blank lines are dropped. Duplicate removal is case-insensitive and keeps the first spelling. If weights are on, duplicate keys add their weights. If it is off, repeated rows are extra tickets, and a name can still be drawn only once.',
      'The default proof link and proof file omit the full list. The file includes the canonical list only if you opt in, and that file stays on your device.',
      'The clock on the result is local device time. It is not a trusted or notarized timestamp.',
      'Mulberry32 here has a 32-bit state, so there are 4294967296 possible streams, and a short seed can be brute-forced. Replay proves that this seed and this locked list produce these results. If the organizer did not publish the digest before the draw, a seed cannot be proven un-tried. The page does not make cheating impossible.',
      'Organizers must follow the rules that apply where the giveaway runs. This page does not give legal advice and does not claim the draw meets any lottery law.',
    ],
    faqs: [
      {
        question: 'What does a matching replay prove?',
        answer:
          'It proves that this seed and this locked list produce these winners and runners-up. It does not prove that the digest was published before the draw, and it does not make cheating impossible. Mulberry32 can be brute-forced because the seed is reduced to a 32-bit state.',
      },
      {
        question: 'Why is the full list missing from the proof link?',
        answer:
          'The tools do not write your list into the URL. The link carries the algorithm version, the digest, the settings, the seed, and the drawn names. Someone who replays it must still have the same list. A downloaded proof file leaves the list out unless you opt in, and the file is not uploaded.',
      },
      {
        question: 'Can I change the list after locking it?',
        answer:
          'No. Draw uses the frozen list. Unlock clears the winners and voids that proof. Lock again after any edit. If the list or the settings changed, the digest changes too.',
      },
    ],
    related: [
      tool('/generators/list-randomizer', 'List randomizer'),
      methodsLink,
      tool('/', 'All tools'),
    ],
    kind: 'tool',
    indexable: true,
    ogType: 'website',
  },
  {
    path: '/generators/team-generator',
    title: 'Team generator — balanced random groups | RandomKit',
    description:
      'Split a roster into random teams whose sizes differ by at most one. Replay the same groups with the seed link.',
    h1: 'Team generator',
    lead: 'Shuffle a roster, then deal it into groups that differ in size by at most one person.',
    summary:
      'The team generator shuffles the names you paste, then deals them round-robin into groups. Group sizes differ by at most one. You can split by a number of teams or by a target size, and you can mark the first name dealt into each group as a captain.',
    stepsTitle: 'Steps',
    steps: [
      'Paste one participant per line.',
      'Choose a number of teams or a target group size.',
      'Generate the groups, then copy or export them. Use the seed URL to repeat the same grouping.',
    ],
    limitsTitle: 'Limits',
    limits: [
      'Duplicate lines are removed before the split, using a case-insensitive comparison.',
      'You cannot create more teams than you have names. A target size still produces at least one group.',
      'Captains are the first member dealt into each group after the shuffle, not a separate draw.',
    ],
    faqs: [
      {
        question: 'What happens when the roster does not divide evenly?',
        answer:
          'Names are dealt one per team in order, then the deal wraps. Some teams have one more member than the others, and no team is skipped.',
      },
    ],
    related: [
      tool('/generators/pair-generator', 'Pair generator'),
      tool('/generators/list-randomizer', 'List randomizer'),
      tool('/generators/draft-order', 'Draft order'),
      methodsLink,
    ],
    kind: 'tool',
    indexable: true,
    ogType: 'website',
  },
  {
    path: '/generators/pair-generator',
    title: 'Pair generator — random 1:1 matches | RandomKit',
    description:
      'Match a list into random pairs. An odd count becomes one group of three or a labeled bye.',
    h1: 'Pair generator',
    lead: 'Match people or items two at a time after a uniform shuffle.',
    summary:
      'The pair generator removes blank and duplicate lines, shuffles what remains, and groups the result two at a time. If the count is odd, you choose a final group of three or a bye for the last person.',
    stepsTitle: 'Steps',
    steps: [
      'Paste one participant or item per line.',
      'Choose how to handle an odd count: one group of three, or a bye.',
      'Generate the pairs and copy or export the groups.',
    ],
    limitsTitle: 'Limits',
    limits: [
      'Blank lines and case-insensitive duplicates are removed before the shuffle.',
      'Pairs are consecutive items in the shuffled list, so the seed fixes both the order and the pairing.',
      'A bye is labeled on the result. The person is not silently dropped.',
    ],
    faqs: [
      {
        question: 'Does an odd count drop someone?',
        answer:
          'No. Group-of-three mode adds the last person to the final pair. Bye mode lists that person separately so the rest stay in pairs.',
      },
    ],
    related: [
      tool('/generators/team-generator', 'Team generator'),
      tool('/generators/secret-santa', 'Secret Santa'),
      tool('/generators/list-randomizer', 'List randomizer'),
      methodsLink,
    ],
    kind: 'tool',
    indexable: true,
    ogType: 'website',
  },
  {
    path: '/generators/secret-santa',
    title: 'Secret Santa — one cycle, no self-matches | RandomKit',
    description:
      'Assign a gift exchange as a single cycle so nobody draws their own name. The organizer sheet stays in the browser.',
    h1: 'Secret Santa assignments',
    lead: 'Build one gift-exchange cycle. Nobody is assigned to themselves.',
    summary:
      'Secret Santa shuffles the names you paste and links them in one cycle: each person gives to the next person, and the last person gives to the first. With two or more people, nobody is assigned to themselves, and everyone gives and receives once.',
    stepsTitle: 'Steps',
    steps: [
      'Paste at least two names, one per line.',
      'Generate the cycle. The full list is visible on this device so you can record it.',
      'Reveal a single row, copy the sheet, or export CSV. Share a seed only with someone who should be able to rebuild every assignment.',
    ],
    limitsTitle: 'Limits',
    limits: [
      'This page does not email participants, and it does not hide the sheet from the person who generated it.',
      'Two names produce a mutual swap. One name is rejected.',
      'Anyone with the same names and the same seed can reconstruct every assignment. The seed is not a private message to one giver.',
    ],
    faqs: [
      {
        question: 'Is this a derangement?',
        answer:
          'Yes. After the shuffle, person i gives to person i+1, wrapping around. A self-match is impossible when there are at least two distinct names.',
      },
    ],
    related: [
      tool('/generators/pair-generator', 'Pair generator'),
      tool('/generators/team-generator', 'Team generator'),
      tool('/generators/list-randomizer', 'List randomizer'),
      methodsLink,
    ],
    kind: 'tool',
    indexable: true,
    ogType: 'website',
  },
  {
    path: '/generators/draft-order',
    title: 'Draft order — snake or linear, with a seed | RandomKit',
    description:
      'Shuffle a first-round draft order and fill later rounds in snake or linear order. Share the seed so the league can rebuild the board.',
    h1: 'Draft order',
    lead: 'Set a first-round order, then fill a snake or linear board.',
    summary:
      'The draft order tool shuffles the names you paste into a first-round sequence, then fills later rounds in that sequence or in snake order, where even rounds run in reverse. The seed repeats the board when the names, round count, and snake setting match.',
    stepsTitle: 'Steps',
    steps: [
      'Paste one manager or team per line.',
      'Set the number of rounds and choose snake or linear order.',
      'Generate the board and share the seed if the league should be able to rebuild it.',
    ],
    limitsTitle: 'Limits',
    limits: [
      'Snake order reverses even rounds. Linear order repeats the same sequence every round.',
      'The board is a preview of the rounds you asked for. It does not record picks you make later.',
      'Duplicate names are removed before the shuffle.',
    ],
    faqs: [
      {
        question: 'What does the seed cover?',
        answer:
          'The seed fixes the shuffled order. The board also depends on the round count and whether snake order is on, so a replay has to use those same settings.',
      },
    ],
    related: [
      tool('/generators/list-randomizer', 'List randomizer'),
      tool('/generators/team-generator', 'Team generator'),
      tool('/generators/random-numbers', 'Random numbers'),
      methodsLink,
    ],
    kind: 'tool',
    indexable: true,
    ogType: 'website',
  },
  {
    path: '/generators/password-generator',
    title: 'Password generator — local passwords and passphrases | RandomKit',
    description:
      'Create a password or passphrase in your browser. The page shows an entropy estimate and does not upload the secret.',
    h1: 'Password generator',
    lead: 'Generate a password or passphrase on this device. It is not uploaded.',
    summary:
      'Passwords are built in your browser. Each character comes from Web Crypto rejection sampling, and the characters are shuffled so a required type is not stuck at the front. The page shows a Shannon entropy estimate for the pool and length you selected. Closing the tab discards the secret.',
    stepsTitle: 'Steps',
    steps: [
      'Choose password or passphrase.',
      'For a password, set the length and character types. For a passphrase, set the word count and separator.',
      'Copy the result into your own password manager. RandomKit does not store it.',
    ],
    limitsTitle: 'Limits',
    limits: [
      `Passphrases are sampled from an original RandomKit list of ${PASSPHRASE_WORD_COUNT} short English words. It is not the EFF Diceware wordlist.`,
      'The entropy figure assumes each character or word was drawn uniformly. It describes the settings you picked, not a certificate for one string.',
      'RandomKit is not a password manager. Copy the secret somewhere you control before you leave the page.',
    ],
    faqs: [
      {
        question: 'Does the password leave the browser?',
        answer:
          'No. Generation does not call an application API. A normal page request still includes the URL, and the password is not placed in that URL.',
      },
    ],
    related: [
      tool('/generators/test-address', 'Test address generator'),
      tool('/generators/decision-maker', 'Decision maker'),
      tool('/generators/random-numbers', 'Random numbers'),
      methodsLink,
      privacyLink,
    ],
    kind: 'tool',
    indexable: true,
    ogType: 'website',
  },
  {
    path: '/generators/dice-roller',
    title: 'Dice roller — fair d4 through d100 | RandomKit',
    description:
      'Roll one or more dice, add a modifier, and read each face. Faces are sampled with rejection sampling so every side is equally likely.',
    h1: 'Dice roller',
    lead: 'Roll fair polyhedral dice, including a custom number of sides and a modifier.',
    summary:
      'The dice roller simulates dice from 4 to 100 sides, or a custom number of sides, using rejection sampling so each face has the same chance. Add a modifier, roll several dice, and read each face plus the total. The roll log stays in this tab.',
    stepsTitle: 'Steps',
    steps: [
      'Pick a die size or enter a custom number of sides, at least 2.',
      'Set how many dice to roll and an optional modifier, such as +2.',
      'Roll. The page lists each face, the subtotal, and the total after the modifier.',
    ],
    limitsTitle: 'Limits',
    limits: [
      'This is a software simulation, not a physical die and not a rules engine for a tabletop game.',
      'The on-page history disappears when you reload, unless you copied a seed yourself.',
      'A face equal to 1 or the maximum is only a display flag. It does not apply house rules.',
    ],
    faqs: [
      {
        question: 'What does 3d6+2 mean here?',
        answer:
          'Three independent rolls of a 6-sided die, added together, then plus 2. Each face of each die is equally likely.',
      },
    ],
    related: [
      tool('/generators/random-numbers', 'Random numbers'),
      tool('/generators/decision-maker', 'Decision maker'),
      tool('/generators/list-randomizer', 'List randomizer'),
      methodsLink,
    ],
    kind: 'tool',
    indexable: true,
    ogType: 'website',
  },
  {
    path: '/generators/random-numbers',
    title: 'Random numbers — uniform integers, no modulo bias | RandomKit',
    description:
      'Draw inclusive random integers with rejection sampling. Optionally require unique values and sort the list.',
    h1: 'Random numbers',
    lead: 'Draw uniform integers from an inclusive range, with optional unique values.',
    summary:
      'Random numbers are integers from the minimum through the maximum you set, inclusive. Web Crypto rejection sampling avoids modulo bias, so each integer in range has the same chance. You can require unique values, sort the list, and read the sum and average.',
    stepsTitle: 'Steps',
    steps: [
      'Set the inclusive minimum and maximum.',
      'Choose how many integers you need, whether they must be unique, and whether to sort them.',
      'Generate the list and copy it.',
    ],
    limitsTitle: 'Limits',
    limits: [
      'A unique draw cannot ask for more integers than the range contains. The tool stops with an error instead of repeating a number.',
      'Both ends of the range are inclusive.',
      'Sorting happens after the draw. It does not change which integers were selected.',
    ],
    faqs: [
      {
        question: 'What is modulo bias?',
        answer:
          'Taking a 32-bit random value modulo a span slightly favors smaller remainders when the span does not divide 2^32. Rejection sampling discards values past the largest multiple of the span, then uses the remainder, so each integer in range is equally likely.',
      },
    ],
    related: [
      tool('/generators/dice-roller', 'Dice roller'),
      tool('/generators/decision-maker', 'Decision maker'),
      tool('/generators/draft-order', 'Draft order'),
      methodsLink,
    ],
    kind: 'tool',
    indexable: true,
    ogType: 'website',
  },
  {
    path: '/generators/decision-maker',
    title: 'Decision maker — coin, yes or no, or your own options | RandomKit',
    description:
      'Flip a fair coin, draw yes or no, or pick one line from a list you type. All three modes are on this page.',
    h1: 'Decision maker',
    lead: 'Flip a coin, draw yes or no, or pick one option from a list you type.',
    summary:
      'This one page covers a two-sided coin, a yes-or-no draw, and a pick from your own options. Coin and yes-or-no are fair 50/50 draws. Custom options drop blank lines and pick uniformly from the lines that remain. Weighted choices are not supported.',
    stepsTitle: 'Steps',
    steps: [
      'Choose coin, yes or no, or custom options. These are modes of this page, not separate tools.',
      'For custom options, type one choice per line.',
      'Flip or pick. The coin tally counts only flips in this tab and resets when you reload.',
    ],
    limitsTitle: 'Limits',
    limits: [
      'Each non-empty custom line is equally likely. The tool does not accept weights.',
      'The session tally is not saved and is not a seed you can replay from another device.',
      'A result here is a browser draw, not a physical coin toss and not a binding vote.',
    ],
    faqs: [
      {
        question: 'Are heads and tails exactly 50/50?',
        answer:
          'Each flip takes a uniform bit from Web Crypto. Over many flips the counts wander around half. A short session tally will usually not be a perfect tie, and that does not mean the next flip is biased.',
      },
    ],
    related: [
      tool('/generators/list-randomizer', 'List randomizer'),
      tool('/generators/dice-roller', 'Dice roller'),
      tool('/generators/random-numbers', 'Random numbers'),
      methodsLink,
    ],
    kind: 'tool',
    indexable: true,
    ogType: 'website',
  },
  {
    path: '/generators/test-address',
    title: 'Test Address Generator for Forms and QA | RandomKit',
    description: `${TEST_ADDRESS_NOTICE} A seed replays the same format-correct rows in your browser.`,
    h1: 'Synthetic test addresses for forms and QA',
    lead: `${TEST_ADDRESS_NOTICE} A seed replays the same format-correct rows in your browser.`,
    summary:
      'Choose the United States, the United Kingdom, Canada, or Australia on this page. RandomKit invents the street and house number, then pairs a real city and region with a postal code from a table shipped with the site, so those fields agree. Optional name, phone, email, and company stay off until you turn them on. Phone lines are reserved fiction numbers. Emails use example.com, example.net, example.org, or example.test. The work happens in the browser. A postal database or a carrier API should still reject the row.',
    stepsTitle: 'Steps',
    steps: [
      'Choose the United States, the United Kingdom, Canada, or Australia.',
      'Leave fictional name, reserved phone, example.com email, and fictional company off unless the form you are testing asks for them.',
      'Generate a row. Copy the labeled fields, the one-line address, the JSON, or a CSV of up to 20 rows.',
      'Copy the seed link when a later run should rebuild the same rows. The link stores the country and the seed, not a real person.',
    ],
    limitsTitle: 'Limits',
    limits: [
      'Streets and house numbers are invented. City and region names are real administrative names. The postal code matches that city in the built-in table. Nothing here is a checked delivery point.',
      'Optional name, phone, email, and company stay off until you enable them. Phone lines are reserved fiction numbers. Emails use example.com, example.net, example.org, or example.test.',
      'The page does not produce national ID numbers, payment cards, a VIN, or a mailbox that receives mail.',
      'A postal database, a carrier API, or a KYC check should reject these rows. That is the expected result.',
      'Do not mail a row, pay with it, or use it to sign up on a third-party service that requires a real address.',
      'The methods page lists the format rules, the postal table, the reserved phone and email ranges, and the checks this output will still fail.',
    ],
    faqs: [
      {
        question: 'Are these real addresses?',
        answer:
          'No. The street and house number are invented. The city and region are real administrative names, and the postal code matches that city in the built-in table. The row is not a residence.',
      },
      {
        question: 'Can I mail one, or use it as a billing address?',
        answer:
          'No. Do not mail these rows, and do not use them for billing, KYC, or an account on a third-party service that asks for a real address.',
      },
      {
        question: 'Will a postal or shipping check accept them?',
        answer:
          'A format check might. A delivery database usually will not. These rows are not a result from a postal operator or a carrier API. If a test needs that check to pass, mock the service in a staging environment.',
      },
      {
        question: 'Can I register somewhere with one?',
        answer: 'No. Do not use a generated row to sign up on a service that requires a real address.',
      },
    ],
    related: [
      tool('/generators/password-generator', 'Password generator'),
      methodsLink,
      privacyLink,
      tool('/', 'All tools'),
    ],
    group: 'Form test data',
    kind: 'tool',
    indexable: true,
    ogType: 'website',
  },
  {
    path: '/methods',
    title: 'How RandomKit draws, and how to check a seed | RandomKit',
    description:
      'Web Crypto rejection sampling, Fisher-Yates, seeded Mulberry32 replay, and what a shared seed can and cannot prove.',
    h1: 'How the draws work',
    lead: 'The algorithms on this page are the ones the tools run.',
    summary:
      'RandomKit uses Web Crypto for fresh draws and a documented deterministic generator when a seed is present. A giveaway draw adds a SHA-256 lock of the list before that seed is chosen. This page states those algorithms, including what a shared seed can and cannot prove. It also documents the form-test address tool: fictional rows, not real residences. It is the reference for the public tools, not a ranking of other websites.',
    stepsTitle: 'Algorithms in use',
    steps: [
      'Fresh integers use rejection sampling on crypto.getRandomValues. Values at or above the largest multiple of the span are discarded. The remainder is the offset from the minimum.',
      'List shuffles use Fisher-Yates. From the end of the list, swap each index i with a random index from 0 through i.',
      'A seed is hashed with FNV-1a (offset basis 2166136261, prime 16777619) and expanded with Mulberry32. The same seed and the same inputs produce the same output. That path is for replay, not a fresh cryptographic draw.',
      'Teams shuffle first, then deal round-robin. Secret Santa shuffles, then assigns each person to the next person in one cycle. Pairs take the shuffled list two at a time.',
      'Password characters call the same rejection-sampled integer function, then the characters are shuffled so required types are not left at the front.',
      'Giveaway lock hashes one canonical UTF-8 JSON document with SHA-256, as specified in FIPS 180-4, and shows the lowercase hex digest. The document has no extra whitespace. Its keys, in order, are version, algorithm, dedupe, weighted, winnerCount, runnerUpCount, and entries. version is giveaway-draw-v1. algorithm is fnv1a-mulberry32-fisher-yates. dedupe and weighted are booleans. Counts are integers. entries is an array of objects with keys name, then weight. name is the trimmed spelling. weight is a positive integer, or 1 when weighted tickets are off. Blank lines are dropped before that array is built. String escaping follows JSON.stringify. The in-place shuffle is the Fisher-Yates method described by Durstenfeld in Communications of the ACM, 1964.',
      'Giveaway weights are ticket counts. The draw expands each entry into that many identical tickets, shuffles the pool with Fisher-Yates, and keeps the first time each exact name appears. A name is drawn at most once. Winners are the first winnerCount names. Runners-up are the next runnerUpCount names. The lists do not overlap. If dedupe is on, names merge case-insensitively, the first spelling is kept, and weights add when weighted tickets are on. If dedupe is off, repeated rows stay in the array as extra tickets.',
      'A giveaway proof link uses the giveaway path plus a query. It includes the algorithm version, the digest, dedupe, weighted, the counts, the seed, and the drawn names. It does not include the entry list. The same fields are in the proof file, which adds the canonical list only when you opt in. Replay compares the digest first, then runs the seed. A changed name, weight, dedupe flag, or count is a digest mismatch. Drawn names that do not match the seed are a seed versus result mismatch. Form settings that differ from the proof are a settings mismatch.',
    ],
    limitsTitle: 'Check a result',
    limits: [
      'To replay, use the same tool, the same settings, the same lines, and the same seed.',
      'To bind a draw in advance, publish the participant list and the seed before anyone opens the result. A seed chosen after looking can be one of many trials.',
      `Built-in passphrase words are an original list of ${PASSPHRASE_WORD_COUNT} English words written for this site. The public list tools do not embed a name directory. They use the lines you paste.`,
      'CSV and JSON exports are built in the browser from the result already on the page.',
      'Mulberry32, published by Tommy Ettinger, is seeded here from a 32-bit FNV-1a hash of the seed string. There are 4294967296 possible streams, and a short seed can be brute-forced. Replay proves that this seed and this locked list produce these results. If the organizer did not publish the digest before the draw, a seed cannot be proven un-tried. The tools do not notarize a result and do not make cheating impossible.',
      'Verified against the implementation on 2026-12-03.',
    ],
    notes: [
      {
        title: 'Form-test addresses',
        paragraphs: [
          `${TEST_ADDRESS_NOTICE} The test-address page returns fictional rows for form and QA checks in the United States, the United Kingdom, Canada, and Australia. One page holds all four countries. The country control and the seed are written as a query, for example country=US and seed= followed by the seed. That query does not create a separate URL for a city, a state, or a postcode. The canonical path stays /generators/test-address.`,
          'The format rules are the ones the code applies. A US postal code is five digits taken from the list stored for that city. A UK postcode keeps the outward code stored for that city and adds an inward code of one digit and two letters. A Canadian postal code keeps the forward sortation area stored for that city and finishes in the A1A 1A1 pattern, using only the letters that pattern allows. An Australian postcode is the four-digit code stored for that city. The region field is the state, province, or nation stored on the same row.',
          'City and postal consistency comes from that table, which is written in the source. Each row pairs a real city name with the region it belongs to and with a postal code or prefix for that place. The table is administrative names and codes. It is not a file of households, and it was not scraped from an open-address dataset. London uses the E1 outward code. The London phone, when you turn it on, is the Ofcom London drama block (020 7946 0xxx), not a line at the invented street and not a Westminster delivery point.',
          'The street and the house number are invented on each draw. Street words are a fixed list written for this tool. House numbers are integers from that draw, from 12 through 987. They are not door numbers taken from a map of real homes. The generator also rejects a short list of well-known real places, including the White House and 10 Downing Street. A unit, apartment, or flat is often left blank. Nothing on the page opens a map to the door.',
          'A fresh draw reads a new seed from Web Crypto and then replays that seed. Opening the same seed and the same country runs the same FNV-1a hash and Mulberry32 stream used by the other tools. Each row mixes the seed with the country code and the row index, so a longer batch keeps the earlier rows. Optional fields use a second stream. That stream always draws a name, a phone, an email, and a company, and the page keeps only the ones you turned on, so the street does not move. The same seed and the same settings produce the same output. That path is for replay, not a fresh cryptographic draw, and it does not prove that a result was committed in advance.',
          'Name, phone, email, and company stay off unless you turn them on. A name is two words from a small list written for this tool. It is not a claim that a person exists. A US or Canadian phone uses a real area code for the city and a line from 555-0100 through 555-0199, the NANPA block reserved for fiction. Canada uses that block because Canadian numbers are part of the North American Numbering Plan. A UK phone uses the Ofcom drama range stored for that city: 0161 496 0xxx in Manchester, 0117 496 0xxx in Bristol, 0113 496 0xxx in Leeds, 0131 496 0xxx in Edinburgh, 029 2018 0xxx in Cardiff, 0121 496 0xxx in Birmingham, 0151 496 0xxx in Liverpool, 0141 496 0xxx in Glasgow, 028 9649 6xxx in Belfast, 0191 498 0xxx in Newcastle upon Tyne, and 020 7946 0xxx in London. An Australian phone uses the ACMA fiction range for the state: area code 02, 03, 07, or 08, then 5550 and four digits. An email uses only example.com, example.net, example.org, or example.test. A company name is two invented words, the word Sample, and a suffix such as Inc, Ltd, or Pty Ltd.',
          'The tool never outputs an SSN, a national ID, a passport number, a driver license number, a payment-card number, a VIN, or an inbox that can receive mail.',
          'A shape check can pass. The field count, the ZIP length, the postcode pattern, and a state dropdown are what this output is for. A delivery check usually fails. These rows are not a USPS, Canada Post, Royal Mail, or Australia Post result, and they are not a CASS or carrier-API result. If a test needs a real delivery point, mock that check in a staging environment. Do not use a real household to get past it.',
          'Do not mail these rows, do not use them for billing or KYC, and do not use them to open an account on a service that asks for a real address. They are not residences.',
          'A separate unlisted utility can print Luhn check digits for a form test. It is not in the sitemap, this section does not link to it, and those numbers are not bank cards.',
          'Verified against the implementation on 2026-12-03.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Where does a fresh draw get its randomness?',
        answer:
          'Fresh draws call crypto.getRandomValues. Seeded draws do not call it for the shuffle itself. They use the seed you supplied, or the seed a previous fresh draw already created.',
      },
      {
        question: 'Does the site log my list?',
        answer:
          'The application does not send list text, passwords, or form-test rows to an API. A normal page request still includes the URL. The privacy page describes that boundary.',
      },
    ],
    related: [
      tool('/generators/test-address', 'Test address generator'),
      tool('/generators/giveaway-draw', 'Verifiable giveaway draw'),
      tool('/generators/list-randomizer', 'List randomizer'),
      tool('/generators/password-generator', 'Password generator'),
      tool('/generators/random-numbers', 'Random numbers'),
      privacyLink,
    ],
    kind: 'article',
    indexable: true,
    ogType: 'article',
  },
  {
    path: '/about',
    title: 'About RandomKit',
    description:
      'What RandomKit is, how the public pages are chosen, and what the publisher has not published yet.',
    h1: 'About RandomKit',
    lead: 'A small set of browser tools for random draws and fictional form-test data you can explain and replay.',
    summary:
      'RandomKit is an English-language site for a short list of random tools: shuffles, groups, dice, numbers, decisions, passwords, and fictional form-test addresses. The methods page documents the algorithms. The tool does not output real resident PII. The operator has not yet supplied a personal or company name, or a public contact address. This page will name them when that information is provided.',
    stepsTitle: 'Editorial principles',
    steps: [
      'The methods page describes the algorithms the code runs, including the difference between a fresh Web Crypto draw and a seeded replay.',
      'Public pages do not invent review scores, traffic numbers, or list sizes. The passphrase word count is the length of the list in the source.',
      'The public index is the homepage, eleven tools, the methods page, this page, and the privacy page.',
      'Form-test addresses are fictional. The tool does not output real resident PII, and it does not output national IDs, payment cards, or a mailbox that receives mail.',
      'Do not treat a guessed name or email address as the operator. None has been published.',
    ],
    limitsTitle: 'Scope',
    limits: [
      'RandomKit is a software utility. It is not a raffle auditor, a password manager, or a source of professional advice.',
      'Other utilities may still open if you request their URL directly. They are not part of the public index and are not linked from these pages. An unlisted Luhn test-number utility stays out of this index.',
      'Canonical links use the host that served the page, unless a public origin is configured for a host that is actually serving the site.',
    ],
    faqs: [
      {
        question: 'Who publishes RandomKit?',
        answer:
          'A publisher name and a public contact have not been provided yet. This about page is the place that will carry them.',
      },
    ],
    related: [methodsLink, privacyLink, tool('/', 'All tools')],
    kind: 'article',
    indexable: true,
    ogType: 'article',
  },
  {
    path: '/privacy',
    title: 'Privacy policy | RandomKit',
    description:
      'Lists, passwords, and form-test data stay in the browser. RandomKit does not add an account, an analytics tag, or its own cookies.',
    h1: 'Privacy',
    lead: 'Lists, rosters, passwords, and form-test data are processed in your browser.',
    summary:
      'RandomKit does not ask you to create an account, and the application code does not write your lists, passwords, or form-test data to a database or to browser storage. The tools calculate results in the page. A test address, and any optional fictional name, reserved phone, or example.com email, is generated in the browser. The tool does not output real resident PII. This policy describes that behavior. It is not a promise about every log a hosting network might keep on its own.',
    stepsTitle: 'What the application does',
    steps: [
      'Shuffles, team splits, pairs, Secret Santa, draft order, giveaway draws, dice, numbers, decisions, passwords, and form-test addresses run in the page. Results stay in memory until you copy them, export them, or leave.',
      'The application does not set its own cookies and does not use localStorage or sessionStorage.',
      'A seed URL contains the seed code, not your list. Replaying a result requires the same list on the device that opens the link.',
      'A test-address link contains the country, the seed, and any optional switches you turned on. It does not contain a real person, because the tool does not have one. After you copy a result, what happens to that text depends on where you paste it.',
      'Giveaway lists are still not uploaded. A proof link includes the digest, the settings, the seed, and the drawn names, and it omits the full list by default. A proof file downloaded in the browser does the same unless you opt in, and that file is not uploaded.',
      'The pages load typefaces from Google Fonts (fonts.googleapis.com and fonts.gstatic.com). Your browser contacts Google to fetch those files.',
    ],
    limitsTitle: 'What a page request still includes',
    limits: [
      'The host that serves the site receives an ordinary request: the URL, including a ?seed= query if you used one, the time, and connection data such as an IP address. The application code does not add an analytics tag or an advertising tag.',
      'If you type a list into the URL yourself, that text is part of the request. The tools do not put your list in the URL for you.',
      'No public contact address has been published yet. The about page will list one when the operator supplies it.',
    ],
    faqs: [
      {
        question: 'Do you sell personal information?',
        answer:
          'No. There is no account profile, and the tools are not wired to an ad network.',
      },
      {
        question: 'Are generated passwords stored?',
        answer:
          'No. Copy the password yourself. Reloading the page discards it. The privacy of that copy then depends on where you pasted it.',
      },
    ],
    related: [
      aboutLink,
      methodsLink,
      tool('/generators/password-generator', 'Password generator'),
      tool('/generators/test-address', 'Test address generator'),
    ],
    kind: 'legal',
    indexable: true,
    ogType: 'article',
  },
  {
    path: '/terms',
    title: 'Terms of use | RandomKit',
    description: 'RandomKit is a free browser utility provided as-is. It is not professional advice.',
    h1: 'Terms',
    lead: 'A plain-language notice for a free browser utility.',
    summary:
      'RandomKit is provided as-is for shuffles, rolls, and generated values. It does not provide legal, medical, financial, or security-audit advice. You are responsible for how you use a result.',
    stepsTitle: 'Use of the tools',
    steps: [
      'You are responsible for a password or other secret you copy into another system.',
      'A shared seed replays a result. It is not a certificate that a contest was run fairly.',
      'Sample values from any unlisted utility, including test numbers, are synthetic fixtures. They are not real payment instruments or real people’s records.',
      'Form-test addresses are fictional. Do not use one as a real residence, for mail, for KYC, or to open an account on a third-party service.',
    ],
    limitsTitle: 'No warranty',
    limits: [
      'The software is provided without warranty. The operator is not liable for decisions you make from a random result.',
      'These terms are a notice, not a negotiated contract, and they do not create a support obligation.',
    ],
    faqs: [],
    related: [privacyLink, aboutLink],
    kind: 'legal',
    indexable: false,
    ogType: 'article',
  },
];

export const NOT_FOUND_COPY = {
  title: 'Page not found | RandomKit',
  description: 'This address is not a RandomKit page.',
  h1: 'Page not found',
  summary:
    'This address is not a RandomKit page. The public tools are listed on the homepage.',
};

const PAGE_BY_PATH = new Map(PUBLIC_PAGES.map((page) => [page.path, page]));

export function normalizePath(input: string): string {
  const withoutHash = input.split('#')[0] ?? '';
  const pathOnly = withoutHash.split('?')[0] ?? '';
  if (pathOnly === '' || pathOnly === '/') return '/';
  return pathOnly.replace(/\/+$/, '') || '/';
}

export function getPublicPage(input: string): PublicPage | undefined {
  return PAGE_BY_PATH.get(normalizePath(input));
}

export const INDEXABLE_PAGES = PUBLIC_PAGES.filter((page) => page.indexable);

export const INDEXABLE_PATHS = INDEXABLE_PAGES.map((page) => page.path);

export const PUBLIC_TOOLS = PUBLIC_PAGES.filter((page) => page.kind === 'tool');

export interface ToolGroup {
  title: string;
  note?: string;
  tools: PublicPage[];
}

export function publicToolGroups(): ToolGroup[] {
  const formTools = PUBLIC_TOOLS.filter((tool) => tool.group === 'Form test data');
  const drawTools = PUBLIC_TOOLS.filter((tool) => tool.group !== 'Form test data');
  const groups: ToolGroup[] = [{ title: 'Tools', tools: drawTools }];
  if (formTools.length > 0) {
    groups.push({
      title: 'Form test data',
      note: 'Fictional values for form fields. These are not raffle draws.',
      tools: formTools,
    });
  }
  return groups;
}

export function isIndexablePath(input: string): boolean {
  return INDEXABLE_PATHS.includes(normalizePath(input));
}

export type ClassifiedRoute =
  | { type: 'public'; page: PublicPage }
  | { type: 'unlisted'; slug: string }
  | { type: 'not-found' };

export function isGiveawayProofDocument(input: string): boolean {
  const withoutHash = input.split('#')[0] ?? '';
  const queryIndex = withoutHash.indexOf('?');
  const pathname = queryIndex === -1 ? withoutHash : withoutHash.slice(0, queryIndex);
  const search = queryIndex === -1 ? '' : withoutHash.slice(queryIndex + 1);
  const path = normalizePath(pathname);
  if (path === '/generators/giveaway-draw/proof') return true;
  if (path !== '/generators/giveaway-draw' || search === '') return false;
  const params = new URLSearchParams(search);
  return params.get('proof') === '1' || params.has('digest');
}

export function classifyPath(input: string): ClassifiedRoute {
  const path = normalizePath(input);
  if (path === '/generators/giveaway-draw/proof') {
    const giveaway = PAGE_BY_PATH.get('/generators/giveaway-draw');
    if (giveaway) return { type: 'public', page: giveaway };
  }
  const page = PAGE_BY_PATH.get(path);
  if (page) return { type: 'public', page };
  const match = path.match(/^\/generators\/([a-z0-9-]+)$/);
  if (match && GENERATOR_MAP[match[1]]) return { type: 'unlisted', slug: match[1] };
  return { type: 'not-found' };
}

/**
 * Redirect aliases and trailing slashes to one public path.
 * Returns a path plus the original query string, or null when the URL should stay.
 */
export function canonicalRedirectTarget(urlPathAndQuery: string): string | null {
  const withoutHash = urlPathAndQuery.split('#')[0] ?? '';
  const qIndex = withoutHash.indexOf('?');
  const pathname = qIndex === -1 ? withoutHash : withoutHash.slice(0, qIndex);
  const search = qIndex === -1 ? '' : withoutHash.slice(qIndex);
  let next = pathname || '/';
  if (next.length > 1) next = next.replace(/\/+$/, '') || '/';
  if (next === '/seo-geo' || next === '/fairness') next = '/methods';
  if (next === (pathname || '/')) return null;
  return `${next}${search}`;
}
