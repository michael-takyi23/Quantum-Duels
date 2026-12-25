# Quantum Duels RPSLS

Welcome to Quantum Duels, a modern take on the classic Rock, Paper, Scissors game with a quantum twist!

![screenshot of the webpage responsiveness](assets/images/mockup.jpg)

## Purpose

The goal of the site is to provide the user with an interactive classic online game that has elements of chance. Quantum Duels follows the rules of Rock, Paper, Scissors, Lizard, Spock but with a quantum twist! This provides a challenging game with an increasing level of difficulty for the user to test their skills and strategies against a quantum opponent (computer).

## How to play

- Pick one of the five quantum choices: Quantum Rock, Photon Paper, Superposition Scissors, Entangled Lizard or Spock Wave-Function.
- Each choice beats two others and loses to two others (see How to play in the game, or tap a move on the title screen).
- You win a quantum point when you prevail, you lose one round when you are defeated, and a stalemate costs nothing.
- Wins in a row build your streak. A defeat resets it.
- The game ends after three defeats. See how many quantum points you can score before then.

## UX Design

### User stories

**As a user**

- I want to easily understand the rules of the game.
- I am interested in knowing my scores and rounds I have left.
- I want to be able to easily interact with the game choices when I click on the choices available.
- I want to be able to see my score and progress during the gameplay.
- I want to understand why I won or lost each round.
- I want to see how many rounds I have won in a row.
- I want to be able to play the game again when I run out of rounds and the game ends.

**All users want to be able to access, interact and comfortably view the game on mobile devices**

## Features

### Pattern matching functionality

- The game has been scripted to create dynamic and responsive gameplay experiences that adapt to user actions, for example button clicks, enhancing the user's engagement and immersion by making the game feel more interactive and reactive.

![button clicks for interactivity](assets/images/move-cards.jpg)

### A limited number of tries before the game is over

- The user is given three rounds of tries before the game is over. The user can keep track of their performance and the number of tries remaining whenever they are defeated by the computer (quantum opponent). Stalemates do not cost a round.

![Limited number of tries "three"](assets/images/scoreboard.jpg)

### A score tracking system

- The game is programmed for the user to keep track of their progress whenever they prevail against the computer (quantum opponent). When they run out of tries, a game over dialog shows their final score and lets them choose to play again.

![Duel outcome to track performance and view score](assets/images/duel-over.jpg)

### Best score

- The scoreboard shows the user's best score. It is saved in the browser, so it is still there the next time they visit.
- Each difficulty level has its own best score, so a score on Easy can't be compared with one on Hard.
- If a game beats the saved best score, the game over dialog shows a "New best score!" message. The best score is saved as soon as it is beaten, so refreshing the page in the middle of a game does not lose it.
- The best score is stored only on the user's own device, so it can't be shared between devices or compared with other players. A leaderboard needs a server, which is still on the list of features left to implement.

### Difficulty levels

- A difficulty choice on the title screen, and a menu during the duel, offer Easy, Normal and Hard. The choice is remembered for the next visit, and Normal is the default.
- Changing the level starts a fresh game, so points can't be carried from one level to another.
- The level sets how often the computer counters the user's predicted choice (see "How the quantum opponent works").

### Round result messages

- After every round the scoreboard explains the result in the words of the rules, for example "Photon Paper covers Quantum Rock" or "Entangled Lizard poisons Spock Wave-Function". For a stalemate it shows which choice both players picked.

### Sound effects

The sounds are designed around the game's quantum theme. Each one is named after the idea it represents:

| Moment | Sound | What it sounds like |
| --- | --- | --- |
| Choosing a move | Measurement | A short glassy ping that drops in pitch, like a state being observed |
| Win | Constructive interference | Two tones slide together into one, then a shimmering, dreamy chord rings out |
| Defeat | Decoherence | A wobbling, out-of-tune pair of tones that sinks and falls apart |
| Stalemate | Superposition | Two pure tones held together, gently beating against each other |
| Game over | Wave function collapse | A cluster of tones that all fall into one deep, low drone |

