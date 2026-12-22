import './globals.css'

export const metadata = {
  title:'Nivara · Chennai response desk',
  description:'Coordinate disaster response exercises in Chennai, Tamil Nadu.'
}

export default function RootLayout({children}:{children:React.ReactNode}){
  return <html lang="en"><body>{children}</body></html>
}
