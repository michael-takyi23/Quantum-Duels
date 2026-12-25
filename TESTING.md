# Quantum Duels – Test Checklist

Open the live site (or `index.html`) and tick each box as you test. Open the browser console (F12) and check that no red errors appear during any test.

## 1. Page load
- [ ] Loading screen with a progress bar shows, then "Tap to begin" appears (within 4 seconds at most)
- [ ] After the tap, the opening plays with sound: the floor forms, the logo is built from light, the five moves appear, Start duel lights up
- [ ] Tapping anywhere during the opening skips it, fades its sound, and does not start a duel by accident
- [ ] With sound off, the opening starts without asking for a tap
- [ ] With "reduce motion" on, the title screen appears straight away
- [ ] "Main menu" returns to the title screen without playing the opening again
- [ ] Title screen shows the logo, the ring of five moves, the difficulty choice and Start duel
- [ ] Start duel opens the arena with five cards and the scoreboard
- [ ] Scoreboard starts at Points 0, Streak 0 and three lit orbs under Rounds left
- [ ] Both pods show the unmeasured particle
- [ ] Console has no errors and no 404s for images, fonts or icons

## 2. Rules and result messages
Play until you have seen each result (you can test faster by repeating one move). Each win message should match How to play.

**Your move wins (Duel Outcome: You Prevailed!)**
- [ ] Quantum Rock vs Superposition Scissors → "Quantum Rock crushes Superposition Scissors"
- [ ] Quantum Rock vs Entangled Lizard → "Quantum Rock crushes Entangled Lizard"
- [ ] Photon Paper vs Quantum Rock → "Photon Paper covers Quantum Rock"
- [ ] Photon Paper vs Spock Wave-Function → "Photon Paper disproves Spock Wave-Function"
- [ ] Superposition Scissors vs Photon Paper → "Superposition Scissors cuts Photon Paper"
- [ ] Superposition Scissors vs Entangled Lizard → "Superposition Scissors decapitates Entangled Lizard"
- [ ] Entangled Lizard vs Photon Paper → "Entangled Lizard eats Photon Paper"
- [ ] Entangled Lizard vs Spock Wave-Function → "Entangled Lizard poisons Spock Wave-Function"
- [ ] Spock Wave-Function vs Superposition Scissors → "Spock Wave-Function smashes Superposition Scissors"
- [ ] Spock Wave-Function vs Quantum Rock → "Spock Wave-Function vaporizes Quantum Rock"

**You lose (Duel Outcome: Quantum Defeat!)**
- [ ] The message names the computer's move first, for example "Photon Paper covers Quantum Rock" when you picked Rock
- [ ] Rock loses to Paper and Spock; Paper loses to Scissors and Lizard; Scissors loses to Rock and Spock; Lizard loses to Rock and Scissors; Spock loses to Paper and Lizard

**Ties (Duel Outcome: Quantum Stalemate!)**
- [ ] Message reads "Both chose …" with the move you picked

## 3. Score and rounds
- [ ] A win adds 1 quantum point and does not change rounds
- [ ] A defeat removes 1 round and does not change points
- [ ] A tie changes neither points nor rounds
- [ ] Outcome colours: win is green, defeat is red, tie is yellow
- [ ] The player and computer names and images both update every round
- [ ] Image alt text updates (right-click the image, or check in dev tools)

## 4. Game over and reset
- [ ] After the third defeat, the last clash plays, then the Game Over dialog opens (about 1.5 seconds later) showing the final points
- [ ] All three orbs are dark behind the dialog
- [ ] Choice buttons cannot be used while the dialog is open
- [ ] "Play again" closes the dialog and resets points to 0 and rounds to 3
- [ ] "Main menu" goes back to the title screen and resets the game
- [ ] Pressing Esc on the dialog also resets the game
- [ ] After reset: names show "—", images show the placeholder, outcome and message are empty
- [ ] The computer's memory resets too: after a restart, the first round feels random again

## 5. Computer opponent
- [ ] Round 1 of a new game is random (no history yet)
- [ ] Play Superposition Scissors 15 times in a row: you should lose rounds and the game should end (the old infinite-win bug is gone)
- [ ] Repeat the same test with each of the other four moves
- [ ] Mix your moves randomly: the computer should not win much more than you
- [ ] Switch strategy mid-game (e.g. 8× Rock, then 8× Paper): the computer should adapt within a few rounds
- [ ] Difficulty rises as your score rises (harder to keep winning at 8+ points)

