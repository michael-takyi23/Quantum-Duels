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
const IMAGE_DIR = 'assets/images/';
const IMAGE_EXT = '.webp';
const PLACEHOLDER_IMAGE = `${IMAGE_DIR}rpsls${IMAGE_EXT}`;
const CURTAIN_TIMEOUT_MS = 4000;      // never let the intro curtain hang
const REVEAL_MS = 650;                // how long the opponent stays "in superposition"
const REVEAL_FLICKER_MS = 70;         // how often its image flickers during the reveal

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
const reveal = { flicker: null, done: null };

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
    finalStreak: document.getElementById('finalStreak')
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
const RESULT_SOUND_DELAY = 0.12; // seconds after the click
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
    if (audio.context.state === 'suspended') audio.context.resume();
    return audio;
}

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
        const engine = getAudio();
        if (!engine) return;
        SOUNDS[name].forEach((note) => playNote(engine, note, delay, pitch));
    } catch (error) {
        // The game must keep working even if audio fails
    }
}

// Each extra win in a row raises the win sound, like climbing energy levels
function streakPitch(streak) {
    const steps = Math.min(Math.max(streak - 1, 0), MAX_STREAK_STEPS);
    return 2 ** ((steps * STREAK_STEP) / 12);
}

function renderSoundToggle() {
    el.soundToggle.textContent = soundOn ? 'Sound: On' : 'Sound: Off';
    el.soundToggle.setAttribute('aria-pressed', String(soundOn));
}

/* ---------- Images ---------- */
function imagePath(choice) {
    return `${IMAGE_DIR}${choice}${IMAGE_EXT}`;
}

// Load every move image up front, so each reveal is instant
const preloadedImages = [];
function preloadImages() {
    CHOICES.forEach((choice) => {
        const image = new Image();
        image.src = imagePath(choice);
        preloadedImages.push(image);
    });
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

    playSound('click');
    revealRound(playerPick, computerPick, outcome);
}

// The opponent's move is already fixed; the reveal only shows it.
// Its image flickers through the moves ("superposition"), then lands ("collapse").
function revealRound(playerPick, computerPick, outcome) {
    const finish = () => {
        cancelReveal();
        renderRound(playerPick, computerPick, outcome);
        renderScoreboard();
        if (state.rounds === 0) {
            playSound('gameOver', RESULT_SOUND_DELAY);
            endGame();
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
    el.gameOver.showModal();
}

function resetGame() {
    cancelReveal();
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

// Closing the game-over dialog (Play again button or Esc) starts a new game
el.gameOver.addEventListener('close', resetGame);

function hideCurtain() {
    el.curtain.hidden = true;
}
window.addEventListener('load', hideCurtain);
setTimeout(hideCurtain, CURTAIN_TIMEOUT_MS);

el.soundToggle.addEventListener('click', () => {
    soundOn = !soundOn;
    saveSoundSetting();
    renderSoundToggle();
    playSound('click'); // confirms sound is back on (silent when turned off)
});

// Changing the level starts a fresh game, so scores can't be carried between levels
el.difficulty.addEventListener('change', () => {
    state.difficulty = el.difficulty.value;
    writeStorage(DIFFICULTY_KEY, state.difficulty);
    resetGame();
});

state.difficulty = loadDifficulty();
el.difficulty.value = state.difficulty;
buildLives();
preloadImages();
renderScoreboard();
renderSoundToggle();
