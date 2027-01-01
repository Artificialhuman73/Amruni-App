import { Sheet } from '@/ui/Sheet';
import { Press } from '@/ui/Press';
import { useState } from 'react';
import { View } from 'react-native';
import { usePreventRemove, useNavigation, useRouter } from 'expo-router';
import { Fold, Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Surface';
import { Chip, Field, Segmented } from '@/ui/Controls';
import { Button } from '@/ui/Button';
import { BirthDate } from '@/ui/BirthDate';
import { useSnackbar } from '@/ui/Snackbar';
import { PhotoAvatar } from '@/features/profile/PhotoAvatar';
import { bmiBand, bmiOf, PICKS } from '@/features/profile/fields';
import { useApp } from '@/store/app';
import { whoOf } from '@/lib/who';
import { draftDob } from '@/store/onboarding';
import { ageFromDob, fmt } from '@/lib/dates';
import { isDialable } from '@/lib/phone';
import { PickError, pickPhoto } from '@/lib/pickFile';
import { fittingStage, stageLabel, stagesFor, type Gender, type Stage } from '@/lib/lifeStage';
import { confirm } from '@/lib/haptics';
import type { Profile } from '@/services/endpoints';

import { Image } from 'expo-image';

const num = (s: string) => { const n = Number(s.replace(',', '.')); return s.trim() && Number.isFinite(n) ? n : undefined; };
const between = (n: number | undefined, lo: number, hi: number) => n === undefined || (n >= lo && n <= hi);

function Pick({ label, options, value, onChange }: { label: string; options: readonly string[]; value?: string | null; onChange: (v: string | undefined) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Text variant="label" weight="bold">{label}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => <Chip key={o} role="radio" label={o} selected={value === o} onPress={() => onChange(value === o ? undefined : o)} />)}
      </View>
    </View>
  );
}

