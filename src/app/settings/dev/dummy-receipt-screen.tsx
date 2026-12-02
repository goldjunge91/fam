import { Redirect } from 'expo-router';

import { ReceiptScannerScreen } from '@/features/ocr/capture/receipt-scanner-screen';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';

export default function DummyReceiptScreenRoute() {
  const hasAccess = useDevToolsAccess();
  if (!hasAccess) {
    return <Redirect href="/settings" />;
  }

  return <ReceiptScannerScreen />;
}