## 6. Edge cases
- [ ] Tap moves very fast many times: taps during a reveal are ignored, only one round is counted per reveal, and rounds never go below 0
- [ ] Refresh the page in the middle of a game: it starts fresh with 0 points and 3 rounds
- [ ] Rename or remove one image on purpose: the game keeps working and the console shows only a 404 for that image
- [ ] Turn on airplane mode after the page has loaded: every move image still appears (they are preloaded)

## 7. How to play
- [ ] "How to play" opens from the title screen and during a duel, and closes with "Got it", Esc or a tap outside
- [ ] It also works with the keyboard (Tab to it, Enter or Space)
- [ ] All five rule lines match the result messages in section 2
- [ ] Tapping a move in the title ring draws arrows to the two moves it beats; tapping it again clears them
- [ ] With a mouse, hovering a card marks the moves it beats (green) and the moves that beat it (red)

## 8. Layout and devices
- [ ] Desktop: the whole duel fits on the screen without scrolling
- [ ] Tablet (768px): no horizontal scrolling
- [ ] Phone (360px wide): all five cards sit in one row and the duel fits without scrolling
- [ ] Rotate the phone: the layout still works
- [ ] Browsers: Chrome, Firefox, Safari, Edge (latest versions)

## 9. Accessibility
- [ ] Tab through the page: every button and the difficulty menu show a visible focus outline
- [ ] The game can be played with the keyboard only (Tab + Enter)
- [ ] With a screen reader (VoiceOver or TalkBack), results and scores are announced after each round
- [ ] Turn on "reduce motion" in your device settings: the floor, the objects and the logo stop moving
- [ ] Text is readable against the background (also over the moving floor)

## 10. Sound effects
- [ ] Nothing plays before the first tap on the page
- [ ] Each choice you tap plays a short glassy "measurement" ping
- [ ] A win plays two tones sliding together, then a shimmering chord
- [ ] A defeat plays a wobbling pair of tones that sinks
- [ ] A stalemate plays two calm tones held together
- [ ] The third defeat plays the long "collapse" sound ending in a low drone (not the normal defeat sound)
- [ ] Each sound has a soft echo and does not cut off sharply
- [ ] On a win streak, each extra win sounds a step higher (it stops rising after 7 wins in a row)
- [ ] The "Sound: On" button changes to "Sound: Off" and back when tapped
- [ ] Lock the phone for a minute, unlock it and play on: the sound is back by the next tap
- [ ] Switch to another app that plays sound, come back and play on: the sound is back by the next tap
- [ ] With sound off, nothing plays and the game still works normally
- [ ] Refresh the page: the sound setting is remembered
- [ ] Turning sound back on plays the ping
- [ ] The sound button has a visible focus outline and works with the keyboard
- [ ] On iPhone: if nothing plays, check the ring/silent switch is not on silent
- [ ] Volume is comfortable and not startling on phone speakers and headphones (the game over drone is the loudest sound)

## 11. Difficulty levels
- [ ] The title screen offers Easy, Normal and Hard, with Normal selected on the first visit, and the menu in the duel shows the same level
- [ ] Changing the level starts a fresh game: points 0, rounds 3, empty names and images
- [ ] Refresh the page: the chosen level is remembered
- [ ] Spam one move (for example Superposition Scissors) on Easy, then Hard: it should be much easier to keep winning on Easy
- [ ] Choose moves at random: all three levels should feel about equally fair
- [ ] The level menu has a visible focus outline and works with the keyboard
- [ ] With site data blocked (private tab), the menu still works for the current visit

## 12. Best score
- [ ] Best Score shows 0 on the first visit
- [ ] Winning a round that beats the best score raises Best Score straight away
- [ ] A game that beats the best score shows "New best score!" in the Game Over dialog
- [ ] A game that does not beat it shows no "New best score!" message
- [ ] "Play again" hides the message again, and Best Score keeps its value
- [ ] Refresh the page: Best Score is still there
- [ ] Refresh in the middle of a game after beating the best score: the new best is kept
- [ ] Each level keeps its own best score: switching from Easy to Hard shows the Hard score, and back again shows the Easy score
- [ ] Clear the site data in the browser: Best Score goes back to 0
- [ ] Open the game on a second device or browser: the best score is not shared (it is saved per device)

