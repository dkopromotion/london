/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: 'https://www.london-onlyfans.com',
  generateRobotsTxt: true,
  changefreq: 'daily',
  priority: 0.7,
  autoLastmod: true,
  // Listing pagination exists so the whole sponsored roster gets shown; those
  // pages are reachable through rel=next links but don't belong in the sitemap
  // (past the profile list they are ad-only and carry robots noindex).
  exclude: ['/api/*', '/page/*', '/free/page/*', '/best/page/*', '/*/page/*'],
  robotsTxtOptions: {
    policies: [
      { userAgent: '*', allow: '/', disallow: ['/api/', '/go?'] }
    ]
  }
};