- Every sound has a soft echo, so it rings out as if in empty space.
- Twin oscillators tuned slightly apart make the tones "beat" like interfering waves.
- On a win streak, the win sound rises a step higher with every extra win in a row, like an electron climbing energy levels.
- The sounds are generated in the browser with the Web Audio API, so the site needs no audio files.
- If the phone pauses the sound (a call, a notification, a locked screen or another app), it comes back on return to the game or with the next tap.
- A "Sound: On / Off" button at the top lets the user mute the game, and the choice is remembered the next time they visit. No sound plays until the user's first tap, as browsers require.

### The reveal

- After the player picks a move, the opponent's card flickers through the moves for about two-thirds of a second ("superposition"), then lands on its move ("collapse") and the result appears.
- The opponent's move is fixed the moment the player taps; the reveal only shows it, so it can't be influenced.
- Taps during the reveal are ignored, which also stops accidental double taps.
- Players who turn on "reduce motion" in their device settings see the result straight away.

### Rounds as lives

- The three rounds are shown as three glowing orbs. Each defeat turns one dark with a short red flash.
- Screen readers still hear the number of rounds left.

### Built for sharing and mobile

- **Fast loading:** the move images are WebP files, about 360 KB in total, and are preloaded, so each reveal is instant, even on mobile data.
- **Link previews:** Open Graph tags and a preview image mean a shared link shows a title, description and picture on WhatsApp, LinkedIn, X and Facebook.
- **Add to home screen:** the web app manifest has the game's name, icons and dark colours, so it can be installed on a phone like an app.
- **No libraries:** the graphics are plain CSS, Canvas and WebGL, so there is nothing extra to download.
- **Always the latest version:** the CSS and JavaScript links carry a version number, so returning players get updates straight away. Raise the number (`?v=…`) in `index.html` with every release.
- **No double-tap zoom** on the move tiles when tapping fast on a phone.

### Share your score

- "Share score" on the game over dialog makes a message with the points, longest streak, level and a link to the game.
- On phones it opens the device's own share menu (WhatsApp, Messages and so on). Where there is no share menu, the message is copied, ready to paste.
- Nothing is sent to a server, and the player chooses who gets the message.

### Win streak

- The scoreboard shows the current streak: wins in a row. A stalemate keeps the streak going, and a defeat resets it to 0.
- From 3 wins in a row, the streak number burns gold and a message such as "3 in a row" appears.
- The game over dialog shows the longest streak of that game.

### The ability to play against the computer

- The game has been programmed for versus computer only (quantum opponent). The computer uses prediction to make a counter move against the user's choices (quantum choices). See "How the quantum opponent works" below.

![choice display section for both user choice and computer choice](assets/images/arena.jpg)

### The collapse chamber (visual design)

Every effect stands for something in the game. Cyan is always the player, magenta is always the opponent.

![Title screen](assets/images/title-screen.jpg)

- **The arena floor** is a live interference pattern: waves from the player's pod meet waves from the opponent's pod. A win streak makes the cyan waves stronger, and each lost round makes the magenta ones stronger.
- **The five moves** are 3D objects that show their quantum names: a rock split into floating pieces, a sheet of light, scissors in several positions at once, two lizards bound together, and a Vulcan salute with a wave around it.
- **Every rule has its own clash.** Rock shatters what it crushes, Scissors slices in two, Paper lands on top, Lizard swallows Paper, Spock turns Rock to dust. The beaten move returns as a dim echo so both picks stay readable.
- **Points travel** from the clash to the scoreboard. Streaks, a new best score, a lost round and the last round each have their own signal.
- **Effects never slow the game.** The next move can be played as soon as the result is shown; a new pick cuts the old effect short.
- **Fallbacks:** without WebGL a still background is shown, slow devices get a lighter background automatically, and "reduce motion" turns the movement off.

### Title screen and rules

- The title screen shows the five moves in a ring. Tapping one draws arrows to the two moves it beats.
- "How to play" opens the full rules from anywhere. With a mouse or keyboard, the cards also show which moves the selected one beats and loses to.

### Three arenas

Each difficulty level has its own animated arena, so the place shows how dangerous the opponent is.

![The three arenas: Easy, Normal and Hard](assets/images/arenas.jpg)

| Level | Arena | What moves |
| --- | --- | --- |
| Easy | The Still Lake | Slow northern lights, mirrored in calm water |
| Normal | The Collapse Chamber | Electron orbits turning in a violet haze |
| Hard | The Event Horizon | A black hole with a burning disc; the floor streams towards it and the waves run faster |

