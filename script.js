class Card {
    constructor(suit, rank) {
        this.suit = suit;
        this.rank = rank;
        this.value = this.getValue();
    }

    getValue() {
        const values = {'2':2, '3':3, '4':4, '5':5, '6':6, '7':7, '8':8, '9':9, '10':10, 'J':11, 'Q':12, 'K':13, 'A':14};
        return values[this.rank];
    }

    toString() {
        const suits = {'hearts':'♥', 'diamonds':'♦', 'clubs':'♣', 'spades':'♠'};
        return this.rank + suits[this.suit];
    }

    isRed() {
        return this.suit === 'hearts' || this.suit === 'diamonds';
    }
}

class Deck {
    constructor() {
        this.cards = [];
        this.reset();
        this.shuffle();
    }

    reset() {
        const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
        const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
        this.cards = [];
        for (let suit of suits) {
            for (let rank of ranks) {
                this.cards.push(new Card(suit, rank));
            }
        }
    }

    shuffle() {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
    }

    deal() {
        return this.cards.pop();
    }
}

class Player {
    constructor(name, isHuman = false) {
        this.name = name;
        this.isHuman = isHuman;
        this.chips = 1000;
        this.hand = [];
        this.folded = false;
        this.bet = 0;
        this.action = 'Waiting';
    }

    reset() {
        this.hand = [];
        this.folded = false;
        this.bet = 0;
    }

    addCard(card) {
        this.hand.push(card);
    }

    fold() {
        this.folded = true;
    }

    call(amount) {
        const toCall = Math.min(amount - this.bet, this.chips);
        this.chips -= toCall;
        this.bet += toCall;
        return toCall;
    }

    raise(amount) {
        const totalBet = amount;
        const toRaise = totalBet - this.bet;
        if (toRaise > this.chips) return 0;
        this.chips -= toRaise;
        this.bet += toRaise;
        return toRaise;
    }
}

class Game {
    constructor() {
        this.players = [
            new Player('You', true),
            new Player('AI 1'),
            new Player('AI 2'),
            new Player('AI 3')
        ];
        this.deck = new Deck();
        this.communityCards = [];
        this.pot = 0;
        this.currentBet = 0;
        this.dealer = 0;
        this.currentPlayer = 1; // start after dealer
        this.phase = 'pre-flop';
        this.messages = [];
    }

    startNewHand() {
        this.deck = new Deck();
        this.communityCards = [];
        this.pot = 0;
        this.currentBet = 0;
        this.players.forEach(p => {
            p.reset();
            p.action = 'Waiting';
        });
        this.dealer = (this.dealer + 1) % this.players.length;
        this.currentPlayer = (this.dealer + 1) % this.players.length;
        this.phase = 'pre-flop';
        this.messages = [];

        // Deal hole cards
        for (let i = 0; i < 2; i++) {
            for (let player of this.players) {
                player.addCard(this.deck.deal());
            }
        }

        // Blinds
        this.players[(this.dealer + 1) % 4].call(5);
        this.players[(this.dealer + 2) % 4].call(10);
        this.pot += 15;
        this.currentBet = 10;

        this.updateUI();
        this.nextTurn();
    }

    nextPhase() {
        if (this.phase === 'pre-flop') {
            this.phase = 'flop';
            this.communityCards.push(this.deck.deal(), this.deck.deal(), this.deck.deal());
        } else if (this.phase === 'flop') {
            this.phase = 'turn';
            this.communityCards.push(this.deck.deal());
        } else if (this.phase === 'turn') {
            this.phase = 'river';
            this.communityCards.push(this.deck.deal());
        } else if (this.phase === 'river') {
            this.showdown();
            return;
        }
        this.currentBet = 0;
        this.players.forEach(p => p.bet = 0);
        this.currentPlayer = (this.dealer + 1) % this.players.length;
        this.nextTurn();
    }

    nextTurn() {
        let activePlayers = this.players.filter(p => !p.folded && p.chips > 0);
        if (activePlayers.length <= 1) {
            this.endHand(activePlayers[0]);
            return;
        }

        while (true) {
            if (this.players[this.currentPlayer].folded || this.players[this.currentPlayer].chips === 0) {
                this.currentPlayer = (this.currentPlayer + 1) % this.players.length;
                continue;
            }
            break;
        }

        if (this.players[this.currentPlayer].isHuman) {
            this.enableActions();
        } else {
            this.aiAction();
        }
    }

    aiAction() {
        let player = this.players[this.currentPlayer];
        // Simple AI: random action
        let action = Math.random();
        if (action < 0.3) {
            player.fold();
            player.action = 'Folded';
            this.addMessage(`${player.name} folds.`);
        } else if (action < 0.7) {
            let called = player.call(this.currentBet);
            this.pot += called;
            player.action = `Called $${called}`;
            this.addMessage(`${player.name} calls $${called}.`);
        } else {
            let raiseAmount = this.currentBet + Math.floor(Math.random() * 50) + 10;
            let raised = player.raise(raiseAmount);
            if (raised > 0) {
                this.currentBet = player.bet;
                this.pot += raised;
                player.action = `Raised to $${raiseAmount}`;
                this.addMessage(`${player.name} raises to $${raiseAmount}.`);
            } else {
                player.fold();
                player.action = 'Folded';
                this.addMessage(`${player.name} folds (can't raise).`);
            }
        }
        this.currentPlayer = (this.currentPlayer + 1) % this.players.length;
        this.checkRoundEnd();
    }

