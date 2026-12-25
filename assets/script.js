'use strict';

/* ---------- Config ---------- */
const STARTING_ROUNDS = 3;
// How often the computer counters its prediction: the starting chance,
// the extra chance per point scored, and the highest it can reach
const DIFFICULTIES = {
    easy: { base: 0.1, perPoint: 0.02, max: 0.35 },
    normal: { base: 0.3, perPoint: 0.05, max: 0.7 },
    hard: { base: 0.5, perPoint: 0.05, max: 0.85 }
};
const DEFAULT_DIFFICULTY = 'normal';
const DIFFICULTY_KEY = 'quantumDuelsDifficulty';
const BEST_SCORES_KEY = 'quantumDuelsBest';
const HOT_STREAK = 3;                 // streak length that lights up the counter
const HISTORY_DECAY = 0.8;            // older moves fade so the computer adapts
const IMAGE_DIR = 'assets/images/moves/';
const IMAGE_EXT = '.webp';
const PLACEHOLDER_IMAGE = `${IMAGE_DIR}qubit${IMAGE_EXT}`;
const CURTAIN_TIMEOUT_MS = 4000;      // never let the intro curtain hang
const REVEAL_MS = 650;                // how long the opponent stays "in superposition"
const REVEAL_FLICKER_MS = 70;         // how often its image flickers during the reveal
const OPENING_MS = 3600;              // length of the opening, matched by style.css and fx.js
const GAME_OVER_DELAY_MS = 1500;      // lets the last clash play before the results open

/* ---------- Rules ---------- */
const CHOICES = [
    'quantumRock',
    'photonPaper',
    'superpositionScissors',
    'entangledLizard',
    'spockWaveFunction'
];

const CHOICE_NAMES = {
    quantumRock: 'Quantum Rock',
    photonPaper: 'Photon Paper',
    superpositionScissors: 'Superposition Scissors',
    entangledLizard: 'Entangled Lizard',
    spockWaveFunction: 'Spock Wave-Function'
};

// Each choice beats the two choices in its list
const BEATS = {
    quantumRock: ['superpositionScissors', 'entangledLizard'],
    photonPaper: ['quantumRock', 'spockWaveFunction'],
    superpositionScissors: ['photonPaper', 'entangledLizard'],
    entangledLizard: ['spockWaveFunction', 'photonPaper'],
    spockWaveFunction: ['quantumRock', 'superpositionScissors']
};

// What the winner does to the loser, e.g. "Photon Paper covers Quantum Rock"
const ACTIONS = {
    quantumRock: { superpositionScissors: 'crushes', entangledLizard: 'crushes' },
    photonPaper: { quantumRock: 'covers', spockWaveFunction: 'disproves' },
    superpositionScissors: { photonPaper: 'cuts', entangledLizard: 'decapitates' },
    entangledLizard: { photonPaper: 'eats', spockWaveFunction: 'poisons' },
    spockWaveFunction: { superpositionScissors: 'smashes', quantumRock: 'vaporizes' }
};

// Short names for the hints, where the full ones would not fit
const SHORT_NAMES = {
    quantumRock: 'Rock',
    photonPaper: 'Paper',
    superpositionScissors: 'Scissors',
    entangledLizard: 'Lizard',
    spockWaveFunction: 'Spock'
};

// Order around the title ring: each move beats the next one and the one three places on
const RING_ORDER = [
    'superpositionScissors', 'photonPaper', 'quantumRock', 'entangledLizard', 'spockWaveFunction'
];

const OUTCOME_TEXT = {
    win: 'You Prevailed!',
    lose: 'Quantum Defeat!',
    tie: 'Quantum Stalemate!'
};

/* ---------- State ---------- */
function createEmptyHistory() {
    return Object.fromEntries(CHOICES.map((choice) => [choice, 0]));
}

const state = {
    score: 0,
    rounds: STARTING_ROUNDS,
    history: createEmptyHistory(),
    difficulty: DEFAULT_DIFFICULTY,
    beatBest: false, // true once this game has beaten the saved best score
    streak: 0,        // wins in a row (a stalemate keeps it, a defeat resets it)
    longestStreak: 0, // longest streak in the current game
    revealing: false  // true while the opponent's move is being revealed
};

// Timers for the reveal, so a new game can cancel one in progress
const reveal = { flicker: null, done: null, over: null };

