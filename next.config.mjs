/** @type {import('next').NextConfig} */
const nextConfig = {
  // Inlined at build time: the ad row is only drawn when both widget keys are set.
  env: {
    OT_SERVE_ENABLED:
      process.env.ONLYTRAFFIC_WIDGET_ID && process.env.ONLYTRAFFIC_WIDGET_KEY ? '1' : '',
  },
};

export default nextConfig;
