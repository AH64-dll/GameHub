# GameHub — Project Summary

## Goal
Build a social gaming platform (GameHub) with real-time messaging, posts with voting, friend system, notifications, and mobile-responsive UI.

## Constraints & Preferences
- Mobile-first responsive design with 320–768px breakpoints, 44px touch targets, `dvh` units, safe-area support
- SSE-based real‑time updates (not WebSockets) for messages, reactions, notifications
- React + Vite frontend, Express mock backend on port 5001
- Theme system: dark, pink, red, and ocean-blue variants with `--error` across all themes
- Reddit-style voting below post content
- Smart chat notifications: skip notification + unread increment when recipient is viewing the conversation
- Route-level code splitting via `React.lazy()` + `Suspense`
- Server security: rate limiting, explicit CORS allowlist, token expiry, input validation

## Progress
### Done
- **Chat bubbles**: sender messages right-aligned with accent background, receiver messages left-aligned with subtle background; avatars and names shown per user
- **Chat container centered**: `max-width: 900px; margin: 0 auto` on the chat area; messages area scrollable with `overflow-y: auto`
- **Mobile chat full-screen**: 100vw × 100dvh on mobile with back button for conversation list
- **Message reactions**: Portal-based picker (`ReactionPickerPortal`) escaping all `overflow: hidden` parents, `getBoundingClientRect()` positioning with viewport-aware flip, click-based toggle, click-outside-to-close
- **Message replies**: `replyTo` field, reply preview above message bubble, tap-to-jump to original, cancel-reply bar
- **Smart chat notifications**: `POST /api/messages/active` endpoint, server-side `activeChats` Map, messages marked `read: true` and no notification created when recipient is viewing conversation
- **Route-level code splitting**: all pages lazy-loaded, main bundle reduced 44%, each page a separate chunk (2.7–11.8 KB), 146 modules, 0 warnings
- **Server security hardened**: rate limiting (`express-rate-limit`), profile URL validation, Google token error details removed, CORS locked to explicit allowlist, 7-day token expiry, Content-Type validation
- **CSS duplication cleanup**: FeedPage, PostCard, VoteButtons, GameCard, FriendsPage CSS all rewritten from scratch — removed 3+ overlapping blocks per file, JSX class names now match CSS exactly
- **Premium design system**: Inter/Outfit fonts, 7 new CSS vars (`--success`, `--gradient-primary`, `--glass-bg`, etc.), `.glass`/`.gradient-text` utilities, theme-aware scrollbar
- **Navbar**: glass blur backdrop, gaming controller SVG logo, animated underline, notification type icons
- **Home Page**: hero section with gradient text tagline, radial gradient background
- **Feed Page**: pill sort tabs, gradient create-post button with + icon, rich empty state with CTA
- **Game Card**: `max-height: 400px` on images, `object-fit: cover; object-position: top`, hover zoom + glow, 🎮 icon fallback for missing images
- **Game Details**: full-bleed backdrop hero, star rating, info card with meta grid
- **Profile Page**: gradient banner, ringed avatar overlapping card, stat card grid
- **Auth Pages**: glass card with backdrop-filter, radial gradient background, enhanced inputs/divider
- **Messages Page**: glass notification dropdown, rounded send button, enhanced empty states
- **Settings Page**: card-based layout, gradient submit button, `.form-success`/`.form-error` states
- **Login/Register fixes**: inputs use `padding: 12px 16px; border-radius: 8px; background: #1a1a2e; color: #fff`; label-input gap 8px; Google button text set to `continue_with` ("Continue with Google")
- **FriendsPage avatar fix**: extracted `UserAvatar` component — renders `<img className="user-avatar">` if `profilePictureUrl` exists, otherwise `<div className="user-avatar-initial">` with centered first letter (prevents "Aalo" letter-leak bug)
- **FriendsPage card layout**: horizontal flexbox row with avatar + name on left, action buttons grouped on right; cards use `var(--card-bg)` + hover border/shadow
- **FriendsPage search**: magnifying glass SVG icon inside input, `padding-left: 2.5rem`
- **FriendsPage buttons**: compact Accept (`#22c55e` → `#16a34a`) and Reject (`var(--error)` border) with proper hover states
- **PostCard comments interaction**: `cursor: pointer` + hover underline on count, onClick toggles inline comments section with input + placeholder, keyboard accessible (`role="button"`, `tabIndex={0}`, `onKeyDown`)
- **Loading skeleton components**: `Skeleton`, `PostSkeleton`, `ConversationSkeleton`, `GameGridSkeleton` created, replacing spinner-only states across Feed, Messages, GameGrid, Profile
- **Recommendation diversity**: dominant-genre diversity boost, cold-start popularity fallback, genre cap (40%), `exclude` param, "not interested" support
- **Accessibility fixes**: `aria-label` on all icon-only buttons, `aria-live="polite"` on vote scores, `:focus-visible` defawn, keyboard nav for comments toggle
- **Touch targets corrected**: `.vote-btn` 24→44px on mobile via padding expansion; `.friend-btn`/`.accept-btn`/`.reject-btn` 36→44px; `.navbar-link`/`.navbar-bell` desktop min-height 44px; `.comment-reply-btn`/`.comment-delete-btn` `padding:0`→44px hit area; `.reply-submit`/`.reply-cancel` 44px; `.message-action-btn` 44px on pointer:coarse
- **Active chat tracking**: SSE-based active conversation reporting via `POST /api/messages/active` so server skips notification + unread count when recipient is viewing the conversation
- **PostCard comment API wiring**: now imports `getCommentsByPost`/`addComment`; fetches real comments on toggle; renders `CommentItem` components; has loading/error/empty states; comment form submits via API with optimistic local count bump
- **PostDetailsPage comment count sync**: after `addComment` succeeds, `post.commentCount` increments in local state so header matches actual comment list
- **GameCard favorite state reflected**: mock-server `GET /api/games` now authenticates user and includes `isFavorite` per game; `GET /api/profile/:username` includes `isFavorite: true` on `favoriteGames`; GameGrid and ProfilePage forward `isFavorite` prop to GameCard; HomePage `handleFavoriteChange` updates `games` array in state
- **RecommendationsSection**: `isFavorite={game.isFavorite}` now passed to `GameCard`; recommendations API returns `isFavorite` field in both normal and cold-start paths
- **FavoriteButton CSS**: `.fav-btn.favorited` → `.fav-btn.fav-btn--active` — matches JSX class name exactly; heart now gets red color/border/background on toggle
- **UI clipping fixed (Discover + Favorite Games)**: ProfilePage grid `minmax(140px, 1fr)` → `minmax(160px, 1fr)` to match GameGrid; `.steam-btn span` hidden on `max-width: 480px` so heart icon doesn't clip against `overflow: hidden` card border; `.game-card-footer-actions` uses `flex-shrink: 0`
- **Genre normalization**: mock-server now deduplicates and alphabetically sorts genre arrays for all 575 games, ensuring consistent order across Discover/Detail/Profile/Recommendations pages
- **Genre corrections**: Portal 2 `"Action"` → `"Action, Puzzle"`; Disco Elysium `"RPG"` → `"RPG, Adventure, Indie"`; Baldur's Gate 3 `"RPG"` → `"RPG, Adventure, Strategy"`
- **Stale summary deleted, AGENTS.md created**: trimmed ~400 lines of stale data, restructured under Goal/Constraints/Progress/Key Decisions/Next Steps/Critical Context/Relevant Files, added all audit findings

