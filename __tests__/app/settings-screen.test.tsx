import { render } from '@testing-library/react-native';
import SettingsRoute from '../../app/(tabs)/settings';

const mockRedirect = jest.fn();
jest.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
}));

// Ajustes became Más (see more-screen.test.tsx); the old route must not dead-end.
describe('legacy /settings route', () => {
  it('redirects to the Más tab', async () => {
    await render(<SettingsRoute />);
    expect(mockRedirect).toHaveBeenCalledWith('/more');
  });
});