- Changing the level sends a wave across the screen that turns one arena into the next.
- **Living worlds:** the arenas are not loops. Every new duel sets new strengths for its world, and they keep drifting slowly while the duel runs:
  - Still Lake: how far the northern lights sway, their colour, the mist and the ripples that break the reflection
  - Collapse Chamber: speed and direction of each electron, brightness and shape of the orbits, the haze
  - Event Horizon: heat and width of the disc, how strongly gravity bends the sky and the floor, the number of embers
- **Now and then something happens,** after a random pause of 5 to 14 seconds: a surge runs along the northern lights, the nucleus sends out a pulse, or matter flares up around the black hole.
- The player stays cyan and the opponent stays magenta in every arena.

### Loading and opening

- The loading bar follows the real progress of the images. Loading ends after four seconds at most, even if a file loads slowly.
- "Tap to begin" starts an opening of about 3.5 seconds: the particle collapses, waves from both sides form the arena floor, their light rises and builds the logo, the five moves appear and Start duel lights up.
- The opening has its own quiet electronic sound, in time with the picture. Browsers only allow sound after a tap, which is why the game asks for one. With sound turned off, the opening starts by itself.
- A tap anywhere, or Skip, goes straight to the title screen. With "reduce motion" on, there is no opening.

### How the quantum opponent works

- The computer remembers the user's previous choices. Older choices fade a little each round, so it adapts when the user changes strategy.
- It predicts the user's most likely next choice and, with a certain chance, plays one of the two choices that beat it.
- That chance depends on the difficulty level. It starts at a base value and rises for every point the user scores, up to a maximum:

  | Level | Starts at | Rises by | Maximum |
  | --- | --- | --- | --- |
  | Easy | 10% | 2% per point | 35% |
  | Normal | 30% | 5% per point | 70% |
  | Hard | 50% | 5% per point | 85% |

- Otherwise the computer plays a random choice, and the first round of every game is random.
- The computer chooses before it sees the user's current choice, so it cannot cheat.
- The levels only punish predictable play. In a simulation of 20,000 games per level, a player choosing randomly scored about 3 points per game on every level, while a player who kept choosing Superposition Scissors scored about 2.3 on Easy, 1.5 on Normal and 1.1 on Hard.

## Wireframe for project

Balsamiq was used to create the wireframes during the design process.

- Desktop view
![Desktop view](assets/images/desktop-view.png)

- ipad view
![ipad view](assets/images/ipadview.png)

- Smart phones view

  ![Mobile phone view](assets/images/mobilephoneview.png)

## Features Left to Implement

### Implement a multiplayer mode for online battles

- This will enable the game to be more interactive and fun for users to be able to play with other users and not only against the quantum opponent (computer). This will need a server that decides the results, and a "commit then reveal" step so that neither player can see the other's choice first.

### Leaderboard system

- To rank players based on their performance (score). This will make the game more competitive and interesting for the user as they'll be able to track their progress and achievements. Scores will need to be checked by a server, because a score kept only in the browser can be edited by the player.

## Technologies used

- HTML
- CSS
- JAVASCRIPT (including the Web Audio API for sound effects, WebGL and Canvas for visual effects)
  - `assets/script.js` holds the game rules, the opponent and the page updates
  - `assets/fx.js` holds the visual effects only; the game works without them
- GITHUB
- CODEANYWHERE

## Testing

A full manual test checklist is in [TESTING.md](TESTING.md). It covers the rules and result messages, score and rounds, game over and reset, the computer opponent, edge cases, screen sizes and accessibility.

### Validator Testing

- HTML
  - Errors found when passing my code through the validator were in the header element: some links weren't properly placed and the script closing tag was missing. By placing the appropriate tags and links to my favicon and style.css the errors were fixed. All buttons when clicked reacted and worked as expected. No errors were returned when passing the code again through the official [W3C validator](https://validator.w3.org/).

  ![W3C test for HTML](assets/images/html-validator.png)

- CSS
  - Passing the code through the Jigsaw validator, I realised that I did not place closing semicolons on most of the styles for some ids and classes. After adding the semicolons and passing the code through the validator again, no errors were returned.

  ![W3C test for CSS](assets/images/CSS-validator.png)