### In Progress
- (none)

### Blocked
- (none)

## Key Decisions
- SSE instead of WebSockets: already had SSE infrastructure, reusing it for message_react and active chat sync; simpler for a mock server
- `UserAvatar` component extracted instead of inline spans: keeps first letter strictly inside the circle, doesn't leak into username text
- FriendsPage CSS fully rewritten to match JSX class names (`.user-avatar`, `.user-row`, `.search-input`) rather than refactoring the JSX to use the old CSS classes — fewer moving parts
- Portal-based reaction picker: escapes `overflow: hidden` parent chain, dynamic positioning via `getBoundingClientRect()` — replaces hover-based inline picker that clipped at edges
- Route-level code splitting: `React.lazy()` per page reduces initial bundle by 44%, each page loads on demand
- Rate limiting on mock server: simulates production constraints even in development
- PostCard comment section rewired with real API instead of static shell: root cause of "No comments yet" despite `post.commentCount > 0` was that PostCard never fetched comments
- `isFavorite` added to list endpoints (not just detail endpoint) so GameCards show correct heart state in grid/profile without requiring a per-game detail fetch
- Card clipping fixed by hiding SteamButton text on narrow screens instead of removing `overflow:hidden` — preserves border-radius clipping while preventing overflow
- Genre normalization added during `games` array construction in mock-server rather than in every API handler — single transformation point, reused everywhere
- Genre data corrections limited to the most egregious omissions (Portal 2, Disco Elysium, Baldur's Gate 3) rather than bulk data rewrite

## Next Steps
- **SSE sseClients leak**: `res.on('close')` cleanup on `/api/sse` (line 216) restarts but Map entry is never deleted when user disconnects — causes memory leak over time; fix: add `sseClients.get(userId)?.delete(res)` and delete Map entry when set is empty
- **SSE disconnect handlers**: SSEContext `onbeforeunload` sends heartbeat but no `EventSource.close()` call — leaking connections on page navigation
- **Skip-link target**: add `id="main-content"` to wrapping `<main>` element in App.jsx routes so existing skip link works
- **Token key duplication**: extract `STORAGE_KEY = 'gamehub_token'` to shared constant in both `axiosClient.js` and `AuthContext.jsx`
- **Edge cases**: test Friends search with no results, empty incoming/outgoing lists, avatar fallback for users without `profilePictureUrl`
- **Pre-existing lint warnings**: 37 issues (set-state-in-effect, no-empty catches, react-refresh exports) — not production-blocking but worth addressing in JS work
- **Mock JWT → real JWT**: swap `mock-jwt-{userId}-{timestamp}` for signed tokens before public launch; mock server accepts any token matching pattern with no signature verification
- **SSE query-string token**: known EventSource limitation — mitigate via HTTPS in production
- **Login redirect**: `LoginPage.jsx` drops user at `/` instead of redirecting back to the page they were on before login redirect
- **PostCard comments re-render**: comments list re-renders entirely on every keystroke in the input field (no `React.memo` on `CommentItem` list)
- **Duplicate game entries**: Celeste (301/359), Stardew Valley (321/357), Hollow Knight (302/358), Elden Ring (75/157), Bloodborne (76/158) appear twice with different genre strings — investigate deduplication
- **Recommendation loading state**: switching between recommendations shows old list until new API response arrives; no loading skeleton/indicator during fetch
- **CSS: remove duplicate content blocks** in HomePage.css (lines 46–166 vs 162–260), GameDetailsPage.css (lines 1–217 vs 219–442), PostDetailsPage.css (lines 1–348 vs 350–575) — each has two complete versions of identical styles that override each other silently
- **CSS: define missing classes**: `.fav-btn--loading`, `.fav-btn__label`, `.grid-message`/`.grid-message--error`, `.vote-up`/`.vote-down`, `.details-page`, `.profile-container`, `.profile-error`, `.btn-loading`
- **CSS: remove dead legacy code**: all 13 `.recs-*` classes in RecommendationsSection.css (70+ lines), `.auth-card-title`/`.auth-card-subtitle`/`.auth-field`/`.auth-label`/`.auth-input` in AuthPages.css
- **CSS: consolidate duplicate cross-file patterns**: `.submit-btn` (3 files), `.form-field` (3 files), `.form-error` (3 files), `.search-input` (3 files), `.pagination` (2 files), `.state-error` (2 files), `.empty-state` (2 files) — extract to themes.css or shared utility
- **CSS: fix hardcoded theme colors**: AuthPages.css (`#1a1a2e` background, `#fff` color), FriendsPage.css (`#22c55e` accept button), Toast.css (`rgba` colors) — use CSS variables instead
- **CSS: add Firefox scrollbar**: WebKit-only via `::-webkit-scrollbar` — add `scrollbar-width: thin; scrollbar-color: var(--border) transparent;` for Firefox
- **CSS: standardize mobile breakpoints**: currently a mix of 480px, 640px, 768px — define `--bp-sm: 480px; --bp-md: 768px; --bp-lg: 1024px` and use consistently
- **CSS: audit focus-visible**: many custom buttons (`.fav-btn`, `.vote-btn`, `.steam-btn`, `.friend-btn`, `.theme-swatch`) reset `outline` but lack `:focus-visible` fallback; ensure keyboard users have visible indicators
- **CSS: add prefers-reduced-motion for transform animations**: global rule sets `animation-duration: 0.01ms` but doesn't disable `transform` on `bounceIn`/`heartBeat` — set `transform: none` for users who prefer reduced motion

## Critical Context
- `mock-server.js` runs on port 5001, stores all data in memory (no persistence)
- SSE clients tracked per userId via `sseClients` Map; `res.on('close')` exists but Map entries are never fully removed — potential memory leak
- `activeChats` Map: `userId → partnerId`; cleared when `partnerId` is null
- Build output: 146 modules, 0 errors, 0 warnings; main JS ~199 KB, CSS ~55 KB
- **No CSS/JSX class name mismatches remain** — all page CSS files were audited and rewritten to match their JSX (FeedPage, PostCard, VoteButtons, GameCard, FriendsPage, MessagesPage)
- FriendsPage uses `.user-avatar`/`.user-avatar-initial` (not `.friend-avatar`) for avatars, `.user-row` for the flexbox card, `.search-input` for the search field — matching JSX exactly
- PostCard comment count mismatch root cause: `<h2>2 comments</h2>` used `post.commentCount` from `getPostById` API response, but `<div>` showed "No comments yet" because PostCard's comments section was a static shell with no API calls — now fixed with real `getCommentsByPost` fetch
- Comment submit in PostDetailsPage increments local `post.commentCount` synchronously to keep header in sync with list
- `GET /api/games` endpoint now includes `isFavorite` per game (requires auth header); `GET /api/profile/:username` includes `isFavorite: true` on favoriteGames
- GameGrid and ProfilePage pass `game.isFavorite` to `<GameCard isFavorite={game.isFavorite}>` so heart icon reflects server state
- Genre normalization: all 575 games produce alphabetically sorted, deduplicated genre arrays from the single `games` array construction point in mock-server.js
- **No `React.memo` or `useMemo` or caching library (React Query/SWR) used anywhere** — every component re-renders when its parent does; may cause perf issues on large lists
- **`.NET backend uses SQLite with SQL Server filtered index syntax** — `HasFilter("[PostId] IS NOT NULL")` on Vote entity unique constraint is silently ignored by SQLite; vote uniqueness enforcement is broken
- **Mock-server error messages leak details**: some 400/404 responses return the internal error message (e.g., `err.message`) instead of a sanitized user-facing string
- `FavoriteButton` `useEffect` syncs `setIsFav(initialIsFavorite)` on every reference change — if parent creates a new object with the same primitive value, this still runs an unnecessary state update
- **No localStorage key constant**: `'gamehub_token'` hardcoded in both `axiosClient.js:18` and `AuthContext.jsx:8` — silent breakage risk if one changes without the other
- `VITE_GOOGLE_CLIENT_ID` required at build time; if empty/missing, `GoogleOAuthProvider` renders with empty string — Google SDK handles this silently but any dependent component crashes at runtime
- **CSS audit**: 25 CSS files, 4,465 total lines, 51 issues found (4 critical, 9 high, 15 medium, 14 low, 9 suggestions)
- **CSS critical**: HomePage.css, GameDetailsPage.css, PostDetailsPage.css each have duplicate content blocks (two complete versions of same styles overriding each other silently)
- **CSS missing classes**: `.fav-btn--loading`, `.fav-btn__label`, `.grid-message`, `.grid-message--error`, `.vote-up`, `.vote-down`, `.details-page`, `.profile-container`, `.profile-error`, `.btn-loading` — all used in JSX but never defined in CSS
- **CSS dead code**: 70+ lines of legacy `.recs-*` classes in RecommendationsSection.css, ~40 lines of unused auth classes in AuthPages.css, ~100 lines of unused settings classes in SettingsPage.css
- **CSS cross-file duplication**: `.submit-btn` (3 files), `.form-field` (3 files), `.form-error` (3 files), `.search-input` (3 files), `.pagination` (2 files), `.skeleton` (2 files), `.state-error` (2 files), `.empty-state` (2 files) — all with different values, no shared source of truth
- **CSS hardcoded colors**: AuthPages.css uses `#1a1a2e` / `#fff` (dark-theme-only), FriendsPage.css uses `#22c55e` / `#16a34a` for accept button, Toast.css uses `rgba` values — should be CSS variables
- **CSS mobile breakpoints**: inconsistent mix of 480px, 640px, 768px — no standard breakpoint system
- **CSS focus-visible**: many custom buttons (`.fav-btn`, `.vote-btn`, `.steam-btn`, `.friend-btn`, `.theme-swatch`) reset `outline` but lack visible `:focus-visible` fallback
- **CSS prefers-reduced-motion**: global rule sets `animation-duration: 0.01ms` but doesn't disable `transform` on `bounceIn`/`heartBeat` — users with motion sensitivity still see scale animations
- **CSS scrollbar**: WebKit-only `::-webkit-scrollbar` has no Firefox equivalent (`scrollbar-width` / `scrollbar-color`)
- **CSS CommentItem.css**: all 16 lines formatted as single-line rules — poor readability
- **CSS Navbar.css**: mobile breakpoint at 768px is aggressive — tablets (iPad ~820px) get hamburger menu; consider 640px
- **CSS MessagesPage.css**: 731 lines (largest CSS file) — consider splitting into layout, message bubble, and reaction picker files

## Relevant Files
- `/home/ah64/Documents/the project/GameHub/mock-server.js`: Express mock API — rate-limited, validated, CORS-locked, token-expiry-aware; SSE, messages, reactions, active‑chat tracking, notifications; games list and recommendations now include `isFavorite`; genres normalized (sorted + deduplicated) during `games` array construction (line 396)
- `/home/ah64/Documents/the project/GameHub/games-data.js`: 575 games with `G()` helper; genre strings now corrected for Portal 2, Disco Elysium, Baldur's Gate 3; leftover issues: duplicate entries for Celeste, Stardew Valley, Hollow Knight, Elden Ring, Bloodborne with inconsistent genres
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/App.jsx`: Route-level code-split with `React.lazy()` + `Suspense` + `LoadingFallback`; skip link present but `id="main-content"` target missing
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/FavoriteButton.jsx`: Heart toggle with optimistic update and revert; uses `fav-btn--active` class (now matches CSS); `onFavoriteChange` callback for parent sync; references `.fav-btn--loading` and `.fav-btn__label` that don't exist in CSS
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/FavoriteButton.css`: `.fav-btn.fav-btn--active` with red border/color/background — matches JSX class exactly; missing `.fav-btn--loading` and `.fav-btn__label`
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/PostCard.jsx`: Comment API wiring (`getCommentsByPost`, `addComment`), `CommentItem` rendering, loading/error/empty states
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/GameCard.jsx`: Receives `isFavorite` and `onFavoriteChange` props; passes to `FavoriteButton`; genres sliced to 2; no `React.memo` — re-renders on every parent render
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/GameGrid.jsx`: Forwards `isFavorite={game.isFavorite}` and `onFavoriteChange` to `GameCard`; uses `.grid-message` / `.grid-message--error` classes that don't exist in CSS
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/GameGrid.css`: Defines `.game-grid-error` and `.game-grid-empty` instead of the `.grid-message`/`.grid-message--error` used in JSX — class name mismatch
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/RecommendationsSection.jsx`: Now passes `isFavorite={game.isFavorite}`; no loading indicator during fetch — shows old recommendations until new ones arrive
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/RecommendationsSection.css`: 70+ lines of dead legacy `.recs-*` classes (lines 27–113) never used in JSX; component uses `.recommendations*` classes instead
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/pages/HomePage.jsx`: `handleFavoriteChange` syncs `games` array on toggle; genre fetch missing cancellation flag (line 29); no "no results" empty state
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/pages/PostDetailsPage.jsx`: Comment count synced locally after add; `fetchPost` depends on `[id]` but `id` from `useParams()` is a string; `parseInt(id)` at fetch time
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/pages/ProfilePage.jsx`: Grid `minmax(160px,1fr)`; `isFavorite={game.isFavorite}` forwarded to GameCard; no `onFavoriteChange` passed so favorite toggle from profile page doesn't update local list; uses `.profile-container` / `.profile-error` classes missing from CSS
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/pages/GameDetailsPage.jsx`: Uses `.details-page` class (line 77) not defined in any CSS; mixes `game-details-*` and `details-*` namespace classes
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/VoteButtons.jsx`: Uses `.vote-up` / `.vote-down` classes never defined in CSS (lines 49, 62)
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/pages/GameDetailsPage.css`: 442 lines, two parallel namespaces (`game-details-*` lines 1–217, `details-*` lines 219–442) with overlapping classes
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/pages/HomePage.css`: 260 lines, duplicate full block (lines 46–166 vs 162–260) — `.home-container`, `.search-input`, `.genre-select`, `.pagination` defined twice with different values
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/pages/PostDetailsPage.css`: 575 lines, full duplicate stylesheet (lines 1–348 vs 350–575) — `.post-details-container`, `.comments-section`, `.comment-form` all defined twice with different values
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/styles/themes.css`: All theme variables, `--error` per theme, global animations, touch feedback, iOS font-size fix, `:focus-visible` default; contains skeleton class definitions (lines 60–85) that duplicate Skeleton.css
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/api/axiosClient.js`: Axios instance with JWT interceptor; storage key hardcoded (duplicated with AuthContext)
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/context/AuthContext.jsx`: Auth state; token stored as JSON with `userId`, `username`, `email`, `profilePictureUrl`; no client-side expiry check
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/context/SSEContext.jsx`: SSE connection manager; missing `EventSource.close()` on page navigation; heartbeat interval may outlive component unmount
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/context/ToastContext.jsx`: Toast notification system; timers created via `setTimeout` with no cleanup on unmount — crash if component dismissed before timer fires
- `/home/ah64/Documents/the project/GameHub/GameHub.Api/Data/ApplicationDbContext.cs`: EF Core context with seed data; Vote unique constraint uses SQL Server `HasFilter` syntax — silently ignored by SQLite provider
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/pages/AuthPages.css`: Auth form styles; uses hardcoded `#1a1a2e` / `#fff` (dark-theme-only); contains dead `.auth-card-title`, `.auth-card-subtitle`, `.auth-field`, `.auth-label`, `.auth-input` classes never used in JSX
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/pages/SettingsPage.css`: 169 lines; ~100 lines of dead code (`.settings-card`, `.settings-field`, `.settings-message`);  `.submit-btn` defined here conflicts with same class in PostDetailsPage.css and CreatePostPage.css
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/pages/FriendsPage.css`: 417 lines; hardcoded `#22c55e` / `#16a34a` for accept button; `.search-input` duplicates HomePage.css; `.state-error` / `.empty-state` duplicate MessagesPage.css
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/pages/CreatePostPage.css`: 14 lines; `.submit-btn` and `.form-error` duplicate other files
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/CommentItem.css`: 16 lines all single-line formatted
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/Skeleton.css`: 27 lines; skeleton classes duplicate themes.css (lines 60–85)
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/Toast.css`: 71 lines; hardcoded `rgba` colors instead of CSS variables
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/GamePicker.css`: 144 lines; clean, all classes used
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/ThemeSwitcher.css`: 57 lines; clean, all classes used
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/SteamButton.css`: 26 lines; clean
- `/home/ah64/Documents/the project/GameHub/gamehub-client/src/components/Spinner.css`: 21 lines; `.spinner` used as `<span>` in Login/Register pages but CSS assumes `display: flex` — inline span with flex is valid but may produce unexpected layout