/* ---------- DOM ---------- */
const el = {
    curtain: document.getElementById('curtain-raiser'),
    arena: document.getElementById('duel-results'),
    choices: document.getElementById('choices'),
    playerName: document.getElementById('playerChoiceName'),
    computerName: document.getElementById('computerChoiceName'),
    playerImage: document.getElementById('playerChoiceImage'),
    computerImage: document.getElementById('computerChoiceImage'),
    outcome: document.getElementById('duelOutcome'),
    reason: document.getElementById('duelReason'),
    points: document.getElementById('quantumPoints'),
    rounds: document.getElementById('duelRounds'),
    gameOver: document.getElementById('gameOver'),
    finalScore: document.getElementById('finalScore'),
    soundToggle: document.getElementById('soundToggle'),
    difficulty: document.getElementById('difficulty'),
    bestScore: document.getElementById('bestScore'),
    newBest: document.getElementById('newBest'),
    streak: document.getElementById('winStreak'),
    finalStreak: document.getElementById('finalStreak'),
    shareButton: document.getElementById('shareButton'),
    shareStatus: document.getElementById('shareStatus'),
    soundLabel: document.getElementById('soundLabel'),
    loadBar: document.getElementById('loadBar'),
    enterButton: document.getElementById('enterButton'),
    skipButton: document.getElementById('skipButton'),
    topbar: document.querySelector('.topbar'),
    title: document.getElementById('title'),
    duel: document.getElementById('duel'),
    levels: document.getElementById('levels'),
    titleBest: document.getElementById('titleBest'),
    startButton: document.getElementById('startButton'),
    menuButton: document.getElementById('menuButton'),
    ring: document.getElementById('ring'),
    ringHint: document.getElementById('ringHint'),
    rules: document.getElementById('rules'),
    rulesButton: document.getElementById('rulesButton'),
    movesTitle: document.getElementById('moves-title')
};

