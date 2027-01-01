import { Alert, Linking } from 'react-native';

/** Leave dialing and delivery to the system. Always show the destination on failure. */
export async function openExternal(url: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch {
    const call = url.startsWith('tel:');
    Alert.alert(call ? 'Could not open the phone app' : 'Could not open the link',
      call ? 'Dial this number manually: ' + url.slice(4) : url,
      [{ text: 'Close', style: 'cancel' }, { text: 'Try again', onPress: () => void openExternal(url) }]);
  }
}
