
import './globals.css';

export const metadata = {
  title: 'N&S Ai — Your AI Assistant',
  description:
    'A helpful AI assistant for ideas, learning, writing and everyday tasks.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
