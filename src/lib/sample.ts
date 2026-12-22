import { CVData, emptyItem, emptySection, Section, SectionType, Item } from './cv';

const section = (type: SectionType, items: Partial<Item>[]): Section => ({ ...emptySection(type), id: type, items: items.map((i, n) => ({ ...emptyItem(i), id: `${type}-${n}` })) });

/** A made-up graduate, used for previews and thumbnails. */
export const sampleCV: CVData = {
  personal: { fullName: 'Tahmina Rahman', headline: 'Marketing graduate', email: 'tahmina@example.com', phone: '+880 1700 000000', location: 'Dhaka, Bangladesh', website: '', linkedin: 'linkedin.com/in/tahmina-sample' },
  summary: 'Marketing graduate who likes turning field research into plain decisions. Ran campus campaigns, two consumer surveys and a student club budget.',
  sections: [
    section('experience', [{ title: 'Brand Executive', subtitle: 'Northfield Foods', location: 'Dhaka', start: 'Jan 2025', end: 'Present', description: 'Planned a sampling drive across 14 university canteens\nBuilt the weekly sales tracker the field team still uses\nBriefed two design vendors on pack and shelf material' }]),
    section('internships', [{ title: 'Marketing Intern', subtitle: 'Harbor Telecom', location: 'Dhaka', start: 'Jun 2024', end: 'Aug 2024', description: 'Interviewed 60 prepaid users about recharge habits\nSummarised findings into a six-page memo for the retention team' }]),
    section('education', [{ title: 'BBA, Marketing', subtitle: 'University of Dhaka', start: '2021', end: '2025', description: 'CGPA 3.72 of 4.00' }]),
    section('projects', [{ title: 'Bubble tea launch plan', subtitle: 'Course project', start: '2024', description: 'Priced three menu options and tested them with 120 students' }]),
    section('activities', [{ title: 'Vice President', subtitle: 'Business Club', start: '2023', end: '2024', description: 'Led a team of 18 and ran a two-day case competition' }]),
    section('achievements', [{ title: 'Finalist, national case competition', start: '2024' }]),
    section('skills', [{ title: 'Marketing', description: 'Consumer research, campaign planning, copywriting' }, { title: 'Tools', description: 'Excel, Canva, Figma, Google Analytics' }]),
  ],
};
