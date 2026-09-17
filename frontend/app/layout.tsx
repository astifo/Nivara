import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Nivara | Secure Disaster Response & Coordination Platform',
  description:
    'Production disaster coordination system powered by BCNF-normalized Oracle relational engine, geospatial routing, and Zero-Trust victim data privacy.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-slate-950 font-sans antialiased text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-200">
        {children}
      </body>
    </html>
  )
}
