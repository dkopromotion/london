// components/PageCopy.js — the long-form content that sits under the cards.
//
// Server-rendered on purpose: this is the text search engines read, so none of
// it may depend on client JavaScript. Bullets accept a lightweight `**bold**`
// marker so the copy files stay readable as plain strings.

import Link from 'next/link'

function Rich({ text }) {
  const parts = String(text).split(/\*\*(.+?)\*\*/g)
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? <strong key={index}>{part}</strong> : <span key={index}>{part}</span>
      )}
    </>
  )
}

function Section({ section }) {
  return (
    <section className="mt-8">
      <h2 className="mb-2 text-xl font-semibold">{section.heading}</h2>
      {(section.paragraphs || []).map((paragraph, index) => (
        <p key={index} className="mb-3 leading-relaxed">
          <Rich text={paragraph} />
        </p>
      ))}
      {section.bullets?.length ? (
        <ul className="mb-3 ml-6 list-disc space-y-1.5">
          {section.bullets.map((bullet, index) => (
            <li key={index}>
              <Rich text={bullet} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}

function Faqs({ faqs, heading = 'Frequently asked questions' }) {
  if (!faqs?.length) return null
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-xl font-semibold">{heading}</h2>
      <div className="space-y-4">
        {faqs.map((faq) => (
          <div key={faq.question}>
            <h3 className="text-base font-semibold">{faq.question}</h3>
            <p className="mt-1 leading-relaxed">{faq.answer}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

/** Crawlable pill links to the landing pages. */
export function LinkPills({ links = [], heading }) {
  if (!links.length) return null
  return (
    <section className="mt-10">
      {heading ? <h2 className="mb-3 text-xl font-semibold">{heading}</h2> : null}
      <ul className="flex flex-wrap gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-block rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-700 hover:border-blue-500 hover:text-blue-500"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * @param {{heading: string, paragraphs?: string[], bullets?: string[]}[]} sections
 * @param {{question: string, answer: string}[]} faqs
 */
export default function PageCopy({ sections = [], faqs = [], faqHeading, children }) {
  return (
    <div className="mx-auto mt-12 max-w-3xl text-gray-800 lg:mx-0">
      {sections.map((section) => (
        <Section key={section.heading} section={section} />
      ))}
      {children}
      <Faqs faqs={faqs} heading={faqHeading} />
    </div>
  )
}