- JS
  - When passing my code through JSHint, I realised that most of the statements lacked closure, for example semicolons and some parentheses, and some of the camelCase names weren't written properly. After correcting the errors and rechecking the code, no errors were returned. Some buttons also weren't responding because of a mistake in my event listeners: I had used get elements by class name instead of tag name for my buttons, and I had forgotten the index, for example `[i]`. After fixing them and using the right methods, I passed the code through [JSHint](https://jshint.com/) again. It showed one warning, but everything worked fine, including the event listeners and the adaptive computer functions.
  - The code was later refactored: the button listeners now use one delegated click listener, and the game logic is separated from the page updates.

- Accessibility
  - I confirmed that the colors and fonts chosen are easy to read and accessible by running the site through Lighthouse in devtools.
  - The media queries responded positively when I checked the responsiveness on various devices, especially mobile devices. I used [responsivedesignchecker](https://responsivedesignchecker.com/) and [AmIresponsive](https://ui.dev/amiresponsive?/).
  - The latest version also has visible keyboard focus, screen reader announcements for results and scores, and reduced motion support.

## Lighthouse tests

Lighthouse test on accessibility through the Dev-tools on Google Chrome for both smart devices and desktops respectively.

![accessibility score on mobile devices](assets/images/lighthouse-mobile.png)
![accessibility score on desktop and other bigger devices](assets/images/lighthouse-desktop.png)

### Bugs

- **Superposition Scissors exploit.** Upon testing the website and playing the game, it came to my notice that the user could continue playing and winning without running out of rounds just by selecting the Superposition Scissors choice, which could encourage cheating. The computer could not counter the move regardless of the number of times the user selected it. This made the game boring because the user could easily win as many times as they pleased. The problem was in how I wrote the `makeAdaptiveComputerChoice` function. The fix was to rewrite the opponent logic: the computer keeps a history of the user's choices, predicts the most likely next choice, and uses `counterMove()` to play one of the two choices that beat it. With `Math.random()`, it counters the predicted choice with a chance that starts at 30% and rises with the score, up to 70%, and plays randomly otherwise. Repeating one choice now loses.

- **Unstable page content.** On desktops and smaller devices, the content of the page was not stable. When I slid the content to the left, a big gap appeared on the side of the page, shifting the contents to the right. I figured that some of my H1 and H2 elements were too big and pushed the other elements from their original position. By adding a max-width of 50vw and a margin of 20px auto to my H1 element, the bug was solved.

- **Layout overflow on small screens.** The choice buttons used a fixed width and large side margins, which could overflow on narrow screens. They are now laid out with flexbox and fit any screen width.

## Deployment

This website was deployed to GitHub Pages. The steps to deploy are as follows:

- Log in to GitHub and locate the GitHub repository.
- At the top of the repository (not top of page), locate the "Settings" button on the menu.
- Scroll down to find the GitHub Pages section.
- Click on Pages and locate Build and Deployment.
- From the Source section click the drop-down menu called "None" and select "Main Branch".
- Select save and then refresh the page, then scroll back down the refreshed page to get the deployed website link.

The website can be accessed from the following link - [Quantum Duels](https://michael-takyi23.github.io/Quantum-Duels/)

## Forking the GitHub Repository

By forking the GitHub repository we make a copy of the original repository on our GitHub account to view and/or make changes without affecting the original repository, by using the following steps:

- Log in to GitHub and locate the GitHub repository.
- At the top of the repository (not top of page), just above the "Settings" button on the menu, locate the "Fork" button.
- You should now have a copy of the original repository in your GitHub account.

## Credits

### Contents

- The fonts for the webpage were sourced from [Google fonts](https://fonts.google.com/).

### Media

- The 3D move images were made for this game with the help of Claude (Anthropic).

### Acknowledgements

- My mentor for continuous helpful feedback.
- Thanks to the CI Love Math walkthrough project, which gave me the idea to build the structure for the various functions in my script.js and also to create my event listener for the button clicks.
- Thanks to CI tutor support for the swift and effective response when I faced issues with my workspace on Codeanywhere.
- The code was reviewed and refactored with the help of Claude (Anthropic).
