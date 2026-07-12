/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: 'https://www.london-onlyfans.com',
  generateRobotsTxt: true,
  changefreq: 'daily',
  priority: 0.7,
  autoLastmod: true,
  exclude: ['/api/*'],
  robotsTxtOptions: {
    policies: [
      { userAgent: '*', allow: '/', disallow: ['/api/'] }
    ]
  }
};
