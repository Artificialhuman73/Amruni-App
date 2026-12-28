/**
 * English phrase → Kannada, for the main screens. A phrase that is not here
 * stays in English. Written for everyday speech, not formal Kannada.
 * NOT YET CHECKED BY A NATIVE SPEAKER: do that before release, SOS and Help first.
 * The standard questionnaires keep their own published wording and are not here.
 */
export const KN: Record<string, string> = {
  // everyday buttons
  Save: 'ಉಳಿಸಿ', Cancel: 'ರದ್ದುಮಾಡಿ', Done: 'ಮುಗಿಯಿತು', Next: 'ಮುಂದೆ', Back: 'ಹಿಂದೆ', Open: 'ತೆರೆಯಿರಿ', Add: 'ಸೇರಿಸಿ', Edit: 'ಬದಲಿಸಿ', Remove: 'ತೆಗೆದುಹಾಕಿ', Send: 'ಕಳುಹಿಸಿ', Clear: 'ಅಳಿಸಿ', View: 'ನೋಡಿ', Undo: 'ಹಿಂತಿರುಗಿಸಿ', Share: 'ಹಂಚಿಕೊಳ್ಳಿ',
  Continue: 'ಮುಂದುವರಿಸಿ', Skip: 'ಬಿಟ್ಟುಬಿಡಿ', Yes: 'ಹೌದು', No: 'ಇಲ್ಲ', 'Not now': 'ಈಗ ಬೇಡ', 'Try again': 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ', Loading: 'ತೆರೆಯುತ್ತಿದೆ', 'Check your connection.': 'ನಿಮ್ಮ ಇಂಟರ್‌ನೆಟ್ ಸಂಪರ್ಕ ನೋಡಿ.', 'Check your connection and try again.': 'ನಿಮ್ಮ ಇಂಟರ್‌ನೆಟ್ ಸಂಪರ್ಕ ನೋಡಿ, ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  Today: 'ಇಂದು', Tomorrow: 'ನಾಳೆ', Yesterday: 'ನಿನ್ನೆ', Name: 'ಹೆಸರು', 'Mobile number': 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ', Country: 'ದೇಶ', Free: 'ಉಚಿತ',

  // dock
  Home: 'ಮುಖಪುಟ', Consult: 'ವೈದ್ಯರು', Track: 'ದಾಖಲೆ', Help: 'ಸಹಾಯ',

  // sign in
  'For every stage of life': 'ಜೀವನದ ಪ್ರತಿ ಹಂತಕ್ಕೂ', 'Your wellness,\nstarting here.': 'ನಿಮ್ಮ ಆರೋಗ್ಯ,\nಇಲ್ಲಿಂದ ಆರಂಭ.', 'Sign in with your mobile number. We will send a one-time code.': 'ನಿಮ್ಮ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯಿಂದ ಸೈನ್ ಇನ್ ಮಾಡಿ. ನಾವು ಒಮ್ಮೆ ಬಳಸುವ ಕೋಡ್ ಕಳುಹಿಸುತ್ತೇವೆ.',
  'Send code': 'ಕೋಡ್ ಕಳುಹಿಸಿ', 'We use your number only to sign you in. No marketing calls.': 'ನಿಮ್ಮ ಸಂಖ್ಯೆಯನ್ನು ಸೈನ್ ಇನ್ ಮಾಡಲು ಮಾತ್ರ ಬಳಸುತ್ತೇವೆ. ಜಾಹೀರಾತು ಕರೆಗಳು ಬರುವುದಿಲ್ಲ.',
  'Not an emergency service. In an emergency, call 112.': 'ಇದು ತುರ್ತು ಸೇವೆ ಅಲ್ಲ. ತುರ್ತು ಪರಿಸ್ಥಿತಿಯಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ.', 'Enter the code': 'ಕೋಡ್ ನಮೂದಿಸಿ', Verify: 'ಪರಿಶೀಲಿಸಿ', 'Change number': 'ಸಂಖ್ಯೆ ಬದಲಿಸಿ', 'Resend code': 'ಕೋಡ್ ಮತ್ತೆ ಕಳುಹಿಸಿ',
  'Codes expire after 5 minutes. After several wrong tries we pause sign-in for a while.': 'ಕೋಡ್ 5 ನಿಮಿಷ ಮಾತ್ರ ಕೆಲಸ ಮಾಡುತ್ತದೆ. ಹಲವು ಬಾರಿ ತಪ್ಪಾದರೆ ಸೈನ್ ಇನ್ ಸ್ವಲ್ಪ ಹೊತ್ತು ನಿಲ್ಲುತ್ತದೆ.', 'Your keyboard may offer the code from your SMS above the keys.': 'SMS ನಲ್ಲಿ ಬಂದ ಕೋಡ್ ನಿಮ್ಮ ಕೀಬೋರ್ಡ್ ಮೇಲೆ ಕಾಣಿಸಬಹುದು.', 'Take care.': 'ಜೋಪಾನ.',

  // home
  'Good morning': 'ಶುಭೋದಯ', 'Good afternoon': 'ಶುಭ ಮಧ್ಯಾಹ್ನ', 'Good evening': 'ಶುಭ ಸಂಜೆ', 'Log how you feel': 'ನಿಮಗೆ ಹೇಗನಿಸುತ್ತಿದೆ ಎಂದು ಬರೆಯಿರಿ', 'About a minute': 'ಸುಮಾರು ಒಂದು ನಿಮಿಷ', 'How has today felt?': 'ಇಂದಿನ ದಿನ ಹೇಗಿತ್ತು?', 'Takes about a minute': 'ಸುಮಾರು ಒಂದು ನಿಮಿಷ ಸಾಕು', 'How are you feeling?': 'ನಿಮಗೆ ಹೇಗನಿಸುತ್ತಿದೆ?',
  'Log this moment': 'ಈ ಕ್ಷಣವನ್ನು ದಾಖಲಿಸಿ', 'Sum up today': 'ಇಂದಿನ ದಿನ ಒಟ್ಟಾರೆ', 'Add an emergency contact': 'ತುರ್ತು ಸಂಪರ್ಕ ಸೇರಿಸಿ', 'So SOS has someone to reach': 'SOS ಯಾರನ್ನಾದರೂ ತಲುಪಲು', 'Add your medicines': 'ನಿಮ್ಮ ಔಷಧಿಗಳನ್ನು ಸೇರಿಸಿ', 'We will remind you': 'ನಾವು ನೆನಪಿಸುತ್ತೇವೆ',
  'See who can help you': 'ಯಾರು ಸಹಾಯ ಮಾಡಬಹುದು ನೋಡಿ', 'Pick what is troubling you': 'ಯಾವುದು ತೊಂದರೆ ಕೊಡುತ್ತಿದೆ ಆರಿಸಿ', 'Set your due date': 'ಹೆರಿಗೆ ದಿನಾಂಕ ಸೇರಿಸಿ', 'To start your week-by-week guide': 'ವಾರ ವಾರದ ಮಾರ್ಗದರ್ಶಿ ಆರಂಭಿಸಲು', 'A good start': 'ಒಳ್ಳೆಯ ಆರಂಭ',
  'See a doctor': 'ವೈದ್ಯರನ್ನು ನೋಡಿ', 'Self-checks': 'ಸ್ವಯಂ ಪರೀಕ್ಷೆ', 'Free counselling': 'ಉಚಿತ ಆಪ್ತ ಸಲಹೆ', 'Yoga and reiki': 'ಯೋಗ ಮತ್ತು ರೇಖಿ', 'Two times in life that need more care': 'ಜೀವನದಲ್ಲಿ ಹೆಚ್ಚು ಆರೈಕೆ ಬೇಕಾದ ಎರಡು ಸಮಯಗಳು', 'Worth a few minutes': 'ಕೆಲವು ನಿಮಿಷ ಓದಿ',
  Yours: 'ನಿಮ್ಮದು', Journal: 'ದಿನಚರಿ', 'Private, only you can read it': 'ಖಾಸಗಿ, ನೀವು ಮಾತ್ರ ಓದಬಹುದು', Community: 'ಸಮುದಾಯ', 'Anonymous by default': 'ನಿಮ್ಮ ಹೆಸರು ಕಾಣಿಸುವುದಿಲ್ಲ', 'Health record': 'ಆರೋಗ್ಯ ದಾಖಲೆ', 'History, reports, prescriptions': 'ಹಿಂದಿನ ವಿವರ, ವರದಿ, ಔಷಧಿ ಚೀಟಿ',
  'More from Amruni': 'Amruni ಯಿಂದ ಇನ್ನಷ್ಟು', Programs: 'ಕಾರ್ಯಕ್ರಮಗಳು', 'A few minutes a day': 'ದಿನಕ್ಕೆ ಕೆಲವು ನಿಮಿಷ', 'Health camps': 'ಆರೋಗ್ಯ ಶಿಬಿರಗಳು', 'Check-ups near you': 'ನಿಮ್ಮ ಹತ್ತಿರ ತಪಾಸಣೆ', Learn: 'ತಿಳಿಯಿರಿ', 'Short reading in plain words': 'ಸರಳ ಮಾತಿನಲ್ಲಿ ಚಿಕ್ಕ ಲೇಖನಗಳು',
  Store: 'ಅಂಗಡಿ', 'Care kits, delivered': 'ಆರೈಕೆ ಕಿಟ್‌ಗಳು, ಮನೆಗೆ', 'Harmony plans': 'ಹಾರ್ಮನಿ ಯೋಜನೆಗಳು', 'Programs and extras in one price': 'ಒಂದೇ ಬೆಲೆಯಲ್ಲಿ ಕಾರ್ಯಕ್ರಮಗಳು ಮತ್ತು ಇತರ ಸೌಲಭ್ಯ', Reminders: 'ನೆನಪೋಲೆಗಳು', 'Choose what we remind you about': 'ಯಾವುದನ್ನು ನೆನಪಿಸಬೇಕು ಆರಿಸಿ',
  'Next visit': 'ಮುಂದಿನ ಭೇಟಿ', 'Nothing booked': 'ಯಾವುದೂ ಕಾಯ್ದಿರಿಸಿಲ್ಲ', 'Medicines today': 'ಇಂದಿನ ಔಷಧಿಗಳು', Taken: 'ತೆಗೆದುಕೊಂಡಿದ್ದೇನೆ', 'I took it': 'ನಾನು ತೆಗೆದುಕೊಂಡೆ', 'Nothing to take': 'ತೆಗೆದುಕೊಳ್ಳಲು ಏನೂ ಇಲ್ಲ',

  // help
  'You are not alone': 'ನೀವು ಒಬ್ಬರೇ ಅಲ್ಲ', 'Talk to someone now': 'ಈಗಲೇ ಯಾರೊಂದಿಗಾದರೂ ಮಾತನಾಡಿ', 'Tele-MANAS is free and open day and night, in Kannada, English and more.': 'ಟೆಲಿ-ಮಾನಸ್ ಉಚಿತ. ಹಗಲು ರಾತ್ರಿ ಲಭ್ಯ. ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಇತರ ಭಾಷೆಗಳಲ್ಲಿ ಮಾತನಾಡಬಹುದು.',
  'Call 14416': '14416 ಗೆ ಕರೆ ಮಾಡಿ', 'In danger? Call 112': 'ಅಪಾಯದಲ್ಲಿದ್ದೀರಾ? 112 ಗೆ ಕರೆ ಮಾಡಿ', 'Talk it through': 'ಮಾತನಾಡಿ ಹಗುರಾಗಿ', 'Samadhana Center, by video or chat': 'ಸಮಾಧಾನ ಕೇಂದ್ರ, ವಿಡಿಯೋ ಅಥವಾ ಚಾಟ್ ಮೂಲಕ', 'Psychiatric consultation': 'ಮನೋವೈದ್ಯರ ಸಲಹೆ', 'See a mental health doctor': 'ಮಾನಸಿಕ ಆರೋಗ್ಯ ವೈದ್ಯರನ್ನು ನೋಡಿ',
  'People who have been there': 'ಇದನ್ನು ಅನುಭವಿಸಿದವರು', 'Understand how you feel': 'ನಿಮ್ಮ ಭಾವನೆ ಅರಿಯಿರಿ', 'Mood, worry, stress and more': 'ಮನಸ್ಥಿತಿ, ಆತಂಕ, ಒತ್ತಡ ಮತ್ತು ಇನ್ನಷ್ಟು', 'Is it sadness, or depression?': 'ಇದು ದುಃಖವೇ, ಖಿನ್ನತೆಯೇ?', '3 minutes to read': 'ಓದಲು 3 ನಿಮಿಷ',
  'More helplines': 'ಇತರ ಸಹಾಯವಾಣಿಗಳು', '9999 666 555, day and night': '9999 666 555, ಹಗಲು ರಾತ್ರಿ', "Women's helpline": 'ಮಹಿಳಾ ಸಹಾಯವಾಣಿ', '181, if you are not safe at home': '181, ಮನೆಯಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿಲ್ಲದಿದ್ದರೆ', Childline: 'ಮಕ್ಕಳ ಸಹಾಯವಾಣಿ', '1098, for anyone under 18': '1098, 18 ವರ್ಷದೊಳಗಿನವರಿಗೆ',
  'NIMHANS website': 'ನಿಮ್ಹಾನ್ಸ್ ವೆಬ್‌ಸೈಟ್', 'Opens in your browser': 'ಬ್ರೌಸರ್‌ನಲ್ಲಿ ತೆರೆಯುತ್ತದೆ', 'Nothing you do here shows on Home or in a notification.': 'ನೀವು ಇಲ್ಲಿ ಮಾಡುವ ಯಾವುದೂ ಮುಖಪುಟದಲ್ಲಾಗಲಿ, ಸೂಚನೆಯಲ್ಲಾಗಲಿ ಕಾಣಿಸುವುದಿಲ್ಲ.',

  // sos
  'Emergency alert': 'ತುರ್ತು ಸಂದೇಶ', Hold: 'ಒತ್ತಿ ಹಿಡಿಯಿರಿ', Tap: 'ಒತ್ತಿ', Sending: 'ಕಳುಹಿಸುತ್ತಿದೆ', 'Add someone first. They are who this alert reaches.': 'ಮೊದಲು ಒಬ್ಬರನ್ನು ಸೇರಿಸಿ. ಈ ಸಂದೇಶ ಅವರಿಗೆ ಹೋಗುತ್ತದೆ.', 'Emergency contacts': 'ತುರ್ತು ಸಂಪರ್ಕಗಳು',
  'No emergency contacts yet. Add a partner, parent or friend.': 'ಇನ್ನೂ ಯಾರನ್ನೂ ಸೇರಿಸಿಲ್ಲ. ಸಂಗಾತಿ, ತಂದೆ ತಾಯಿ ಅಥವಾ ಸ್ನೇಹಿತರನ್ನು ಸೇರಿಸಿ.', 'What they will see': 'ಅವರಿಗೆ ಏನು ಕಾಣಿಸುತ್ತದೆ', 'Your location link and:': 'ನೀವಿರುವ ಸ್ಥಳದ ಲಿಂಕ್ ಮತ್ತು:',
  'Your location link. Add your blood group and conditions in your health record so responders know them.': 'ನೀವಿರುವ ಸ್ಥಳದ ಲಿಂಕ್. ನಿಮ್ಮ ರಕ್ತದ ಗುಂಪು ಮತ್ತು ಕಾಯಿಲೆಗಳನ್ನು ಆರೋಗ್ಯ ದಾಖಲೆಯಲ್ಲಿ ಸೇರಿಸಿದರೆ, ಸಹಾಯಕ್ಕೆ ಬರುವವರಿಗೆ ತಿಳಿಯುತ್ತದೆ.',
  'Allow location now': 'ಸ್ಥಳದ ಅನುಮತಿ ಈಗಲೇ ಕೊಡಿ', 'So your phone does not stop to ask in an emergency. We read it only when you send an alert.': 'ತುರ್ತು ಸಮಯದಲ್ಲಿ ಫೋನ್ ಮತ್ತೆ ಕೇಳುವುದಿಲ್ಲ. ನೀವು ಸಂದೇಶ ಕಳುಹಿಸುವಾಗ ಮಾತ್ರ ಸ್ಥಳವನ್ನು ಓದುತ್ತೇವೆ.', 'Call 112 now': 'ಈಗಲೇ 112 ಗೆ ಕರೆ ಮಾಡಿ',
  "112 is India's unified emergency number. Your location is shared only inside an alert you send.": '112 ಭಾರತದ ತುರ್ತು ಸಂಖ್ಯೆ. ನೀವು ಕಳುಹಿಸುವ ಸಂದೇಶದಲ್ಲಿ ಮಾತ್ರ ನಿಮ್ಮ ಸ್ಥಳ ಹಂಚಿಕೆಯಾಗುತ್ತದೆ.', 'Send a test alert to my contacts': 'ನನ್ನ ಸಂಪರ್ಕಗಳಿಗೆ ಪರೀಕ್ಷಾ ಸಂದೇಶ ಕಳುಹಿಸಿ', 'Recent alerts': 'ಇತ್ತೀಚಿನ ಸಂದೇಶಗಳು',
  'Send a test alert?': 'ಪರೀಕ್ಷಾ ಸಂದೇಶ ಕಳುಹಿಸಬೇಕೇ?', 'Send an SOS alert?': 'SOS ಸಂದೇಶ ಕಳುಹಿಸಬೇಕೇ?', 'Your contacts get a message marked TEST so they know it is not an emergency.': 'ಸಂದೇಶದಲ್ಲಿ TEST ಎಂದು ಇರುತ್ತದೆ. ಇದು ತುರ್ತು ಅಲ್ಲ ಎಂದು ಅವರಿಗೆ ತಿಳಿಯುತ್ತದೆ.', 'Test alert ready': 'ಪರೀಕ್ಷಾ ಸಂದೇಶ ಸಿದ್ಧ', 'Alert ready to send': 'ಸಂದೇಶ ಕಳುಹಿಸಲು ಸಿದ್ಧ',
  'This phone cannot send SMS. Please call a contact or 112 now.': 'ಈ ಫೋನ್‌ನಿಂದ SMS ಕಳುಹಿಸಲು ಆಗುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಈಗಲೇ ನಿಮ್ಮವರಿಗೆ ಅಥವಾ 112 ಗೆ ಕರೆ ಮಾಡಿ.', 'Location is off for Amruni, so your position is not in the message. Tell them where you are.': 'ಸ್ಥಳದ ಅನುಮತಿ ಇಲ್ಲ, ಆದ್ದರಿಂದ ನೀವಿರುವ ಸ್ಥಳ ಸಂದೇಶದಲ್ಲಿ ಇಲ್ಲ. ಎಲ್ಲಿದ್ದೀರಿ ಎಂದು ಅವರಿಗೆ ತಿಳಿಸಿ.',
  'We could not read your location in time, so it is not in the message. Tell them where you are.': 'ನೀವಿರುವ ಸ್ಥಳ ಸಮಯಕ್ಕೆ ಸಿಗಲಿಲ್ಲ, ಆದ್ದರಿಂದ ಅದು ಸಂದೇಶದಲ್ಲಿ ಇಲ್ಲ. ಎಲ್ಲಿದ್ದೀರಿ ಎಂದು ಅವರಿಗೆ ತಿಳಿಸಿ.', 'They get an SMS with your location and medical details when you send an alert.': 'ನೀವು ಸಂದೇಶ ಕಳುಹಿಸಿದಾಗ ಅವರಿಗೆ ನಿಮ್ಮ ಸ್ಥಳ ಮತ್ತು ಆರೋಗ್ಯ ವಿವರಗಳು SMS ಮೂಲಕ ಹೋಗುತ್ತವೆ.', 'Outside India? Start with + and the country code.': 'ಭಾರತದ ಹೊರಗೆ? + ಮತ್ತು ದೇಶದ ಕೋಡ್‌ನಿಂದ ಆರಂಭಿಸಿ.', 'Add contact': 'ಸಂಪರ್ಕ ಸೇರಿಸಿ',

  // consult
  'Find someone to talk to': 'ಯಾರೊಂದಿಗೆ ಮಾತನಾಡಬೇಕು?', 'Name, concern or language': 'ಹೆಸರು, ತೊಂದರೆ ಅಥವಾ ಭಾಷೆ', 'Not sure who to see?': 'ಯಾರನ್ನು ನೋಡಬೇಕು ತಿಳಿಯದೇ?', 'Tell us what is troubling you': 'ಏನು ತೊಂದರೆ ಎಂದು ಹೇಳಿ', 'Your appointments': 'ನಿಮ್ಮ ಭೇಟಿಗಳು', Upcoming: 'ಮುಂಬರುವ', Past: 'ಹಿಂದಿನ', Notes: 'ಟಿಪ್ಪಣಿ', 'Nothing coming up.': 'ಮುಂದೆ ಯಾವುದೂ ಇಲ್ಲ.',
  Allopathy: 'ಅಲೋಪತಿ', Homeopathy: 'ಹೋಮಿಯೋಪತಿ', Ayurveda: 'ಆಯುರ್ವೇದ', Holistic: 'ಸಮಗ್ರ', Yoga: 'ಯೋಗ', Reiki: 'ರೇಖಿ', All: 'ಎಲ್ಲಾ', 'All specialties': 'ಎಲ್ಲಾ ವಿಭಾಗಗಳು', Specialty: 'ವಿಭಾಗ', 'Sort and filter': 'ವಿಂಗಡಿಸಿ', 'Sort by': 'ಕ್ರಮ', 'As listed': 'ಪಟ್ಟಿಯಂತೆ', 'Earliest time': 'ಬೇಗ ಸಿಗುವವರು', 'Lowest fee': 'ಕಡಿಮೆ ಶುಲ್ಕ', 'Most experience': 'ಹೆಚ್ಚು ಅನುಭವ', Speaks: 'ಮಾತನಾಡುವ ಭಾಷೆ', 'Any language': 'ಯಾವುದೇ ಭಾಷೆ',
  'Registration checked': 'ನೋಂದಣಿ ಪರಿಶೀಲಿಸಲಾಗಿದೆ', 'No open times': 'ಸಮಯ ಲಭ್ಯವಿಲ್ಲ', 'Joining soon': 'ಶೀಘ್ರದಲ್ಲೇ', "Doctors couldn't load": 'ವೈದ್ಯರ ಪಟ್ಟಿ ತೆರೆಯಲಿಲ್ಲ', 'We are still adding one. Tell us what is troubling you, and we will show who can help today.': 'ಈ ವಿಭಾಗಕ್ಕೆ ವೈದ್ಯರನ್ನು ಸೇರಿಸುತ್ತಿದ್ದೇವೆ. ಏನು ತೊಂದರೆ ಹೇಳಿ, ಇಂದು ಯಾರು ಸಹಾಯ ಮಾಡಬಹುದು ತೋರಿಸುತ್ತೇವೆ.', 'Find who can help': 'ಸಹಾಯ ಮಾಡುವವರನ್ನು ಹುಡುಕಿ',
  'No one matches': 'ಯಾರೂ ಸಿಗಲಿಲ್ಲ', 'Try another word, or clear the filters.': 'ಬೇರೆ ಪದ ಪ್ರಯತ್ನಿಸಿ.', 'In an emergency, call 112.': 'ತುರ್ತು ಪರಿಸ್ಥಿತಿಯಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ.',
  Gynaecology: 'ಸ್ತ್ರೀರೋಗ', Pregnancy: 'ಗರ್ಭಧಾರಣೆ', Fertility: 'ಫಲವತ್ತತೆ', Menopause: 'ಋತುಬಂಧ', Urology: 'ಮೂತ್ರಶಾಸ್ತ್ರ', Cardiology: 'ಹೃದಯ', Nutrition: 'ಪೌಷ್ಟಿಕತೆ', Orthopaedics: 'ಮೂಳೆ ಮತ್ತು ಕೀಲು', Pulmonology: 'ಶ್ವಾಸಕೋಶ', Ophthalmology: 'ಕಣ್ಣು', Paediatrics: 'ಮಕ್ಕಳ ವಿಭಾಗ', 'General medicine': 'ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ',

  // triage
  'What is troubling you?': 'ಏನು ತೊಂದರೆ?', 'Pick the closest one and we will show you who can help.': 'ಹತ್ತಿರದ್ದನ್ನು ಆರಿಸಿ. ಯಾರು ಸಹಾಯ ಮಾಡಬಹುದು ತೋರಿಸುತ್ತೇವೆ.', 'Is it an emergency?': 'ಇದು ತುರ್ತು ಪರಿಸ್ಥಿತಿಯೇ?', 'See the signs that cannot wait': 'ಕಾಯಲಾಗದ ಲಕ್ಷಣಗಳನ್ನು ನೋಡಿ', 'Type a word, like sleep or cramps': 'ಒಂದು ಪದ ಬರೆಯಿರಿ, ಉದಾ: ನಿದ್ರೆ',
  'These cannot wait': 'ಇವು ಕಾಯಲಾಗದು', 'Call 112': '112 ಗೆ ಕರೆ ಮಾಡಿ', 'Call an ambulance, 108': 'ಆಂಬ್ಯುಲೆನ್ಸ್‌ಗೆ ಕರೆ ಮಾಡಿ, 108', 'See a general doctor': 'ಸಾಮಾನ್ಯ ವೈದ್ಯರನ್ನು ನೋಡಿ', 'No match for that word': 'ಆ ಪದಕ್ಕೆ ಏನೂ ಸಿಗಲಿಲ್ಲ', 'Take a short self-check first': 'ಮೊದಲು ಚಿಕ್ಕ ಸ್ವಯಂ ಪರೀಕ್ಷೆ ಮಾಡಿ',

  'Chest pain, or pain spreading to the arm or jaw': 'ಎದೆ ನೋವು, ಅಥವಾ ತೋಳು, ದವಡೆಗೆ ಹರಡುವ ನೋವು', 'Struggling to breathe': 'ಉಸಿರಾಡಲು ಕಷ್ಟ', 'Face drooping, an arm gone weak, or slurred speech': 'ಮುಖ ಒಂದು ಕಡೆ ಜೋತುಬೀಳುವುದು, ತೋಳಿನ ಬಲ ಕುಂದುವುದು, ಅಥವಾ ಮಾತು ತೊದಲುವುದು', 'Fainting, or a fit': 'ಪ್ರಜ್ಞೆ ತಪ್ಪುವುದು, ಅಥವಾ ಫಿಟ್ಸ್',
  'Bleeding that soaks a pad in an hour': 'ಒಂದು ಗಂಟೆಯಲ್ಲಿ ಒಂದು ಪ್ಯಾಡ್ ಪೂರ್ತಿ ನೆನೆಯುವಷ್ಟು ರಕ್ತಸ್ರಾವ', 'In pregnancy: bleeding, severe headache, or the baby moving less': 'ಗರ್ಭಿಣಿಯಾಗಿದ್ದಾಗ: ರಕ್ತಸ್ರಾವ, ತೀವ್ರ ತಲೆನೋವು, ಅಥವಾ ಮಗುವಿನ ಚಲನೆ ಕಡಿಮೆಯಾಗುವುದು', 'Thoughts of ending your life, or of harming your baby': 'ಜೀವ ಕಳೆದುಕೊಳ್ಳುವ ಅಥವಾ ಮಗುವಿಗೆ ಹಾನಿ ಮಾಡುವ ಯೋಚನೆಗಳು',
  'Periods and hormones': 'ಮುಟ್ಟು ಮತ್ತು ಹಾರ್ಮೋನ್', 'Irregular, heavy or painful periods': 'ಅನಿಯಮಿತ, ಅತಿಯಾದ ಅಥವಾ ನೋವಿನ ಮುಟ್ಟು', 'PCOS or PCOD': 'PCOS ಅಥವಾ PCOD', 'Itching, discharge or pain in intimate areas': 'ಗುಪ್ತಾಂಗದಲ್ಲಿ ತುರಿಕೆ, ಸ್ರಾವ ಅಥವಾ ನೋವು', 'Trying to have a baby': 'ಮಗುವಿಗಾಗಿ ಪ್ರಯತ್ನ', 'Pregnancy care': 'ಗರ್ಭಿಣಿ ಆರೈಕೆ', 'Hot flushes, night sweats, periods stopping': 'ಮೈ ಬಿಸಿಯಾಗುವುದು, ರಾತ್ರಿ ಬೆವರು, ಮುಟ್ಟು ನಿಲ್ಲುವುದು',
  'Mind and mood': 'ಮನಸ್ಸು', 'Low, tearful or losing interest': 'ಬೇಸರ, ಅಳು, ಯಾವುದರಲ್ಲೂ ಆಸಕ್ತಿ ಇಲ್ಲ', 'Worry, panic or racing thoughts': 'ಆತಂಕ, ಗಾಬರಿ ಅಥವಾ ನಿಲ್ಲದ ಯೋಚನೆಗಳು', 'Not feeling like myself after a baby': 'ಹೆರಿಗೆಯ ನಂತರ ಮೊದಲಿನಂತೆ ಅನಿಸುತ್ತಿಲ್ಲ', 'Trouble sleeping': 'ನಿದ್ರೆಯ ತೊಂದರೆ', 'Exam or study pressure': 'ಪರೀಕ್ಷೆ ಅಥವಾ ಓದಿನ ಒತ್ತಡ', 'Something frightening that stays with me': 'ಮರೆಯಲಾಗದ ಭಯದ ಘಟನೆ',
  Body: 'ದೇಹ', 'Burning, leaking or going too often': 'ಮೂತ್ರದಲ್ಲಿ ಉರಿ, ಸೋರಿಕೆ ಅಥವಾ ಪದೇ ಪದೇ ಹೋಗುವುದು', 'Blood pressure, palpitations or breathlessness': 'ರಕ್ತದೊತ್ತಡ, ಎದೆ ಬಡಿತ ಅಥವಾ ಏದುಸಿರು', 'Weight, food or diabetes': 'ತೂಕ, ಆಹಾರ ಅಥವಾ ಮಧುಮೇಹ', 'Back, neck or joint pain': 'ಬೆನ್ನು, ಕುತ್ತಿಗೆ ಅಥವಾ ಕೀಲು ನೋವು', 'Cough, wheeze or asthma': 'ಕೆಮ್ಮು, ಉಬ್ಬಸ ಅಥವಾ ಅಸ್ತಮಾ', 'Eye pain or blurred vision': 'ಕಣ್ಣು ನೋವು ಅಥವಾ ಮಂಜಾದ ದೃಷ್ಟಿ',
  'A breast lump, pain or change': 'ಸ್ತನದಲ್ಲಿ ಗಂಟು, ನೋವು ಅಥವಾ ಬದಲಾವಣೆ', "My child's health or behaviour": 'ನನ್ನ ಮಗುವಿನ ಆರೋಗ್ಯ ಅಥವಾ ನಡವಳಿಕೆ', 'Fever, tiredness, or not sure': 'ಜ್ವರ, ಸುಸ್ತು, ಅಥವಾ ಏನೆಂದು ತಿಳಿಯದು', Wellness: 'ಸ್ವಾಸ್ಥ್ಯ', 'I would like Ayurveda': 'ಆಯುರ್ವೇದ ಬೇಕು', 'I would like Homeopathy': 'ಹೋಮಿಯೋಪತಿ ಬೇಕು', 'I want to start yoga': 'ಯೋಗ ಆರಂಭಿಸಬೇಕು', 'I want to rest and unwind': 'ವಿಶ್ರಾಂತಿ ಬೇಕು',

  // track
  'Your cycle': 'ನಿಮ್ಮ ಋತುಚಕ್ರ', 'Your pregnancy': 'ನಿಮ್ಮ ಗರ್ಭಧಾರಣೆ', Cycle: 'ಋತುಚಕ್ರ', Conceive: 'ಗರ್ಭಧಾರಣೆಗೆ', Weight: 'ತೂಕ', 'What to track': 'ಯಾವುದನ್ನು ದಾಖಲಿಸಬೇಕು', 'Set up your cycle': 'ಋತುಚಕ್ರ ಆರಂಭಿಸಿ', 'Add your last period date to see predictions.': 'ಮುಂದಿನ ದಿನಾಂಕ ತಿಳಿಯಲು ಕೊನೆಯ ಮುಟ್ಟಿನ ದಿನಾಂಕ ಸೇರಿಸಿ.', 'Add your last period': 'ಕೊನೆಯ ಮುಟ್ಟಿನ ದಿನ ಸೇರಿಸಿ',
  'Next period': 'ಮುಂದಿನ ಮುಟ್ಟು', 'Cycle length': 'ಋತುಚಕ್ರದ ಅವಧಿ', 'A prediction, not a promise. Cycles shift with stress, illness and travel.': 'ಇದು ಅಂದಾಜು ಮಾತ್ರ. ಒತ್ತಡ, ಅನಾರೋಗ್ಯ ಮತ್ತು ಪ್ರಯಾಣದಿಂದ ಬದಲಾಗಬಹುದು.', 'Log today': 'ಇಂದಿನದನ್ನು ದಾಖಲಿಸಿ', "Edit today's log": 'ಇಂದಿನ ದಾಖಲೆ ಬದಲಿಸಿ', 'For you': 'ನಿಮಗಾಗಿ', 'It started': 'ಶುರುವಾಗಿದೆ', 'Ask a doctor': 'ವೈದ್ಯರನ್ನು ಕೇಳಿ',
  'When did your last period start?': 'ಕೊನೆಯ ಮುಟ್ಟು ಯಾವಾಗ ಆರಂಭವಾಯಿತು?', 'Stress, illness and travel all do this. If you could be pregnant, a home test is reliable from about now.': 'ಒತ್ತಡ, ಅನಾರೋಗ್ಯ, ಪ್ರಯಾಣದಿಂದ ಹೀಗಾಗಬಹುದು. ಗರ್ಭಿಣಿ ಆಗಿರಬಹುದು ಎನಿಸಿದರೆ, ಈಗ ಮನೆಯಲ್ಲಿ ಪರೀಕ್ಷೆ ಮಾಡಿದರೆ ಸರಿಯಾದ ಫಲಿತಾಂಶ ಸಿಗುತ್ತದೆ.',
  Period: 'ಮುಟ್ಟು', Fertile: 'ಫಲವತ್ತಾದ ದಿನಗಳು', Predicted: 'ಅಂದಾಜು', 'Your moods': 'ನಿಮ್ಮ ಮನಸ್ಥಿತಿ', 'Week and month': 'ವಾರ ಮತ್ತು ತಿಂಗಳು', 'Right now': 'ಈ ಕ್ಷಣ', 'How was today': 'ಇಂದು ಹೇಗಿತ್ತು',

  // medicines
  Medicines: 'ಔಷಧಿಗಳು', Medicine: 'ಔಷಧಿ', 'Add a medicine': 'ಔಷಧಿ ಸೇರಿಸಿ', 'Dose (optional)': 'ಪ್ರಮಾಣ (ಬೇಕಿದ್ದರೆ)', 'When do you take it?': 'ಯಾವಾಗ ತೆಗೆದುಕೊಳ್ಳುತ್ತೀರಿ?', 'Another time': 'ಇನ್ನೊಂದು ಸಮಯ', 'Note (optional)': 'ಟಿಪ್ಪಣಿ (ಬೇಕಿದ್ದರೆ)', 'I no longer take this': 'ಇದನ್ನು ಈಗ ತೆಗೆದುಕೊಳ್ಳುತ್ತಿಲ್ಲ', 'No medicines yet': 'ಇನ್ನೂ ಔಷಧಿ ಸೇರಿಸಿಲ್ಲ',
  'All taken today': 'ಇಂದಿನ ಎಲ್ಲಾ ಔಷಧಿ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ', 'What you take': 'ನೀವು ತೆಗೆದುಕೊಳ್ಳುವ ಔಷಧಿ', 'Past medicines': 'ಹಿಂದಿನ ಔಷಧಿಗಳು', Stopped: 'ನಿಲ್ಲಿಸಲಾಗಿದೆ', 'Never change a prescribed dose without asking your doctor.': 'ವೈದ್ಯರನ್ನು ಕೇಳದೆ ಔಷಧಿಯ ಪ್ರಮಾಣ ಬದಲಿಸಬೇಡಿ.',

  // samadhana
  'Samadhana counselling': 'ಸಮಾಧಾನ ಆಪ್ತ ಸಲಹೆ', 'Book a free session': 'ಉಚಿತ ಭೇಟಿ ಕಾಯ್ದಿರಿಸಿ', 'How it goes': 'ಹೇಗೆ ನಡೆಯುತ್ತದೆ', 'Answer a few questions first': 'ಮೊದಲು ಕೆಲವು ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ', 'Stay anonymous': 'ಹೆಸರು ಹೇಳದೆ ಮಾತನಾಡಿ', 'The counsellor sees a nickname, not your name or number.': 'ಸಲಹೆಗಾರರಿಗೆ ನಿಮ್ಮ ಹೆಸರು, ಸಂಖ್ಯೆ ಕಾಣಿಸುವುದಿಲ್ಲ, ಅಡ್ಡಹೆಸರು ಮಾತ್ರ.', 'Need someone now?': 'ಈಗಲೇ ಯಾರಾದರೂ ಬೇಕೇ?',
  'Tell us a little, if you like': 'ಇಷ್ಟವಿದ್ದರೆ ಸ್ವಲ್ಪ ಹೇಳಿ', 'Ten minutes, in Kannada and English. Skip anything you want to.': 'ಹತ್ತು ನಿಮಿಷ, ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ. ಬೇಡದ್ದನ್ನು ಬಿಟ್ಟುಬಿಡಿ.', 'Pick a time': 'ಸಮಯ ಆರಿಸಿ', 'Video or chat. You can use a nickname.': 'ವಿಡಿಯೋ ಅಥವಾ ಚಾಟ್. ಅಡ್ಡಹೆಸರು ಬಳಸಬಹುದು.', Talk: 'ಮಾತನಾಡಿ', 'A trained counsellor listens first. You decide what happens next.': 'ತರಬೇತಿ ಪಡೆದ ಸಲಹೆಗಾರರು ಮೊದಲು ಕೇಳುತ್ತಾರೆ. ಮುಂದೇನು ಎಂದು ನೀವೇ ನಿರ್ಧರಿಸುತ್ತೀರಿ.',
  'Free, day and night, many languages': 'ಉಚಿತ, ಹಗಲು ರಾತ್ರಿ, ಹಲವು ಭಾಷೆಗಳಲ್ಲಿ', 'Emergency, 112': 'ತುರ್ತು, 112', 'If you or someone else is in danger': 'ನೀವು ಅಥವಾ ಬೇರೆಯವರು ಅಪಾಯದಲ್ಲಿದ್ದರೆ',
  'Free counselling from the Samadhana Center, a non-profit. For grief, family trouble, stress, or when things feel heavy and you are not sure why.': 'ಲಾಭರಹಿತ ಸಮಾಧಾನ ಕೇಂದ್ರದಿಂದ ಉಚಿತ ಆಪ್ತ ಸಲಹೆ. ಅಗಲಿಕೆಯ ನೋವು, ಕುಟುಂಬದ ಸಮಸ್ಯೆ, ಒತ್ತಡ, ಅಥವಾ ಕಾರಣ ತಿಳಿಯದೆ ಮನಸ್ಸು ಭಾರವಾದಾಗ.', 'What you share here goes to the counsellor you book, and nobody else at Amruni reads it.': 'ನೀವು ಇಲ್ಲಿ ಹೇಳುವುದು ನೀವು ಆರಿಸಿದ ಸಲಹೆಗಾರರಿಗೆ ಮಾತ್ರ. Amruni ಯಲ್ಲಿ ಬೇರೆ ಯಾರೂ ಓದುವುದಿಲ್ಲ.',

  // settings
  You: 'ನೀವು', 'Your profile': 'ನಿಮ್ಮ ವಿವರ', 'Your health': 'ನಿಮ್ಮ ಆರೋಗ್ಯ', "Conditions, reports and doctors' notes": 'ಕಾಯಿಲೆ, ವರದಿ ಮತ್ತು ವೈದ್ಯರ ಟಿಪ್ಪಣಿ', "Today's doses and reminders": 'ಇಂದಿನ ಔಷಧಿ ಮತ್ತು ನೆನಪೋಲೆ', 'Family and carers': 'ಕುಟುಂಬ ಮತ್ತು ಆರೈಕೆದಾರರು', 'Let someone help you': 'ಒಬ್ಬರ ಸಹಾಯ ಪಡೆಯಿರಿ', Insurance: 'ವಿಮೆ', 'For claim-ready receipts': 'ವಿಮೆಗೆ ಬೇಕಾದ ರಸೀದಿಗಳಿಗೆ',
  'Plan and payments': 'ಯೋಜನೆ ಮತ್ತು ಪಾವತಿ', 'Your plan': 'ನಿಮ್ಮ ಯೋಜನೆ', 'Orders and receipts': 'ಆರ್ಡರ್ ಮತ್ತು ರಸೀದಿ', App: 'ಆ್ಯಪ್', Language: 'ಭಾಷೆ', Appearance: 'ನೋಟ', Phone: 'ಫೋನ್‌ನಂತೆ', Light: 'ಬೆಳಕು', Dark: 'ಕತ್ತಲು', 'Simple Home': 'ಸರಳ ಮುಖಪುಟ', 'Bigger words, only what matters today': 'ದೊಡ್ಡ ಅಕ್ಷರ, ಇಂದು ಬೇಕಾದದ್ದು ಮಾತ್ರ',
  'App lock': 'ಆ್ಯಪ್ ಲಾಕ್', 'Fingerprint, face or phone PIN to open': 'ತೆರೆಯಲು ಬೆರಳಚ್ಚು, ಮುಖ ಅಥವಾ ಫೋನ್ PIN', Notifications: 'ಸೂಚನೆಗಳು', 'Privacy and help': 'ಗೌಪ್ಯತೆ ಮತ್ತು ಸಹಾಯ', Consents: 'ಒಪ್ಪಿಗೆಗಳು', 'What you have agreed to': 'ನೀವು ಒಪ್ಪಿರುವುದು', 'Your data': 'ನಿಮ್ಮ ಮಾಹಿತಿ', 'Download a copy or close your account': 'ಪ್ರತಿ ಪಡೆಯಿರಿ ಅಥವಾ ಖಾತೆ ಮುಚ್ಚಿ',
  'Help and feedback': 'ಸಹಾಯ ಮತ್ತು ಅನಿಸಿಕೆ', 'About Amruni': 'Amruni ಬಗ್ಗೆ', 'Sign out': 'ಸೈನ್ ಔಟ್', 'Sign out of this phone?': 'ಈ ಫೋನ್‌ನಿಂದ ಸೈನ್ ಔಟ್ ಮಾಡಬೇಕೇ?', 'Stay signed in': 'ಹೀಗೇ ಇರಲಿ', 'Everything saved to your account stays safe. Unfinished forms on this phone and your reminders are removed.': 'ಖಾತೆಯಲ್ಲಿ ಉಳಿಸಿದ್ದೆಲ್ಲ ಸುರಕ್ಷಿತವಾಗಿರುತ್ತದೆ. ಈ ಫೋನ್‌ನಲ್ಲಿರುವ ಅರ್ಧ ತುಂಬಿದ ಅರ್ಜಿಗಳು ಮತ್ತು ನೆನಪೋಲೆಗಳು ಹೋಗುತ್ತವೆ.',
};

