import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title: 'MediaLab AI — ваша творческая редакция', description: 'AI-помощник журналиста: заголовки, лонгриды, интервью, саммари и редактура. Учебная медиалаборатория.'};
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {return <html lang="ru"><body>{children}</body></html>;}
