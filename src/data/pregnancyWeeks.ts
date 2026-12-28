/**
 * Week-by-week pregnancy content.
 *
 * BABY_SIZE is the web app's list with produce a woman in Karnataka would not
 * recognise swapped for the familiar one of a similar size (jicama, rutabaga,
 * bok choy, Swiss chard, romaine…). Sizes are for orientation, not
 * measurement: the product owner / clinical reviewer should confirm the
 * mapping before launch.
 */
export const BABY_SIZE = [
  'Poppy seed', 'Sesame seed', 'Jamun', 'Raspberry', 'Green olive', 'Dried fig', 'Lime', 'Lemon', 'Peach', 'Apple', 'Avocado', 'Radish',
  'Capsicum', 'Tomato', 'Onion', 'Sweet potato', 'Mango', 'Banana', 'Papaya', 'Carrot', 'Corn cob', 'Ridge gourd', 'Large radish', 'Brinjal',
  'Small pumpkin', 'Pumpkin wedge', 'Cauliflower', 'Cabbage', 'Pineapple', 'Coconut', 'Giant radish', 'Bottle gourd', 'Large papaya',
  'Musk melon', 'Kharbuja', 'Lettuce head', 'Spinach bunch', 'Watermelon slice', 'Pumpkin', 'Small watermelon',
];

export const babySize = (weeks: number) => BABY_SIZE[Math.max(0, Math.min(weeks - 4, BABY_SIZE.length - 1))];

/** scanName is only set on real medical checkpoints: those get a booking prompt. */
export const MILESTONES: { week: number; text: string; scanName?: string }[] = [
  { week: 8, text: 'Tiny fingers and toes are forming.' },
  { week: 12, text: 'End of first trimester. Risk of miscarriage drops significantly.', scanName: 'first-trimester scan' },
  { week: 20, text: 'Anatomy scan this week. Baby can hear your voice.', scanName: 'anatomy scan' },
  { week: 28, text: "Third trimester begins. Your baby's eyes can open.", scanName: 'third-trimester check-in' },
  { week: 36, text: 'Early term starts at week 37. Time to finalise your birth plan.', scanName: 'birth-plan visit' },
  { week: 40, text: 'Due week. Your baby is ready to meet the world.' },
];
