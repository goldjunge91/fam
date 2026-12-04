import { render, screen } from '@testing-library/react-native';
import DummyReceiptScreenRoute from '@/app/settings/dev/dummy-receipt-screen';

let mockHasAccess = true;

jest.mock('expo-router', () => {
  const { Text } = require('react-native');
  return {
    Redirect: ({ href }: { href: string }) => <Text>{`Redirect: ${href}`}</Text>,
  };
});

jest.mock('@/features/ocr/capture/receipt-scanner-screen', () => {
  const { Text } = require('react-native');
  return {
    ReceiptScannerScreen: () => <Text>ReceiptScannerScreen</Text>,
  };
});

jest.mock('@/hooks/use-dev-tools-access', () => ({
  useDevToolsAccess: () => mockHasAccess,
}));

describe('DummyReceiptScreenRoute', () => {
  beforeEach(() => {
    mockHasAccess = true;
  });

  it('redirects to settings when developer access is unavailable', async () => {
    mockHasAccess = false;
    await render(<DummyReceiptScreenRoute />);

    expect(screen.getByText('Redirect: /settings')).toBeOnTheScreen();
    expect(screen.queryByText('ReceiptScannerScreen')).not.toBeOnTheScreen();
  });

  it('renders the receipt scanner screen when developer access is granted', async () => {
    mockHasAccess = true;
    await render(<DummyReceiptScreenRoute />);

    expect(screen.getByText('ReceiptScannerScreen')).toBeOnTheScreen();
    expect(screen.queryByText('Redirect: /settings')).not.toBeOnTheScreen();
  });
});
