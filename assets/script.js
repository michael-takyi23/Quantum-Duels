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
const HISTORY_DECAY = 0.8;            // older moves fade so the computer adapts
const PLACEHOLDER_IMAGE = 'assets/images/rpsls.png';
const CURTAIN_TIMEOUT_MS = 4000;      // never let the intro curtain hang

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
    beatBest: false // true once this game has beaten the saved best score
};

/* ---------- DOM ---------- */
const el = {
    curtain: document.getElementById('curtain-raiser'),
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
    newBest: document.getElementById('newBest')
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
const SOUND_SETTING_KEY = 'quantumDuelsSound';
const RESULT_SOUND_DELAY = 0.15; // seconds after the click blip

// Each note: [frequency in Hz, start offset in seconds, length in seconds, wave type, volume]
const SOUNDS = {
    click: [[440, 0, 0.08, 'square', 0.06]],
    win: [
        [523.25, 0, 0.15, 'triangle', 0.15],
        [659.25, 0.1, 0.15, 'triangle', 0.15],
        [783.99, 0.2, 0.3, 'triangle', 0.15]
    ],
    lose: [
        [329.63, 0, 0.2, 'sawtooth', 0.08],
        [261.63, 0.15, 0.3, 'sawtooth', 0.08]
    ],
    tie: [[392, 0, 0.25, 'sine', 0.15]],
    gameOver: [
        [392, 0, 0.3, 'sawtooth', 0.08],
        [329.63, 0.2, 0.3, 'sawtooth', 0.08],
        [261.63, 0.4, 0.3, 'sawtooth', 0.08],
        [196, 0.6, 0.6, 'sawtooth', 0.08]
    ]
};

let audioContext = null;
let soundOn = loadSoundSetting();

function loadSoundSetting() {
    return readStorage(SOUND_SETTING_KEY) !== 'off'; // default is sound on
}

function saveSoundSetting() {
    writeStorage(SOUND_SETTING_KEY, soundOn ? 'on' : 'off');
}

// Created on the first click, because browsers only allow audio after a user action
function getAudioContext() {
    if (!audioContext) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        audioContext = new AudioContextClass();
    }
    if (audioContext.state === 'suspended') audioContext.resume();
    return audioContext;
}

function playNote(context, [frequency, offset, length, type, volume], delay) {
    const start = context.currentTime + delay + offset;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    // Quick fade in and out so the notes don't click or pop
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + length + 0.05);
}

function playSound(name, delay = 0) {
    if (!soundOn) return;
    try {
        const context = getAudioContext();
        if (!context) return;
        SOUNDS[name].forEach((note) => playNote(context, note, delay));
    } catch (error) {
        // The game must keep working even if audio fails
    }
}

function renderSoundToggle() {
    el.soundToggle.textContent = soundOn ? 'Sound: On' : 'Sound: Off';
    el.soundToggle.setAttribute('aria-pressed', String(soundOn));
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
function renderScoreboard() {
    el.points.textContent = state.score;
    el.rounds.textContent = state.rounds;
    el.bestScore.textContent = bestScores[state.difficulty];
}

function renderRound(playerPick, computerPick, outcome) {
    el.playerName.textContent = CHOICE_NAMES[playerPick];
    el.computerName.textContent = CHOICE_NAMES[computerPick];

    el.playerImage.src = `assets/images/${playerPick}.jpg`;
    el.playerImage.alt = `Your choice: ${CHOICE_NAMES[playerPick]}`;
    el.computerImage.src = `assets/images/${computerPick}.jpg`;
    el.computerImage.alt = `Opponent's choice: ${CHOICE_NAMES[computerPick]}`;

    el.outcome.textContent = OUTCOME_TEXT[outcome];
    el.outcome.className = `outcome-${outcome}`;
    el.reason.textContent = getReason(playerPick, computerPick, outcome);
}

/* ---------- Game flow ---------- */
function playRound(playerPick) {
    if (!CHOICES.includes(playerPick) || state.rounds <= 0) return;

    // The computer chooses BEFORE it learns the player's current move
    const computerPick = chooseComputerMove();
    const outcome = getOutcome(playerPick, computerPick);
    recordPlayerMove(playerPick);

    if (outcome === 'win') {
        state.score++;
        // Saved straight away, so a refresh mid-game never loses a best score
        if (state.score > bestScores[state.difficulty]) {
            bestScores[state.difficulty] = state.score;
            state.beatBest = true;
            writeStorage(BEST_SCORES_KEY, JSON.stringify(bestScores));
        }
    }
    if (outcome === 'lose') state.rounds--;

    renderRound(playerPick, computerPick, outcome);
    renderScoreboard();

    playSound('click');
    playSound(state.rounds === 0 ? 'gameOver' : outcome, RESULT_SOUND_DELAY);

    if (state.rounds === 0) endGame();
}

function endGame() {
    el.finalScore.textContent = state.score;
    el.newBest.hidden = !state.beatBest;
    el.gameOver.showModal();
}

function resetGame() {
    state.score = 0;
    state.rounds = STARTING_ROUNDS;
    state.history = createEmptyHistory();
    state.beatBest = false;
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
renderScoreboard();
renderSoundToggle();
