# Three new creator features

## 1. Printable MYO card sheets
- Add a **Card Labels** page and navigation entry.
- Let signed-in users choose up to eight Yoto playlists per sheet.
- Generate a real downloadable PDF with correctly sized card fronts, titles, tracklist backs, crop guides, and A4/Letter choices.
- Add tests for page size, card dimensions, selection limits, and multi-sheet layout.

## 2. Podcast-to-Yoto cards
- Upgrade the existing Podcasts page with quick selection of the latest 5 or 10 episodes.
- Add **Create Yoto card**: download the chosen episodes, upload them to the signed-in user's Yoto account, preserve episode names/order, and include show artwork.
- Show per-episode progress, allow cancellation, report partial failures clearly, and open the finished playlist for editing.

## 3. Pixel art and animation studio
- Upgrade the existing 16×16 editor with a realistic player-screen preview, animation speed control, frame duplication, undo, and downloadable GIF/PNG artwork.
- Keep image-to-pixel conversion and Yoto icon uploads.
- Add an **Add to playlist** action so a saved icon can be chosen for a playlist's tracks without copying icon references.

## Verification
- Run focused layout and helper tests.
- Check the preview build and all three pages on desktop and phone sizes.
- Exercise podcast feed loading and PDF generation in the browser; test Yoto publishing/uploads only with temporary content and clean it up afterward.

## Technical notes
- No new database tables or paid AI services are needed.
- PDF/GIF creation stays in the browser; Yoto writes remain behind authenticated server functions.
- Keep existing navigation, design tokens, and Yoto connection handling.