/* ---------- Saved settings (optional: the game works without storage) ---------- */
function readStorage(key) {
    try {
        return localStorage.getItem(key);
    } catch (error) {
        return null; // storage blocked
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (error) {
        // storage blocked: the setting simply won't be remembered
    }
}

function loadBestScores() {
    let saved = null;
    try {
        saved = JSON.parse(readStorage(BEST_SCORES_KEY));
    } catch (error) {
        saved = null; // damaged data: start again from zero
    }
    return Object.fromEntries(
        Object.keys(DIFFICULTIES).map((level) => [level, Number(saved && saved[level]) || 0])
    );
}

function loadDifficulty() {
    const saved = readStorage(DIFFICULTY_KEY);
    return saved in DIFFICULTIES ? saved : DEFAULT_DIFFICULTY;
}

let bestScores = loadBestScores();

/* ---------- Sound (generated with the Web Audio API, no audio files) ---------- */
// The sounds follow the quantum theme:
//   click     – "measurement": a glassy ping that drops as the state is observed
//   win       – "constructive interference": two tones slide into one, then a shimmering chord
//   lose      – "decoherence": a detuned, wobbling pair that sinks and falls apart
//   tie       – "superposition": two pure tones held together, gently beating
//   gameOver  – "wave function collapse": a cluster of tones that all fall into one low drone
// Every sound passes through a soft echo so it rings out like it's in empty space.
const SOUND_SETTING_KEY = 'quantumDuelsSound';
const RESULT_SOUND_DELAY = 0.22; // seconds after the reveal lands, in time with the hit
const STREAK_STEP = 2;           // semitones the win sound rises per extra win in a row
const MAX_STREAK_STEPS = 6;

// Each note: f = start frequency (Hz), to = frequency it glides to, at = start offset (s),
// len = length (s), type = wave, vol = volume, atk = fade-in (s),
// detune = cents between twin oscillators (creates beating), echo = amount sent to the echo
const SOUNDS = {
    click: [
        { f: 2093, to: 1046.5, len: 0.09, vol: 0.05, echo: 0.15 }
    ],
    win: [
        { f: 493.88, to: 523.25, len: 0.3, vol: 0.05 },
        { f: 554.37, to: 523.25, len: 0.3, vol: 0.05 },
        { f: 523.25, at: 0.22, len: 0.8, vol: 0.06, detune: 6 },
        { f: 659.25, at: 0.29, len: 0.8, vol: 0.05, detune: 6 },
        { f: 739.99, at: 0.36, len: 0.8, vol: 0.045, detune: 6 },
        { f: 987.77, at: 0.43, len: 1.0, vol: 0.04, detune: 6, type: 'triangle' }
    ],
    lose: [
        { f: 392, to: 196, len: 0.75, vol: 0.07, detune: 30 },
        { f: 293.66, to: 146.83, at: 0.05, len: 0.75, vol: 0.045, detune: 30, type: 'triangle' }
    ],
    tie: [
        { f: 392, len: 1.0, vol: 0.05, detune: 4, atk: 0.18 },
        { f: 587.33, len: 1.0, vol: 0.04, detune: 4, atk: 0.18 }
    ],
    gameOver: [
        { f: 523.25, to: 130.81, len: 1.6, vol: 0.035, detune: 15 },
        { f: 587.33, to: 130.81, len: 1.6, vol: 0.035, detune: 15 },
        { f: 659.25, to: 130.81, len: 1.6, vol: 0.035, detune: 15 },
        { f: 739.99, to: 130.81, len: 1.6, vol: 0.035, detune: 15 },
        { f: 65.41, at: 1.35, len: 1.8, vol: 0.07, atk: 0.25, echo: 0.4 }
    ],
    // In time with the opening: the floor hums into being, two waves meet in one note,
    // the logo lands on the chord, five pings for the five moves, one for Start duel
    opening: [
        { f: 65.41, to: 130.81, len: 2.1, vol: 0.06, atk: 1.3, detune: 8 },
        { f: 196, to: 261.63, len: 2.0, vol: 0.028, atk: 0.9, type: 'triangle' },
        { f: 349.23, to: 261.63, len: 2.0, vol: 0.028, atk: 0.9, type: 'triangle' },
        { f: 2349.32, at: 0.95, len: 0.12, vol: 0.009 },
        { f: 1760, at: 1.15, len: 0.12, vol: 0.01 },
        { f: 2637.02, at: 1.32, len: 0.12, vol: 0.01 },
        { f: 2093, at: 1.5, len: 0.12, vol: 0.011 },
        { f: 2793.83, at: 1.66, len: 0.12, vol: 0.011 },
        { f: 130.81, at: 1.95, len: 1.7, vol: 0.05, detune: 6 },
        { f: 261.63, at: 1.95, len: 1.7, vol: 0.035, detune: 6 },
        { f: 329.63, at: 1.98, len: 1.7, vol: 0.03, detune: 6 },
        { f: 369.99, at: 2.01, len: 1.7, vol: 0.026, detune: 6 },
        { f: 493.88, at: 2.04, len: 1.7, vol: 0.026, detune: 6 },
        { f: 523.25, at: 2.2, len: 0.3, vol: 0.016 },
        { f: 587.33, at: 2.31, len: 0.3, vol: 0.016 },
        { f: 659.25, at: 2.42, len: 0.3, vol: 0.016 },
        { f: 739.99, at: 2.53, len: 0.3, vol: 0.016 },
        { f: 987.77, at: 2.64, len: 0.4, vol: 0.016 },
        { f: 1046.5, at: 2.95, len: 0.9, vol: 0.026, atk: 0.12, detune: 5 }
    ]
};

let audio = null; // { context, master, echo } once created
let soundOn = loadSoundSetting();

function loadSoundSetting() {
    return readStorage(SOUND_SETTING_KEY) !== 'off'; // default is sound on
}

function saveSoundSetting() {
    writeStorage(SOUND_SETTING_KEY, soundOn ? 'on' : 'off');
}

// Created on the first click, because browsers only allow audio after a user action
function getAudio() {
    if (!audio) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        const context = new AudioContextClass();

        const master = context.createGain();
        master.gain.value = 0.9;
        master.connect(context.destination);

        // Echo: delay -> darkening filter -> feedback back into the delay
        const echo = context.createGain();
        const delayLine = context.createDelay(1);
        const tone = context.createBiquadFilter();
        const feedback = context.createGain();
        delayLine.delayTime.value = 0.23;
        tone.type = 'lowpass';
        tone.frequency.value = 2200;
        feedback.gain.value = 0.35;
        echo.connect(delayLine);
        delayLine.connect(tone);
        tone.connect(feedback);
        feedback.connect(delayLine);
        tone.connect(master);

        audio = { context, master, echo };
    }
    return audio;
}

/* Phones pause the audio after a call, a notification, a locked screen or a switch to
   another app. Safari calls that 'interrupted', other browsers 'suspended'. Sometimes the
   audio even claims to be running while its clock stands still. All of these are repaired
   here, on return to the game and on every tap (some browsers only allow it on a tap). */
const SOUND_MAX_WAIT_MS = 600; // a sound that would come later than this is dropped
const audioClock = { time: 0, seen: 0 };

function isAudioStuck() {
    const { context } = audio;
    if (context.state === 'closed') return true;
    const now = performance.now();
    if (context.state !== 'running') {
        audioClock.seen = 0;
        return false;
    }
    if (audioClock.seen && context.currentTime === audioClock.time) return now - audioClock.seen > 800;
    audioClock.time = context.currentTime;
    audioClock.seen = now;
    return false;
}

