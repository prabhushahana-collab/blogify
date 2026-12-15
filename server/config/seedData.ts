import type { CommentRecord, PostRecord, UserRecord } from '../types.ts';

export const EDITORIAL_IMAGES = {
  heroLibrary: '/src/assets/images/hero_architecture_light_1797320836769.jpg',
  programmingDesk: '/src/assets/images/cover_programming_desk_1797320838002.jpg',
  scienceOptics: '/src/assets/images/cover_science_optics_1797320839798.jpg',
  travelKyoto: '/src/assets/images/cover_travel_kyoto_1797320841276.jpg',
  lifestyleStudio: '/src/assets/images/cover_lifestyle_studio_1797320841903.jpg',
  businessAtelier: '/src/assets/images/cover_business_atelier_1797320842164.jpg',
} as const;

export const SEED_USERS: UserRecord[] = [
  {
    id: 'usr_clara_vance',
    username: 'Clara Vance',
    email: 'clara.vance@blogify.editorial',
    password: '',
    profileImage: '',
    bio: 'Architecture & technology essayist exploring calm software, civic libraries, and the physical spaces where deep thinking happens.',
    role: 'author',
    createdAt: '2026-04-12T09:15:00.000Z',
  },
  {
    id: 'usr_julian_mercer',
    username: 'Julian Mercer',
    email: 'julian.mercer@blogify.editorial',
    password: '',
    profileImage: '',
    bio: 'Staff systems engineer writing about distributed architecture, clean API design, and the craft of maintainable software.',
    role: 'author',
    createdAt: '2026-05-03T14:30:00.000Z',
  },
  {
    id: 'usr_naomi_takahashi',
    username: 'Naomi Takahashi',
    email: 'naomi.takahashi@blogify.editorial',
    password: '',
    profileImage: '',
    bio: 'Science writer and documentary traveler reporting from Kyoto, Zurich, and coastal laboratories on optics, craft, and slow living.',
    role: 'author',
    createdAt: '2026-06-18T08:00:00.000Z',
  },
  {
    id: 'usr_david_okafor',
    username: 'David Okafor',
    email: 'david.okafor@blogify.editorial',
    password: '',
    profileImage: '',
    bio: 'Educator and founder advisor studying independent publishing, enduring business models, and self-directed curricula.',
    role: 'author',
    createdAt: '2026-07-22T11:45:00.000Z',
  },
];

