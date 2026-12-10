import './globals.css';

export const metadata = {
  title: 'Augmenteck review | SIUT',
  description: 'Augmenteck integrations questionnaire and SIUT department feedback',
};

export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