function wakeAudio() {
    if (!audio || !soundOn) return;
    try {
        if (isAudioStuck()) {
            if (audio.context.state !== 'closed') audio.context.close().catch(() => {});
            audio = null;
            audioClock.seen = 0;
            getAudio();
        }
        if (audio.context.state !== 'running') audio.context.resume().catch(() => {});
    } catch (error) {
        // The game must keep working even if audio fails
    }
}

// Runs the action once sound can be heard. Without the wait, notes would pile up while
// the audio is paused and all play at once later.
function whenAudible(action, maxWait = SOUND_MAX_WAIT_MS) {
    const engine = getAudio();
    if (!engine) return;
    if (engine.context.state === 'running') {
        action(engine);
        return;
    }
    const asked = performance.now();
    engine.context.resume().then(() => {
        if (soundOn && performance.now() - asked < maxWait) action(engine);
    }).catch(() => {}); // refused: the next tap tries again
}

['pointerup', 'touchend', 'click', 'keydown'].forEach((type) => {
    document.addEventListener(type, wakeAudio, { capture: true, passive: true });
});
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) wakeAudio();
});
window.addEventListener('pageshow', wakeAudio);
window.addEventListener('focus', wakeAudio);

function playNote({ context, master, echo }, note, delay, pitch) {
    const {
        f, to = null, at = 0, len, type = 'sine', vol, atk = 0.01, detune = 0, echo: send = 0.3
    } = note;
    const start = context.currentTime + delay + at;
    const end = start + len;

    // Envelope: fade in, then fade out so nothing clicks or pops
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + atk);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    gain.connect(master);

    const echoSend = context.createGain();
    echoSend.gain.value = send;
    gain.connect(echoSend);
    echoSend.connect(echo);

    // Twin oscillators pulled slightly apart make the tones beat like interfering waves
    const twins = detune ? [-detune / 2, detune / 2] : [0];
    twins.forEach((cents) => {
        const oscillator = context.createOscillator();
        oscillator.type = type;
        oscillator.detune.value = cents;
        oscillator.frequency.setValueAtTime(f * pitch, start);
        if (to) oscillator.frequency.exponentialRampToValueAtTime(to * pitch, start + len * 0.85);
        oscillator.connect(gain);
        oscillator.start(start);
        oscillator.stop(end + 0.05);
    });
}

function playSound(name, delay = 0, pitch = 1) {
    if (!soundOn) return;
    try {
        whenAudible((engine) => {
            SOUNDS[name].forEach((note) => playNote(engine, note, delay, pitch));
        });
    } catch (error) {
        // The game must keep working even if audio fails
    }
}

// The opening is long, so it plays through its own volume control and can be faded when skipped
let openingVolume = null;
function playOpeningSound() {
    if (!soundOn) return;
    try {
        whenAudible((engine) => {
            if (!opening.playing || opening.ended) return; // skipped before the sound was ready
            const master = engine.context.createGain();
            const echo = engine.context.createGain();
            master.connect(engine.master);
            echo.connect(engine.echo);
            openingVolume = { context: engine.context, gains: [master.gain, echo.gain] };
            SOUNDS.opening.forEach((note) => playNote({ context: engine.context, master, echo }, note, 0, 1));
        });
    } catch (error) {
        // The opening works without sound
    }
}

function fadeOpeningSound() {
    if (!openingVolume) return;
    const { context, gains } = openingVolume;
    gains.forEach((gain) => gain.setTargetAtTime(0, context.currentTime, 0.06));
    openingVolume = null;
}

// Each extra win in a row raises the win sound, like climbing energy levels
function streakPitch(streak) {
    const steps = Math.min(Math.max(streak - 1, 0), MAX_STREAK_STEPS);
    return 2 ** ((steps * STREAK_STEP) / 12);
}

function renderSoundToggle() {
    el.soundLabel.textContent = soundOn ? 'Sound: On' : 'Sound: Off';
    el.soundToggle.setAttribute('aria-pressed', String(soundOn));
}

/* ---------- Images ---------- */
function imagePath(choice) {
    return `${IMAGE_DIR}${choice}${IMAGE_EXT}`;
}

// Load every move image up front, so each reveal is instant. The bar shows real progress.
const preloadedImages = [];
function preloadImages() {
    let loaded = 0;
    const names = ['qubit', ...CHOICES, ...CHOICES.map((choice) => `${choice}-sm`)];
    return Promise.all(names.map((name) => new Promise((resolve) => {
        const image = new Image();
        image.onload = image.onerror = () => {
            loaded++;
            el.loadBar.style.transform = `scaleX(${loaded / names.length})`;
            resolve();
        };
        image.src = imagePath(name);
        preloadedImages.push(image);
    })));
}

