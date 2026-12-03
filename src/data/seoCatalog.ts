export type GeneratorCategory =
  | 'lists'
  | 'words'
  | 'names'
  | 'numbers'
  | 'devdata'
  | 'choices';

export interface FaqItem {
  question: string;
  answer: string;
}

export type GeneratorKind = 'dataset' | 'list' | 'number-game' | 'devdata' | 'custom-data' | 'giveaway' | 'form-test';

export interface GeneratorMeta {
  slug: string;
  name: string;
  shortName: string;
  category: GeneratorCategory;
  categoryLabel: string;
  kind: GeneratorKind;
  seoTitle: string;
  metaDescription: string;
  h1: string;
  tagline: string;
  answerFirstSummary: string;
  algorithmNote: string;
  howToSteps: string[];
  faqs: FaqItem[];
  useCases: string[];
  relatedSlugs: string[];
}

export const CATEGORY_LABELS: Record<GeneratorCategory | 'all', string> = {
  all: 'All tools',
  lists: 'Lists & Teams',
  words: 'Words & Games',
  names: 'Names & Places',
  numbers: 'Numbers, Dice & Boggle',
  devdata: 'Dev & QA Mock Data',
  choices: 'Things, Meals & Ideas',
};

function makeDatasetGenerator(cfg: {
  slug: string;
  name: string;
  shortName: string;
  category: GeneratorCategory;
  categoryLabel: string;
  seoTitle: string;
  metaDescription: string;
  tagline: string;
  answerFirstSummary: string;
  useCases: string[];
  relatedSlugs: string[];
  faqExtra?: FaqItem;
}): GeneratorMeta {
  return {
    slug: cfg.slug,
    name: cfg.name,
    shortName: cfg.shortName,
    category: cfg.category,
    categoryLabel: cfg.categoryLabel,
    kind: 'dataset',
    seoTitle: cfg.seoTitle,
    metaDescription: cfg.metaDescription,
    h1: cfg.name,
    tagline: cfg.tagline,
    answerFirstSummary: cfg.answerFirstSummary,
    algorithmNote: 'Instant Draw · Web Crypto Fisher-Yates · CSV & JSON Export',
    howToSteps: [
      `Review the instant batch generated immediately upon opening ${cfg.name}.`,
      'Click Rerun for a fresh CSPRNG draw, or adjust Quantity, Duplicates, or Dataset below.',
      'Copy all results, export CSV/JSON, or share the ?seed= permalink to reproduce the exact draw.',
    ],
    faqs: [
      {
        question: `How does the ${cfg.name} avoid duplicates?`,
        answer:
          'By default, RandomKit samples without replacement using an unbiased Fisher-Yates pass over the curated dataset. You can toggle Allow Duplicates in settings when drawing larger batches.',
      },
      {
        question: `Can I export ${cfg.shortName} results for spreadsheets or code?`,
        answer:
          'Yes. Every draw includes one-click Copy All, RFC-4180 CSV download, JSON copy, and a deterministic ?seed= verification link.',
      },
      ...(cfg.faqExtra ? [cfg.faqExtra] : []),
    ],
    useCases: cfg.useCases,
    relatedSlugs: cfg.relatedSlugs,
  };
}

