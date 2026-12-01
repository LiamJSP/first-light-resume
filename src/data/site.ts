export const site = {
  canonicalUrl: 'https://liamshermanparris.ca',
  name: 'Liam Sherman Parris',
  shortName: 'Liam Parris',
  role: 'Full-stack web developer',
  location: 'South Shore, Nova Scotia, Canada',
  availability: 'Fully remote',
  email: 'lshermanparris@outlook.com',
  description:
    'Liam Sherman Parris builds WordPress sites, connects enterprise sign-in and data feeds, and runs Red Clover Software Services on Nova Scotia’s South Shore.',
  lede:
    'I build websites and the tools people use to run them. At Red Clover, I moved a live catalog into WooCommerce so staff could edit their own products. At OpenWater, I translated clients’ sign-in and data requirements into implementation tickets for the C# developer.',
  primaryStack: 'PHP, JavaScript, Node.js, C#/.NET',
  focus: 'CMS development and API integrations',
  resumeUrl: '/resume.pdf',
  resumeComicUrl: 'https://www.instagram.com/fieldexplores',
  timezone: 'America/Halifax',
  contentIsSample: false,
  updated: '2026-12-01',
  social: {
    github: 'https://github.com/LiamJSP',
    stackoverflow: 'https://stackoverflow.com/users/13638368/liam-sherman-parris?tab=profile',
    linkedin: 'https://www.linkedin.com/in/liam-sherman-parris/',
    wikipedia: 'https://en.wikipedia.org/wiki/User:LiamJSP',
    business: 'https://www.redcloversoftware.ca/'
  }
} as const;

export const capabilities = [
  {
    title: 'Web development',
    icon: 'big-frontend',
    body: 'I build WordPress themes and plugins, move catalogs into WooCommerce, and design publishing workflows for editors.'
  },
  {
    title: 'Integrations',
    icon: 'big-backend',
    body: 'I map sign-in and data requirements with client teams and turn those rules into implementation tickets for developers.'
  },
  {
    title: 'Hosting and reliability',
    icon: 'big-data',
    body: 'I host client sites on Linux, run regional browser checks on AWS, and work with client IT teams when a launch goes wrong.'
  },
  {
    title: 'Client delivery',
    icon: 'big-tooling',
    body: 'I estimate work, agree on scope and budgets, and review working builds with clients and contract designers.'
  }
] as const;

export const experience = [
  {
    title: 'Principal Developer and Owner',
    company: 'Red Clover Software Services',
    years: 'December 2020–present',
    body: 'I scope, build and host client websites. The studio has four regular clients and has served about a dozen, including Talk Shop Media and Orion Construction.',
    highlights: [
      'Wrote a PHP plugin to move thousands of catalog entries into WooCommerce and a Python tool to check the new pages.',
      'Launched Cloversight and used the cost of running a regional browser check to set subscription limits.',
      'Traced a dealership launch problem to a stale service worker. The client confirmed recovery on all known affected machines within days.'
    ]
  },
  {
    title: 'Associate Integrations Consultant',
    company: 'OpenWater',
    years: 'October 2023–August 2025',
    body: 'Alongside Red Clover, I managed the technical work of onboarding associations and research organizations. I learned each client’s sign-in and data requirements, wrote implementation tickets and supported the developer who delivered the C# integrations.',
    highlights: [
      'Built one integration from OpenWater’s C# starter project and adapted a dashboard for clearing cached data and exporting reports.',
      'Built a browser extension that copied form fields through the integration editor’s existing controls using accessibility APIs.',
      'Managed a phased voting rollout with an assigned developer, documented a manual fallback for organizers and led the client retrospective.'
    ]
  },
  {
    title: 'Full Stack Web Developer',
    company: 'Freelance',
    years: 'March 2020–December 2020',
    body: 'I built informational websites for small businesses before starting Red Clover.',
    highlights: []
  },
  {
    title: 'Backend Developer and DevOps Architect',
    company: 'Thrillworks',
    years: 'November 2018–March 2020',
    body: 'After a promotion from CMS Specialist, I was the primary backend developer under a team lead. I built and deployed services for President’s Choice sites, including pcinsurance.ca and themobileshop.ca.',
    highlights: [
      'Built deployment pipelines in Travis CI and developed Azure infrastructure to support failover.',
      'Implemented Contentful for a Gatsby site and designed publishing workflows for its creative team.'
    ]
  }
] as const;

export const toolbox = {
  Web: [
    ['PHP and WordPress', 'Custom themes, plugins and WooCommerce catalog migrations'],
    ['JavaScript and Node.js', 'Browser extensions, web applications and backend services'],
    ['Astro and Svelte', 'Studio website with Payload CMS'],
    ['GA4 and Tag Manager', 'Custom events and initial client walkthroughs']
  ],
  Integrations: [
    ['SAML and REST APIs', 'Enterprise sign-in and member data feeds'],
    ['C# and .NET 8', 'Client-specific caching and administrator dashboards'],
    ['Amazon Cognito', 'Customer and staff sign-in using OAuth 2.0 with PKCE'],
    ['Python', 'Comparing source and destination pages during a migration']
  ],
  Operations: [
    ['Linux hosting', 'Apache, PHP, DNS and cPanel/WHM'],
    ['AWS', 'Lambda workers, SQS queues, S3 screenshots and CloudWatch alarms'],
    ['Azure and Travis CI', 'Failover infrastructure and deployment pipelines'],
    ['Production support', 'Browser cache diagnosis and WordPress recovery']
  ],
  Delivery: [
    ['Discovery', 'Requirements, feasibility estimates and scope negotiation'],
    ['Project leadership', 'Budgets, design reviews and contractor coordination'],
    ['Launch planning', 'Phased rollouts, manual fallbacks and retrospectives'],
    ['Product ownership', 'Subscription limits based on the cost of regional checks']
  ]
} as const;

export type Toolbox = typeof toolbox;
