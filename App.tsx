import { requireNativeModule } from 'expo';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Button, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

// Read what the native side has stored, to see whether "disable" took effect.
const ServerRegistration = requireNativeModule<{
  getRegistrationInfoAsync(): Promise<string | null>;
}>('NotificationsServerRegistrationModule');

function describe(error: unknown) {
  const e = error as { code?: string; message?: string };
  return `REJECTED ${e.code ?? ''}\n${e.message ?? String(error)}`;
}

export default function App() {
  const [lines, setLines] = useState<string[]>([]);
  const log = (line: string) => {
    console.log(`[repro] ${line}`);
    setLines((prev) => [...prev, line]);
  };

  const stored = async () => log(`stored: ${JSON.stringify(await ServerRegistration.getRegistrationInfoAsync())}`);

  const call = async (enabled: boolean) => {
    try {
      await Notifications.setAutoServerRegistrationEnabledAsync(enabled);
      log(`setAutoServerRegistrationEnabledAsync(${enabled}): resolved`);
    } catch (error) {
      log(`setAutoServerRegistrationEnabledAsync(${enabled}): ${describe(error)}`);
    }
    await stored();
  };

  // Runs once at launch so a screenshot shows the whole sequence: false, true, false.
  useEffect(() => {
    (async () => {
      log(`${Platform.OS} ${Platform.Version}`);
      await stored();
      await call(false);
      await call(true);
      await call(false);
      log('done');
    })();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.buttons}>
        <Button title="Call with false" onPress={() => call(false)} />
        <Button title="Call with true" onPress={() => call(true)} />
      </View>
      <ScrollView style={styles.log}>
        <Text testID="log" style={styles.text}>{lines.join('\n')}</Text>
      </ScrollView>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 70, paddingHorizontal: 16 },
  buttons: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 12 },
  log: { flex: 1 },
  text: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 12 },
});