function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/* ---------- Game logic (no DOM access) ---------- */
function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
}

// Returns 'win', 'lose' or 'tie' from the player's point of view
function getOutcome(playerPick, computerPick) {
    if (playerPick === computerPick) return 'tie';
    return BEATS[playerPick].includes(computerPick) ? 'win' : 'lose';
}

// Explains the result, e.g. "Photon Paper covers Quantum Rock"
function getReason(playerPick, computerPick, outcome) {
    if (outcome === 'tie') {
        return `Both chose ${CHOICE_NAMES[playerPick]}`;
    }
    const winner = outcome === 'win' ? playerPick : computerPick;
    const loser = outcome === 'win' ? computerPick : playerPick;
    return `${CHOICE_NAMES[winner]} ${ACTIONS[winner][loser]} ${CHOICE_NAMES[loser]}`;
}

function recordPlayerMove(choice) {
    CHOICES.forEach((c) => { state.history[c] *= HISTORY_DECAY; });
    state.history[choice] += 1;
}

// The player's most likely next move, or null when there is no history yet
function predictPlayerMove() {
    const best = Math.max(...CHOICES.map((c) => state.history[c]));
    if (best === 0) return null;
    return pickRandom(CHOICES.filter((c) => state.history[c] === best));
}

// One of the two choices that beat the given move
function counterMove(move) {
    return pickRandom(CHOICES.filter((c) => BEATS[c].includes(move)));
}

// Difficulty rises with the score; otherwise the computer plays randomly
function chooseComputerMove() {
    const level = DIFFICULTIES[state.difficulty];
    const counterChance = Math.min(level.base + state.score * level.perPoint, level.max);
    const prediction = predictPlayerMove();

    if (prediction !== null && Math.random() < counterChance) {
        return counterMove(prediction);
    }
    return pickRandom(CHOICES);
}

/* ---------- Rendering ---------- */
// Rounds are shown as glowing orbs ("lives"); a hidden number keeps them readable for screen readers
function buildLives() {
    const orbs = Array.from({ length: STARTING_ROUNDS }, () => {
        const orb = document.createElement('span');
        orb.className = 'orb';
        orb.setAttribute('aria-hidden', 'true');
        orb.addEventListener('animationend', () => orb.classList.remove('just-lost'));
        return orb;
    });
    const count = document.createElement('span');
    count.className = 'sr-only';
    el.rounds.replaceChildren(...orbs, count);
}

function renderLives() {
    const orbs = el.rounds.querySelectorAll('.orb');
    orbs.forEach((orb, index) => {
        const lost = index >= state.rounds;
        if (lost && !orb.classList.contains('is-lost')) orb.classList.add('just-lost');
        orb.classList.toggle('is-lost', lost);
    });
    el.rounds.querySelector('.sr-only').textContent = state.rounds;
}

function renderScoreboard() {
    el.points.textContent = state.score;
    renderLives();
    el.bestScore.textContent = bestScores[state.difficulty];
    el.streak.textContent = state.streak;
    el.streak.parentElement.classList.toggle('is-hot', state.streak >= HOT_STREAK);
    el.titleBest.textContent = bestScores[state.difficulty];
}

function renderPlayer(playerPick) {
    el.playerName.textContent = CHOICE_NAMES[playerPick];
    el.playerImage.src = imagePath(playerPick);
    el.playerImage.alt = `Your choice: ${CHOICE_NAMES[playerPick]}`;
}

function renderRound(playerPick, computerPick, outcome) {
    renderPlayer(playerPick);
    el.computerName.textContent = CHOICE_NAMES[computerPick];
    el.computerImage.src = imagePath(computerPick);
    el.computerImage.alt = `Opponent's choice: ${CHOICE_NAMES[computerPick]}`;

    el.outcome.textContent = OUTCOME_TEXT[outcome];
    el.outcome.className = `outcome-${outcome}`;
    el.reason.textContent = getReason(playerPick, computerPick, outcome);
}

