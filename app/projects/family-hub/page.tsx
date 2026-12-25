'use client';

import { motion } from 'framer-motion';
import {
  HiOutlineCalendar,
  HiOutlineClipboardCheck,
  HiOutlineDesktopComputer,
  HiOutlineHome,
  HiOutlineLockClosed,
  HiOutlineMicrophone,
  HiOutlinePhotograph,
  HiOutlineRefresh,
  HiOutlineServer,
  HiOutlineShoppingCart,
  HiOutlineSparkles,
  HiOutlineSwitchHorizontal,
} from 'react-icons/hi';
import { TbToolsKitchen2 } from 'react-icons/tb';
import PageTransition from '@/app/components/PageTransition';
import Breadcrumbs from '@/app/components/Breadcrumbs';
import ScreenshotGallery from '@/app/components/ScreenshotGallery';
import CTAFooter from '@/app/components/CTAFooter';
import LazyArchitectureDiagram from '@/app/components/LazyArchitectureDiagram';
import { familyHubArchitecture } from '@/app/components/architectureDiagramData';
import { containerVariants, itemVariants } from '@/app/lib/animations';
import HubDevices from './HubDevices';
import { phoneScreenshots, wallScreenshots } from './screenshots';

const features = [
  {
    icon: HiOutlineCalendar,
    title: 'One family calendar',
    body: 'iCloud calendars and subscribed links in one view, colored by person. It also works out the free time between events, for everyone or just the people you pick.',
  },
  {
    icon: HiOutlineClipboardCheck,
    title: 'Chores and routines',
    body: 'Daily routines by time of day, one-off and repeating jobs, and an “Up for grabs” pile. Kids get picture cards, and confetti when they finish.',
  },
  {
    icon: TbToolsKitchen2,
    title: 'Meal planning',
    body: 'Plans the week from our own recipes in Mealie, then reviews the ingredients before they go on a shopping list.',
  },
  {
    icon: HiOutlineShoppingCart,
    title: 'Shared lists',
    body: 'Shopping lists grouped by section and synced with Mealie, next to plain lists for packing, projects and gifts.',
  },
  {
    icon: HiOutlineMicrophone,
    title: 'Type or talk',
    body: '“Add milk to the Costco list” or “What’s on Friday?” One sentence does it, and additions come with an Undo.',
  },
  {
    icon: HiOutlinePhotograph,
    title: 'Family photos',
    body: 'Photos from this day in past years, and a full-screen slideshow from Immich when nobody is using the display.',
  },
  {
    icon: HiOutlineHome,
    title: 'Home Assistant',
    body: 'A custom integration lets smart-home automations tick chores off when they see the job is done.',
  },
  {
    icon: HiOutlineLockClosed,
    title: 'Safe on a kitchen wall',
    body: 'Displays pair with a one-time code instead of a password, and a child lock limits them to adding and ticking.',
  },
];

// The two paths through the system that shaped the design
const flows = [
  {
    icon: HiOutlineSparkles,
    title: 'From a sentence to a finished job',
    steps: [
      {
        title: 'Hear it',
        body: 'The browser records until you stop talking, and Whisper turns it into text on my own GPU. Typed commands skip this step.',
      },
      {
        title: 'Fill in a form',
        body: 'Gemma 4, running on Ollama, gets the household’s lists, people and dates, and answers in a strict JSON form.',
      },
      {
        title: 'Check it',
        body: 'The form is validated and matched against real names. If something is missing, the hub asks instead of guessing.',
      },
      {
        title: 'Do it',
        body: 'Ordinary, tested code makes the change. The model never touches the database.',
      },
    ],
  },
  {
    icon: HiOutlineRefresh,
    title: 'Keeping every screen current',
    steps: [
      {
        title: 'Something changes',
        body: 'A tick on a phone, a new event in iCloud or a recipe planned in Mealie.',
      },
      {
        title: 'Bump one number',
        body: 'Each household has a single revision number, and every change adds one to it.',
      },
      {
        title: 'Screens notice',
        body: 'Open screens check that number every 3 seconds, and pause while they’re hidden.',
      },
      {
        title: 'Refresh what’s shown',
        body: 'Only a changed number triggers a reload, so there’s no Redis, message broker or socket server to look after.',
      },
    ],
  },
];