/** FR-PAT-002. One page, saved together: a half-typed height never reaches the record. */
export default function ProfileScreen() {
  const router = useRouter();
  const nav = useNavigation();
  const snack = useSnackbar();
  const app = useApp();
  const [p, setP] = useState<Profile>(app.profile);
  const [name, setName] = useState(app.user.name ?? '');
  const [raw, setRaw] = useState(() => { const [y = '', m = '', d = ''] = (app.user.dob ?? '').split('-'); return { d, m, y }; });
  const dob = draftDob({ day: raw.d, month: raw.m, year: raw.y });
  const [blood, setBlood] = useState(app.health.bloodGroup);
  const [height, setHeight] = useState(p.heightCm ? String(p.heightCm) : '');
  const [weight, setWeight] = useState(p.weightKg ? String(p.weightKg) : '');
  const [sleep, setSleep] = useState(p.sleepHours != null ? String(p.sleepHours) : '');
  const [tried, setTried] = useState(false);
  const [open, setOpen] = useState<string[]>([]);
  const fold = (id: string) => ({ open: open.includes(id), onToggle: () => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id])) });
  const [birth, setBirth] = useState(!app.user.dob);
  const [picked, setPicked] = useState<Stage | null>(app.prefs.stage);
  // Who this page describes as it stands, before it is saved.
  const now = whoOf(p, dob ?? app.user.dob, picked);
  const stage = fittingStage(picked, now);
  const set = (x: Partial<Profile>) => setP((v) => ({ ...v, ...x }));

  const h = num(height); const w = num(weight); const sl = num(sleep);
  const profileAge = ageFromDob(dob);
  const err = {
    name: name.trim().length < 2 ? 'Enter a name of at least two letters.' : null,
    dob: !dob ? 'Enter a full date of birth.' : profileAge == null || profileAge < 10 || profileAge > 110 ? 'Enter a date of birth for ages 10 to 110.' : null,
    email: p.email && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(p.email) ? 'This email looks incomplete.' : null,
    height: !between(h, 50, 250) || (height && h === undefined) ? 'Enter a height between 50 and 250 cm.' : null,
    weight: !between(w, 10, 350) || (weight && w === undefined) ? 'Enter a weight between 10 and 350 kg.' : null,
    sleep: !between(sl, 0, 24) || (sleep && sl === undefined) ? 'Enter hours between 0 and 24.' : null,
    ephone: p.emergencyPhone && !isDialable(p.emergencyPhone) ? 'Enter a full mobile number.' : null,
  };
  const bad = Object.values(err).some(Boolean);
  const bmi = err.height || err.weight ? null : bmiOf(h, w);
  const show = (e: string | null) => (tried ? e : null);

  const photo = async () => {
    try { const r = await pickPhoto({ square: true, quality: 0.2, max: 480_000 }); if (r) set({ photo: r.data }); }
    catch (e) { snack.show(e instanceof PickError ? e.message : 'That photo could not be opened.'); }
  };

  // A long page: going back by mistake must not throw away what was typed.
  const typed = JSON.stringify([p, name, raw, blood ?? null, height, weight, sleep, picked]);
  const [first] = useState(typed);
  const [guard, setGuard] = useState(true);
  const [leave, setLeave] = useState<(() => void) | null>(null);
  usePreventRemove(guard && typed !== first, ({ data }) => setLeave(() => () => { setGuard(false); requestAnimationFrame(() => nav.dispatch(data.action)); }));

  const save = () => {
    setTried(true);
    if (bad) {
      // A mistake inside a closed part would be impossible to find.
      setOpen((o) => [...new Set([...o, ...(err.email ? ['contact'] : []), ...(err.ephone ? ['emergency'] : []), ...(err.sleep ? ['habits'] : [])])]);
      if (err.dob) setBirth(true);
      snack.show('A few details need another look.'); return;
    }
    app.patchUser({ name: name.trim(), dob });
    // One save for all of it. A stage that cannot apply after this change is replaced, so Home never shows the wrong care.
    app.patchProfile({ ...p, heightCm: h, weightKg: w, sleepHours: sl, stage });
    if (blood !== app.health.bloodGroup) app.patchHealth({ bloodGroup: blood ?? null });
    if (stage !== app.prefs.stage) app.patchPrefs({ stage });
    if (!now.cycles) app.patchSettings({ pregnancyMode: false, conceiveMode: false });
    else if (stage !== app.prefs.stage) app.patchSettings({ pregnancyMode: stage === 'pregnancy' });
    confirm();
    snack.show('Profile saved.');
    setGuard(false);
    requestAnimationFrame(() => router.back());
  };

  const stages = stagesFor(p.gender, now.age, now.cycles);
  return (
    <Page title="Your profile" intro="Only you, and doctors you share with, see this." gap={24} footer={<Button label="Save" onPress={save} />}>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Press accessibilityRole="button" accessibilityLabel="Change photo" onPress={photo}>
          {p.photo === app.profile.photo ? <PhotoAvatar size={96} /> : <Preview uri={p.photo} />}
        </Press>
        <View style={{ flexDirection: 'row' }}>
          <Button label={p.photo ? 'Change photo' : 'Add a photo'} variant="text" size="sm" onPress={photo} />
          {p.photo ? <Button label="Remove" variant="text" size="sm" onPress={() => set({ photo: undefined })} /> : null}
        </View>
      </View>

      <Section title="About you">
        <Field label="Name" value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" error={show(err.name)} />
        <View style={{ gap: 8 }}><Text variant="label" weight="bold">Date of birth</Text>{birth ? <BirthDate raw={raw} onRaw={setRaw} /> : <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text variant="bodyLg">{dob ? `${fmt(dob, { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}</Text><Button label="Change" accessibilityLabel="Change date of birth" variant="text" size="sm" onPress={() => setBirth(true)} /></View>}</View>
        {show(err.dob) ? <Text variant="bodySm" color="alert">{err.dob}</Text> : null}
        <View style={{ gap: 8 }}>
          <Text variant="label" weight="bold">Gender</Text>
          <Segmented<Gender> label="Gender" value={p.gender ?? null} onChange={(gender) => set({ gender, periods: gender === 'male' ? 'never' : p.periods === 'never' ? undefined : p.periods })} options={[{ id: 'female', label: 'Female' }, { id: 'male', label: 'Male' }, { id: 'other', label: 'Other' }]} />
        </View>
        {p.gender !== 'male' ? (
          <View style={{ gap: 8 }}>
            <Text variant="label" weight="bold">Periods</Text>
            <Segmented label="Periods" value={p.periods ?? null} onChange={(periods) => set({ periods })} options={[{ id: 'yes', label: 'Yes' }, { id: 'stopped', label: 'Stopped' }, { id: 'never', label: 'Not for me' }]} />
          </View>
        ) : null}
        <View style={{ gap: 8 }}>
          <Text variant="label" weight="bold">Life stage</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {stages.map((s) => <Chip key={s.id} label={stageLabel(s.id)} role="radio" selected={stage === s.id} onPress={() => setPicked(s.id)} />)}
          </View>
        </View>
      </Section>

      <Section title="Body">
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><Field label="Height (cm)" value={height} onChangeText={setHeight} keyboardType="decimal-pad" placeholder="160" error={height ? err.height : null} /></View>
          <View style={{ flex: 1 }}><Field label="Weight (kg)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="58" error={weight ? err.weight : null} /></View>
        </View>
        {bmi ? (
          <Card padded={14}>
            <Text variant="body" weight="bold">{`BMI ${bmi}`}</Text>
            <Text variant="bodySm" color="inkMuted">{`${bmiBand(bmi)} for Indian adults. It is one number, not a verdict: ${now.cycles ? 'muscle, pregnancy and age' : 'muscle and age'} change it.`}</Text>
          </Card>
        ) : null}
        <Pick label="Blood group" options={PICKS.bloodGroup} value={blood ?? undefined} onChange={(b) => setBlood(b ?? null)} />
      </Section>

      <Text variant="bodySm" color="inkMuted">The rest is optional. Add what you like, when you like.</Text>
      <View style={{ gap: 12, marginTop: -10 }}>
      <Fold title="Contact" line="Email and address" {...fold('contact')}>
        <Field label="Email" value={p.email ?? ''} onChangeText={(email) => set({ email: email.trim() })} keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={p.email && tried ? err.email : null} />
        <Field label="Address" value={p.address ?? ''} onChangeText={(address) => set({ address })} multiline />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><Field label="City" value={p.city ?? ''} onChangeText={(city) => set({ city })} autoCapitalize="words" /></View>
          <View style={{ flex: 1 }}><Field label="State" value={p.state ?? ''} onChangeText={(state) => set({ state })} autoCapitalize="words" /></View>
        </View>
        <Field label="Country" value={p.country ?? ''} onChangeText={(country) => set({ country })} autoCapitalize="words" placeholder="India" />
      </Fold>
      <Fold title="Emergency contact" line="Who a doctor should call" {...fold('emergency')}>
        <Text variant="bodySm" color="inkMuted">Doctors see this if they need to reach someone. SOS alerts have their own list.</Text>
        <Field label="Name" value={p.emergencyName ?? ''} onChangeText={(emergencyName) => set({ emergencyName })} autoCapitalize="words" />
        <Field label="Mobile number" value={p.emergencyPhone ?? ''} onChangeText={(emergencyPhone) => set({ emergencyPhone })} keyboardType="phone-pad" error={p.emergencyPhone && tried ? err.ephone : null} />
        <Pick label="Who are they to you?" options={PICKS.relation} value={p.emergencyRelation} onChange={(emergencyRelation) => set({ emergencyRelation })} />
      </Fold>
      <Fold title="Work and study" line="Occupation, marital status" {...fold('work')}>
        <Pick label="Marital status" options={PICKS.maritalStatus} value={p.maritalStatus} onChange={(maritalStatus) => set({ maritalStatus })} />
        <Field label="Occupation" value={p.occupation ?? ''} onChangeText={(occupation) => set({ occupation })} />
        <Chip label="I am a student" selected={!!p.student} onPress={() => set({ student: !p.student })} />
        {p.student ? <Field label="School or college" value={p.institution ?? ''} onChangeText={(institution) => set({ institution })} /> : null}
      </Fold>
      <Fold title="Everyday habits" line="Food, sleep, activity, stress" {...fold('habits')}>
        <Pick label="Activity" options={PICKS.activity} value={p.activity} onChange={(activity) => set({ activity })} />
        <Pick label="Food" options={PICKS.diet} value={p.diet} onChange={(diet) => set({ diet })} />
        <Field label="Sleep on most nights (hours)" value={sleep} onChangeText={setSleep} keyboardType="decimal-pad" placeholder="7" error={sleep ? err.sleep : null} />
        <Pick label="Snoring" options={PICKS.snoring} value={p.snoring} onChange={(snoring) => set({ snoring })} />
        <Pick label="Smoking or tobacco" options={PICKS.smoking} value={p.smoking} onChange={(smoking) => set({ smoking })} />
        <Pick label="Alcohol" options={PICKS.alcohol} value={p.alcohol} onChange={(alcohol) => set({ alcohol })} />
        <View style={{ gap: 8 }}>
          <Text variant="label" weight="bold">Stress these days, from 1 to 5</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>{[1, 2, 3, 4, 5].map((n) => <Chip key={n} label={String(n)} selected={p.stress === n} onPress={() => set({ stress: p.stress === n ? undefined : n })} style={{ flex: 1 }} />)}</View>
        </View>
        <Pick label="Losing strength or muscle" options={PICKS.muscleLoss} value={p.muscleLoss} onChange={(muscleLoss) => set({ muscleLoss })} />
      </Fold>
      <Fold title="Medical background" line="Family illnesses, surgeries" {...fold('medical')}>
        <Field label="Illnesses in your family" value={p.familyHistory ?? ''} onChangeText={(familyHistory) => set({ familyHistory })} multiline placeholder="Diabetes, thyroid, heart, cancer" />
        <Field label="Surgeries" value={p.surgeries ?? ''} onChangeText={(surgeries) => set({ surgeries })} multiline placeholder="What and roughly when" />
        <Field label="Hospital stays" value={p.hospitalisations ?? ''} onChangeText={(hospitalisations) => set({ hospitalisations })} multiline />
        <Field label="Anything you depend on or want to cut down" value={p.addictions ?? ''} onChangeText={(addictions) => set({ addictions })} multiline hint="Tobacco, alcohol, tablets, screens. Only your doctor reads this." />
      </Fold>
      </View>
      <Sheet visible={!!leave} onClose={() => setLeave(null)} title="Leave without saving?">
        <View style={{ gap: 10 }}>
          <Text variant="body" color="inkMuted">Your changes to this page will be lost.</Text>
          <Button label="Keep editing" onPress={() => setLeave(null)} />
          <Button label="Leave" variant="outlined" size="md" onPress={() => leave?.()} />
        </View>
      </Sheet>
    </Page>
  );
}
function Preview({ uri }: { uri?: string }) {
  return uri ? <Image source={{ uri }} style={{ width: 96, height: 96, borderRadius: 48 }} accessibilityLabel="Your new photo" /> : <PhotoAvatarBlank />;
}
function PhotoAvatarBlank() {
  const name = useApp((s) => s.user.name);
  return <View style={{ width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' }}><Text variant="displayLg" color="brand">{(name || 'A')[0].toUpperCase()}</Text></View>;
}
