import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { i18n } from '@/i18n';
import { CodeSample, ExamplePanel } from './showcase-shared';

it('renders a neutral panel without optional code content', async () => {
  await render(
    <ExamplePanel kind="neutral" label="Hinweis">
      <Text>Neutrale Information</Text>
    </ExamplePanel>,
  );

  expect(screen.getByText('Hinweis')).toBeOnTheScreen();
  expect(screen.getByText('Neutrale Information')).toBeOnTheScreen();
  expect(screen.queryByText(/Codebeispiel:/)).toBeNull();
});

it('localizes shared code sample accessibility labels', async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
  try {
    await render(<CodeSample>StyleSheet.create()</CodeSample>);

    expect(screen.getByLabelText('Code example: StyleSheet.create()')).toBeOnTheScreen();
  } finally {
    await act(async () => {
      await i18n.changeLanguage('de');
    });
  }
});