const stack = [
  {
    icon: HiOutlineDesktopComputer,
    title: 'Interface',
    bullets: [
      'One set of pages for phones, laptops and the wall display',
      'Built for touch, with its own on-screen keyboard for the kiosk',
      'Hand-drawn icon set and logo, with no emoji or icon fonts',
    ],
  },
  {
    icon: HiOutlineServer,
    title: 'Backend',
    bullets: [
      'Next.js 16 route handlers behind one wrapper for auth, validation and rate limits',
      'PostgreSQL with Prisma 7',
      'Background sync runs inside the app, with no separate worker',
    ],
  },
  {
    icon: HiOutlineSwitchHorizontal,
    title: 'Integrations',
    bullets: [
      'CalDAV, Mealie, Immich and Home Assistant, each behind a single client file that tests can replace',
      'Pages read local copies, so the plan stays on screen when a service is down',
      'Tokens are encrypted at rest and never sent back to a screen',
    ],
  },
  {
    icon: HiOutlineClipboardCheck,
    title: 'Quality and delivery',
    bullets: [
      '2,400+ Jest tests, run before every deploy',
      'A self-hosted GitHub Actions runner builds and starts the Docker containers on my server',
      'Docker health checks, with errors reported to my own Sentry',
    ],
  },
];

const tech = [
  'Next.js 16',
  'React 19',
  'TypeScript',
  'Tailwind CSS',
  'Prisma 7',
  'PostgreSQL',
  'CalDAV',
  'Ollama',
  'Whisper',
  'Home Assistant',
  'Mealie',
  'Immich',
  'Docker',
  'GitHub Actions',
];

const cardClass =
  'rounded-3xl border border-gray-300 bg-white p-6 shadow-md dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg';