/* ---------- Game flow ---------- */
function playRound(playerPick) {
    if (!CHOICES.includes(playerPick) || state.rounds <= 0 || state.revealing) return;

    // The computer chooses BEFORE it learns the player's current move
    const computerPick = chooseComputerMove();
    const outcome = getOutcome(playerPick, computerPick);
    const previousBest = bestScores[state.difficulty];
    const hadBeatenBest = state.beatBest;
    recordPlayerMove(playerPick);

    if (outcome === 'win') {
        state.score++;
        state.streak++;
        state.longestStreak = Math.max(state.longestStreak, state.streak);
        // Saved straight away, so a refresh mid-game never loses a best score
        if (state.score > bestScores[state.difficulty]) {
            bestScores[state.difficulty] = state.score;
            state.beatBest = true;
            writeStorage(BEST_SCORES_KEY, JSON.stringify(bestScores));
        }
    }
    if (outcome === 'lose') {
        state.rounds--;
        state.streak = 0;
    }

    // Celebrated once per game, and not for the very first point ever scored
    const newBest = state.beatBest && !hadBeatenBest && previousBest > 0;
    playSound('click');
    QuantumFX.pick(el.choices.querySelector(`[data-choice="${playerPick}"]`), playerPick);
    revealRound(playerPick, computerPick, outcome, newBest);
}

// The opponent's move is already fixed; the reveal only shows it.
// Its image flickers through the moves ("superposition"), then lands ("collapse").
function revealRound(playerPick, computerPick, outcome, newBest) {
    const finish = () => {
        cancelReveal();
        renderRound(playerPick, computerPick, outcome);
        renderScoreboard();
        const winner = outcome === 'win' ? playerPick : computerPick;
        const loser = outcome === 'win' ? computerPick : playerPick;
        QuantumFX.clash({
            outcome, playerPick, computerPick, newBest,
            verb: ACTIONS[winner][loser],
            streak: state.streak,
            rounds: state.rounds
        });
        if (state.rounds === 0) {
            playSound('gameOver', RESULT_SOUND_DELAY);
            reveal.over = setTimeout(endGame, prefersReducedMotion() ? 0 : GAME_OVER_DELAY_MS);
        } else {
            playSound(outcome, RESULT_SOUND_DELAY, outcome === 'win' ? streakPitch(state.streak) : 1);
        }
    };

    if (prefersReducedMotion()) {
        finish();
        return;
    }

    state.revealing = true;
    el.arena.classList.add('is-revealing');
    el.choices.classList.add('is-revealing');
    el.choices.setAttribute('aria-busy', 'true');

    renderPlayer(playerPick);
    el.computerName.textContent = '…';
    el.computerImage.alt = 'Opponent is choosing';
    el.outcome.textContent = 'Collapsing…';
    el.outcome.className = 'outcome-pending';
    el.reason.textContent = '';

    let shown = null;
    reveal.flicker = setInterval(() => {
        shown = pickRandom(CHOICES.filter((choice) => choice !== shown));
        el.computerImage.src = imagePath(shown);
    }, REVEAL_FLICKER_MS);
    reveal.done = setTimeout(finish, REVEAL_MS);
}

function cancelReveal() {
    clearInterval(reveal.flicker);
    clearTimeout(reveal.done);
    reveal.flicker = null;
    reveal.done = null;
    state.revealing = false;
    el.arena.classList.remove('is-revealing');
    el.choices.classList.remove('is-revealing');
    el.choices.removeAttribute('aria-busy');
}

function endGame() {
    el.finalScore.textContent = state.score;
    el.finalStreak.textContent = state.longestStreak;
    el.newBest.hidden = !state.beatBest;
    el.shareStatus.textContent = '';
    QuantumFX.focus(true);
    el.gameOver.returnValue = '';
    el.gameOver.showModal();
}

function resetGame() {
    cancelReveal();
    clearTimeout(reveal.over);
    QuantumFX.reset();
    QuantumFX.arena(state.difficulty); // each level has its own arena, each duel its own sky
    state.score = 0;
    state.rounds = STARTING_ROUNDS;
    state.history = createEmptyHistory();
    state.beatBest = false;
    state.streak = 0;
    state.longestStreak = 0;
    el.newBest.hidden = true;

    el.playerName.textContent = '—';
    el.computerName.textContent = '—';
    el.playerImage.src = PLACEHOLDER_IMAGE;
    el.playerImage.alt = 'Your choice will appear here';
    el.computerImage.src = PLACEHOLDER_IMAGE;
    el.computerImage.alt = "Opponent's choice will appear here";
    el.outcome.textContent = '';
    el.outcome.className = '';
    el.reason.textContent = '';
    renderScoreboard();
}

/* ---------- Events ---------- */
// One listener for all five choice buttons
el.choices.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-choice]');
    if (button) playRound(button.dataset.choice);
});

// Hints: what a move beats, and which cards it wins or loses against
function describeMove(choice) {
    const verbs = Object.entries(ACTIONS[choice]).map(([loser, verb]) => [verb, SHORT_NAMES[loser]]);
    const [first, second] = verbs;
    return first[0] === second[0]
        ? `${SHORT_NAMES[choice]} ${first[0]} ${first[1]} and ${second[1]}`
        : `${SHORT_NAMES[choice]} ${first[0]} ${first[1]} and ${second[0]} ${second[1]}`;
}

