import type { Article } from '@/services/endpoints';
/**
 * A starter shelf, written in-house from widely agreed advice. Nobody clinical
 * has reviewed it yet and every page says so. Anything the clinic publishes on
 * the server appears first, with its reviewer's name.
 * Blank line = new paragraph; a line starting with # is a heading; - is a point.
 */
export type Read = Article & { topic: string; cycles?: boolean; minAge?: number };
const a = (id: string, topic: string, title: string, summary: string, minutes: number, body: string, x: Partial<Read> = {}): Read => ({ id, topic, title, summary, minutes, body, author: 'Amruni team', ...x });
export const SHELF: Read[] = [
  a('postnatal', 'After a baby', 'Baby blues, or something more?', 'How long it lasts tells you a lot', 3, `Most new mothers feel tearful in the first two weeks. Hormones fall fast, sleep disappears, and everything is new. This is often called the baby blues, and it passes.

# When it is more
Postnatal depression lasts longer than two weeks, or gets heavier. It affects about 1 in 5 mothers. It can start any time in the first year.

- Sleep that will not come, even when the baby sleeps
- Constant worry about the baby
- Guilt, or feeling you are not a good mother
- Crying without knowing why
- Pulling away from people
- Feeling distant from the baby

# What helps
It is treatable. Talking therapy works, and there are medicines that many mothers take while breastfeeding. A doctor will help you choose.

Tell one person exactly how it is. Let someone else hold the baby while you sleep.

# Go now
Thoughts of harming yourself or your baby, confusion, or seeing and hearing things need a hospital straight away. Call 112.`, { cycles: true, stages: ['postnatal', 'pregnancy'] }),
  a('menopause', 'Menopause', 'Eight changes nobody warned you about', 'Hormones, not your fault', 3, `Menopause is the point a year after your last period. The years before it, perimenopause, are when most of the changes come. For many women in India it starts in the mid-forties.

# What can happen
- Hot flushes and night sweats
- Broken sleep
- Anxiety or a short temper
- Brain fog
- Joint pain and tiredness
- Low mood
- Dryness, or pain during sex
- Feeling alone in it

# What helps
There are good treatments. Hormone therapy is right for some women and not for others, so it needs a conversation with a gynaecologist. There are options without hormones too.

Cooler rooms, cotton, less caffeine and alcohol, regular exercise and strength work all help. So does telling your family.

# See a doctor soon
Any bleeding a year or more after your last period should be checked, even spotting.`, { cycles: true, stages: ['perimenopause', 'menopause'] }),
  a('period-normal', 'Periods', 'What counts as a normal period?', 'A wide range is fine. These are not.', 3, `Cycles between 21 and 35 days are common in adults, and bleeding for two to seven days. A few days' change from month to month is ordinary. In the first years after periods begin, cycles are often irregular.

# Worth a visit
- Soaking a pad or more every hour, or clots larger than a coin
- Pain that keeps you from school or work
- Bleeding between periods or after sex
- No period for three months, when you are not pregnant
- Periods that have not started by 15

# For the cramps
Warmth, gentle movement and rest help many people. If you use a painkiller, follow the packet and ask a pharmacist, above all if you have asthma, ulcers or kidney trouble.`, { cycles: true, stages: ['adolescence', 'reproductive'] }),
  a('pcos', 'Periods', 'PCOS, without the myths', 'Common, manageable, and not caused by you', 3, `PCOS is a hormone condition. Periods may be far apart, hair may grow on the face or body, and skin may break out. Some people gain weight easily and many do not.

# Three myths
- “You cannot have children.” Many people with PCOS do, some with help.
- “You must be overweight.” You need not be.
- “It goes away if you lose weight.” It does not go away, though steady food, sleep and movement ease it for many.

# Finding out
A doctor puts together your periods, an examination, blood tests and sometimes a scan. No single test decides it, and no app can.

# Looking after yourself
PCOS raises the chance of diabetes, so a sugar test every so often is sensible. Low mood is common with it too, and deserves the same care.`, { cycles: true, stages: ['adolescence', 'reproductive'] }),
  a('leaks', 'Body', 'Leaking urine is common, and treatable', 'After birth, at menopause, or any time', 2, `Leaking when you cough, laugh or lift, or not reaching the toilet in time, happens to a great many people. It is common. It is not something you have to live with.

# What helps
- Pelvic floor exercises, done correctly and daily for about three months
- Emptying your bladder without straining
- Less tea, coffee and cola if urgency is the problem
- Pads made for urine, which work better than period pads

A pelvic-floor physiotherapist can check that you are using the right muscles.

# See a doctor
If it does not improve, if there is burning, blood or fever, or if you feel something coming down.`),
  a('anxiety', 'Mind', 'When worry takes over', 'What is happening, and one thing to try now', 2, `Worry is your body's alarm. Sometimes the alarm keeps ringing after the danger has gone. Your heart races, your stomach turns, and sleep will not come.

# Try this now
Breathe in for four counts and out for six. Do it ten times. The long breath out tells your body it can stand down.

Then name five things you can see, four you can touch, three you can hear.

# When to get help
If worry is there on most days for weeks, or it stops you doing ordinary things, a counsellor or doctor can help. Talking therapy works well for anxiety.

Chest pain that is new, or spreads to the arm or jaw, is not something to breathe through. Call 112.`),
  a('low-mood', 'Mind', 'Sad, or depressed?', 'Two weeks is a useful line', 3, `Sadness comes and goes, and usually has a reason. Depression stays. If low mood or loss of interest is there most of the day, nearly every day, for two weeks, please talk to someone.

# It does not always look sad
It can look like anger, tiredness, aches, drinking more, or going quiet. Many men notice those first.

# What helps
Talking therapy, medicines, or both. Most people get better. While you wait, keep one small plan a day, some daylight, and one person who knows.

# If life does not feel worth it
Call Tele-MANAS on 14416, any hour, free. In danger, call 112.`),
  a('sleep', 'Mind', 'Sleep, repaired in small steps', 'Start with the morning', 2, `Most sleep advice is about the night. Start with the morning: get up at the same time every day, and get some daylight soon after.

- Last tea or coffee by early afternoon
- Phone out of the bedroom
- If you lie awake for twenty minutes, get up, sit somewhere dim, and go back when you are sleepy
- Keep naps short and before three

# See a doctor
If you snore loudly and wake unrefreshed, if someone has seen you stop breathing, or if poor sleep has gone on for more than a month.`),
  a('bp', 'Body', 'Blood pressure in plain words', 'Most people feel nothing at all', 2, `High blood pressure rarely gives any sign, so the only way to know is to measure it. From 30 onward, once a year is sensible. More often if it runs in your family, or during pregnancy.

# Measuring at home
Sit for five minutes. Feet flat, back supported, arm at heart level. Take two readings and write both down.

Readings at or above 140/90 on different days need a doctor. Above 180/120 needs one today, and if there is chest pain, breathlessness, weakness or a severe headache, call 112.

# What lowers it
Less salt, more walking, less alcohol, no tobacco, and taking tablets every day, even when you feel well.`, { minAge: 30, stages: ['midlife', 'ageing', 'menopause'] }),
  a('bones', 'Body', 'Strong bones after 45', 'Three habits, starting now', 2, `Bones thin faster after menopause, and in men later in life. Nobody feels it happening. The first sign can be a break.

- Load them: stairs, brisk walks, and simple strength work twice a week
- Feed them: ragi, curd, milk, sesame, greens, and enough protein
- Some sun on the skin, and vitamin D if a test shows you are low

# Ask for a check
If you have broken a bone after a small fall, taken steroid tablets for months, or your parent broke a hip, ask a doctor about a bone density scan.`, { minAge: 40, stages: ['menopause', 'perimenopause', 'midlife', 'ageing'] }),
  a('exams', 'Mind', 'Studying without breaking', 'For exam weeks', 2, `Memory is made while you sleep, so an extra hour in bed is worth more than an extra hour at the desk the night before.

- Study in blocks of twenty-five minutes with five off
- Test yourself, which works better than reading again
- Phone in another room
- Eat before you start

# On the day
Feet on the floor. In for four, out for six, five times. Do the question you know first.

# If it is too much
If you cannot sleep, cannot eat, or it feels hopeless, tell someone today. Samadhana counselling is free here, and Tele-MANAS on 14416 answers all night.`, { stages: ['adolescence', 'youth'] }),
];
export const blocks = (body: string): { kind: 'h' | 'p' | 'li'; text: string }[] => body.split('\n').map((l) => l.trim()).filter(Boolean)
  .map((l) => (l.startsWith('# ') ? { kind: 'h' as const, text: l.slice(2) } : l.startsWith('- ') ? { kind: 'li' as const, text: l.slice(2) } : { kind: 'p' as const, text: l }));
