# 2027 vision board

Type goals, get a photo board, download it as a wallpaper or print. No dependencies, no build step.

- `public/` the page. Boards are drawn on a canvas in the browser. Uploaded photos never leave the device.
- `api/photos.js` Vercel function that searches Pexels and hides the key.
- `npm run dev` serves both on port 3000. `npm test` runs the tests.

Set `PEXELS_API_KEY` (free, pexels.com/api). Without it, boards still work with text tiles and uploads.

Default Pexels limit is 200 searches an hour. Results are cached for a day at the CDN. Ask Pexels for a higher limit before a big launch.
