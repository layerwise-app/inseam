import type { SamplePerson } from './types';

export const lenaPhan: SamplePerson = {
  id: 'lena-phan',
  profile: {
    name: 'Lena Phan',
    headline: 'Registered nurse',
    city: 'Tucson, AZ',
    email: 'lena@example.com',
    phone: '(520) 555-0117',
    street: '905 East Ocotillo Lane, Tucson, AZ 85719',
    links: []
  },
  entries: [
    {
      kind: 'summary',
      lines: [
        'Registered nurse with 9 years in a hospital and 6 at home caring for my mother after her stroke. My license is active, my refresher is done, and I know both sides of the front door.',
        'Registered nurse with 9 years of hospital care, a pediatric rotation I loved, and 2 children in Tucson public schools. Ready to look after 600 more.'
      ]
    },
    {
      kind: 'work', title: 'Full-time family caregiver', org: 'At home', place: 'Tucson, AZ', start: '2020-06', end: '2026-08',
      lines: [
        'Cared for my mother at home after her stroke, from a feeding tube to walking 2 blocks with a cane.',
        'Managed 11 medications, 4 specialists, and 1 insurance company, on 1 shared calendar.',
        'Set up the house for her: ramp, rails, shower chair, and a bed we borrowed for 14 months.',
        'Worked with 5 home health nurses, and learned what helps a family and what only sounds like it.',
        'Raised 2 children through grade school, including 1 with asthma and an action plan.',
        'Kept my license active the whole time, with 45 hours of continuing education.'
      ]
    },
    {
      kind: 'work', title: 'Charge Nurse, Medical-Surgical', org: 'Santa Rita Regional Hospital', place: 'Tucson, AZ', start: '2016-04', end: '2020-06',
      lines: [
        'Led 6 nurses and 3 aides on a 28-bed floor, 3 nights a week.',
        'Matched patients to nurses by how sick they were, not by room number, and cut late medications by 35%.',
        'Taught 14 new graduates, and 12 passed their 1st year without a medication error.',
        'Started a 2-minute safety huddle at 7 p.m.; patient falls dropped from 11 a quarter to 4.',
        'Called families myself after every change in condition, usually within 20 minutes.',
        'Managed wound vacs, central lines, chest tubes, and insulin drips for up to 5 patients when we were short.',
        'Wrote the discharge checklist that the floor still used when I left, with teach-back for each medication.',
        'Worked the 1st COVID unit in our hospital for 10 weeks in 2020.'
      ]
    },
    {
      kind: 'work', title: 'Staff Nurse, Medical-Surgical', org: 'Santa Rita Regional Hospital', place: 'Tucson, AZ', start: '2011-08', end: '2016-04',
      lines: [
        'Cared for 5 patients a shift after surgery, stroke, heart failure, and diabetes.',
        'Taught about 200 people to check their own blood sugar and give their own insulin.',
        'Charted at the bedside, and finished on time 9 days out of 10.',
        'Caught a drug interaction that 2 of us had signed for, and helped change how the pharmacy flags it.',
        'Changed dressings and measured wounds every shift, with photos, so healing showed week by week.',
        'Floated to pediatrics for 5 months and asked to stay longer.'
      ]
    },
    {
      kind: 'work', title: 'Nurse Aide', org: 'Casa Encina Care Center', place: 'Tucson, AZ', start: '2008-05', end: '2011-05',
      lines: [
        'Bathed, dressed, and fed 9 residents a shift while I was in nursing school.',
        'Learned to move a person safely, and have never hurt a patient or my back.',
        'Noticed a resident’s slurred speech at breakfast; she was in surgery by 10.'
      ]
    },
    {
      kind: 'volunteer', title: 'Volunteer nurse', org: 'Barrio Sano Free Clinic', place: 'Tucson, AZ', start: '2025-09', end: 'present',
      lines: [
        'Take vital signs and histories for 18 to 25 patients every Thursday evening.',
        'Gave 340 flu and COVID vaccines at 6 school clinics last fall.',
        'Teach a monthly blood pressure class in English and Spanish, with about 15 neighbors each time.',
        'Rebuilt the supply closet with labels and dates, so nothing expires unseen.'
      ]
    },
    { kind: 'license', title: 'Registered Nurse, Arizona, active', org: '', start: '', end: '2011', lines: [] },
    { kind: 'license', title: 'Basic Life Support (BLS)', org: '', start: '', end: '2026', lines: [] },
    { kind: 'license', title: 'Pediatric Advanced Life Support (PALS)', org: '', start: '', end: '2026', lines: [] },
    {
      kind: 'education', title: 'RN refresher course, 160 hours', org: 'Sonoran Nursing Institute', place: 'Tucson, AZ', start: '2026', end: '2026',
      lines: ['Completed 80 clinical hours on a medical-surgical floor, 6 years after my last shift.']
    },
    {
      kind: 'education', title: 'Bachelor of Science in Nursing', org: 'Rincon State University', place: 'Tucson, AZ', start: '2007', end: '2011',
      lines: ['Paid for it as a nurse aide, 24 hours a week.']
    },
    {
      kind: 'skills',
      lines: [
        'Nursing: assessment, wound care, IV therapy, medication management, diabetes, stroke, heart failure, tube feeding',
        'Teaching: patients, families, and new nurses, in English and conversational Spanish and Vietnamese',
        'Children: asthma action plans, vaccines, allergy response, screening for vision and hearing',
        'Records: electronic charting, care plans, discharge planning'
      ]
    }
  ],
  versions: [
    {
      name: 'Home health', headline: 'Registered nurse, home health', style: 'placket', pages: 1, summary: 0, leaveOut: ['Pediatric Advanced Life Support (PALS)'],
      job: {
        title: 'Home Health Registered Nurse', org: 'Cholla Home Health',
        text: `Home Health Registered Nurse
Cholla Home Health, Tucson, AZ

Visit 5 to 6 patients a day in their homes, across central and south Tucson.

You will
- Assess patients after a hospital stay, surgery, or stroke
- Provide wound care, IV therapy, and tube feeding
- Manage medications, and teach patients and families to do it safely
- Write care plans and chart at the bedside on a tablet
- Call doctors and families when a patient’s condition changes
- Set up the home for safety and prevent falls

You need
- An active Arizona RN license and BLS
- 1 year of medical-surgical nursing
- A car, a valid license, and patience with dogs
- Spanish is a plus
- Hospice experience is a plus`
      },
      letter: {
        date: 'December 16, 2026',
        to: 'Nurse manager\nCholla Home Health',
        body: `Dear nurse manager,

For 6 years I was the family that your nurses visit. My mother had a stroke in 2020, and I left my job as a charge nurse to bring her home. 5 home health nurses came through our door. The good ones taught me something each time and called when they said they would.

I would like to be 1 of the good ones.

Before that I spent 9 years on a medical-surgical floor, the last 4 as charge nurse. I have done the wound care, the insulin teaching, and the hard phone calls. I wrote our discharge checklist, and now I have seen what happens to it at the kitchen table.

I know that 6 years is a long time. My license has stayed active. This year I finished a 160-hour refresher with 80 clinical hours, and I see 18 to 25 patients every Thursday at a free clinic.

I have a reliable car, and I like dogs.`,
        closing: 'Sincerely,'
      }
    },
    {
      name: 'School nurse', headline: 'Registered nurse', style: 'basting', pages: 1, summary: 1,
      job: {
        title: 'School Nurse', org: 'Palo Verde Elementary',
        text: `School Nurse
Palo Verde Elementary, Tucson, AZ

Be the nurse for 600 children, kindergarten through grade 5.

- Care for children who are sick or hurt, and call their families
- Manage asthma action plans, diabetes, and allergy response
- Give medications and keep records of each
- Run vision and hearing screening and vaccine clinics
- Teach health classes for children and staff
- Write care plans with parents and doctors

Requirements: active Arizona RN license, bachelor of science in nursing, BLS, and pediatric experience. Spanish helps. School experience is preferred. Fingerprint clearance card required.`
      },
      letter: {
        date: 'December 17, 2026',
        to: 'Principal\nPalo Verde Elementary',
        body: `Dear principal,

A school nurse has 1 bed, 600 patients, and no doctor down the hall. She has to know when it’s a stomachache and when it isn’t. After 9 years of hospital nursing, I think I do.

I floated to pediatrics for 5 months and asked to stay longer. Last fall I gave 340 vaccines at 6 school clinics, and I learned how much depends on the 1st child in line.

At home I have raised 2 children, 1 of them with asthma. I have been the parent who gets the call, so I know how it should sound.

I have not worked in a school. I do have an active license, a bachelor’s degree in nursing, BLS and PALS, and a 160-hour refresher that I finished this year. I have applied for my fingerprint clearance card.

I would love to visit and see the health room on a normal, busy day.`,
        closing: 'Warmly,'
      }
    }
  ],
  page: {
    style: 'placket', version: 0,
    intro: 'I was a hospital nurse for 9 years. Then my mother had a stroke, and I was her nurse for 6. She walks to the corner now. I’m ready to go back to work.',
    shows: ['headline', 'city', 'photos']
  },
  photos: [
    { role: 'portrait', file: 'lena-portrait.webp', w: 1200, h: 1500, alt: 'Lena Phan, dark hair tied back, looks toward the light against a black background.', caption: '' },
    { role: 'work', file: 'lena-wheelchair.webp', w: 1600, h: 1066, alt: 'Seen from behind, a nurse in pale blue scrubs pushes a wheelchair through a bright waiting room.', caption: 'The refresher course put me back on a floor in spring 2026.' },
    { role: 'work', file: 'lena-forceps.webp', w: 1600, h: 1066, alt: 'Gloved hands open a sterile pack of forceps beside a monitor.', caption: 'Sterile technique came back on the 1st day. My feet took longer.' }
  ]
};
