import { useRouter } from 'expo-router';
import { Page } from '@/ui/Page';
import { EmptyState } from '@/ui/Feedback';
import { MapPin } from '@/ui/icons';

/** An old link, or a mistyped one. */
export default function NotFound() {
  const router = useRouter();
  return <Page title=""><EmptyState icon={MapPin} title="This page is not here" body="The link may be old. Everything else is where you left it." action="Go to Home" onAction={() => router.replace('/')} /></Page>;
}