export const SEED_POSTS: PostRecord[] = [
  {
    id: 'post_architecture_of_quiet_software',
    title: 'The Architecture of Quiet Software',
    subtitle:
      'What modernist reading rooms teach us about designing digital tools that protect human attention instead of competing for it.',
    slug: 'the-architecture-of-quiet-software',
    coverImage: EDITORIAL_IMAGES.heroLibrary,
    category: 'Technology',
    tags: ['design', 'calm-tech', 'architecture', 'attention'],
    authorId: 'usr_clara_vance',
    status: 'published',
    views: 4820,
    featured: true,
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
    content: `Step into a great civic library at three in the afternoon and notice what is absent. There are no flashing banners announcing newly shelved monographs, no modal windows intercepting you halfway down the aisle, and no ambient counters reminding you how many other patrons have opened the same volume today. The room is calibrated for a single luxury: uninterrupted thought.

Most modern software has drifted in the exact opposite direction. Over the past decade, interfaces that were originally intended as tools gradually adopted the visual grammar of casino floors—red notification badges, competing sidebars, and relentless calls to action competing for peripheral vision.

## Spatial Restraint as a Functional Requirement

In physical architecture, negative space is never wasted floor area. A tall ceiling and a wide oak table establish psychological breathing room before a reader turns a single page. Digital typography and layout obey the same perceptual physics.

> Good interfaces recede the moment you begin working. You should feel the clarity of your own ideas, not the cleverness of the toolbar holding them.

When we build reading and writing environments, three architectural choices carry disproportionate weight:

- **Generous reading measure**: Constraining prose to roughly 65–75 characters per line reduces eye fatigue and increases comprehension across long essays.
- **Unboxed metadata**: Treating dates, categories, and bylines as quiet typographic information rather than colorful buttons prevents visual noise from outshouting the headline.
- **Predictable hierarchy**: Establishing one dominant focal point per screen lets the reader settle immediately into the narrative.

## Building Tools Worth Returning To

Quiet software does not mean sparse functionality. A precision woodworking bench holds dozens of specialized instruments, yet every chisel rests cleanly in its slot until needed. Likewise, full-stack publishing tools can offer rich formatting, structured archives, and thoughtful discussion while maintaining the calm atmosphere of a well-lit reading room.

The next generation of enduring web platforms will not win by shouting louder. They will win by becoming places where people genuinely look forward to spending an hour of undivided focus.`,
  },
  {
    id: 'post_boring_systems_endure',
    title: 'Why Predictable Systems Outlast Clever Ones',
    subtitle:
      'Lessons from a decade of scaling Express APIs, document schemas, and zero-drama production deployments.',
    slug: 'why-predictable-systems-outlast-clever-ones',
    coverImage: EDITORIAL_IMAGES.programmingDesk,
    category: 'Programming',
    tags: ['backend', 'architecture', 'nodejs', 'databases'],
    authorId: 'usr_julian_mercer',
    status: 'published',
    views: 3640,
    featured: true,
    createdAt: '2026-12-08T15:30:00.000Z',
    updatedAt: '2026-12-08T15:30:00.000Z',
    content: `Every engineering team eventually encounters a piece of code written by someone who wanted to prove how deeply they understood language abstractions. Six months later, during a Friday afternoon incident, nobody remembers the abstraction—they only want to trace a request from router to database in thirty seconds.

Predictability is not a lack of ambition. It is the foundation that lets small teams ship complex software without drowning in accidental complexity.

## Explicit Boundaries Beat Implicit Magic

When designing a RESTful Node.js and Express backend, clarity starts with disciplined module boundaries:

1. **Models define invariants**: Document schemas should enforce required fields, enum values, and database indexes close to the data layer.
2. **Middleware handles cross-cutting trust**: Authentication, role checks, and CSRF verification belong in composable middleware rather than duplicated inside controllers.
3. **Validation happens at the edge**: Never trust raw request bodies to flow straight into database filters or updates.

\`\`\`ts
// Explicit field allowlisting prevents mass-assignment bugs
const updates = {
  title: sanitizePlainText(req.body.title, 180),
  subtitle: sanitizePlainText(req.body.subtitle, 320),
  category: req.body.category,
};
\`\`\`

## Indexing Before You Need It

Most slow queries in growing content platforms are not exotic algorithmic bottlenecks—they are missing compound indexes on status and creation timestamps. Adding an index on \`{ status: 1, createdAt: -1 }\` and a text index across titles and tags takes five lines of schema code and saves hours of emergency firefighting later.

Write code for the tired teammate who will debug it at midnight. More often than not, that teammate is your future self.`,
  },
  {
    id: 'post_glass_light_measurement',
    title: 'Prisms, Glass, and the Craft of Optical Measurement',
    subtitle:
      'Inside the century-old quest to grind lenses accurate to a fraction of a wavelength of light.',
    slug: 'prisms-glass-and-the-craft-of-optical-measurement',
    coverImage: EDITORIAL_IMAGES.scienceOptics,
    category: 'Science',
    tags: ['optics', 'physics', 'instruments', 'research'],
    authorId: 'usr_naomi_takahashi',
    status: 'published',
    views: 2915,
    featured: true,
    createdAt: '2026-12-05T09:20:00.000Z',
    updatedAt: '2026-12-05T09:20:00.000Z',
    content: `Hold a finely ground borosilicate prism up to a north-facing window and you witness a quiet miracle of materials science. What looks like an ordinary triangle of clear glass is actually an instrument sculpted to tolerances finer than a hundredth the width of a human hair.

Long before silicon wafers defined modern precision, optical workshops in Jena, Rochester, and Kyoto invented the metrology practices that still underpin contemporary science.

## Seeing Through Interference

How do you measure a surface that is smoother than any mechanical gauge can touch? Physicists turned light itself into a ruler. By placing a test flat against a polished lens and illuminating it with monochromatic light, subtle alternating dark and bright fringes reveal microscopic hills and valleys across the glass.

> Measurement is never passive observation; every leap in human understanding has followed a leap in our ability to measure with patience.

## Why Tactile Craft Still Matters in Automated Labs

Even in laboratories equipped with laser interferometers and computer-controlled polishing arms, master opticians remain indispensable for bespoke astronomical mirrors and specialty microscope objectives. Subtle shifts in room temperature, slurry viscosity, and glass annealing stress still require human judgment built over decades.

Science moves forward not only through bold equations, but through the quiet hands that shape glass capable of testing them.`,
  },
  {
    id: 'post_kyoto_before_seven',
    title: 'Kyoto Before Seven in the Morning',
    subtitle:
      'Walking rain-slicked cedar lanes at dawn reveals a quieter city hidden beneath the afternoon crowds.',
    slug: 'kyoto-before-seven-in-the-morning',
    coverImage: EDITORIAL_IMAGES.travelKyoto,
    category: 'Travel',
    tags: ['kyoto', 'japan', 'slow-travel', 'photography'],
    authorId: 'usr_naomi_takahashi',
    status: 'published',
    views: 3410,
    featured: false,
    createdAt: '2026-12-02T07:45:00.000Z',
    updatedAt: '2026-12-02T07:45:00.000Z',
    content: `Every popular travel destination actually contains two entirely different cities: the one that wakes up around ten in the morning for itineraries and souvenirs, and the one that belongs to bakers, sweepers, and early walkers just after sunrise.

In Kyoto, the boundary between those two cities falls sharply around seven o'clock.

## The Sound of Wet Stone and Cedar

After an overnight autumn shower, the flagstone alleys near Higashiyama reflect a pale silver sky. Shopkeepers slide open wooden lattice doors, mist lingers between curved tiled roofs, and the only sound is a bamboo broom brushing wet maple leaves from a doorway threshold.

If you plan a morning walk, leave your checklist at the hotel and follow three simple habits:

- **Walk without headphones**: The cadence of temple bells, distant bicycles, and water channels tells you far more about a neighborhood than a map pin.
- **Stop at the first open coffee counter**: Small neighborhood kissaten often open by 6:30 a.m. for regulars reading the morning paper.
- **Carry one focal length**: Limiting yourself to a single lens forces you to move your feet and notice composition rather than scrolling through settings.

By nine, tour buses arrive at the main avenue and the lane transforms. You return to breakfast feeling as though you borrowed an entire extra day from the calendar.`,
  },
  {
    id: 'post_rituals_of_a_small_studio',
    title: 'The Quiet Rituals of a Small Creative Studio',
    subtitle:
      'How ceramicists and independent writers structure their mornings to sustain deep creative output without burnout.',
    slug: 'the-quiet-rituals-of-a-small-studio',
    coverImage: EDITORIAL_IMAGES.lifestyleStudio,
    category: 'Lifestyle',
    tags: ['creativity', 'routines', 'craft', 'mindfulness'],
    authorId: 'usr_clara_vance',
    status: 'published',
    views: 2580,
    featured: false,
    createdAt: '2026-11-28T11:10:00.000Z',
    updatedAt: '2026-11-28T11:10:00.000Z',
    content: `Spend time inside a working ceramics studio and you quickly notice that inspiration plays a much smaller role than preparation. Clay has to be wedged, tools wiped clean, shelves dusted, and firing logs updated regardless of how poetic the artist feels on a Tuesday morning.

Writers often struggle because digital workspaces hide those physical cues. A laptop opens equally fast to an unfinished essay, an overflowing inbox, or breaking news.

## Designing a Physical Threshold for Deep Work

Creating a reliable writing or studio practice rarely requires heroic willpower. It works far better when you design small, repeatable environmental rituals:

1. **Reset the desk at dusk**: Ending each session by closing tabs and clearing your physical surface removes friction from tomorrow's start.
2. **Protect the first ninety minutes**: Draft before checking messages. Creative judgment is sharpest before the day's reactive tasks flood working memory.
3. **Separate drafting from editing**: Let rough paragraphs exist imperfectly on the page; tighten structure and rhythm in a second pass.

Sustainable craft is built in ordinary hours. When the ritual is steady, the work quietly accumulates into something remarkable.`,
  },
  {
    id: 'post_enduring_independent_publications',
    title: 'How Independent Publications Build Trust That Compounds',
    subtitle:
      'Why thoughtful editorial newsletters and reader-supported platforms are outperforming algorithmic feeds.',
    slug: 'how-independent-publications-build-trust-that-compounds',
    coverImage: EDITORIAL_IMAGES.businessAtelier,
    category: 'Business',
    tags: ['publishing', 'strategy', 'media', 'writing'],
    authorId: 'usr_david_okafor',
    status: 'published',
    views: 2190,
    featured: false,
    createdAt: '2026-11-24T16:00:00.000Z',
    updatedAt: '2026-11-24T16:00:00.000Z',
    content: `For fifteen years, digital media chased scale at any cost—optimizing headlines for clicks, outsourcing distribution to opaque social algorithms, and treating readers as interchangeable pageviews. The hangover from that era is now unmistakable.

At the same time, a quieter counter-movement has flourished: independent publications built on recognizable human voices, clear editorial standards, and direct reader relationships.

## The Economics of Genuine Authority

When a reader subscribes to an independent publication or bookmarks a thoughtful author profile, the underlying asset is not traffic—it is trust. Trust compounds slowly, yet it resists sudden platform shifts.

- **Consistent cadence over constant volume**: One deeply researched essay each week builds stronger loyalty than ten forgettable hot takes.
- **Searchable, evergreen archives**: Organizing articles cleanly by category and topic turns every published piece into a permanent library asset.
- **Healthy reader discourse**: Moderated, constructive comment threads transform solitary reading into a living intellectual salon.

Organizations that treat writing as a long-term craft rather than a short-term funnel discover that the right audience finds them—and stays.`,
  },
  {
    id: 'post_learning_in_public_curriculum',
    title: 'Designing a Self-Directed Curriculum for Technical Mastery',
    subtitle:
      'A practical framework for turning curiosity into structured projects, written notes, and lasting skill.',
    slug: 'designing-a-self-directed-curriculum-for-technical-mastery',
    coverImage: EDITORIAL_IMAGES.programmingDesk,
    category: 'Education',
    tags: ['learning', 'curriculum', 'mentorship', 'notes'],
    authorId: 'usr_david_okafor',
    status: 'published',
    views: 1895,
    featured: false,
    createdAt: '2026-11-19T13:25:00.000Z',
    updatedAt: '2026-11-19T13:25:00.000Z',
    content: `Never before have learners enjoyed free access to university lectures, open-source repositories, and primary research papers. Yet abundance creates a subtle trap: endless bookmarking mistaken for actual mastery.

Real learning accelerates the moment you shift from passive consumption to structured synthesis.

## Three Pillars of a Personal Syllabus

Whenever you set out to master a new discipline—whether distributed systems, typography, or econometrics—structure a six-week sprint around three commitments:

1. **One canonical book**: Choose a foundational text with deep conceptual cohesion rather than hopping between disconnected ten-minute summaries.
2. **One tangible build**: Apply concepts immediately inside a working artifact that forces you to confront edge cases.
3. **One published essay**: Explaining an idea clearly in writing immediately exposes every fuzzy assumption you did not realize you held.

Teaching what you just learned is not reserved for professors. Writing clear essays in public is one of the fastest ways to sharpen your own mind while helping the next learner one step behind you.`,
  },
  {
    id: 'post_compounding_clarity_notes',
    title: 'Writing to Think: Keeping a Commonplace Book in the Digital Age',
    subtitle:
      'Why capturing fleeting observations and revisiting them monthly sharpens judgment, memory, and voice.',
    slug: 'writing-to-think-commonplace-book',
    coverImage: EDITORIAL_IMAGES.heroLibrary,
    category: 'Personal Development',
    tags: ['writing', 'thinking', 'habits', 'clarity'],
    authorId: 'usr_clara_vance',
    status: 'published',
    views: 2740,
    featured: false,
    createdAt: '2026-11-14T08:50:00.000Z',
    updatedAt: '2026-11-14T08:50:00.000Z',
    content: `Renaissance scholars, scientists, and novelists rarely relied on raw memory to connect disparate ideas. They kept commonplace books—personal notebooks filled with excerpts, sketches, counter-arguments, and observations gathered across years of reading.

Today we save hundreds of links and highlights, yet rarely pause to rewrite an insight in our own words.

## The Discipline of Distillation

Copying a paragraph takes two seconds and leaves almost no mental trace. Summarizing why that paragraph surprised you—and where it collides with an idea you read last month—forges durable understanding.

> Clarity of writing is rarely a cosmetic polish added at the end; it is the visible evidence of clear thinking.

Try dedicating thirty minutes on the first Sunday of each month to review your drafts and marginal notes. You will discover recurring questions that naturally want to grow into full essays.`,
  },
];