function showHint(choice) {
    el.movesTitle.textContent = choice ? describeMove(choice) : 'Choose your move';
    el.choices.querySelectorAll('button[data-choice]').forEach((card) => {
        const other = card.dataset.choice;
        card.classList.toggle('is-prey', Boolean(choice) && BEATS[choice].includes(other));
        card.classList.toggle('is-threat', Boolean(choice) && BEATS[other].includes(choice));
    });
}

el.choices.addEventListener('pointerover', (event) => {
    const card = event.target.closest('button[data-choice]');
    if (card && event.pointerType === 'mouse') showHint(card.dataset.choice);
});
el.choices.addEventListener('pointerleave', () => showHint(null));
el.choices.addEventListener('focusin', (event) => {
    const card = event.target.closest('button[data-choice]');
    if (card && card.matches(':focus-visible')) showHint(card.dataset.choice);
});
el.choices.addEventListener('focusout', () => showHint(null));

/* ---------- Title screen ---------- */
// The five moves in a ring. Picking one draws arrows to the two moves it beats.
function buildRing() {
    const SVG = 'http://www.w3.org/2000/svg';
    const point = (index, radius) => {
        const angle = (index / RING_ORDER.length) * Math.PI * 2 - Math.PI / 2;
        return { x: 50 + Math.cos(angle) * radius, y: 50 + Math.sin(angle) * radius };
    };
    const lines = document.createElementNS(SVG, 'svg');
    lines.setAttribute('viewBox', '0 0 100 100');
    lines.setAttribute('aria-hidden', 'true');
    lines.innerHTML = '<defs><marker id="tip" viewBox="0 0 6 6" refX="4.5" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L6 3L0 6z"/></marker></defs>';

    const buttons = RING_ORDER.map((choice, index) => {
        BEATS[choice].forEach((loser) => {
            const from = point(index, 38);
            const to = point(RING_ORDER.indexOf(loser), 38);
            const length = Math.hypot(to.x - from.x, to.y - from.y);
            const ux = (to.x - from.x) / length;
            const uy = (to.y - from.y) / length;
            const line = document.createElementNS(SVG, 'line');
            line.setAttribute('x1', from.x + ux * 12);
            line.setAttribute('y1', from.y + uy * 12);
            line.setAttribute('x2', to.x - ux * 13);
            line.setAttribute('y2', to.y - uy * 13);
            line.setAttribute('pathLength', '1');
            line.dataset.from = choice;
            line.dataset.choice = choice;
            lines.append(line);
        });
        const button = document.createElement('button');
        const place = point(index, 38);
        button.type = 'button';
        button.dataset.choice = choice;
        button.style.left = `${place.x}%`;
        button.style.top = `${place.y}%`;
        button.style.setProperty('--order', index);
        button.setAttribute('aria-label', CHOICE_NAMES[choice]);
        const image = document.createElement('img');
        image.src = imagePath(choice);
        image.alt = '';
        image.draggable = false;
        button.append(image);
        return button;
    });
    el.ring.append(lines, ...buttons);
}

function selectInRing(choice) {
    el.ring.classList.toggle('has-pick', Boolean(choice));
    el.ringHint.textContent = choice ? describeMove(choice) : 'Tap a move to see what it beats';
    el.ring.querySelectorAll('button').forEach((button) => {
        const other = button.dataset.choice;
        button.classList.toggle('is-picked', other === choice);
        button.classList.toggle('is-prey', Boolean(choice) && BEATS[choice].includes(other));
    });
    el.ring.querySelectorAll('line').forEach((line) => {
        line.classList.toggle('is-on', line.dataset.from === choice);
    });
}

el.ring.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    selectInRing(button.classList.contains('is-picked') ? null : button.dataset.choice);
    playSound('click');
});

// Two scenes share the page. The hidden one is inert, so it can't be reached by keyboard.
function showScene(name) {
    document.body.dataset.scene = name;
    el.title.inert = name !== 'title';
    el.duel.inert = name !== 'duel';
    QuantumFX.scene(name);
}

el.startButton.addEventListener('click', () => {
    resetGame();
    playSound('win');
    showScene('duel');
    el.choices.querySelector('button').focus({ preventScroll: true, focusVisible: false });
});

function openMenu() {
    resetGame();
    showScene('title');
    el.startButton.focus({ preventScroll: true, focusVisible: false });
}
el.menuButton.addEventListener('click', openMenu);

