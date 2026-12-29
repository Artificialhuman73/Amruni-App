import type { ImageSource } from 'expo-image';
import type { Tool } from '@/data/tools';

/**
 * A picture for every self-check: the wide one, and a small square cut from its middle for the rows.
 * Two of them (thoughts of ending your life, after a frightening event) are quiet on purpose. Never
 * give those a joke, and never put `cssrs` on top of the page.
 */
type Art = { big: ImageSource; small: ImageSource };
export const ART: Record<string, Art> = {
  phq9: { big: require('../../../assets/checks/phq9.webp'), small: require('../../../assets/checks/phq9-s.webp') },
  gad7: { big: require('../../../assets/checks/gad7.webp'), small: require('../../../assets/checks/gad7-s.webp') },
  dass21: { big: require('../../../assets/checks/dass21.webp'), small: require('../../../assets/checks/dass21-s.webp') },
  srq20: { big: require('../../../assets/checks/srq20.webp'), small: require('../../../assets/checks/srq20-s.webp') },
  cssrs: { big: require('../../../assets/checks/cssrs.webp'), small: require('../../../assets/checks/cssrs-s.webp') },
  asrm: { big: require('../../../assets/checks/asrm.webp'), small: require('../../../assets/checks/asrm-s.webp') },
  epds: { big: require('../../../assets/checks/epds.webp'), small: require('../../../assets/checks/epds-s.webp') },
  menopause: { big: require('../../../assets/checks/menopause.webp'), small: require('../../../assets/checks/menopause-s.webp') },
  pcl5: { big: require('../../../assets/checks/pcl5.webp'), small: require('../../../assets/checks/pcl5-s.webp') },
  vanderbilt: { big: require('../../../assets/checks/vanderbilt.webp'), small: require('../../../assets/checks/vanderbilt-s.webp') },
  hamd: { big: require('../../../assets/checks/hamd.webp'), small: require('../../../assets/checks/hamd-s.webp') },
  olife: { big: require('../../../assets/checks/olife.webp'), small: require('../../../assets/checks/olife-s.webp') },
  /** Over the past results. Not a check. */
  mirror: { big: require('../../../assets/checks/mirror.webp'), small: require('../../../assets/checks/mirror-s.webp') },
};

/** Shown to everyone in turn, one a day. */
const DAILY = ['phq9', 'gad7', 'dass21', 'srq20'];

/** The check with the big picture. A part with nothing cheerful to lead with still leads with its first check. */
export function leadOf(list: Tool[], day: number): Tool | undefined {
  const cheerful = list.filter((t) => DAILY.includes(t.id));
  return cheerful.length ? cheerful[day % cheerful.length] : list.find((t) => t.id !== 'cssrs');
}