export const SEED_COMMENTS: CommentRecord[] = [
  {
    id: 'cmt_001',
    postId: 'post_architecture_of_quiet_software',
    userId: 'usr_julian_mercer',
    content:
      'The parallel between civic reading rooms and software layout really resonates. Once we stripped away secondary notification banners from our internal docs tool, reading completion time jumped noticeably.',
    parentCommentId: null,
    createdAt: '2026-12-10T14:20:00.000Z',
    updatedAt: '2026-12-10T14:20:00.000Z',
  },
  {
    id: 'cmt_002',
    postId: 'post_architecture_of_quiet_software',
    userId: 'usr_clara_vance',
    content:
      'Thank you, Julian! It is remarkable how quickly people exhale when an interface stops tapping them on the shoulder every five seconds.',
    parentCommentId: 'cmt_001',
    createdAt: '2026-12-10T16:05:00.000Z',
    updatedAt: '2026-12-10T16:05:00.000Z',
  },
  {
    id: 'cmt_003',
    postId: 'post_architecture_of_quiet_software',
    userId: 'usr_naomi_takahashi',
    content:
      'Keeping line lengths near 70 characters is such an underrated detail. Even a brilliant essay feels exhausting when it stretches edge-to-edge on a widescreen monitor.',
    parentCommentId: null,
    createdAt: '2026-12-11T09:12:00.000Z',
    updatedAt: '2026-12-11T09:12:00.000Z',
  },
  {
    id: 'cmt_004',
    postId: 'post_boring_systems_endure',
    userId: 'usr_david_okafor',
    content:
      'Explicit field allowlisting saved our team twice last year during a schema migration. Great reminder to keep boundaries boring and legible.',
    parentCommentId: null,
    createdAt: '2026-12-09T11:40:00.000Z',
    updatedAt: '2026-12-09T11:40:00.000Z',
  },
  {
    id: 'cmt_005',
    postId: 'post_kyoto_before_seven',
    userId: 'usr_clara_vance',
    content:
      'Walking without headphones in Higashiyama at 6 a.m. is still one of my favorite travel memories. The cedar scent right after rain is unforgettable.',
    parentCommentId: null,
    createdAt: '2026-12-03T18:15:00.000Z',
    updatedAt: '2026-12-03T18:15:00.000Z',
  },
];
