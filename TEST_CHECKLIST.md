# Manual End-to-End Test Checklist

## Authentication
- [ ] Register a new account (username, email, password)
- [ ] Verify registration rejects duplicate username (409)
- [ ] Verify registration rejects duplicate email (409)
- [ ] Verify client-side password confirmation mismatch is caught before API call
- [ ] Login with the registered account
- [ ] Login with wrong email shows 401 error
- [ ] Login with wrong password shows 401 error
- [ ] After login, verify JWT is stored in localStorage["gamehub_token"]
- [ ] Refresh the page — verify session persists (Navbar shows username)

## Games Catalog
- [ ] Browse games on homepage — grid displays with cover images
- [ ] Search games by title — results filter as you type (debounced ~400ms)
- [ ] Filter games by genre dropdown
- [ ] Click a game card — navigates to game detail page
- [ ] Game detail page shows title, description, genres, metadata, rating

## Favorites
- [ ] Click heart on game card as unauthenticated user — redirects to /login
- [ ] Login and click heart on game card — optimistically turns filled
- [ ] Verify heart toggle persists after page refresh
- [ ] Click heart on game detail page — count updates immediately
- [ ] Click heart again — unfavorites with optimistic revert on error
- [ ] Verify error scenario: unfavorite a game that was already unfavorited

## Recommendations
- [ ] Verify recommendations section is hidden when not authenticated
- [ ] Login and verify "Recommended for you" section appears
- [ ] With no favorites, verify recommendations show top-rated games
- [ ] Add favorites and verify recommendations change to match genre preferences

## Posts
- [ ] Create a post without linking a game
- [ ] Create a post linked to a specific game
- [ ] Verify the new post appears on the feed page
- [ ] Verify the post detail page shows full content
- [ ] Edit the post (if edit feature exists)
- [ ] Delete the post — verify it disappears from feed
- [ ] Verify feed sort toggle (New / Top) changes order
- [ ] Verify game-filtered feed (?gameId=X) shows only relevant posts

## Comments
- [ ] Add a top-level comment on a post
- [ ] Reply to a comment — verify nested indentation
- [ ] Delete a comment — verify content becomes "[deleted]" but thread is preserved
- [ ] Reply to a deleted comment — verify it still works

## Voting
- [ ] Upvote a post — score increments, arrow highlights
- [ ] Upvote the same post again — vote toggles off, score decrements
- [ ] Downvote a post — score decrements, down arrow highlights
- [ ] Switch from upvote to downvote — score adjusts by -2
- [ ] Same voting behavior on comments

## Profile
- [ ] View any user's public profile — shows avatar, bio, join date, post count
- [ ] View own profile — "Edit Profile" button appears
- [ ] Click "Edit Profile" — navigates to /settings
- [ ] Update bio — verify it saves and persists after refresh
- [ ] Update profile picture URL — verify image appears on profile

## Theme
- [ ] Switch to Pink theme — UI colors change immediately
- [ ] Refresh page — Pink theme persists
- [ ] Switch to Red theme — UI colors change immediately
- [ ] Verify theme persists server-side (check after logout → login on another device)

## Logout
- [ ] Click Logout — token cleared, redirected to /
- [ ] After logout, verify protected pages redirect to /login
- [ ] Try accessing /settings directly after logout — redirects to /login
