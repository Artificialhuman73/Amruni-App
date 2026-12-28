/** Public addresses. The care page opens in a browser because the helper may not have the app. */
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL ?? 'https://harmonybliss.amruni.com').replace(/\/$/, '');
export const careUrl = (token: string) => `${WEB_URL}/care/${token}`;
