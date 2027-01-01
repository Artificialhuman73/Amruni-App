import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, View, type ViewProps } from 'react-native';

/** Android may already resize the window. Reserve only the remaining overlap. */
export function KeyboardSpace({ children, style, ...props }: ViewProps) {
  const frame = useRef<ComponentRef<typeof View>>(null);
  const [bottom, setBottom] = useState(0);
  const measure = () => {
    if (Platform.OS !== 'android') return;
    frame.current?.measureInWindow((_x, y, _w, h) => {
      const top = Keyboard.metrics()?.screenY;
      setBottom(top == null ? 0 : Math.max(0, Math.min(h, y + h - top)));
    });
  };
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', measure);
    const hide = Keyboard.addListener('keyboardDidHide', () => setBottom(0));
    return () => { show.remove(); hide.remove(); };
  }, []);
  if (Platform.OS !== 'android') return <KeyboardAvoidingView {...props} behavior="padding" style={style}>{children}</KeyboardAvoidingView>;
  return <View {...props} ref={frame} collapsable={false} onLayout={measure} style={[style, { paddingBottom: bottom }]}>{children}</View>;
}
