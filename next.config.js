module.exports = {
  env: { ES_BUILD: process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_URL || String(Date.now()) }, eslint: { ignoreDuringBuilds: true } };
