import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://mahii.in'),
  title: {
    default: 'mahii-yourfriend',
    template: '%s | mahii-yourfriend',
  },
  icons: {
    icon: '/mahii-logo.png',
    shortcut: '/mahii-logo.png',
    apple: '/mahii-logo.png',
  },
  description:
    'Discover and order from trusted local Indian restaurants, mess & tiffin services, hotels, bakeries, sweet shops, and street-food businesses on MAHII.IN.',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://mahii.in',
    siteName: 'mahii-yourfriend',
    title: 'mahii-yourfriend',
    description:
      'India-first local food marketplace connecting customers, food businesses, and delivery partners.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={jakarta.variable} suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased">
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
