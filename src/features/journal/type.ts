import { Platform, type TextStyle } from 'react-native';
/** Her own words are set in a book face, larger and looser than anything the app says. */
export const PROSE: TextStyle = { fontFamily: Platform.select({ ios: 'Georgia', default: 'serif' }), fontSize: 18, lineHeight: 31 };
