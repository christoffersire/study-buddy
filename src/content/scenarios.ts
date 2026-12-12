import type { Question } from './types'

const sterileField = 'https://www.aorn.org/article/your-practice--expert-advice-on-sterile-technique'
const instruments = 'https://www.facs.org/media/wgcmalet/common_surgical_instruments_module.pdf'
const checklist =
  'https://www.who.int/docs/default-source/patient-safety/9789241598590-eng-checklist.pdf'
const healing = 'https://openstax.org/books/medical-surgical-nursing/pages/28-2-wound-healing-process'

export const scenarios: Question[] = [
  {
    id: 's01',
    topic: 'sterile',
    level: 'Prepare',
    prompt:
      'The indicator tape on the outside of a tray has changed color as expected. What does that tape alone tell the team?',
    options: [
      'The inside indicator passed its check.',
      'The pack was exposed to the sterilization process.',
      'The wrapper stayed intact during storage.',
      'Every instrument inside is sterile.',
    ],
    answer: 1,
    why: 'The tape records exposure on the outside. It cannot show what happened inside the pack or whether the wrapper stayed intact afterward.',
    source:
      'https://www.cdc.gov/infection-control/hcp/disinfection-sterilization/sterilizing-practices.html',
  },
  {
    id: 's02',
    topic: 'sterile',
    level: 'Prepare',
    prompt:
      'An elective case is delayed after setup. A trainee asks how many minutes an open sterile field stays safe. Which explanation fits AORN guidance?',
    options: [
      'The clock starts only when the patient arrives.',
      'A completed count resets the exposure time.',
      'All open fields have the same one-hour limit.',
      'Exposure matters, but there is no universal cutoff.',
    ],
    answer: 3,
    why: 'An open field faces more risk as time passes. The team considers possible contamination and the facility’s policy for delays.',
    source: sterileField,
  },
  {
    id: 's03',
    topic: 'sterile',
    level: 'Prepare',
    prompt:
      'A team reviews why people kept walking in and out after the sterile field was open. Which change most directly reduces that source of exposure?',
    options: [
      'Group routine supply requests into fewer trips.',
      'Assign one runner to make the same trips.',
      'Record the reason for every trip afterward.',
      'Use a different doorway for each return trip.',
    ],
    answer: 0,
    why: 'Fewer routine trips mean fewer door openings and less movement around the field. Changing who makes each trip leaves the traffic unchanged.',
    source: sterileField,
  },
  {
    id: 's04',
    topic: 'tools',
    level: 'Prepare',
    prompt:
      'A preference card lists a self-retaining retractor system that attaches to the operating table. Which name matches both clues?',
    options: ['Weitlaner', 'Richardson', 'Bookwalter', 'Army-Navy'],
    answer: 2,
    why: 'The Bookwalter mounts to the table. A Weitlaner also holds itself open, so the table attachment is the deciding clue.',
    source: instruments,
  },
  {
    id: 's05',
    topic: 'tools',
    level: 'Prepare',
    prompt:
      'A tray list calls for an angled suction tip often seen in ear, nose and throat surgery and neurosurgery. Which entry matches?',
    options: ['Poole', 'Frazier', 'Yankauer', 'Deaver'],
    answer: 1,
    why: 'The Frazier is the angled tip associated with those specialties. A Poole handles larger fluid volumes, and a Yankauer is common for surface suction.',
    source: instruments,
  },
  {
    id: 's06',
    topic: 'tools',
    level: 'Prepare',
    prompt:
      'Four packets contain the same suture material. The card calls for a diameter one size finer than 3-0. Which label matches?',
    options: ['2-0', '0', '5-0', '4-0'],
    answer: 3,
    why: 'In the zero sizes, more zeros mean a finer strand. From 3-0, the next finer size is 4-0. A 5-0 strand is two steps finer.',
    source: instruments,
  },
  {
    id: 's07',
    topic: 'safety',
    level: 'Prepare',
    prompt:
      'The scrub tech requests two extra packs. The circulator repeats, “Two extra packs.” What completes the check-back?',
    options: [
      'The circulator records the request.',
      'Another team member repeats the number.',
      'The scrub tech confirms the repeat-back.',
      'The circulator announces the request again.',
    ],
    answer: 2,
    why: 'The person who made the request confirms that the listener heard it correctly. That last reply closes the loop.',
    source: 'https://www.ahrq.gov/teamstepps-program/curriculum/communication/tools/checkback.html',
  },
  {
    id: 's08',
    topic: 'safety',
    level: 'Prepare',
    prompt:
      'A new team member is learning the WHO checklist. Which check belongs in the pause before anesthesia begins?',
    options: [
      'The pulse oximeter is on and working.',
      'Essential imaging is on display.',
      'Everyone has introduced themselves by role.',
      'The final instrument count is complete.',
    ],
    answer: 0,
    why: 'Before induction, the team checks that the sensor is in place and working. The checklist groups introductions and imaging in the pause before incision.',
    source: checklist,
  },
  {
    id: 's09',
    topic: 'safety',
    level: 'Prepare',
    prompt:
      'A monitor failed during a case and the team switched to a backup. At WHO sign-out, which discussion keeps the fault from getting lost?',
    options: [
      'The final name of the procedure',
      'The patient’s recovery concerns',
      'The final instrument count',
      'Equipment problems needing follow-up',
    ],
    answer: 3,
    why: 'The backup solved the immediate problem. Sign-out gives the team a chance to flag the original monitor for follow-up before the patient leaves the room.',
    source: checklist,
  },
  {
    id: 's10',
    topic: 'surgery',
    level: 'Prepare',
    prompt:
      'The team entered the stomach under controlled conditions with no infection, spillage or break in technique. Which wound class fits?',
    options: ['Clean', 'Clean-contaminated', 'Contaminated', 'Dirty or infected'],
    answer: 1,
    why: 'The stomach is part of the digestive tract. Controlled entry places this case in the clean-contaminated class. Gross spillage would change the classification.',
    source:
      'https://www.facs.org/media/aqgfbsql/appendix-a-nicu-postoperative-antibiotic-prophylaxis-guideline.pdf',
  },
  {
    id: 's11',
    topic: 'surgery',
    level: 'Prepare',
    prompt:
      'The surgeon left a wound open and returned several days later to close it with sutures as planned. What is this called?',
    options: [
      'Immediate primary closure',
      'Healing by secondary intention',
      'Delayed primary closure',
      'Wound dehiscence',
    ],
    answer: 2,
    why: 'The key is the planned return to bring the edges together. With secondary intention, the wound fills in from the base as it heals.',
    source: healing,
  },
  {
    id: 's12',
    topic: 'surgery',
    level: 'Prepare',
    prompt:
      'At follow-up, the surgeon notes that part of a previously closed incision has pulled apart. Which term describes the separation itself?',
    options: ['Dehiscence', 'Hematoma', 'Maceration', 'Granulation'],
    answer: 0,
    why: 'Dehiscence means the wound edges have separated, even if only part of the incision opens. A hematoma is a collection of blood.',
    source: healing,
  },
]
