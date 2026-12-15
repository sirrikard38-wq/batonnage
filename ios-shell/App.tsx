// Bâtonnage za iPhone: prava aplikacija koja prikazuje web aplikaciju s GitHub Pagesa.
// Svaka nova verzija objavljena na webu odmah je i ovdje, bez nove instalacije.
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { MotionWebView } from './modules/motion-webview';

const APP_URL = 'https://sirrikard38-wq.github.io/batonnage/';

export default function App() {
  return (
    <View style={{ flex: 1, backgroundColor: '#140B14' }}>
      <StatusBar style="light" />
      <MotionWebView url={APP_URL} style={{ flex: 1 }} />
    </View>
  );
}
