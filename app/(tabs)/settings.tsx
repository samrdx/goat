import { Redirect } from 'expo-router';

/** Ajustes moved into the Más tab; the old route keeps working for saved links. */
export default function SettingsRedirect() {
  return <Redirect href="/more" />;
}
