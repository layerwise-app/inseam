import type { SamplePerson } from './types';

export const desmondFalk: SamplePerson = {
  id: 'desmond-falk',
  profile: {
    name: 'Desmond Falk',
    headline: 'Stage electrician',
    city: 'Minneapolis, MN',
    email: 'desmond@example.com',
    phone: '(612) 555-0168',
    street: '3407 Aldine Avenue South, Minneapolis, MN 55408',
    links: [{ label: '', url: 'https://example.com/falk-electric' }]
  },
  entries: [
    {
      kind: 'summary',
      lines: [
        'Licensed electrician who has spent 14 years wiring stages, safely and on a deadline. Now moving to solar, with 22 volunteer roofs already done.',
        'Head electrician with 14 years in theaters and on tour. I hang it, wire it, focus it, and take it down with nobody hurt.'
      ]
    },
    {
      kind: 'work', title: 'Head Electrician', org: 'Halvorsen Theater', place: 'Minneapolis, MN', start: '2018-09', end: 'present',
      lines: [
        'Run power and lighting for a 1,040-seat house: 400 amps, 3 phase, 288 dimmers, and 11 shows a year.',
        'Lead a crew of 4 to 14 electricians, with 0 lost-time injuries in 8 seasons.',
        'Replaced 212 tungsten fixtures with LED over 2 summers, which cut the stage’s electric bill by 58%.',
        'Wrote the lockout and tagout steps the whole building now uses, from the boiler room to the grid.',
        'Read the plot, build the circuit and load plan, and have never tripped a main during a show.',
        'Tie off and work at 62 feet most weeks, and inspect every harness and lanyard myself each August.',
        'Finish a full hang and focus in 3 days instead of 4 by labeling and bundling cable in the shop first.',
        'Found a cracked neutral lug during a routine torque check, 2 days before a sold-out opening.',
        'Keep a $46,000 yearly budget for lamps, cable, and rentals, and gave back $3,100 last year.',
        'Trained 7 apprentices in safe wiring; 4 now hold their own license.',
        'Program the light board when the programmer is out, which was 19 shows last season.'
      ]
    },
    {
      kind: 'work', title: 'Stage Electrician, on call', org: 'Twin Cities stage crews', place: 'Minneapolis, MN', start: '2013-10', end: '2018-08',
      lines: [
        'Worked about 160 calls a year in arenas, theaters, and hotel ballrooms.',
        'Ran feeder cable and distribution for shows of up to 1,200 amps, checked by meter before every power-up.',
        'Rigged and wired truss outdoors in wind, rain, and 1 April snowstorm.',
        'Became the person crew chiefs asked for on load-outs, because my trucks closed on time.',
        'Fixed fixtures between shows, about 30 a month, instead of renting spares.',
        'Drove a forklift and a 60-foot boom lift, certified on both.'
      ]
    },
    {
      kind: 'work', title: 'Touring Lighting Technician', org: 'Northbound Stage Company', place: 'On the road', start: '2012-06', end: '2013-09',
      lines: [
        'Toured 71 towns in 14 months with 1 truck, 2 vans, and 84 fixtures.',
        'Tied in to a different building’s power almost every day, and refused 3 that weren’t safe.',
        'Cut the load-in from 6 hours to 4 by repacking the truck in the order things come out.',
        'Drew a clear 1-page power plan for each house so local crews could start without me.'
      ]
    },
    {
      kind: 'work', title: 'Apprentice Electrician', org: 'Brandvold Electric', place: 'Saint Paul, MN', start: '2008-06', end: '2012-05',
      lines: [
        'Completed 8,000 hours in commercial and residential wiring under 2 master electricians.',
        'Bent and ran conduit for 3 schools, 1 clinic, and a grocery store.',
        'Installed panels, breakers, and grounding, and passed every inspection on the 1st visit in my last year.',
        'Pulled wire through 40 finished homes without leaving a hole that needed more than 1 patch.',
        'Learned to read the code book by losing arguments about it.'
      ]
    },
    {
      kind: 'volunteer', title: 'Volunteer solar installer', org: 'Rooftops for Neighbors', place: 'Minneapolis, MN', start: '2023-04', end: 'present',
      lines: [
        'Helped install 22 rooftop solar systems, 118 kilowatts in all, for families who couldn’t pay for one.',
        'Lay out rail, flash the mounts, and set panels on asphalt and metal roofs in a crew of 5.',
        'Wire strings, inverters, and rapid shutdown, and check every string by meter before it goes live.',
        'Lead the safety talk each Saturday: ladders, harnesses, weather, and live conductors.',
        'Walk each family through their inverter app, and answer the phone when it blinks.'
      ]
    },
    { kind: 'license', title: 'Class A Journeyworker Electrician, Minnesota', org: '', start: '', end: '2012', lines: [] },
    { kind: 'license', title: 'NABCEP PV Associate', org: '', start: '', end: '2025', lines: [] },
    { kind: 'license', title: 'OSHA 30, Construction', org: '', start: '', end: '2024', lines: [] },
    { kind: 'license', title: 'Entertainment Electrician (ETCP)', org: '', start: '', end: '2017', lines: [] },
    {
      kind: 'education', title: 'Diploma, Construction Electrician', org: 'Mill District Technical College', place: 'Minneapolis, MN', start: '2006', end: '2008',
      lines: ['Finished 2nd in a class of 24, and ran lights for the student theater on the side.']
    },
    {
      kind: 'education', title: 'Solar design and installation, 40 hours', org: 'Lakes Energy Workshop', place: 'Duluth, MN', start: '2024', end: '2024',
      lines: ['Sized 3 practice systems, including batteries, and wired 1 of them on a real roof.']
    },
    {
      kind: 'skills',
      lines: [
        'Electrical: 3-phase power, load calculations, conduit, grounding, metering, troubleshooting, National Electrical Code',
        'Solar: racking, flashing, string wiring, inverters, rapid shutdown, commissioning',
        'Stage: hang and focus, dimming, LED fixtures, DMX and network control, light board programming',
        'Safety: fall protection, lockout and tagout, aerial lifts, forklift, first aid and CPR'
      ]
    }
  ],
  versions: [
    {
      name: 'Solar crew lead', headline: 'Licensed electrician moving to solar', style: 'overlock', pages: 1, summary: 0, leaveOut: ['Entertainment Electrician (ETCP)'],
      sections: ['summary', 'license', 'volunteer', 'work', 'skills', 'education'],
      job: {
        title: 'Solar Installation Crew Lead', org: 'Bright Prairie Solar',
        text: `Solar Installation Crew Lead
Bright Prairie Solar, Minneapolis, MN

Lead a crew of 4 on residential and small commercial rooftop solar systems.

The work
- Lay out rail, flash mounts, and set panels on asphalt and metal roofs
- Wire strings, inverters, and rapid shutdown, and commission each system
- Run conduit, tie in to the main panel, and pass inspection on the first visit
- Lead the daily safety talk: ladders, harness, weather, lockout
- Train apprentices and keep the truck in order
- Explain the system and the app to each family

You have
- Journeyworker electrician license in Minnesota
- NABCEP credential, or the will to get it
- OSHA 30
- Comfort working at height in all weather
- Battery storage experience is a plus
- A valid driver’s license`
      },
      letter: {
        date: 'December 9, 2026',
        to: 'Bright Prairie Solar\nMinneapolis, MN',
        body: `Dear Bright Prairie team,

I have been a stage electrician for 14 years. My work is 3-phase power, heights, weather, and a hard deadline, and it all has to be safe and invisible. I would like to do it on roofs.

I have already started. On Saturdays since April 2023 I have helped install 22 systems with Rooftops for Neighbors, 118 kilowatts in all. I lay out rail, flash mounts, wire strings, and lead the morning safety talk.

I hold a Minnesota journeyworker license, OSHA 30, and the NABCEP PV Associate credential. At the Halvorsen Theater I lead crews of up to 14, and we have had 0 lost-time injuries in 8 seasons.

What I don’t have is years on a paid solar crew. I would rather say that here than have you find it on page 1. I learn a new building almost every week, and I ask before I guess.

I can start 3 weeks after our last show closes on January 30, 2027.`,
        closing: 'Thank you,'
      }
    },
    {
      name: 'Arena head electrician', headline: 'Head electrician, theaters and arenas', style: 'fell', pages: 1, summary: 1, leaveOut: ['NABCEP PV Associate', 'Solar design and installation, 40 hours'],
      job: {
        title: 'Head Electrician', org: 'Riverfront Arena',
        text: `Head Electrician
Riverfront Arena, Saint Paul, MN

Riverfront Arena hosts 120 shows and games a year. The head electrician is in charge of all show power and house lighting.

- Lead crews of up to 20 electricians on load-in and load-out
- Tie in and meter feeder cable and distribution for touring shows
- Keep fixtures, dimmers, and the light board in repair
- Manage the lighting budget, rentals, and cable inventory
- Plan our change from tungsten to LED fixtures
- Train apprentices and enforce fall protection and lockout rules

Required: electrician license, ETCP certification, boom lift and forklift certification, and 5 years in a theater or arena. Rigging experience is helpful.`
      },
      letter: {
        date: 'December 11, 2026',
        to: 'Production office\nRiverfront Arena',
        body: `Dear production office,

I have tied in shows at Riverfront as an on-call electrician more times than I can count, so I know your loading dock, your long feeder run, and the panel door that sticks.

For the last 8 seasons I have been head electrician at the Halvorsen Theater. I replaced 212 tungsten fixtures with LED over 2 summers, and the stage’s electric bill went down by 58%. I would like to talk about how to do the same for you without losing a show date.

My crews get home. We have had 0 lost-time injuries in 8 seasons, and the building uses the lockout steps I wrote.

I am free to meet on any dark day, which for us is Monday.`,
        closing: 'Sincerely,'
      }
    }
  ],
  page: {
    style: 'overlock', version: 0,
    intro: 'For 14 years I have lit other people’s stages. On Saturdays I put solar panels on my neighbors’ roofs. I’d like the Saturdays to be the job.',
    shows: ['headline', 'city', 'links', 'photos']
  },
  photos: [
    { role: 'portrait', file: 'desmond-portrait.webp', w: 1200, h: 1501, alt: 'Desmond Falk, with a full beard and short locs, looks straight at the camera beside a window.', caption: '' },
    { role: 'work', file: 'desmond-panel.webp', w: 1600, h: 1079, alt: 'An installer in a hard hat carries a solar panel to a long row of panels on a metal roof.', caption: 'A long row on a metal roof. This is the work I want.' },
    { role: 'work', file: 'desmond-truss.webp', w: 1600, h: 1067, alt: 'A technician in a harness sits on a lighting truss at dusk and holds a cable.', caption: 'Outdoor truss, 40 minutes before doors.' }
  ]
};