## 13. Win streak
- [ ] Streak shows 0 at the start of a game
- [ ] Each win adds 1 to Streak
- [ ] A stalemate does not change Streak
- [ ] A defeat resets Streak to 0
- [ ] At 3 wins in a row the streak number lights up, and it goes back to normal after a defeat
- [ ] The Game Over dialog shows "Longest streak" for that game (not the streak at the end)
- [ ] "Play again" and changing the difficulty reset Streak to 0
- [ ] On a 320px-wide phone, all four scoreboard labels fit on one line

## 14. Reveal and lives
- [ ] After a tap, your move appears at once and the opponent's card flickers through moves with "Collapsing…" for about two-thirds of a second
- [ ] The card then lands on the opponent's move, and the result, message and sound appear together
- [ ] The move tiles dim while the opponent's card flickers, and taps are ignored until it lands
- [ ] A defeat turns one orb dark, with a short red flash
- [ ] With "reduce motion" turned on in the device settings, there is no flicker and the result appears straight away
- [ ] Changing the difficulty during a reveal starts a clean new game

## 15. Sharing and install
- [ ] Paste the live link into WhatsApp (or LinkedIn): a preview shows the title, description and the arena image
- [ ] Check the preview with a link preview tool (e.g. opengraph.xyz) if a chat app has cached an old version
- [ ] Android Chrome, "Add to Home screen": the icon and the name "Quantum Duels" appear, and it opens full screen in dark colours
- [ ] iPhone Safari, Share > "Add to Home Screen": the app icon appears
- [ ] After a new commit, a normal refresh shows the new version (the CSS and JS links carry a version number)

- [ ] "Share score" on the Game Over dialog opens the phone's share menu, and the message shows the right points, streak and level
- [ ] Closing the share menu goes back to the dialog with no error
- [ ] On a computer without a share menu, "Copied. Paste it to a friend." appears and pasting gives the message with a working link
- [ ] After sharing, "Play again" and "Main menu" still work

## 16. Visual effects
- [ ] Easy shows northern lights over a lake, Normal shows electron orbits, Hard shows a black hole
- [ ] Changing the level on the title screen and during a duel sends a smooth wave that turns one arena into the next
- [ ] Switching levels very fast ends on the arena of the level that is selected
- [ ] "Play again" keeps the same arena, but it looks different: lights and mist on Easy, orbits and speeds on Normal, disc and gravity on Hard
- [ ] Wait 20 seconds in each arena: a surge (Easy), a pulse (Normal) or a flare (Hard) appears, at irregular times
- [ ] All text is easy to read in all three arenas, on phone and desktop
- [ ] The chosen object flies from its card to your pod
- [ ] Each of the ten results in section 2 has a clash that fits its verb (shatter, slice, cover, dissolve, swallow, sink)
- [ ] The beaten object returns as a dim grey echo
- [ ] A win sends light from the clash to Points; from 3 wins in a row "3 in a row" appears
- [ ] The last round turns the remaining orb and the screen edges red
- [ ] Play fast, tapping as soon as each result appears: nothing is left stuck on the screen
- [ ] Leave the tab and come back: the floor carries on moving
- [ ] An older phone still responds quickly to taps

## 17. After deploying
- [ ] Hard refresh the live site (Ctrl+Shift+R) so you are not seeing cached files
- [ ] Repeat sections 1, 2 and 4 on the live GitHub Pages site
- [ ] Check the repository README matches what the game now does

## Bug log
| Date | What happened | Steps to repeat | Fixed? |
| --- | --- | --- | --- |
| 25 Dec 2026 | The sound sometimes stopped for the rest of the visit | Get a call, lock the phone or switch apps, then play on | Yes, to be confirmed on real phones |
| 25 Dec 2026 | Half of a sliced object stayed on the screen | Win with Superposition Scissors, then play on | Yes |
|  |  |  |  |
