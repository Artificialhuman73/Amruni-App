import type { ImageSource } from 'expo-image';

/** A picture for every case history form: the wide one, and a small square cut from its middle for the rows. */
export const FORM_ART: Record<string, { big: ImageSource; small: ImageSource }> = {
  general: { big: require('../../../assets/forms/general.webp'), small: require('../../../assets/forms/general-s.webp') },
  gynaecology: { big: require('../../../assets/forms/gynaecology.webp'), small: require('../../../assets/forms/gynaecology-s.webp') },
  psychiatry: { big: require('../../../assets/forms/psychiatry.webp'), small: require('../../../assets/forms/psychiatry-s.webp') },
  nutrition: { big: require('../../../assets/forms/nutrition.webp'), small: require('../../../assets/forms/nutrition-s.webp') },
  cardiology: { big: require('../../../assets/forms/cardiology.webp'), small: require('../../../assets/forms/cardiology-s.webp') },
  pulmonology: { big: require('../../../assets/forms/pulmonology.webp'), small: require('../../../assets/forms/pulmonology-s.webp') },
  orthopaedics: { big: require('../../../assets/forms/orthopaedics.webp'), small: require('../../../assets/forms/orthopaedics-s.webp') },
  urology: { big: require('../../../assets/forms/urology.webp'), small: require('../../../assets/forms/urology-s.webp') },
  ophthalmology: { big: require('../../../assets/forms/ophthalmology.webp'), small: require('../../../assets/forms/ophthalmology-s.webp') },
  homeopathy: { big: require('../../../assets/forms/homeopathy.webp'), small: require('../../../assets/forms/homeopathy-s.webp') },
  ayurveda: { big: require('../../../assets/forms/ayurveda.webp'), small: require('../../../assets/forms/ayurveda-s.webp') },
  yoga: { big: require('../../../assets/forms/yoga.webp'), small: require('../../../assets/forms/yoga-s.webp') },
  reiki: { big: require('../../../assets/forms/reiki.webp'), small: require('../../../assets/forms/reiki-s.webp') },
  counselling: { big: require('../../../assets/forms/counselling.webp'), small: require('../../../assets/forms/counselling-s.webp') },
};