el.rulesButton.addEventListener('click', () => el.rules.showModal());
// A click on the backdrop closes the rules (the dialog itself is the target there)
el.rules.addEventListener('click', (event) => {
    if (event.target === el.rules) el.rules.close();
});

/* ---------- Sharing ---------- */
const GAME_URL = 'https://michael-takyi23.github.io/Quantum-Duels/';

function shareText() {
    const level = { easy: 'Easy', normal: 'Normal', hard: 'Hard' }[state.difficulty];
    if (state.score === 0) {
        return `The quantum opponent beat me on ${level} in Quantum Duels. Can you do better? ${GAME_URL}`;
    }
    const points = `${state.score} ${state.score === 1 ? 'point' : 'points'}`;
    const streak = state.longestStreak > 1 ? ` with a streak of ${state.longestStreak}` : '';
    return `I scored ${points}${streak} on ${level} in Quantum Duels. Can you beat me? ${GAME_URL}`;
}

// Phones open their own share menu. Elsewhere the message is copied, ready to paste.
async function shareScore() {
    const text = shareText();
    el.shareStatus.textContent = '';
    if (navigator.share) {
        try {
            await navigator.share({ text });
            return;
        } catch (error) {
            if (error.name === 'AbortError') return; // the player closed the share menu
        }
    }
    try {
        await navigator.clipboard.writeText(text);
        el.shareStatus.textContent = 'Copied. Paste it to a friend.';
    } catch (error) {
        el.shareStatus.textContent = text; // copying is blocked, so show it to copy by hand
    }
}
el.shareButton.addEventListener('click', shareScore);

// Closing the game-over dialog (Play again, Main menu or Esc) starts a new game
el.gameOver.addEventListener('close', () => {
    QuantumFX.focus(false);
    if (el.gameOver.returnValue === 'menu') openMenu();
    else resetGame();
});

/* ---------- Opening ---------- */
// Loading -> "Tap to begin" -> opening -> title screen.
// The tap is what allows sound, so players who turned sound off go straight to the opening.
const opening = { loaded: false, playing: false, ended: false, timer: null };

function finishLoading() {
    if (opening.loaded) return;
    opening.loaded = true;
    if (prefersReducedMotion()) {
        el.curtain.hidden = true;
        endOpening();
    } else if (soundOn) {
        el.curtain.classList.add('is-loaded');
        el.enterButton.hidden = false;
        el.enterButton.focus({ preventScroll: true, focusVisible: false });
    } else {
        playOpening();
    }
}

function playOpening() {
    if (opening.playing) return;
    opening.playing = true;
    el.curtain.classList.add('is-done');
    setTimeout(() => { el.curtain.hidden = true; }, 600);
    document.body.classList.add('is-opening', 'is-ready');
    el.skipButton.hidden = false;
    el.skipButton.focus({ preventScroll: true, focusVisible: false });
    playSound('click');
    playOpeningSound();
    QuantumFX.opening();
    opening.timer = setTimeout(endOpening, OPENING_MS);
}

function endOpening() {
    opening.ended = true;
    clearTimeout(opening.timer);
    document.body.classList.remove('is-opening');
    document.body.classList.add('is-ready');
    el.skipButton.hidden = true;
    el.title.inert = false;
    el.topbar.inert = false;
    el.startButton.focus({ preventScroll: true, focusVisible: false });
    QuantumFX.openingEnd();
}

el.curtain.addEventListener('click', () => {
    if (opening.loaded) playOpening();
});
el.skipButton.addEventListener('click', () => {
    fadeOpeningSound();
    endOpening();
});
setTimeout(finishLoading, CURTAIN_TIMEOUT_MS);

el.soundToggle.addEventListener('click', () => {
    soundOn = !soundOn;
    saveSoundSetting();
    renderSoundToggle();
    playSound('click'); // confirms sound is back on (silent when turned off)
});

// Changing the level starts a fresh game, so scores can't be carried between levels
function setDifficulty(level) {
    state.difficulty = level;
    writeStorage(DIFFICULTY_KEY, level);
    showDifficulty();
    resetGame();
}

function showDifficulty() {
    el.difficulty.value = state.difficulty;
    el.levels.querySelector(`input[value="${state.difficulty}"]`).checked = true;
}

el.difficulty.addEventListener('change', () => setDifficulty(el.difficulty.value));
el.levels.addEventListener('change', (event) => setDifficulty(event.target.value));

state.difficulty = loadDifficulty();
showDifficulty();
buildLives();
buildRing();
QuantumFX.arena(state.difficulty);
QuantumFX.start();
showScene('title');
el.title.inert = true; // until the opening has finished
el.topbar.inert = true;
preloadImages().then(finishLoading);
renderScoreboard();
renderSoundToggle();