export default function FamilyHubPage() {
  return (
    <PageTransition>
      <div className="flex min-h-screen flex-col items-center overflow-x-clip px-4 py-12 md:py-20">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={containerVariants}
          className="w-full max-w-6xl"
        >
          <Breadcrumbs
            items={[
              { label: 'Projects', href: '/projects' },
              { label: 'Family Hub' },
            ]}
          />

          {/* Hero Section */}
          <motion.div variants={itemVariants} className="mb-10">
            <h1 className="mb-2 text-4xl font-bold text-gray-900 md:text-5xl dark:text-gray-200">
              Family Hub
            </h1>
            <div className="text-md mb-1 text-gray-700 dark:text-gray-400">
              Self-Hosted Family Display
            </div>
            <div className="mb-4 text-sm text-gray-700 dark:text-gray-400">
              December 2026 – Present
            </div>
            <div className="bg-accent mb-6 h-1 w-full max-w-xs rounded-full md:max-w-sm" />
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/10 px-3 py-1 text-sm font-medium text-purple-700 dark:text-purple-300">
                <HiOutlineHome />
                Runs on my home server
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-400">
                <HiOutlineLockClosed />
                Private repo
              </span>
            </div>
            <div className="max-w-3xl space-y-4 text-lg text-gray-900 dark:text-gray-200">
              <p>
                Family Hub puts our calendar, chores, meals, shopping lists and
                photos in one place, on a kitchen touchscreen and on
                everyone&apos;s phone. I designed and built it as an alternative
                to subscription family displays.
              </p>
              <p>
                It connects the services I already run at home, and it
                understands typed or spoken requests with AI models on my own
                hardware, so there&apos;s no subscription and no cloud assistant
                listening in the kitchen.
              </p>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="mb-12">
            <HubDevices
              wallSizes="(min-width: 1184px) 1070px, 88vw"
              phoneSizes="(min-width: 1184px) 240px, 20vw"
            />
          </motion.div>

          {/* Screenshots */}
          <motion.section
            variants={itemVariants}
            className={`${cardClass} mb-8`}
            aria-labelledby="wall-heading"
          >
            <h2
              id="wall-heading"
              className="text-accent mb-1 text-2xl font-semibold"
            >
              On the kitchen display
            </h2>
            <p className="mb-4 text-sm text-gray-700 dark:text-gray-400">
              The events, chores and lists here are made up.
            </p>
            <ScreenshotGallery
              screenshots={wallScreenshots}
              basePath="/family-hub/wall"
              label="Family Hub kitchen display screenshots"
              shape="wide"
              themed={false}
            />
          </motion.section>

          <motion.section
            variants={itemVariants}
            className={`${cardClass} mb-8`}
            aria-labelledby="phone-heading"
          >
            <h2
              id="phone-heading"
              className="text-accent mb-4 text-2xl font-semibold"
            >
              On a phone
            </h2>
            <ScreenshotGallery
              screenshots={phoneScreenshots}
              basePath="/family-hub/phone"
              label="Family Hub phone screenshots"
              themed={false}
            />
          </motion.section>

          {/* What it does */}
          <motion.section variants={itemVariants} className="mb-8">
            <h2 className="text-accent mb-4 text-2xl font-semibold">
              What it does
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => (
                <div key={feature.title} className={cardClass}>
                  <feature.icon className="mb-3 h-7 w-7 text-purple-500 dark:text-purple-400" />
                  <h3 className="mb-2 font-semibold text-gray-900 dark:text-gray-200">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-gray-700 dark:text-gray-400">
                    {feature.body}
                  </p>
                </div>
              ))}
            </div>
          </motion.section>

          {/* Architecture */}
          <motion.section variants={itemVariants} className="mb-8">
            <h2 className="text-accent mb-4 text-2xl font-semibold">
              Architecture
            </h2>
            <p className="max-w-3xl text-gray-900 dark:text-gray-200">
              One Next.js app serves every screen and a JSON API, with Postgres
              behind it. The calendars, recipes, photos and AI are separate
              services, and any of them can drop out for a while without the
              screens going blank.
            </p>
            <div className="mb-6">
              <LazyArchitectureDiagram
                {...familyHubArchitecture}
                title="Family Hub Architecture"
              />
            </div>
            <div className="space-y-4">
              {flows.map((flow) => (
                <div key={flow.title} className={cardClass}>
                  <h3 className="mb-5 flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-200">
                    <flow.icon className="h-6 w-6 shrink-0 text-purple-500 dark:text-purple-400" />
                    {flow.title}
                  </h3>
                  <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {flow.steps.map((step, i) => (
                      <li
                        key={step.title}
                        className="border-accent border-l-2 pl-4 lg:border-t-2 lg:border-l-0 lg:pt-3 lg:pl-0"
                      >
                        <div className="mb-1 font-semibold text-gray-900 dark:text-gray-200">
                          {i + 1}. {step.title}
                        </div>
                        <p className="text-sm text-gray-700 dark:text-gray-400">
                          {step.body}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </motion.section>

          {/* How it's built */}
          <motion.section variants={itemVariants}>
            <h2 className="text-accent mb-4 text-2xl font-semibold">
              How it’s built
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {stack.map((part) => (
                <div key={part.title} className={cardClass}>
                  <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-200">
                    <part.icon className="h-6 w-6 text-purple-500 dark:text-purple-400" />
                    {part.title}
                  </h3>
                  <ul className="list-outside list-disc space-y-2 pl-5 text-gray-900 dark:text-gray-200">
                    {part.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {tech.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-gray-300 px-3 py-1 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-400"
                >
                  {t}
                </span>
              ))}
            </div>
            <p className="mt-6 text-gray-700 dark:text-gray-400">
              Next up: mounting the touchscreen, a “Hey Jarvis” wake word and a
              native iPhone app on the same API.
            </p>
          </motion.section>

          <CTAFooter />
        </motion.div>
      </div>
    </PageTransition>
  );
}
