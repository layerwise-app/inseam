import type { SamplePerson } from './types';

export const renataBoykin: SamplePerson = {
  id: 'renata-boykin',
  profile: {
    name: 'Renata Boykin',
    headline: 'Hospital food service manager',
    city: 'Baltimore, MD',
    email: 'renata@example.com',
    phone: '(410) 555-0142',
    street: '2218 Lanvale Court, Baltimore, MD 21217',
    links: [{ label: '', url: 'https://example.com/saturday-bread' }]
  },
  entries: [
    {
      kind: 'summary',
      lines: [
        'Food service manager who came up through pastry. I run a 214-bed hospital kitchen that sends out 1,900 meals a day, and I still weigh everything.',
        'Pastry chef with 9 years in restaurants and bakeries and 7 in a hospital kitchen. I teach people to bake by hand, by weight, and on time.'
      ]
    },
    {
      kind: 'work', title: 'Food Service Manager', org: 'Saint Brannock Hospital', place: 'Baltimore, MD', start: '2021-08', end: 'present',
      lines: [
        'Manage 38 cooks, diet aides, and dishwashers across 3 shifts, serving 1,900 patient, staff, and visitor meals a day.',
        'Cut tray errors from 41 a month to 6 by having a 2nd person read each allergy ticket aloud before the cart leaves.',
        'Hold food cost to $8.10 per patient day against a budget of $8.40, with weekly counts and 4 standing orders.',
        'Rewrote the pureed menu with 2 speech therapists; plates coming back untouched fell from 31% to 12%.',
        'Passed 5 county health inspections in a row with no critical violations.',
        'Moved patient meals from a fixed tray line to room service on 4 floors, which cut food waste by 260 pounds a week.',
        'Wrote the 3-day emergency menu and ran it for real during the January 2024 water main break.',
        'Set the schedule 4 weeks ahead instead of 1; call-outs dropped from 9 a week to 4.',
        'Trained 11 diet aides who had never worked in food, and 8 of them are still here.',
        'Meet with dietitians every morning at 7:15 about new admissions, tube feeds, and kosher and halal trays.'
      ]
    },
    {
      kind: 'work', title: 'Kitchen Production Supervisor', org: 'Saint Brannock Hospital', place: 'Baltimore, MD', start: '2019-02', end: '2021-08',
      lines: [
        'Supervised the morning cook line of 9 people, with first trays out at 6:40 every day.',
        'Kept hot food above 140 degrees from kettle to bedside by timing carts to each elevator run.',
        'Brought bread and dessert back in house: 600 rolls a day for $0.11 each, down from $0.34.',
        'Ran the kitchen on half its staff for 7 weeks in spring 2020 without missing a meal.',
        'Built a texture chart with photos so any cook can plate all 5 modified diets correctly.',
        'Took over the cooler and freezer logs, and found the failing compressor before it cost us $14,000 in food.'
      ]
    },
    {
      kind: 'work', title: 'Pastry Chef', org: 'Larkin & Dove', place: 'Baltimore, MD', start: '2013-05', end: '2018-12',
      lines: [
        'Ran dessert and bread for a 96-seat restaurant with 2 assistants and 1 deck oven.',
        'Wrote 5 seasonal dessert menus a year and costed every plate to stay under 22%.',
        'Laminated 140 croissants by hand for each weekend brunch, and sold out by 11 most Sundays.',
        'Taught 6 line cooks to bake; 3 went on to run their own pastry stations.',
        'Raised dessert sales from 1 in 5 tables to nearly 1 in 2 by offering 3 small plates.',
        'Baked wedding cakes for up to 180 guests, delivered in my own van and never dropped.',
        'Kept separate tools and a separate oven shelf for nut-free orders, with 0 reactions in 5 years.',
        'Left after my father got sick, and I saw what came up on his plate.'
      ]
    },
    {
      kind: 'work', title: 'Night Baker', org: 'Ostrander’s Bakery', place: 'Towson, MD', start: '2009-06', end: '2013-04',
      lines: [
        'Baked 900 loaves and 60 dozen rolls a night for the shop and 14 restaurants.',
        'Mixed, shaped, and proofed 11 doughs, including a rye starter older than me.',
        'Started as a dishwasher and was given the oven after 5 months.',
        'Reworked the bake order to finish 40 minutes sooner, so the 1st van left before rush hour.',
        'Swept, mopped, and closed out the register too, because there were only 3 of us.'
      ]
    },
    {
      kind: 'volunteer', title: 'Saturday bread class', org: 'Druid Heights Recreation Center', place: 'Baltimore, MD', start: '2016-03', end: 'present',
      lines: [
        'Teach 12 teenagers to bake bread from flour, water, and salt, 2 Saturdays a month.',
        'Wrote a 6-week lesson plan that fits a room with 1 home oven.',
        '4 former students now work in kitchens, and 1 of them works in mine.'
      ]
    },
    { kind: 'license', title: 'Certified Dietary Manager (CDM, CFPP)', org: '', start: '', end: '2020', lines: [] },
    { kind: 'license', title: 'ServSafe Food Protection Manager', org: '', start: '', end: '2025', lines: [] },
    {
      kind: 'education', title: 'Certificate, Baking and Pastry', org: 'Patapsco Culinary School', place: 'Baltimore, MD', start: '2008', end: '2009',
      lines: ['Worked nights in the school cafeteria to pay for it, and learned volume cooking there.']
    },
    {
      kind: 'education', title: 'Dietary manager course, 120 hours', org: 'Chesapeake Community Learning', place: 'Online', start: '2020', end: '2020',
      lines: ['Covered therapeutic diets, menu planning, food safety, and managing people.']
    },
    {
      kind: 'skills',
      lines: [
        'Hospital food: therapeutic and modified diets, allergens, HACCP plans, tray line and room service, emergency menus',
        'Management: budgets, food cost, ordering, inventory, scheduling, hiring, training, inspections',
        'Baking: laminated dough, sourdough, plated desserts, wedding cakes, recipe scaling, teaching',
        'Computers: menu and diet office software, spreadsheets, online ordering. Spanish: enough to run a shift.'
      ]
    }
  ],
  versions: [
    {
      name: 'Children’s hospital', headline: 'Hospital food service manager', style: 'selvage', pages: 1, summary: 0, leaveOut: ['Dietary manager course, 120 hours'],
      job: {
        title: 'Food Service Director', org: 'Calloway Children’s Hospital',
        text: `Food Service Director
Calloway Children’s Hospital, Baltimore, MD

We are looking for a Food Service Director to lead a kitchen of 45 people who feed children, families, and staff every day.

You will
- Manage daily patient meals, tray accuracy, and room service on 6 floors
- Work with dietitians on therapeutic diets, allergy safety, and tube feeds
- Hold the food budget, ordering, and inventory
- Lead hiring, training, and the staff schedule
- Keep the kitchen ready for county health inspections
- Plan the emergency menu with the safety office
- Reduce food waste and support our composting program

You bring
- 5 or more years in hospital food service, with 3 in management
- Certified Dietary Manager credential and ServSafe certification
- Experience with pediatric patients is a plus
- Comfort with menu software and spreadsheets`
      },
      letter: {
        date: 'December 14, 2026',
        to: 'Hiring team\nCalloway Children’s Hospital',
        body: `Dear hiring team,

I run the kitchen at Saint Brannock Hospital, where 38 of us send out 1,900 meals a day. I would like to do that work for children.

2 parts of your ad describe what I have spent the last 5 years on. The first is tray accuracy. We had 41 tray errors a month when I started and have 6 now, because a 2nd person reads every allergy ticket aloud before a cart leaves. The second is room service. I moved 4 floors to it in 2023, and we throw away 260 fewer pounds of food each week.

I have not worked in a children’s hospital, and I want to say so plainly. I have taught teenagers to bake for 10 years, and I know that a child who won’t eat isn’t being difficult. I would want to spend my first 2 weeks on the floors at mealtimes, watching what comes back.

Before hospitals I was a pastry chef. It still shows: we bake our own rolls, 600 a day, for $0.11 each.

I would be glad to show you our kitchen on any weekday after the 7:15 meeting.`,
        closing: 'Sincerely,'
      }
    },
    {
      name: 'Baking instructor', headline: 'Pastry chef and teacher', style: 'bias', pages: 1, summary: 1, leaveOut: ['Dietary manager course, 120 hours', 'Certified Dietary Manager (CDM, CFPP)'],
      sections: ['summary', 'work', 'volunteer', 'education', 'license', 'skills'],
      job: {
        title: 'Baking and Pastry Instructor', org: 'Fells Street Culinary College',
        text: `Baking and Pastry Instructor, evening program
Fells Street Culinary College, Baltimore, MD

Teach 2 evening classes of 14 students each. Many of our students are changing careers.

What you will teach
- Bread: sourdough, rye, rolls, and shaping by hand
- Laminated dough and croissants
- Plated desserts and seasonal menus
- Wedding cakes
- Recipe scaling, food cost, and food safety

What we ask for
- 5 years as a pastry chef or baker in a restaurant or bakery
- You have taught or trained cooks, students, or teenagers
- You can write a lesson plan and keep a clean kitchen
- ServSafe certification
- A portfolio of your baking`
      },
      letter: {
        date: 'December 18, 2026',
        to: 'Baking and pastry program\nFells Street Culinary College',
        body: `Dear program director,

I have taught bread to teenagers for 10 years in a room with 1 home oven. I would love to find out what I can do with a real one.

My lesson plan runs 6 weeks and starts with flour, water, and salt. By week 4 most of the class can shape a loaf without looking at me. 4 former students now work in kitchens, and 1 of them works in mine.

Before I managed a hospital kitchen, I was a pastry chef for 5 years and a night baker for 4. I laminated 140 croissants by hand for each weekend brunch, wrote 5 dessert menus a year, and trained 6 line cooks to bake.

Many of your students are changing careers. So did I, and I can tell them honestly what it costs and what it gives back.

I am free any evening after 5.`,
        closing: 'With thanks,'
      }
    }
  ],
  page: {
    style: 'bias', version: 0,
    intro: 'I was a pastry chef for a long time. Then my father spent 3 weeks in a hospital, and I tasted what they gave him. Now I run a hospital kitchen, and we bake our own bread.',
    shows: ['headline', 'city', 'links', 'photos']
  },
  photos: [
    { role: 'portrait', file: 'renata-portrait.webp', w: 1200, h: 1500, alt: 'Renata Boykin, long dark hair, looks to the side in soft window light.', caption: '' },
    { role: 'work', file: 'renata-croissant.webp', w: 1600, h: 1067, alt: 'A croissant cut in half and stacked, its open layers showing, in front of a dark blue wall.', caption: 'My test for any croissant: cut it and count the layers.' },
    { role: 'work', file: 'renata-plates.webp', w: 1600, h: 1067, alt: 'Rows of white plates with small salads and thin toast, ready to leave the kitchen.', caption: 'A 96-seat Saturday at Larkin & Dove, 2017.' },
    { role: 'work', file: 'renata-dough.webp', w: 1600, h: 1067, alt: 'Scoops of raw cookie dough in rows on a steel tray.', caption: 'Staff cookies. 1 tray for the night shift, every Friday.' }
  ]
};