    humanAction(action, amount = 0) {
        let player = this.players[0];
        if (action === 'fold') {
            player.fold();
            player.action = 'Folded';
            this.addMessage('You fold.');
        } else if (action === 'call') {
            let called = player.call(this.currentBet);
            this.pot += called;
            player.action = `Called $${called}`;
            this.addMessage(`You call $${called}.`);
        } else if (action === 'raise') {
            let raiseAmount = this.currentBet + amount;
            let raised = player.raise(raiseAmount);
            if (raised > 0) {
                this.currentBet = player.bet;
                this.pot += raised;
                player.action = `Raised to $${raiseAmount}`;
                this.addMessage(`You raise to $${raiseAmount}.`);
            } else {
                player.action = 'Not enough chips';
                this.addMessage('Not enough chips to raise.');
                return;
            }
        }
        this.disableActions();
        this.currentPlayer = (this.currentPlayer + 1) % this.players.length;
        this.checkRoundEnd();
    }

    checkRoundEnd() {
        let active = this.players.filter(p => !p.folded);
        let allCalled = active.every(p => p.bet === this.currentBet || p.chips === 0);
        if (allCalled) {
            this.nextPhase();
        } else {
            this.nextTurn();
        }
    }

    showdown() {
        let active = this.players.filter(p => !p.folded);
        if (active.length === 1) {
            this.endHand(active[0]);
            return;
        }
        // Simple winner: highest card
        let winner = active.reduce((best, p) => {
            let bestVal = Math.max(...best.hand.map(c => c.value));
            let pVal = Math.max(...p.hand.map(c => c.value));
            return pVal > bestVal ? p : best;
        });
        this.endHand(winner);
    }

    endHand(winner) {
        winner.chips += this.pot;
        this.addMessage(`${winner.name} wins $${this.pot}!`);
        this.updateUI();
    }

    addMessage(msg) {
        this.messages.push(msg);
        if (this.messages.length > 5) this.messages.shift();
        document.getElementById('messages').innerText = this.messages.join('\n');
    }

    updateUI() {
        // Community cards
        let commDiv = document.getElementById('community-cards');
        commDiv.innerHTML = '';
        for (let card of this.communityCards) {
            let div = document.createElement('div');
            div.className = 'card' + (card.isRed() ? ' red' : '');
            div.innerText = card.toString();
            commDiv.appendChild(div);
        }

        // Pot
        document.getElementById('pot').innerText = `Pot: $${this.pot}`;

        // Players
        for (let i = 0; i < this.players.length; i++) {
            let p = this.players[i];
            let div = document.getElementById(`player${i}`);
            div.classList.toggle('your-turn', i === this.currentPlayer && p.isHuman && !p.folded);
            div.querySelector('.chips').innerText = `Chips: $${p.chips}`;
            let actionText = p.action;
            if (i === this.currentPlayer && !p.folded) {
                actionText = p.isHuman ? 'Your turn' : 'Thinking...';
            }
            div.querySelector('.action').innerText = actionText;
            let cardsDiv = div.querySelector('.cards');
            cardsDiv.innerHTML = '';
            if (p.isHuman || this.phase === 'showdown') {
                for (let card of p.hand) {
                    let cardDiv = document.createElement('div');
                    cardDiv.className = 'card' + (card.isRed() ? ' red' : '');
                    cardDiv.innerText = card.toString();
                    cardsDiv.appendChild(cardDiv);
                }
            } else {
                for (let j = 0; j < p.hand.length; j++) {
                    let cardDiv = document.createElement('div');
                    cardDiv.className = 'card';
                    cardDiv.innerText = '??';
                    cardsDiv.appendChild(cardDiv);
                }
            }
        }
    }

    enableActions() {
        document.getElementById('fold').disabled = false;
        document.getElementById('call').disabled = false;
        document.getElementById('raise').disabled = false;
        document.getElementById('raise-amount').disabled = false;
    }

    disableActions() {
        document.getElementById('fold').disabled = true;
        document.getElementById('call').disabled = true;
        document.getElementById('raise').disabled = true;
        document.getElementById('raise-amount').disabled = true;
    }
}

let game = new Game();

document.getElementById('new-hand').addEventListener('click', () => {
    game.startNewHand();
});

document.getElementById('fold').addEventListener('click', () => {
    game.humanAction('fold');
});

document.getElementById('call').addEventListener('click', () => {
    game.humanAction('call');
});

document.getElementById('raise').addEventListener('click', () => {
    let amount = parseInt(document.getElementById('raise-amount').value);
    game.humanAction('raise', amount);
});

// Start first hand
game.startNewHand();