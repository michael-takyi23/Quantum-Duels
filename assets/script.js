// Declaring variables
let score = 0;
let rounds = 3;

const CHOICES = [
    'quantumRock',
    'photonPaper',
    'superpositionScissors',
    'entangledLizard',
    'spockWaveFunction'
];

// Friendly names shown to the player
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

function createEmptyHistory() {
    const history = {};
    CHOICES.forEach(function (choice) {
        history[choice] = 0;
    });
    return history;
}

let playerHistory = createEmptyHistory();

// Declaring variables for DOM elements
const playerChoice = document.getElementById('playerChoice');
// Renamed: this used to clash with the computerChoice variable inside playGame
const computerChoiceText = document.getElementById('ComputerChoice');
const duelOutcome = document.getElementById('duelOutcome');
const playerChoiceImage = document.getElementById('playerChoiceImage');
const computerChoiceImage = document.getElementById('computerChoiceImage');
const quantumPoints = document.getElementById('quantumPoints');
const duelRounds = document.getElementById('duelRounds');
const curtainRaiser = document.getElementById('curtain-raiser');
const gameContent = document.getElementById('container');
const gameRules = document.getElementById('rules');
const rulesList = gameRules.getElementsByTagName('ul')[0];
const buttons = document.getElementsByTagName("button");

// Defining a function to handle all event listeners
function setUpEventListeners() {
    // event listener for curtain raiser
    window.addEventListener("load", function () {
        // Hide the curtain raiser and show the game content
        curtainRaiser.style.display = "none";
        gameContent.style.display = "block";
    });

    // Event listener to make game rules accessible on smaller devices
    document.addEventListener('DOMContentLoaded', function () {
        if (window.innerWidth <= 600) {
            gameRules.addEventListener('click', function () {
                rulesList.style.display = (rulesList.style.display === 'block') ? 'none' : 'block';
            });
        }
    });

    // Event listeners to the button elements
    document.addEventListener("DOMContentLoaded", function () {
        for (let i = 0; i < buttons.length; i++) {
            buttons[i].addEventListener("click", function () {
                playGame(buttons[i].id);
            });
        }
    });
}

setUpEventListeners();

// Defining the main game functions
function playGame(choice) {
    // Ignore clicks from non-game buttons, and clicks after the game has ended
    if (!CHOICES.includes(choice) || rounds <= 0) {
        return;
    }

    // The computer chooses BEFORE it learns the player's current move
    const computerPick = makeAdaptiveComputerChoice();

    // determine game results
    const result = determineWinner(choice, computerPick);

    // now remember the player's move for future rounds
    updatePlayerHistory(choice);

    // update DOM elements with the game result
    playerChoice.textContent = "Your Choice: " + CHOICE_NAMES[choice];
    computerChoiceText.textContent = "Opponent's Choice: " + CHOICE_NAMES[computerPick];
    duelOutcome.textContent = result;

    // update player and computers choice images
    playerChoiceImage.src = `assets/images/${choice}.jpg`;
    computerChoiceImage.src = `assets/images/${computerPick}.jpg`;

    // update score rounds
    if (result === 'You Prevailed!') {
        score++;
    } else if (result === 'Quantum Defeat!') {
        rounds--;
    }

    quantumPoints.textContent = score;
    duelRounds.textContent = rounds;

    // check if the game has ended
    if (rounds === 0) {
        // short delay so the final round is drawn before the alert appears
        setTimeout(function () {
            alert('Awwwwww! Game Over! Try again! Your quantum points are: ' + score);
            resetGame();
        }, 100);
    }
}

// Older moves fade a little each round, so the computer adapts if the player changes strategy
function updatePlayerHistory(choice) {
    CHOICES.forEach(function (c) {
        playerHistory[c] *= 0.8;
    });
    playerHistory[choice] += 1;
}

// Pick the move the player is most likely to play next
function predictPlayerMove() {
    let best = 0;
    CHOICES.forEach(function (c) {
        if (playerHistory[c] > best) {
            best = playerHistory[c];
        }
    });

    if (best === 0) {
        return null; // no history yet
    }

    const top = CHOICES.filter(function (c) {
        return playerHistory[c] === best;
    });
    return top[Math.floor(Math.random() * top.length)];
}

// Adaptive computer choice. It starts at a 30% chance to counter the predicted
// move and rises by 5% per point scored, up to a maximum of 70%.
function makeAdaptiveComputerChoice() {
    const adaptiveChance = Math.min(0.3 + score * 0.05, 0.7);
    const prediction = predictPlayerMove();

    if (prediction !== null && Math.random() < adaptiveChance) {
        return counterMove(prediction);
    }
    return CHOICES[Math.floor(Math.random() * CHOICES.length)];
}

// Returns one of the two choices that beat the prediction
function counterMove(prediction) {
    const counters = CHOICES.filter(function (c) {
        return BEATS[c].includes(prediction);
    });
    return counters[Math.floor(Math.random() * counters.length)];
}

// defining the outcome of the game
function determineWinner(playerPick, computerPick) {
    if (playerPick === computerPick) {
        duelOutcome.style.color = "yellow";
        return 'Quantum Stalemate!';
    }

    if (BEATS[playerPick].includes(computerPick)) {
        duelOutcome.style.color = "lime";
        return 'You Prevailed!';
    }

    duelOutcome.style.color = "red";
    return 'Quantum Defeat!';
}

// Resets Game when player runs out of rounds...
function resetGame() {
    score = 0;
    rounds = 3;
    playerHistory = createEmptyHistory();
    quantumPoints.textContent = score;
    duelRounds.textContent = rounds;
    playerChoice.textContent = '';
    computerChoiceText.textContent = '';
    duelOutcome.textContent = '';
    playerChoiceImage.src = 'assets/images/rpsls.png';
    computerChoiceImage.src = 'assets/images/rpsls.png';
}
