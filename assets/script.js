'use strict';

/* ---------- Config ---------- */
const STARTING_ROUNDS = 3;
const BASE_COUNTER_CHANCE = 0.3;      // chance to counter the predicted move at score 0
const COUNTER_CHANCE_PER_POINT = 0.05; // extra chance per point scored
const MAX_COUNTER_CHANCE = 0.7;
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
    history: createEmptyHistory()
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
    finalScore: document.getElementById('finalScore')
};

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
    const counterChance = Math.min(
        BASE_COUNTER_CHANCE + state.score * COUNTER_CHANCE_PER_POINT,
        MAX_COUNTER_CHANCE
    );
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

    if (outcome === 'win') state.score++;
    if (outcome === 'lose') state.rounds--;

    renderRound(playerPick, computerPick, outcome);
    renderScoreboard();

    if (state.rounds === 0) endGame();
}

function endGame() {
    el.finalScore.textContent = state.score;
    el.gameOver.showModal();
}

function resetGame() {
    state.score = 0;
    state.rounds = STARTING_ROUNDS;
    state.history = createEmptyHistory();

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

renderScoreboard();
