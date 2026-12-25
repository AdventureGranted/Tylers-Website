import type { Screenshot } from '@/app/components/ScreenshotGallery';

// Files live in public/family-hub/{wall,phone}/<file>-<width>.<avif|webp>.
// The app has one look, so there are no dark and light sets. Every event,
// chore and list shown is made up; the recipes are real ones from Mealie.

// The kitchen display, 1920x1080
export const wallScreenshots: Screenshot[] = [
  {
    file: '01-today',
    title: 'Today',
    caption: 'What’s next and what’s left for each person',
    alt: 'Today on the kitchen display. Tyler, Jaecee, Ashton and Carson each have a colored column with a progress bar, their next event and their chores, with picture cards for morning routines. Beside them are an Up for grabs column of shared chores and a photo from one year ago.',
  },
  {
    file: '02-calendar',
    title: 'Calendar',
    caption: 'The week by the hour, with the free time called out',
    alt: 'Calendar for the week of December 7 to 13, with events drawn at their hours in each person’s color. Gaps between events are labeled with how long they are, such as 4 h 30 min on Friday afternoon, and a red line marks the current time.',
  },
  {
    file: '03-event',
    title: 'Event details',
    caption: 'Tap an event for the where, when and what to bring',
    alt: 'Details for a Zoo Lights event on Friday from 5:30 to 8:00 PM on the Shared calendar, with the location City Zoo, main gate, and notes about tickets, where to meet and what to bring.',
  },
  {
    file: '04-meals',
    title: 'Meals',
    caption: 'The week’s plan, with recipes and photos from Mealie',
    alt: 'Meals for the week in a grid of breakfast, lunch and dinner. Most have a photo and recipe name, such as Authentic Thai Panang Curry for Wednesday dinner, and today’s column is outlined.',
  },
  {
    file: '05-lists',
    title: 'Lists',
    caption: 'Shopping lists by aisle, in type you can read across the room',
    alt: 'Costco shopping list with 15 items left, in three columns grouped by section: fruits, vegetables, dairy and eggs, meat and seafood, pasta, bread and household. Ticked items are crossed out.',
  },
  {
    file: '06-month',
    title: 'Month',
    caption: 'The whole month, color-coded by person',
    alt: 'December 2026 in a month grid, with events as colored chips for each person, including a three-day cabin weekend and Christmas.',
  },
  {
    file: '07-photos',
    title: 'Photos',
    caption: 'Left alone, the display becomes a photo frame',
    alt: 'A family photo in front of red rocks filling the whole display, with the time and date in the corner.',
  },
];

// Phone captures, 440x956 at 3x
export const phoneScreenshots: Screenshot[] = [
  {
    file: '01-today',
    title: 'Today',
    caption: 'The same page, laid out for a phone',
    alt: 'Today on a phone. Tyler’s card shows 2 of 3 chores done, Team standup as the next event, and chores with two ticked off, above the start of Jaecee’s card.',
  },
  {
    file: '02-calendar',
    title: 'Calendar',
    caption: 'One day at a time, free time included',
    alt: 'Wednesday, December 9 on a phone, with a strip of dates, filters for each person, and the day’s events drawn by the hour with free time labeled between them.',
  },
  {
    file: '03-event',
    title: 'Event details',
    caption: 'Location and notes in a sheet',
    alt: 'A sheet over the calendar with details of the Zoo Lights event: Friday, 5:30 to 8:00 PM, Shared calendar, City Zoo main gate, and notes on what to bring.',
  },
  {
    file: '04-add-event',
    title: 'Add an event',
    caption: 'Big buttons, so it works by touch alone',
    alt: 'Add an event form filled in with Sledding with the cousins on Saturday, December 12, on the Shared calendar, starting at 10:00 AM, with times shown as large buttons.',
  },
  {
    file: '05-chores',
    title: 'Chores',
    caption: 'Picture cards for kids who can’t read yet',
    alt: 'Morning routines on a phone. Ashton’s picture cards for Brush teeth and Make bed are ticked and Feed the dog is left. Carson’s card shows Tummy time done and Wash bottles left.',
  },
  {
    file: '06-meals',
    title: 'Meals',
    caption: 'Today first, then the rest of the week',
    alt: 'Meal plan on a phone with photos: breakfast casserole, chicken noodle soup and Thai panang curry for Wednesday, then Thursday’s meals.',
  },
  {
    file: '07-lists',
    title: 'Lists',
    caption: 'Tick things off in the store',
    alt: 'Costco list on a phone, grouped into fruits, vegetables, dairy and meat, with some items ticked off.',
  },
  {
    file: '08-ask',
    title: 'Ask the hub',
    caption: 'One sentence, understood by a local LLM, with Undo',
    alt: 'Cabin packing list on a phone after a typed command, with a notice reading “Added snow pants to Cabin packing” and an Undo button.',
  },
];