export const GENERATORS: GeneratorMeta[] = [
  // 1. LISTS & TEAMS
  {
    slug: 'list-randomizer',
    name: 'Custom List Randomizer',
    shortName: 'List Randomizer',
    category: 'lists',
    categoryLabel: 'Lists & Teams',
    kind: 'list',
    seoTitle: 'Custom List Randomizer — Unbiased CSPRNG Shuffler | RandomKit',
    metaDescription:
      'Shuffle any custom list of names, tasks, or items with unbiased Fisher-Yates randomization, duplicate removal, and verifiable seed permalinks.',
    h1: 'Custom List Randomizer',
    tagline: 'Paste any list to shuffle order, pick winners, or export clean CSV results.',
    answerFirstSummary:
      'RandomKit’s Custom List Randomizer shuffles any line-separated list using the Fisher-Yates algorithm backed by Web Crypto CSPRNG (crypto.getRandomValues). Every permutation has an exact 1/n! probability, with optional duplicate filtering, top-N winner picking, and deterministic ?seed= verification links.',
    algorithmNote: 'Fisher-Yates Shuffle · Web Crypto CSPRNG or Mulberry32 Seeded Mode',
    howToSteps: [
      'Paste or type one item per line into the input box (names, tasks, raffle entries, or playlist tracks).',
      'Choose whether to remove duplicate lines, trim blank lines, or limit output to the top N winners.',
      'Click Shuffle List to generate an unbiased order and copy the shareable seed URL to verify fairness.',
    ],
    faqs: [
      {
        question: 'Is this list randomizer truly unbiased?',
        answer:
          'Yes. It implements an in-place Fisher-Yates shuffle seeded by hardware-backed Web Crypto CSPRNG rather than biased Array.sort(() => Math.random() - 0.5) comparators.',
      },
      {
        question: 'How do shareable verification seeds work?',
        answer:
          'Every draw creates a deterministic seed code. Sharing the URL with ?seed=CODE lets anyone reproduce the exact same shuffled output with the same input list.',
      },
    ],
    useCases: ['Giveaway & raffle winner selection', 'Classroom cold-calling order', 'Sprint backlog triage'],
    relatedSlugs: ['giveaway-draw', 'team-generator', 'secret-santa', 'pair-generator', 'draft-order'],
  },
  {
    slug: 'giveaway-draw',
    name: 'Verifiable giveaway draw',
    shortName: 'Giveaway draw',
    category: 'lists',
    categoryLabel: 'Lists & Teams',
    kind: 'giveaway',
    seoTitle: 'Verifiable giveaway draw — lock a list, pick winners, share a proof | RandomKit',
    metaDescription:
      'Paste or upload a list, lock a digest, then draw winners and runners-up. Replay the result with the seed and the same list. RandomKit does not upload your entries.',
    h1: 'Verifiable giveaway draw',
    tagline: 'Lock a digest, draw winners and runners-up, then share a replayable proof.',
    answerFirstSummary:
      'The giveaway draw freezes a SHA-256 digest of the list before it picks winners and runners-up. A fresh seed comes from Web Crypto, and the shuffle uses FNV-1a, Mulberry32, and Fisher-Yates. Replay checks the digest and the seed. A short seed can be brute-forced, and a digest published after the draw does not prove it was un-tried.',
    algorithmNote: 'SHA-256 list digest · Web Crypto seed · FNV-1a · Mulberry32 · Fisher-Yates',
    howToSteps: [
      'Paste one name per line or a UTF-8 CSV file. The file is read locally and is not uploaded.',
      'Set winner and runner-up counts, then lock the digest.',
      'Draw, then copy a proof link or download a proof file that leaves out the full list unless you opt in.',
    ],
    faqs: [
      {
        question: 'What does a matching replay prove?',
        answer:
          'It proves that this seed and this locked list produce these results. It does not prove the digest was published first, and Mulberry32 can be brute-forced.',
      },
    ],
    useCases: ['Published giveaway draws', 'Raffle replay checks', 'Classroom prize order'],
    relatedSlugs: ['list-randomizer', 'team-generator', 'random-numbers'],
  },
  {
    slug: 'team-generator',
    name: 'Random Team & Group Generator',
    shortName: 'Team Generator',
    category: 'lists',
    categoryLabel: 'Lists & Teams',
    kind: 'list',
    seoTitle: 'Random Team & Group Generator — Balanced Splits | RandomKit',
    metaDescription:
      'Split any roster of names into balanced random teams by team count or group size, with optional team leader assignment and CSV export.',
    h1: 'Random Team & Group Generator',
    tagline: 'Divide rosters into evenly balanced random groups or fixed-size squads.',
    answerFirstSummary:
      'The Random Team Generator shuffles participants using an unbiased Fisher-Yates pass and distributes members round-robin across N teams (or groups of size K). This guarantees team sizes differ by at most one person while optionally designating a random team captain per group.',
    algorithmNote: 'Fisher-Yates Permutation · Round-Robin Balanced Partitioning',
    howToSteps: [
      'Enter participant names one per line in the roster field.',
      'Select whether to split by Number of Teams or Target Members per Team.',
      'Optionally toggle Designate a Random Captain and click Generate Teams.',
    ],
    faqs: [
      {
        question: 'How does the generator handle uneven participant counts?',
        answer:
          'Members are dealt round-robin after shuffling, ensuring no team differs in size by more than one member.',
      },
      {
        question: 'Are duplicate names automatically removed?',
        answer:
          'Yes. Case-insensitive duplicate lines are deduplicated automatically so the same person cannot be placed on two teams.',
      },
    ],
    useCases: ['Classroom breakout rooms', 'Hackathon & workshop squads', 'Pickup sports leagues'],
    relatedSlugs: ['pair-generator', 'secret-santa', 'list-randomizer', 'draft-order'],
  },
  {
    slug: 'pair-generator',
    name: 'Random Pair & Match Generator',
    shortName: 'Pair Generator',
    category: 'lists',
    categoryLabel: 'Lists & Teams',
    kind: 'list',
    seoTitle: 'Random Pair & Matchup Generator — Fair 1-on-1 Pairing | RandomKit',
    metaDescription:
      'Randomly match people or items into fair pairs for study partners, code reviews, or tournament brackets with odd-count handling.',
    h1: 'Random Pair & Match Generator',
    tagline: 'Create randomized 1-on-1 pairings with automatic odd-number handling.',
    answerFirstSummary:
      'RandomKit’s Pair Generator shuffles unique entries via Fisher-Yates and pairs consecutive items into unbiased 1-on-1 matchups. When the input list has an odd number of participants, you can choose between forming one group of three or assigning a fair bye slot.',
    algorithmNote: 'Unbiased Fisher-Yates · Configurable Odd-Count Grouping',
    howToSteps: [
      'List all participants or items one per line.',
      'Select odd-number handling: Merge into a Group of Three or Assign a Bye.',
      'Click Generate Pairs and copy or export the resulting matchup table.',
    ],
    faqs: [
      {
        question: 'What happens if I have an odd number of people?',
        answer:
          'You can choose to fold the remaining person into the final pair to make one trio, or isolate them as a clearly labeled bye.',
      },
    ],
    useCases: ['Peer code review assignments', 'Coffee chat matching', '1v1 bracket matchups'],
    relatedSlugs: ['team-generator', 'secret-santa', 'draft-order', 'list-randomizer'],
  },
  {
    slug: 'secret-santa',
    name: 'Secret Santa Generator',
    shortName: 'Secret Santa',
    category: 'lists',
    categoryLabel: 'Lists & Teams',
    kind: 'list',
    seoTitle: 'Secret Santa Generator — Zero Self-Matches & Derangement | RandomKit',
    metaDescription:
      'Generate guaranteed conflict-free Secret Santa gift exchange assignments using a single shuffled cycle so nobody draws their own name.',
    h1: 'Secret Santa Generator',
    tagline: 'Assign gift givers and recipients in a single cycle—nobody ever draws themselves.',
    answerFirstSummary:
      'RandomKit’s Secret Santa Generator constructs a single Hamiltonian cycle over a Fisher-Yates shuffled participant list, mathematically guaranteeing a true derangement where no participant draws their own name and everyone gives and receives exactly one gift.',
    algorithmNote: 'Hamiltonian Cycle Derangement · Zero Self-Matches Guaranteed',
    howToSteps: [
      'Enter at least 2 unique participant names one per line.',
      'Click Generate Assignments to compute a conflict-free exchange cycle.',
      'Copy individual masked reveals or export the organizer master sheet as CSV.',
    ],
    faqs: [
      {
        question: 'Can anyone accidentally draw their own name?',
        answer:
          'Never. By shuffling participants and linking index i to (i + 1) mod n, self-assignments are mathematically impossible for 2 or more participants.',
      },
      {
        question: 'Can I hide recipients until each person checks their assignment?',
        answer:
          'Yes. Use the built-in Reveal toggle per row or copy the organizer table privately.',
      },
    ],
    useCases: ['Holiday office gift exchanges', 'Family Secret Santa', 'Book swap circles'],
    relatedSlugs: ['pair-generator', 'team-generator', 'list-randomizer', 'draft-order'],
  },
  {
    slug: 'draft-order',
    name: 'Fantasy Draft Order Generator',
    shortName: 'Draft Order',
    category: 'lists',
    categoryLabel: 'Lists & Teams',
    kind: 'list',
    seoTitle: 'Fantasy Draft Order Generator — Verifiable Snake Order | RandomKit',
    metaDescription:
      'Generate a transparent, verifiable fantasy draft order with multi-round snake draft board and shareable audit seed for your league.',
    h1: 'Fantasy Draft Order Generator',
    tagline: 'Produce an auditable draft order and full snake-draft pick grid in one click.',
    answerFirstSummary:
      'RandomKit’s Fantasy Draft Order Generator establishes a cryptographically fair Round 1 draft sequence and automatically builds a multi-round snake or linear draft board. Every draw includes a deterministic verification seed so league members can confirm there were no re-rolls.',
    algorithmNote: 'Fisher-Yates CSPRNG · Snake & Linear Multi-Round Board',
    howToSteps: [
      'Paste your league managers or team names one per line.',
      'Choose the number of preview rounds and toggle Snake Draft or Linear Draft.',
      'Click Generate Draft Order and share the permalink seed with your league.',
    ],
    faqs: [
      {
        question: 'How does snake draft ordering work?',
        answer:
          'Odd rounds draft from Pick 1 to Pick N, while even rounds reverse direction from Pick N back to Pick 1.',
      },
    ],
    useCases: ['Fantasy football & basketball drafts', 'Board game turn order', 'Office pool slot selection'],
    relatedSlugs: ['list-randomizer', 'team-generator', 'secret-santa', 'random-numbers'],
  },

  // 2. WORDS & LANGUAGE GAMES CLUSTER (10 Dataset Pages)
  makeDatasetGenerator({
    slug: 'random-words',
    name: 'Random Word Generator',
    shortName: 'Words',
    category: 'words',
    categoryLabel: 'Words & Games',
    seoTitle: 'Random Word Generator — Instant CSPRNG English Words | RandomKit',
    metaDescription:
      'Generate random English nouns, verbs, and adjectives instantly with concise definitions, quantity controls, and CSV/JSON export.',
    tagline: 'Instant English words with part-of-speech context, one-click Rerun, and CSV/JSON export.',
    answerFirstSummary:
      'RandomKit’s Random Word Generator immediately displays 12 unbiased English words drawn from a curated lexicon of nouns, verbs, and adjectives complete with definitions—built for creative writing sprints, vocabulary study, and word games.',
    useCases: ['Creative writing prompts', 'Vocabulary & GRE drills', 'Product & project codenames'],
    relatedSlugs: ['random-nouns', 'random-verbs', 'random-adjectives', 'random-adverbs', 'pictionary-words', 'spanish-words'],
  }),
  makeDatasetGenerator({
    slug: 'random-nouns',
    name: 'Random Noun Generator',
    shortName: 'Nouns',
    category: 'words',
    categoryLabel: 'Words & Games',
    seoTitle: 'Random Noun Generator — Concrete & Abstract Nouns | RandomKit',
    metaDescription:
      'Generate random English nouns immediately with meanings, quantity controls, and one-click Rerun for writing, ESL, and games.',
    tagline: 'Curated concrete and conceptual nouns drawn instantly without repeats.',
    answerFirstSummary:
      'RandomKit’s Random Noun Generator samples crisp, high-imageability English nouns on page load without duplicates, pairing each noun with a concise meaning for writers, teachers, and naming workshops.',
    useCases: ['Storytelling object prompts', 'ESL classroom grammar', 'Brainstorming nouns'],
    relatedSlugs: ['random-words', 'random-verbs', 'random-adjectives', 'compound-words', 'random-things'],
  }),
  makeDatasetGenerator({
    slug: 'random-verbs',
    name: 'Random Verb Generator',
    shortName: 'Verbs',
    category: 'words',
    categoryLabel: 'Words & Games',
    seoTitle: 'Random Verb Generator — Action & Descriptive Verbs | RandomKit',
    metaDescription:
      'Generate random English action verbs instantly with definitions for writing exercises, charades, and classroom practice.',
    tagline: 'Dynamic English action verbs with definitions and instant reruns.',
    answerFirstSummary:
      'RandomKit’s Random Verb Generator draws vivid English action verbs immediately upon load using unbiased Fisher-Yates sampling, helping writers, teachers, and improv players spark immediate motion in scenes.',
    useCases: ['Action-oriented writing drills', 'Improv & drama warmups', 'ESL verb conjugation'],
    relatedSlugs: ['random-words', 'random-nouns', 'random-adjectives', 'random-adverbs', 'charades-words'],
  }),
  makeDatasetGenerator({
    slug: 'random-adjectives',
    name: 'Random Adjective Generator',
    shortName: 'Adjectives',
    category: 'words',
    categoryLabel: 'Words & Games',
    seoTitle: 'Random Adjective Generator — Sensory & Descriptive Words | RandomKit',
    metaDescription:
      'Generate random descriptive English adjectives instantly with meanings for character traits, branding, and creative writing.',
    tagline: 'Sensory and descriptive adjectives sampled cleanly on demand.',
    answerFirstSummary:
      'RandomKit’s Random Adjective Generator surfaces tactile, sensory, and character-defining English adjectives immediately on load so writers and designers can pair vivid modifiers with nouns or characters.',
    useCases: ['Character trait generation', 'Brand tone exploration', 'Poetry & prose imagery'],
    relatedSlugs: ['random-words', 'random-nouns', 'random-verbs', 'random-adverbs', 'random-colors'],
  }),
  makeDatasetGenerator({
    slug: 'random-adverbs',
    name: 'Random Adverb Generator',
    shortName: 'Adverbs',
    category: 'words',
    categoryLabel: 'Words & Games',
    seoTitle: 'Random Adverb Generator — Manner & Pace Modifiers | RandomKit',
    metaDescription:
      'Generate random English adverbs instantly with meanings for grammar exercises, improv acting, and descriptive writing.',
    tagline: 'English adverbs of manner and pace generated immediately with meanings.',
    answerFirstSummary:
      'RandomKit’s Random Adverb Generator draws expressive English adverbs such as candidly, methodically, and briskly on load—ideal for ESL sentence building and improv scene direction.',
    useCases: ['Improv adverb games', 'Grammar & sentence drills', 'Dialogue stage directions'],
    relatedSlugs: ['random-words', 'random-verbs', 'random-adjectives', 'charades-words'],
  }),
  makeDatasetGenerator({
    slug: 'spanish-words',
    name: 'Random Spanish Words Generator',
    shortName: 'Spanish Words',
    category: 'words',
    categoryLabel: 'Words & Games',
    seoTitle: 'Random Spanish Word Generator with English Translations | RandomKit',
    metaDescription:
      'Practice Spanish vocabulary with instant random Spanish nouns, verbs, and adjectives paired with accurate English translations.',
    tagline: 'Spanish vocabulary flashcards paired with English translations.',
    answerFirstSummary:
      'RandomKit’s Spanish Word Generator displays randomized Spanish nouns, infinitive verbs, and descriptors alongside their English translations, letting learners drill recall without repetitive flashcard order.',
    useCases: ['Daily Spanish vocab drills', 'Language classroom warmups', 'Flashcard testing'],
    relatedSlugs: ['random-words', 'random-nouns', 'random-verbs', 'random-countries'],
  }),
  makeDatasetGenerator({
    slug: 'pictionary-words',
    name: 'Random Pictionary Word Generator',
    shortName: 'Pictionary',
    category: 'words',
    categoryLabel: 'Words & Games',
    seoTitle: 'Random Pictionary Word Generator — Easy, Medium & Hard | RandomKit',
    metaDescription:
      'Draw instant Pictionary words tagged by difficulty (Easy, Medium, Hard) and category for family game night and parties.',
    tagline: 'Visual drawing prompts tagged by Easy, Medium, and Hard difficulty.',
    answerFirstSummary:
      'RandomKit’s Pictionary Word Generator provides instant, drawable objects, scenes, and actions labeled by difficulty tier (Easy, Medium, Hard) so game nights keep moving with zero repetition.',
    useCases: ['Family & party game nights', 'Remote team whiteboard games', 'Daily sketching warmups'],
    relatedSlugs: ['charades-words', 'boggle-board', 'random-things', 'random-animals'],
  }),
  makeDatasetGenerator({
    slug: 'charades-words',
    name: 'Random Charades Generator',
    shortName: 'Charades',
    category: 'words',
    categoryLabel: 'Words & Games',
    seoTitle: 'Random Charades Idea Generator — Actable Prompts | RandomKit',
    metaDescription:
      'Generate fun, actable charades prompts instantly for parties, classrooms, and family game nights with one-click Rerun.',
    tagline: 'Actable everyday scenarios and physical prompts ready for game night.',
    answerFirstSummary:
      'RandomKit’s Charades Generator outputs physical, actable scenarios immediately on load—carefully curated for unmistakable gestures rather than obscure proper nouns.',
    useCases: ['Party & holiday charades', 'Theater & improv practice', 'Youth group games'],
    relatedSlugs: ['pictionary-words', 'boggle-board', 'icebreaker-questions', 'random-verbs'],
  }),
  makeDatasetGenerator({
    slug: 'compound-words',
    name: 'Random Compound Word Generator',
    shortName: 'Compound Words',
    category: 'words',
    categoryLabel: 'Words & Games',
    seoTitle: 'Random Compound Word Generator — Split Root Breakdown | RandomKit',
    metaDescription:
      'Generate closed compound English words with root-word breakdowns (e.g. light + house) for spelling, phonics, and word games.',
    tagline: 'Closed compound words shown with their constituent root words.',
    answerFirstSummary:
      'RandomKit’s Compound Word Generator samples closed English compound words (such as lighthouse, hourglass, and driftwood) alongside their constituent root pairs for elementary literacy and word puzzle creation.',
    useCases: ['Phonics & spelling lessons', 'Word puzzle design', 'ESL vocabulary'],
    relatedSlugs: ['random-words', 'random-nouns', 'boggle-board', 'pictionary-words'],
  }),
  makeDatasetGenerator({
    slug: 'corporate-cliches',
    name: 'Corporate Cliche Generator',
    shortName: 'Corporate Cliches',
    category: 'words',
    categoryLabel: 'Words & Games',
    seoTitle: 'Random Corporate Cliche & Office Buzzword Generator | RandomKit',
    metaDescription:
      'Generate classic office buzzwords and corporate cliches for meeting bingo cards, satire writing, and team icebreakers.',
    tagline: 'Office jargon and meeting bingo classics categorized by context.',
    answerFirstSummary:
      'RandomKit’s Corporate Cliche Generator draws familiar workplace idioms like circle back offline and boil the ocean, categorized by meeting context for team bingo boards and satirical copywriting.',
    useCases: ['All-hands meeting bingo', 'Comedy & satire writing', 'Plain-English editing workshops'],
    relatedSlugs: ['icebreaker-questions', 'random-words', 'decision-maker'],
  }),

  // 3. NAMES & PLACES CLUSTER
  {
    slug: 'random-names',
    name: 'Random Name Generator',
    shortName: 'Full Names',
    category: 'names',
    categoryLabel: 'Names & Places',
    kind: 'custom-data',
    seoTitle: 'Random Name Generator — First, Last & Full Names | RandomKit',
    metaDescription:
      'Generate realistic random first names, surnames, or full names for character writing, test data, and anonymized sample rosters.',
    h1: 'Random Name Generator',
    tagline: 'Generate realistic full names, first names, or surnames with style filters.',
    answerFirstSummary:
      'RandomKit’s Random Name Generator combines curated international first names and surnames to produce 1 to 50 realistic character or sample-data names on demand, with instant filtering by name format and style.',
    algorithmNote: 'Curated Multi-Origin Name Corpus · CSPRNG Selection',
    howToSteps: [
      'Review the instant list of generated names or switch between Full, First, or Last Name.',
      'Filter by All, Feminine, or Masculine sets and adjust quantity.',
      'Click Rerun or Copy List to export.',
    ],
    faqs: [
      {
        question: 'Can I use these generated names for fiction or software QA testing?',
        answer:
          'Yes. Generated combinations are synthetic pairings ideal for fiction characters, UI mockups, and anonymized QA fixtures.',
      },
    ],
    useCases: ['Fiction & RPG character naming', 'Software QA test fixtures', 'Classroom pseudonym rosters'],
    relatedSlugs: ['female-names', 'male-names', 'last-names', 'pet-names', 'random-emails'],
  },
  {
    slug: 'female-names',
    name: 'Random Female Name Generator',
    shortName: 'Female Names',
    category: 'names',
    categoryLabel: 'Names & Places',
    kind: 'custom-data',
    seoTitle: 'Random Female Name Generator — Girl & Women Names | RandomKit',
    metaDescription:
      'Generate random female first names and full names from a diverse international corpus for characters, baby name ideas, and testing.',
    h1: 'Random Female Name Generator',
    tagline: 'Draw female first names or complete names from a diverse global pool.',
    answerFirstSummary:
      'RandomKit’s Female Name Generator samples contemporary and classic female names across multiple linguistic traditions immediately on load, helping writers, parents, and designers find natural names quickly.',
    algorithmNote: 'Curated Female Name Corpus · Unbiased Sampling',
    howToSteps: [
      'View the instant batch of female names generated on page load.',
      'Toggle between First Name Only or Full Name and click Rerun.',
    ],
    faqs: [
      {
        question: 'Can I include surnames with the female first names?',
        answer:
          'Yes. Switch the Name Format selector between First Name Only and Full Name anytime.',
      },
    ],
    useCases: ['Character creation', 'Baby name inspiration', 'Sample user personas'],
    relatedSlugs: ['male-names', 'last-names', 'random-names', 'pet-names'],
  },
  {
    slug: 'male-names',
    name: 'Random Male Name Generator',
    shortName: 'Male Names',
    category: 'names',
    categoryLabel: 'Names & Places',
    kind: 'custom-data',
    seoTitle: 'Random Male Name Generator — Boy & Men Names | RandomKit',
    metaDescription:
      'Generate random male first names and full names instantly for story characters, RPGs, baby name inspiration, and QA testing.',
    h1: 'Random Male Name Generator',
    tagline: 'Sample male first names or full names immediately without repeats.',
    answerFirstSummary:
      'RandomKit’s Male Name Generator draws diverse, realistic male names immediately on page load using unbiased Web Crypto sampling, with one-click Rerun and copy export.',
    algorithmNote: 'Curated Male Name Corpus · Unbiased Sampling',
    howToSteps: [
      'Review the instant batch of male names displayed above the fold.',
      'Adjust format or quantity and click Rerun for fresh combinations.',
    ],
    faqs: [
      {
        question: 'Are repeated names filtered out in each draw?',
        answer:
          'Yes. Every batch prevents duplicate names within the same generated list.',
      },
    ],
    useCases: ['Fiction & game characters', 'Baby name brainstorming', 'QA seed data'],
    relatedSlugs: ['female-names', 'last-names', 'random-names', 'pet-names'],
  },
  {
    slug: 'last-names',
    name: 'Random Last Name Generator',
    shortName: 'Last Names',
    category: 'names',
    categoryLabel: 'Names & Places',
    kind: 'custom-data',
    seoTitle: 'Random Last Name Generator — Global Surnames | RandomKit',
    metaDescription:
      'Generate random surnames and family names from diverse global origins instantly for fiction writing, games, and sample data.',
    h1: 'Random Last Name Generator',
    tagline: 'Generate realistic international surnames and family names on demand.',
    answerFirstSummary:
      'RandomKit’s Last Name Generator samples global surnames across European, Asian, Latin American, and African traditions immediately on page load for realistic character naming and test datasets.',
    algorithmNote: 'Global Surname Corpus · Unbiased Sampling',
    howToSteps: [
      'Inspect the randomized surname list generated immediately on load.',
      'Adjust quantity up to 50 and export via Copy or CSV.',
    ],
    faqs: [
      {
        question: 'How many surnames can I generate at once?',
        answer:
          'You can generate between 1 and 50 unique surnames per draw.',
      },
    ],
    useCases: ['Character surnames', 'Worldbuilding families', 'Anonymized roster data'],
    relatedSlugs: ['random-names', 'female-names', 'male-names', 'random-countries'],
  },
  makeDatasetGenerator({
    slug: 'pet-names',
    name: 'Random Dog & Cat Name Generator',
    shortName: 'Pet Names',
    category: 'names',
    categoryLabel: 'Names & Places',
    seoTitle: 'Random Dog & Cat Name Generator — Playful Pet Names | RandomKit',
    metaDescription:
      'Discover charming random dog names, cat names, and pet nicknames categorized by vibe (playful, botanical, cozy, retro).',
    tagline: 'Playful, botanical, and classic pet names for dogs, cats, and companions.',
    answerFirstSummary:
      'RandomKit’s Pet Name Generator draws memorable dog and cat names such as Mochi, Juniper, Barnaby, and Pippin, tagged by style so new pet owners can shortlist favorites rapidly.',
    useCases: ['New puppy or kitten naming', 'Shelter pet naming', 'Game companion names'],
    relatedSlugs: ['random-names', 'random-animals', 'female-names', 'male-names'],
  }),
  {
    slug: 'random-countries',
    name: 'Random Country & Capital Picker',
    shortName: 'Countries',
    category: 'names',
    categoryLabel: 'Names & Places',
    kind: 'custom-data',
    seoTitle: 'Random Country Generator by Continent with Capitals | RandomKit',
    metaDescription:
      'Pick random countries filtered by continent along with each country’s capital city and ISO 3166-1 alpha-2 code for trivia and geography.',
    h1: 'Random Country & Capital Picker',
    tagline: 'Sample nations by continent with capital cities and ISO country codes.',
    answerFirstSummary:
      'RandomKit’s Random Country Picker samples countries globally or within a chosen continent (Africa, Americas, Asia, Europe, Oceania), displaying each nation’s official capital and ISO 3166-1 alpha-2 code.',
    algorithmNote: 'Continent-Filtered Geo Dataset · ISO 3166-1 Alpha-2',
    howToSteps: [
      'Select All Continents or narrow down to a single region.',
      'Set the number of countries to draw (1–15) and click Pick Countries.',
    ],
    faqs: [
      {
        question: 'Does the picker include capital cities and ISO codes?',
        answer:
          'Yes. Every generated country row lists its name, continent, capital city, and two-letter ISO 3166-1 code.',
      },
    ],
    useCases: ['Geography & trivia quizzes', 'Cultural research', 'Travel prompts'],
    relatedSlugs: ['random-addresses', 'spanish-words', 'random-names'],
  },

  // 4. NUMBERS, DICE & BOGGLE CLUSTER
  {
    slug: 'random-numbers',
    name: 'Random Number Generator',
    shortName: 'Random Numbers',
    category: 'numbers',
    categoryLabel: 'Numbers, Dice & Boggle',
    kind: 'number-game',
    seoTitle: 'Random Number Generator — Unbiased Integer Range | RandomKit',
    metaDescription:
      'Generate cryptographically random integers within any custom range with duplicate prevention, sorting, and live sum and average stats.',
    h1: 'Random Number Generator',
    tagline: 'Generate unbiased integers in any range with unique-draw and sorting controls.',
    answerFirstSummary:
      'RandomKit generates uniformly distributed integers across any custom inclusive range [min, max] using Web Crypto rejection sampling, eliminating modulo bias. Outputs include instant sum, mean, min, max, and optional unique-only draws.',
    algorithmNote: 'Web Crypto Rejection Sampling · Zero Modulo Bias',
    howToSteps: [
      'Set your minimum and maximum inclusive integer bounds.',
      'Specify quantity, unique-only toggle, and sort order.',
      'Click Generate Numbers to inspect results and summary stats.',
    ],
    faqs: [
      {
        question: 'What is modulo bias and how does RandomKit avoid it?',
        answer:
          'Modulo bias slightly favors lower numbers when 2^32 is not divisible by your range span. RandomKit discards out-of-bounds samples via rejection sampling so every integer has exact equal probability.',
      },
    ],
    useCases: ['Raffle ticket & lottery draws', 'Statistical sampling', 'Classroom math drills'],
    relatedSlugs: ['dice-roller', 'boggle-board', 'decision-maker', 'random-dates'],
  },
  {
    slug: 'dice-roller',
    name: 'Dice Roller & Tabletop Simulator',
    shortName: 'Dice Roller',
    category: 'numbers',
    categoryLabel: 'Numbers, Dice & Boggle',
    kind: 'number-game',
    seoTitle: 'Online Dice Roller — d4, d6, d8, d10, d12, d20, d100 | RandomKit',
    metaDescription:
      'Roll virtual polyhedral dice (d4 to d100) with custom dice counts, flat modifiers, critical roll highlights, and session roll history.',
    h1: 'Dice Roller & Tabletop Simulator',
    tagline: 'Roll d4, d6, d8, d10, d12, d20, or d100 pools with modifiers and roll history.',
    answerFirstSummary:
      'RandomKit’s Dice Roller simulates fair polyhedral dice (d4, d6, d8, d10, d12, d20, d100, or custom sides) using unbiased CSPRNG integer sampling. Configure multi-dice pools like 3d6+2 and review your recent roll log.',
    algorithmNote: 'Rejection-Sampled Discrete Uniform Distribution',
    howToSteps: [
      'Choose a die preset (d4, d6, d8, d10, d12, d20, d100) or enter custom sides.',
      'Set the number of dice and any positive or negative modifier.',
      'Click Roll Dice to view individual dice, subtotal, and modified total.',
    ],
    faqs: [
      {
        question: 'What does 3d6 + 2 mean?',
        answer:
          '3d6 + 2 means rolling three 6-sided dice, summing their results, and adding a flat modifier of +2 to the final total.',
      },
    ],
    useCases: ['Tabletop RPG checks', 'Board game replacements', 'Probability demonstrations'],
    relatedSlugs: ['random-numbers', 'boggle-board', 'decision-maker'],
  },
  {
    slug: 'boggle-board',
    name: '5×5 letter grid',
    shortName: 'Letter grid',
    category: 'numbers',
    categoryLabel: 'Numbers, Dice & Boggle',
    kind: 'number-game',
    seoTitle: '5×5 letter-grid generator with a timer and seed | RandomKit',
    metaDescription:
      'Roll a 5×5 letter grid from a balanced 25-die distribution, including Qu tiles, with a 3-minute timer and a seed that repeats the board.',
    h1: '5×5 letter grid',
    tagline: 'A 5×5 letter grid from a balanced die distribution, with a 3-minute timer and a shareable seed.',
    answerFirstSummary:
      'This extra utility rolls 25 six-sided letter dice, including a Qu face, shuffles their order, and shows a 5×5 grid. A seed repeats the same board. It is not affiliated with any board-game publisher and it is not part of the public tool index.',
    algorithmNote: '25 letter dice · Shareable board seed',
    howToSteps: [
      'Play immediately on the 5×5 board generated at load, or click New Board to roll all 25 dice.',
      'Use Start 3:00 Timer for timed solo or multiplayer rounds.',
      'Share the ?seed= link so remote players get the exact same 5×5 letter grid.',
    ],
    faqs: [
      {
        question: 'Why is the grid not a uniform A–Z sample?',
        answer:
          'The grid is not a uniform A–Z sample. It rolls a fixed set of 25 six-sided letter dice, including a Qu face, so vowels and consonants stay playable. That distribution is not a claim of affiliation with a board-game publisher.',
      },
    ],
    useCases: ['Remote word game nights', 'Classroom vocabulary sprints', 'Solo word-finding puzzles'],
    relatedSlugs: ['pictionary-words', 'charades-words', 'random-words', 'dice-roller'],
  },
  {
    slug: 'decision-maker',
    name: 'Decision Maker & Coin Flipper',
    shortName: 'Decision Maker',
    category: 'numbers',
    categoryLabel: 'Numbers, Dice & Boggle',
    kind: 'number-game',
    seoTitle: 'Random Decision Maker & Fair Coin Flipper | RandomKit',
    metaDescription:
      'Break deadlocks instantly with a fair 50/50 coin flip, Yes/No oracle, or custom option picker backed by Web Crypto randomness.',
    h1: 'Decision Maker & Coin Flipper',
    tagline: 'Flip a fair 50/50 coin, draw Yes/No answers, or pick from custom options.',
    answerFirstSummary:
      'RandomKit’s Decision Maker resolves everyday deadlocks using unbiased 50/50 cryptographic coin flips, Yes/No draws, or custom multi-option picks with live session tally tracking.',
    algorithmNote: '50/50 Uniform Bernoulli Trials · Custom Option Sampling',
    howToSteps: [
      'Choose Coin Flip, Yes / No Decision, or Custom Options mode.',
      'Click Flip / Decide to get an instant result and track running session counts.',
    ],
    faqs: [
      {
        question: 'Is a virtual coin flip really 50/50?',
        answer:
          'Yes. Each flip samples an unbiased bit from Web Crypto, guaranteeing exact 50% Heads and 50% Tails probability.',
      },
    ],
    useCases: ['Tie-breakers & turn priority', 'Quick Yes/No decisions', 'Picking dinner or movies'],
    relatedSlugs: ['dice-roller', 'random-dinner', 'list-randomizer'],
  },
  {
    slug: 'random-dates',
    name: 'Random Date Generator',
    shortName: 'Random Dates',
    category: 'numbers',
    categoryLabel: 'Numbers, Dice & Boggle',
    kind: 'number-game',
    seoTitle: 'Random Date Generator — Custom Range & Weekdays | RandomKit',
    metaDescription:
      'Generate random calendar dates between any start and end date with weekday-only filtering and ISO-8601 formatting.',
    h1: 'Random Date Generator',
    tagline: 'Sample random dates inside any calendar window with weekday filtering.',
    answerFirstSummary:
      'RandomKit’s Random Date Generator produces uniformly distributed ISO-8601 dates (YYYY-MM-DD) between any two calendar bounds, with optional Monday–Friday weekday filtering for business-day scheduling and QA fixtures.',
    algorithmNote: 'Uniform UTC Day Sampling · ISO-8601 Output',
    howToSteps: [
      'Set your Start Date and End Date boundaries.',
      'Choose how many dates to generate and toggle Weekdays Only if excluding weekends.',
    ],
    faqs: [
      {
        question: 'Why are dates formatted as YYYY-MM-DD?',
        answer:
          'ISO-8601 (YYYY-MM-DD) is unambiguous across US and international locales and sorts chronologically as plain text.',
      },
    ],
    useCases: ['Audit & QA sampling dates', 'Fiction timelines', 'Event scheduling'],
    relatedSlugs: ['random-numbers', 'random-addresses', 'random-emails'],
  },

  // Extra utilities. Not part of the public index.
  {
    slug: 'password-generator',
    name: 'Password & Passphrase Generator',
    shortName: 'Passwords',
    category: 'devdata',
    categoryLabel: 'Dev & QA Mock Data',
    kind: 'custom-data',
    seoTitle: 'CSPRNG Password & Passphrase Generator with Entropy | RandomKit',
    metaDescription:
      'Create passwords and passphrases in your browser with Web Crypto. Passphrases use an original short word list, and the secret is not uploaded.',
    h1: 'Password & Passphrase Generator',
    tagline: 'Generate high-entropy client-side passwords and memorable passphrases.',
    answerFirstSummary:
      'RandomKit generates passwords and multi-word passphrases 100% locally in your browser using window.crypto.getRandomValues—never transmitted to any server. Each result reports exact Shannon entropy in bits.',
    algorithmNote: '100% Client-Side Web Crypto CSPRNG · Shannon Entropy Metrics',
    howToSteps: [
      'Choose Password mode or Passphrase mode.',
      'Adjust length or word count and copy the credential locally.',
    ],
    faqs: [
      {
        question: 'Are generated passwords sent over the network?',
        answer:
          'No. Password and passphrase generation runs strictly inside your browser memory using the Web Crypto API.',
      },
    ],
    useCases: ['Vault master passwords', 'Memorable passphrases', 'API secret scaffolding'],
    relatedSlugs: ['random-ip-addresses', 'random-mac-addresses', 'random-emails', 'random-colors'],
  },
  {
    slug: 'test-address',
    name: 'Test address generator',
    shortName: 'Test address',
    category: 'devdata',
    categoryLabel: 'Form test data',
    kind: 'form-test',
    seoTitle: 'Test Address Generator for Forms and QA | RandomKit',
    metaDescription:
      'Fictional synthetic test data. Not a real residence. Not for mail, billing, KYC, or creating accounts on third-party services.',
    h1: 'Synthetic test addresses for forms and QA',
    tagline: 'Format-correct fictional addresses for form tests, with a seed that replays the same rows.',
    answerFirstSummary:
      'The test-address tool builds fictional street addresses for the United States, the United Kingdom, Canada, and Australia. Streets are invented. The city, region, and postal code come from a built-in table so they match. A seed replays the rows. The output is not a real residence.',
    algorithmNote: 'Invented streets · City and postal table · FNV-1a · Mulberry32 seed',
    howToSteps: [
      'Choose US, UK, CA, or AU.',
      'Leave name, phone, email, and company off unless the form you are testing has those fields.',
      'Copy the labeled fields, the one-line address, JSON, or a CSV of up to 20 rows. Use the seed link to replay them.',
    ],
    faqs: [
      {
        question: 'Are these real addresses?',
        answer:
          'No. They are fictional form-test data. Do not mail them or use them to open an account on a third-party service.',
      },
    ],
    useCases: ['Checkout form QA', 'Staging fixtures', 'UI mockups'],
    relatedSlugs: ['password-generator'],
  },
  {
    slug: 'random-addresses',
    name: 'Random US & Canadian Address Generator',
    shortName: 'Addresses',
    category: 'devdata',
    categoryLabel: 'Dev & QA Mock Data',
    kind: 'devdata',
    seoTitle: 'Random US & Canadian Address Generator — QA JSON & CSV | RandomKit',
    metaDescription:
      'Generate synthetic US and Canadian street addresses, cities, states/provinces, and postal codes for form QA, staging databases, and UI mockups.',
    h1: 'Random US & Canadian Address Generator',
    tagline: 'Synthetic North American street addresses, postal codes, and JSON/CSV QA export.',
    answerFirstSummary:
      'RandomKit’s Random Address Generator produces synthetically constructed street addresses paired with real US and Canadian city/state/ZIP-prefix metadata for checkout form testing, staging seed data, and UI prototypes—ready to copy as JSON or CSV.',
    algorithmNote: 'Synthetic Street Assembly · Valid City/Region/Postal Prefixes',
    howToSteps: [
      'Inspect the batch of synthetic US & Canadian addresses generated at load.',
      'Adjust quantity or click Rerun, then copy JSON or download CSV for your test suite.',
    ],
    faqs: [
      {
        question: 'Are these real people’s home addresses?',
        answer:
          'No. Street numbers and street names are randomly combined synthetic strings paired only with public city and postal prefixes for software testing.',
      },
    ],
    useCases: ['Checkout & shipping form QA', 'Database seeding', 'UI design mockups'],
    relatedSlugs: ['random-emails', 'test-credit-cards', 'random-names', 'random-ip-addresses'],
  },
  {
    slug: 'random-emails',
    name: 'Random Test Email Generator',
    shortName: 'Emails',
    category: 'devdata',
    categoryLabel: 'Dev & QA Mock Data',
    kind: 'devdata',
    seoTitle: 'Random Email Generator — RFC-2606 Safe Test Emails | RandomKit',
    metaDescription:
      'Generate synthetic test email addresses on RFC-2606 reserved domains (example.com, example.org) for form validation and QA scripts.',
    h1: 'Random Test Email Generator',
    tagline: 'Clean synthetic email addresses on safe example.com / QA domains with JSON export.',
    answerFirstSummary:
      'RandomKit’s Random Email Generator creates realistic synthetic email addresses using RFC-2606 reserved domains (example.com, example.org, example.net) so automated QA tests never accidentally email real user inboxes.',
    algorithmNote: 'RFC-2606 Safe Domains · Zero Real-Inbox Collision',
    howToSteps: [
      'Review the instant list of synthetic test email addresses.',
      'Toggle domain mode or quantity and copy as plain text or JSON array.',
    ],
    faqs: [
      {
        question: 'Why use example.com and example.org for test emails?',
        answer:
          'IANA reserves example.com, example.org, and example.net under RFC 2606 specifically for documentation and testing, preventing accidental delivery to real mailboxes.',
      },
    ],
    useCases: ['Signup form validation QA', 'Automated Playwright/Cypress fixtures', 'Demo user tables'],
    relatedSlugs: ['random-addresses', 'test-credit-cards', 'random-names', 'password-generator'],
  },
  {
    slug: 'random-ip-addresses',
    name: 'Random IP Address Generator (IPv4 & IPv6)',
    shortName: 'IP Addresses',
    category: 'devdata',
    categoryLabel: 'Dev & QA Mock Data',
    kind: 'devdata',
    seoTitle: 'Random IPv4 & IPv6 Address Generator — Public & RFC 1918 | RandomKit',
    metaDescription:
      'Generate random IPv4 (public or RFC 1918 private) and IPv6 addresses instantly for firewall rules, regex testing, and network simulations.',
    h1: 'Random IP Address Generator',
    tagline: 'Generate public IPv4, RFC 1918 private subnets, or 128-bit IPv6 addresses.',
    answerFirstSummary:
      'RandomKit’s Random IP Address Generator outputs valid IPv4 (standard or RFC 1918 private 10.x / 172.16.x / 192.168.x ranges) and full 8-block IPv6 addresses using Web Crypto randomness, ready for regex unit tests, log mocking, and network labs.',
    algorithmNote: 'IPv4 & RFC 1918 Private Ranges · Full 128-bit IPv6 Hex',
    howToSteps: [
      'Select IPv4 Public, IPv4 Private (RFC 1918), or IPv6 mode.',
      'Click Rerun or export the batch as plain text, JSON, or CSV.',
    ],
    faqs: [
      {
        question: 'What are RFC 1918 private IP ranges?',
        answer:
          'RFC 1918 reserves 10.0.0.0/8, 172.16.0.0/12, and 192.168.0.0/16 for private internal networks.',
      },
    ],
    useCases: ['IP regex & parser testing', 'Simulated server access logs', 'Subnetting practice'],
    relatedSlugs: ['random-mac-addresses', 'random-emails', 'password-generator', 'random-numbers'],
  },
  {
    slug: 'random-mac-addresses',
    name: 'Random MAC Address Generator',
    shortName: 'MAC Addresses',
    category: 'devdata',
    categoryLabel: 'Dev & QA Mock Data',
    kind: 'devdata',
    seoTitle: 'Random MAC-48 Address Generator — Colon & Hyphen Formats | RandomKit',
    metaDescription:
      'Generate valid locally administered unicast MAC-48 hardware addresses in colon or hyphen format with uppercase/lowercase options.',
    h1: 'Random MAC Address Generator',
    tagline: 'Locally administered unicast MAC-48 hex addresses in colon or hyphen notation.',
    answerFirstSummary:
      'RandomKit generates IEEE 802 locally administered unicast MAC-48 addresses (setting the U/L bit and clearing the multicast bit on the first octet) so virtual machines, containers, and network test scripts avoid vendor OUI conflicts.',
    algorithmNote: 'IEEE 802 Locally Administered Unicast Bit Compliance',
    howToSteps: [
      'Choose Colon (:) or Hyphen (-) notation and Uppercase or Lowercase hex.',
      'Click Rerun and copy or download the generated MAC address list.',
    ],
    faqs: [
      {
        question: 'Why are the first-octet second hex digits 2, 6, A, or E?',
        answer:
          'In IEEE 802 MAC-48, setting bit 1 (locally administered) and clearing bit 0 (unicast) guarantees virtual or test interfaces never collide with burned-in hardware OUIs.',
      },
    ],
    useCases: ['VM & Docker network mocking', 'DHCP reservation testing', 'Hardware table QA'],
    relatedSlugs: ['random-ip-addresses', 'password-generator', 'random-emails'],
  },
  {
    slug: 'test-credit-cards',
    name: 'Luhn-Valid Test Credit Card Generator',
    shortName: 'Test Cards',
    category: 'devdata',
    categoryLabel: 'Dev & QA Mock Data',
    kind: 'devdata',
    seoTitle: 'Luhn-Valid Test Credit Card Numbers for QA Sandbox | RandomKit',
    metaDescription:
      'Generate mathematically valid Luhn-10 Visa, Mastercard, and American Express test numbers strictly for payment form validation and QA.',
    h1: 'Luhn-Valid Test Credit Card Generator',
    tagline: 'Synthetic Luhn-10 checksum-valid card formats strictly for developer form validation QA.',
    answerFirstSummary:
      'RandomKit generates synthetic Visa, Mastercard, and American Express format numbers that satisfy the Luhn (mod-10) checksum algorithm for testing client-side checkout validation. These numbers have zero bank backing, no funds, and are strictly for sandbox software QA.',
    algorithmNote: 'Mod-10 Luhn Checksum · Synthetic Sandbox QA Only',
    howToSteps: [
      'Filter by All Networks, Visa, Mastercard, or American Express.',
      'Copy formatted test numbers, mock expiry dates, or JSON payloads for checkout UI validation.',
    ],
    faqs: [
      {
        question: 'Can these test credit card numbers buy real items?',
        answer:
          'No. They are purely synthetic sequences satisfying the mathematical Luhn-10 check digit used by checkout forms to catch typos before contacting a payment processor.',
      },
    ],
    useCases: ['Checkout Luhn validator testing', 'Card-brand icon detection QA', 'Form input masking tests'],
    relatedSlugs: ['random-addresses', 'random-emails', 'random-ip-addresses'],
  },
  {
    slug: 'random-colors',
    name: 'Random Color & WCAG Palette Generator',
    shortName: 'Color Palette',
    category: 'devdata',
    categoryLabel: 'Dev & QA Mock Data',
    kind: 'custom-data',
    seoTitle: 'Random Color & WCAG Contrast Palette Generator | RandomKit',
    metaDescription:
      'Generate random or harmonious hex, RGB, and HSL color palettes with instant WCAG contrast ratios against black and white text.',
    h1: 'Random Color & WCAG Palette Generator',
    tagline: 'Create random, analogous, complementary, or monochrome palettes with contrast scores.',
    answerFirstSummary:
      'RandomKit’s Color Palette Generator creates random or color-theory palettes (analogous, complementary, monochromatic) complete with HEX, RGB, and HSL values plus live WCAG 2.1 contrast ratios against white and black text.',
    algorithmNote: 'HSL Harmony Synthesis · Live WCAG 2.1 Luminance Contrast',
    howToSteps: [
      'Choose a harmony rule: Analogous, Complementary, Monochromatic, or Pure Random.',
      'Click any HEX swatch code to copy it or inspect WCAG AA/AAA text contrast.',
    ],
    faqs: [
      {
        question: 'What WCAG contrast ratio is required for body text?',
        answer:
          'WCAG AA requires at least 4.5:1 contrast for normal body text and 3.0:1 for large headings.',
      },
    ],
    useCases: ['UI theme exploration', 'Brand & illustration palettes', 'Accessibility contrast verification'],
    relatedSlugs: ['password-generator', 'random-things', 'random-adjectives'],
  },

  // 6. THINGS, ANIMALS, MEALS & EVERYDAY IDEAS CLUSTER
  makeDatasetGenerator({
    slug: 'random-things',
    name: 'Random Things & Objects Generator',
    shortName: 'Random Things',
    category: 'choices',
    categoryLabel: 'Things, Meals & Ideas',
    seoTitle: 'Random Things & Everyday Objects Generator | RandomKit',
    metaDescription:
      'Generate a random list of everyday objects and tangible things instantly for scavenger hunts, drawing prompts, and party games.',
    tagline: 'Everyday tangible objects with category tags for scavenger hunts, sketching, and games.',
    answerFirstSummary:
      'RandomKit’s Random Things Generator immediately produces a batch of concrete everyday objects—such as brass compass, ceramic coffee mug, or folding pocket umbrella—tagged by domain for scavenger hunts, drawing prompts, and improv props.',
    useCases: ['Photo scavenger hunts', 'Still-life drawing practice', 'Improv prop prompts'],
    relatedSlugs: ['random-animals', 'pictionary-words', 'random-nouns', 'random-dinner'],
  }),
  makeDatasetGenerator({
    slug: 'random-animals',
    name: 'Random Animal Generator',
    shortName: 'Animals',
    category: 'choices',
    categoryLabel: 'Things, Meals & Ideas',
    seoTitle: 'Random Animal Generator — Species, Class & Habitat | RandomKit',
    metaDescription:
      'Generate random animal species complete with taxonomic class and natural habitat for classroom science, trivia, and drawing inspiration.',
    tagline: 'Wildlife species paired with animal class and natural habitat.',
    answerFirstSummary:
      'RandomKit’s Random Animal Generator samples wildlife species across mammals, birds, reptiles, amphibians, fish, and cephalopods, pairing every animal with its taxonomic class and natural habitat.',
    useCases: ['Classroom habitat projects', 'Wildlife sketching prompts', 'Trivia & guessing games'],
    relatedSlugs: ['pet-names', 'random-things', 'pictionary-words', 'random-countries'],
  }),
  makeDatasetGenerator({
    slug: 'random-dinner',
    name: 'Random Dinner Ideas Generator',
    shortName: 'Dinner Ideas',
    category: 'choices',
    categoryLabel: 'Things, Meals & Ideas',
    seoTitle: 'Random Dinner Idea Generator — Weeknight Meal Picker | RandomKit',
    metaDescription:
      'Solve what to cook tonight with instant random dinner ideas spanning global weeknight meals, bowls, pastas, and sheet-pan recipes.',
    tagline: 'Break decision fatigue with balanced weeknight dinner ideas drawn at random.',
    answerFirstSummary:
      'RandomKit’s Random Dinner Ideas Generator draws balanced weeknight meals across global cuisines—including sheet-pan dishes, curries, tacos, and noodle bowls—so households decide dinner in seconds.',
    useCases: ['Weeknight meal planning', 'Solving household dinner debates', 'Grocery list kickoff'],
    relatedSlugs: ['vegetables-herbs', 'decision-maker', 'icebreaker-questions', 'list-randomizer'],
  }),
  makeDatasetGenerator({
    slug: 'icebreaker-questions',
    name: 'Random Icebreaker Questions Generator',
    shortName: 'Icebreakers',
    category: 'choices',
    categoryLabel: 'Things, Meals & Ideas',
    seoTitle: 'Random Icebreaker Questions for Teams & Classrooms | RandomKit',
    metaDescription:
      'Draw thoughtful, non-cringe random icebreaker questions for remote team standups, workshops, classrooms, and first dates.',
    tagline: 'Thoughtful conversation starters for remote standups, workshops, and classrooms.',
    answerFirstSummary:
      'RandomKit’s Icebreaker Questions Generator samples engaging, low-friction prompts tailored for work teams, classrooms, and social gatherings—avoiding awkward clichés while sparking genuine conversation.',
    useCases: ['Remote team standup warmups', 'Classroom community building', 'Workshop introductions'],
    relatedSlugs: ['corporate-cliches', 'random-acts-of-kindness', 'team-generator', 'charades-words'],
  }),
  makeDatasetGenerator({
    slug: 'random-acts-of-kindness',
    name: 'Random Acts of Kindness Generator',
    shortName: 'Kind Acts',
    category: 'choices',
    categoryLabel: 'Things, Meals & Ideas',
    seoTitle: 'Random Acts of Kindness Idea Generator | RandomKit',
    metaDescription:
      'Generate practical, meaningful random acts of kindness ideas for schools, community challenges, and everyday encouragement.',
    tagline: 'Practical, low-friction ways to make someone’s day better.',
    answerFirstSummary:
      'RandomKit’s Random Acts of Kindness Generator delivers concrete, realistic gestures anyone can complete in minutes—ideal for school kindness challenges, team culture weeks, and daily habits.',
    useCases: ['School kindness weeks', 'Community service prompts', 'Daily gratitude habits'],
    relatedSlugs: ['icebreaker-questions', 'random-dinner', 'random-choices'],
  }),
  makeDatasetGenerator({
    slug: 'vegetables-herbs',
    name: 'Random Vegetables & Herbs Generator',
    shortName: 'Vegetables & Herbs',
    category: 'choices',
    categoryLabel: 'Things, Meals & Ideas',
    seoTitle: 'Random Vegetable & Culinary Herb Generator | RandomKit',
    metaDescription:
      'Pick random vegetables and fresh culinary herbs for cooking challenges, farmers market shopping, and recipe improvisation.',
    tagline: 'Fresh produce and aromatic herbs for cooking challenges and meal variety.',
    answerFirstSummary:
      'RandomKit’s Vegetables & Herbs Generator draws fresh seasonal produce and culinary herbs like broccolini, fennel bulb, and Thai basil to inspire recipe challenges and grocery variety.',
    useCases: ['Mystery-basket cooking challenges', 'Farmers market inspiration', 'Menu planning'],
    relatedSlugs: ['random-dinner', 'random-things', 'random-choices'],
  }),
  {
    slug: 'random-choices',
    name: 'Curated Topic Decks & Prompt Hub',
    shortName: 'Prompt Hub',
    category: 'choices',
    categoryLabel: 'Things, Meals & Ideas',
    kind: 'custom-data',
    seoTitle: 'Random Curated Topic Decks — Meals, Prompts & Kindness | RandomKit',
    metaDescription:
      'Switch between curated random decks for dinner ideas, icebreakers, writing prompts, acts of kindness, and herbs or open any deck in the Custom Shuffler.',
    h1: 'Curated Topic Decks & Prompt Hub',
    tagline: 'Draw from multi-topic curated decks or send any deck straight to the Custom List Randomizer.',
    answerFirstSummary:
      'RandomKit bundles high-signal curated decks—including Dinner Ideas, Team Icebreakers, Acts of Kindness, Creative Writing Prompts, and Culinary Herbs—with one-click transfer into the Custom List Randomizer.',
    algorithmNote: 'Curated Editorial Decks · Unbiased Draw Without Replacement',
    howToSteps: [
      'Choose any curated topic deck from the selector.',
      'Click Draw Ideas or click Customize Full Deck in List Randomizer.',
    ],
    faqs: [
      {
        question: 'Can I edit one of the preset decks?',
        answer:
          'Yes. Click Customize Full Deck in List Randomizer to load all items into the editable list shuffler.',
      },
    ],
    useCases: ['Multi-topic inspiration', 'Workshop facilitation', 'Daily creative habits'],
    relatedSlugs: ['random-dinner', 'icebreaker-questions', 'random-acts-of-kindness', 'list-randomizer'],
  },
];

export const GENERATOR_MAP: Record<string, GeneratorMeta> = Object.fromEntries(
  GENERATORS.map((g) => [g.slug, g]),
);
