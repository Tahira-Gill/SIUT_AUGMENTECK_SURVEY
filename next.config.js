/** @type {import('next').NextConfig} */
module.exports = {
  // The Augmenteck form lives at /augmenteck (served from the app/augmentec folder)
  async rewrites() {
    return [{ source: '/augmenteck', destination: '/augmentec' }];
  },
};
