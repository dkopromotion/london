// layout
import './globals.css'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Content from '../components/Content'
import JsonLd from '../components/JsonLd'
import { websiteJsonLd } from '../lib/structuredData'
import { info } from '../utils/info'

export const metadata = {
  metadataBase: new URL(info.siteUrl),
  title: info.defaultMeta.title,
  description: info.defaultMeta.description,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1
    }
  },
  openGraph: {
    type: 'website',
    siteName: info.companyName,
    locale: info.locale,
    url: '/',
    title: info.defaultMeta.title,
    description: info.defaultMeta.description,
    images: ['/images/featured.jpg']
  },
  twitter: {
    card: 'summary_large_image',
    title: info.defaultMeta.title,
    description: info.defaultMeta.description,
    images: ['/images/featured.jpg']
  },
  icons: {
    icon: [{ url: '/logo.svg', type: 'image/svg+xml' }]
  }
}

export default function RootLayout({ children }) {
  return (
    <html lang={info.lang}>
      <head>
        <script defer data-site="98934f8155ba" src="https://stats.cheapwebanalytics.com/script.js"></script>
        <script async src="https://mablg.date/s.js" data-key="mbai_a05271af90bc491eb045570d7f28e058"></script>
      </head>
      <body className="bg-zinc-100">
        <JsonLd data={websiteJsonLd()} />
        <Navbar />
        <Content>{children}</Content>
        <Footer />
      </body>
    </html>
  )
}
