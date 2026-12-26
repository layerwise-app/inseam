/** 12 resumes as people really paste them. `expect` lists what must be understood. */
export type Fixture = { name: string; text: string; person: string; entries: [title: string, org: string, start: string, end: string][]; section?: string };

export const resumes: Fixture[] = [
  { name: 'bullets with dates on the right', person: 'Teresa Okafor', entries: [['Baker', 'Little Flour Company', '2019-06', 'present'], ['Counter Server', 'Dixon’s', '2016', '2019']], text: `Teresa Okafor
Morning baker
Baltimore, MD | (410) 555-0133 | teresa@example.com | teresabakes.example.com

EXPERIENCE
Baker, Little Flour Company, Baltimore, MD\tJune 2019 – Present
• Shaped and baked 300 loaves a night for 14 cafes.
• Trained 4 new bakers, and 3 of them still work there.
Counter Server, Dixon’s\t2016 – 2019
• Opened the shop 5 days a week.

EDUCATION
Certificate in Baking, Community College of Baltimore County, 2016
SKILLS
Bread, laminated dough, ordering` },
  { name: 'title, employer, and dates on 3 rows', person: 'Luis Ortega', entries: [['Electrician', 'Ortega & Sons', '2015-03', '2021-08'], ['Apprentice', 'IBEW Local 292', '2011', '2015']], text: `LUIS ORTEGA
luis.ortega@example.com
612.555.0144

Work Experience

Electrician
Ortega & Sons
March 2015 - August 2021
- Wired 41 houses from rough-in to final inspection
- Passed every inspection on the first visit in 2019 and 2020

Apprentice
IBEW Local 292
2011 - 2015
- Finished 8,000 hours on commercial jobs` },
  { name: 'employer first', person: 'Mei Lin Chao', entries: [['Charge Nurse', 'Mercy Hospital', '2018-01', '2020-12'], ['Staff Nurse', 'Mercy Hospital', '2013', '2018']], text: `Mei Lin Chao
Tucson, AZ • 520-555-0171 • mei@example.com

PROFESSIONAL EXPERIENCE
Mercy Hospital — Charge Nurse (01/2018 – 12/2020)
* Ran a 28-bed unit with 6 nurses a shift
* Brought falls down from 9 a quarter to 3
Mercy Hospital — Staff Nurse (2013 – 2018)
* Cared for 5 patients a shift` },
  { name: 'dates first', person: 'Paul Reyes', entries: [['Driver', 'City Transit', '2010', '2022']], text: `Paul Reyes
(505) 555-0100

Employment
2010–2022 | Driver | City Transit
Drove route 11 for 12 years without an accident.
Knew most riders by name.` },
  { name: 'Markdown', person: 'Ana Petrović', entries: [['Teacher', 'Lincoln School', '2012-08', '2024-06']], text: `# Ana Petrović
**Math teacher**
ana@example.com

## Experience
### Teacher, Lincoln School, Aug 2012 – June 2024
- Taught 5 classes of 28 students each
- Started a Saturday group that 40 students came to

## Awards
- Teacher of the year, 2019` },
  { name: 'wrapped lines from a PDF', person: 'Grace Adeyemi', entries: [['Food Service Manager', 'St. Agnes', '2020', 'present']], text: `Grace Adeyemi
grace@example.com
Experience
Food Service Manager, St. Agnes    2020 – Present
• Feeds 420 patients 3 meals a day from 1 kitchen with 31 people, 9 therapeutic
diets, and a tray line that runs in 52 minutes
• Rewrote the allergen labels after 2 near misses and has had none in the 3 years
since then
Education
Associate degree, Culinary Arts, Baltimore International College, 2004` },
  { name: 'no headings at all', person: 'Sam Whitehorse', entries: [], text: `Sam Whitehorse
sam@example.com
I fix small engines and boats.
Rebuilt 60 outboard motors last winter.
Can start the 1st of June.` },
  { name: 'headings in the same row as the text', person: 'Ivy Chen', entries: [['Stagehand', 'Guthrie Theater', '2017', '2023']], text: `Ivy Chen
Minneapolis, MN | ivy@example.com
Summary: Stage electrician who likes a tidy rack.
Experience
Stagehand, Guthrie Theater, 2017 – 2023
- Hung and focused 240 lights a show
Skills: ETC consoles, soldering, forklift` },
  { name: 'odd bullets and numbers', person: 'Omar Haddad', entries: [['Mechanic', 'Fleet Garage', '2014', 'present']], text: `Omar Haddad
omar@example.com
WORK HISTORY
Mechanic - Fleet Garage - 2014 to present
➢ Keeps 38 buses running
▪ Cut roadside calls by half
1) Trained 2 apprentices
o Wrote the winter checklist` },
  { name: 'a 2-line address and labels', person: 'Joan Feld', entries: [['Clerk', 'Pima County', '2001', '2015']], text: `Joan Feld
Address: 88 Mesquite Street
Tucson, AZ 85701
Phone: 520 555 0190
Email: joan.feld@example.com

EMPLOYMENT HISTORY
Clerk, Pima County, 2001–2015
- Filed 90 permits a week

REFERENCES
Given when asked` },
  { name: 'a section we have no name for', person: 'Bo Tran', entries: [['Welder', 'Kettle Works', '2016', '2020']], text: `Bo Tran
bo@example.com
EXPERIENCE
Welder, Kettle Works, 2016 – 2020
- Welded 1,100 kettles, 3 sent back
PUBLICATIONS
- “Thin steel, slow hands,” Welding Notes, 2019
MILITARY SERVICE
- U.S. Navy, hull technician, 2 deployments` },
  { name: 'Windows line ends, tabs, and curly text', person: 'Nadia Karim', entries: [['Home Health Aide', 'CareFirst', '2021-02', 'present']], text: 'Nadia Karim\r\nnadia@example.com\t(602) 555-0111\r\n\r\nExperience\r\nHome Health Aide\tCareFirst\tFeb 2021 – Present\r\n•\tVisits 6 clients a day across 2 ZIP codes\r\n•\tCaught 1 stroke early — the client’s “good morning” was slurred\r\n\r\nCertifications\r\nCPR, American Red Cross, 2025\r\n' }
];
