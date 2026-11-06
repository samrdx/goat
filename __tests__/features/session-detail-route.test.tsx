import { render, screen } from '@testing-library/react-native';
import SessionRoute from '../../app/session/[id]';

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'session-42' }),
}));

jest.mock('@/features/session-detail/session-detail-screen', () => ({
  SessionDetailScreen: ({ sessionId }: { sessionId: string }) => {
    const { Text: MockText } = require('react-native');
    return <MockText testID="screen-session-id">{sessionId}</MockText>;
  },
}));

describe('app/session/[id]', () => {
  it('passes the id segment to the detail screen', async () => {
    await render(<SessionRoute />);

    expect(screen.getByTestId('screen-session-id')).toHaveTextContent('session-42');
  });
});
