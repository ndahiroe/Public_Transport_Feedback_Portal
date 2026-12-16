import './globals.css';
export const metadata = {title:'Public Transport Feedback Portal',description:'Passenger route feedback'};
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="en"><body>{children}</body></html>;
}