/** Phrases with a number or a name in them. `{1}` is the first captured part; it is translated too if it is in the list above. */
export const KN_PATTERNS: [RegExp, string][] = [
  [/^Hold the button\. Your (\d+) contacts? will get an SMS with your location\.$/, 'ಗುಂಡಿಯನ್ನು ಒತ್ತಿ ಹಿಡಿಯಿರಿ. ನೀವಿರುವ ಸ್ಥಳದೊಂದಿಗೆ {1} ಸಂಪರ್ಕಕ್ಕೆ SMS ಹೋಗುತ್ತದೆ.'],
  [/^Your messages app is open with the alert written for (\d+) contacts?\. Tap Send there to deliver it\.$/, '{1} ಸಂಪರ್ಕಕ್ಕೆ ಸಂದೇಶ ಬರೆದು ಮೆಸೇಜ್ ಆ್ಯಪ್ ತೆರೆದಿದೆ. ಕಳುಹಿಸಲು ಅಲ್ಲಿ Send ಒತ್ತಿ.'],
  [/^Your messages app opens with the alert written for (\d+) contacts?\.$/, '{1} ಸಂಪರ್ಕಕ್ಕೆ ಸಂದೇಶ ಬರೆದು ಮೆಸೇಜ್ ಆ್ಯಪ್ ತೆರೆಯುತ್ತದೆ.'],
  [/^Upcoming \((\d+)\)$/, 'ಮುಂಬರುವ ({1})'], [/^(\d+) (?:person|people)$/, '{1} ಜನ'], [/^Show (\d+)$/, '{1} ತೋರಿಸಿ'], [/^Show all (\d+)$/, 'ಎಲ್ಲಾ {1} ತೋರಿಸಿ'], [/^(\d+) available$/, '{1} ಲಭ್ಯ'],
  [/^Next: (Today|Tomorrow), (.+)$/, 'ಮುಂದಿನದು: {1}, {2}'], [/^Day (\d+)$/, 'ದಿನ {1}'], [/^(\d+) days$/, '{1} ದಿನ'], [/^(\d+) days? late$/, '{1} ದಿನ ತಡ'], [/^(\d+) medicines? to take$/, '{1} ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳಬೇಕು'], [/^(\d+) moments? logged today$/, 'ಇಂದು {1} ಬಾರಿ ದಾಖಲಿಸಿದ್ದೀರಿ'],
  [/^Didn't get it\? Resend in (.+)$/, 'ಬರಲಿಲ್ಲವೇ? {1} ನಂತರ ಮತ್ತೆ ಕಳುಹಿಸಿ'], [/^Your health profile is (\d+)% filled\. Doctors read it before your visit\.$/, 'ನಿಮ್ಮ ಆರೋಗ್ಯ ವಿವರ {1}% ತುಂಬಿದೆ. ಭೇಟಿಗೆ ಮೊದಲು ವೈದ್ಯರು ಇದನ್ನು ಓದುತ್ತಾರೆ.'],
];
