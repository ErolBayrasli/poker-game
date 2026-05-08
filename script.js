class Card {
    constructor(suit, rank) {
        this.suit = suit;
        this.rank = rank;
        this.value = this.getValue();
    }

    getValue() {
        if (this.rank === 'A') return 11;
        if (['J', 'Q', 'K'].includes(this.rank)) return 10;
        return parseInt(this.rank);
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
        this.bet = 0;
        this.stood = false;
        this.busted = false;
    }

    reset() {
        this.hand = [];
        this.bet = 0;
        this.stood = false;
        this.busted = false;
    }

    addCard(card) {
        this.hand.push(card);
    }

    getHandValue() {
        let value = 0;
        let aces = 0;
        for (let card of this.hand) {
            value += card.value;
            if (card.rank === 'A') aces++;
        }
        while (value > 21 && aces > 0) {
            value -= 10;
            aces--;
        }
        return value;
    }

    isBusted() {
        return this.getHandValue() > 21;
    }

    canHit() {
        return !this.stood && !this.busted;
    }

    hit(card) {
        this.addCard(card);
        if (this.isBusted()) {
            this.busted = true;
        }
    }

    stand() {
        this.stood = true;
    }

    placeBet(amount) {
        if (amount <= this.chips) {
            this.bet = amount;
            this.chips -= amount;
            return true;
        }
        return false;
    }

    winBet(multiplier = 1) {
        this.chips += this.bet * (1 + multiplier);
        this.bet = 0;
    }

    loseBet() {
        this.bet = 0;
    }

    pushBet() {
        this.chips += this.bet;
        this.bet = 0;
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
        this.dealer = new Player('Dealer');
        this.deck = new Deck();
        this.currentPlayer = 0;
        this.phase = 'betting';
        this.messages = [];
    }

    startNewRound() {
        this.deck = new Deck();
        this.players.forEach(p => p.reset());
        this.dealer.reset();
        this.currentPlayer = 0;
        this.phase = 'betting';
        this.messages = [];
        this.updateUI();
        this.nextBet();
    }

    nextBet() {
        if (this.currentPlayer >= this.players.length) {
            this.phase = 'dealing';
            this.dealCards();
            return;
        }
        let player = this.players[this.currentPlayer];
        if (player.isHuman) {
            this.enableBetting();
        } else {
            this.aiBet();
        }
    }

    aiBet() {
        let player = this.players[this.currentPlayer];
        let betAmount = Math.min(50, player.chips);
        player.placeBet(betAmount);
        this.addMessage(`${player.name} bets $${betAmount}.`);
        this.currentPlayer++;
        this.nextBet();
    }

    humanBet(amount) {
        let player = this.players[0];
        if (player.placeBet(amount)) {
            this.addMessage(`You bet $${amount}.`);
            this.disableBetting();
            this.currentPlayer++;
            this.nextBet();
        } else {
            this.addMessage('Not enough chips!');
        }
    }

    dealCards() {
        // Deal 2 cards to each player and dealer
        for (let i = 0; i < 2; i++) {
            for (let player of this.players) {
                if (player.bet > 0) {
                    player.addCard(this.deck.deal());
                }
            }
            this.dealer.addCard(this.deck.deal());
        }
        this.phase = 'playing';
        this.currentPlayer = 0;
        this.updateUI();
        this.nextTurn();
    }

    nextTurn() {
        if (this.currentPlayer >= this.players.length) {
            this.dealerPlay();
            return;
        }
        let player = this.players[this.currentPlayer];
        if (player.bet === 0 || player.busted) {
            this.currentPlayer++;
            this.nextTurn();
            return;
        }
        if (player.isHuman) {
            this.enableActions();
        } else {
            this.aiAction();
        }
    }

    aiAction() {
        let player = this.players[this.currentPlayer];
        setTimeout(() => {
            if (player.getHandValue() < 17) {
                player.hit(this.deck.deal());
                this.addMessage(`${player.name} hits.`);
                if (player.isBusted()) {
                    this.addMessage(`${player.name} busts!`);
                }
            } else {
                player.stand();
                this.addMessage(`${player.name} stands.`);
            }
            this.currentPlayer++;
            this.nextTurn();
        }, 1000);
    }

    humanAction(action) {
        let player = this.players[0];
        if (action === 'hit') {
            player.hit(this.deck.deal());
            this.addMessage('You hit.');
            this.updateUI();
            if (player.isBusted()) {
                this.addMessage('You bust!');
                this.disableActions();
                this.currentPlayer++;
                this.nextTurn();
                return;
            }
        } else if (action === 'stand') {
            player.stand();
            this.addMessage('You stand.');
            this.disableActions();
            this.currentPlayer++;
            this.nextTurn();
        }
    }

    dealerPlay() {
        this.phase = 'dealer';
        this.updateUI();
        // Reveal dealer's second card
        setTimeout(() => {
            while (this.dealer.getHandValue() < 17) {
                this.dealer.hit(this.deck.deal());
                this.addMessage('Dealer hits.');
            }
            if (this.dealer.isBusted()) {
                this.addMessage('Dealer busts!');
            } else {
                this.addMessage('Dealer stands.');
            }
            this.settleBets();
        }, 1000);
    }

    settleBets() {
        let dealerValue = this.dealer.getHandValue();
        for (let player of this.players) {
            if (player.bet > 0) {
                let playerValue = player.getHandValue();
                if (player.busted) {
                    this.addMessage(`${player.name} loses $${player.bet}.`);
                    player.loseBet();
                } else if (this.dealer.busted || playerValue > dealerValue) {
                    let payout = playerValue === 21 && player.hand.length === 2 ? 1.5 : 1;
                    this.addMessage(`${player.name} wins $${player.bet * payout}!`);
                    player.winBet(payout - 1);
                } else if (playerValue === dealerValue) {
                    this.addMessage(`${player.name} pushes.`);
                    player.pushBet();
                } else {
                    this.addMessage(`${player.name} loses $${player.bet}.`);
                    player.loseBet();
                }
            }
        }
        this.updateUI();
        setTimeout(() => {
            this.startNewRound();
        }, 3000);
    }

    addMessage(msg) {
        this.messages.push(msg);
        if (this.messages.length > 5) this.messages.shift();
        document.getElementById('messages').innerText = this.messages.join('\n');
        // Trigger animation by removing and re-adding class
        let msgDiv = document.getElementById('messages');
        msgDiv.classList.remove('animate');
        setTimeout(() => msgDiv.classList.add('animate'), 10);

        // Show popup for your win messages
        if (msg.includes('You wins')) {
            this.showPopup('🎉 You Won! 🎉', msg);
        }
    }

    showPopup(title, message) {
        document.getElementById('popup-title').innerText = title;
        document.getElementById('popup-message').innerText = message;
        document.getElementById('popup').style.display = 'flex';
        // Auto-hide after 5 seconds
        setTimeout(() => {
            document.getElementById('popup').style.display = 'none';
        }, 5000);
    }

    updateUI() {
        // Dealer
        let dealerDiv = document.getElementById('dealer');
        dealerDiv.querySelector('.name').innerText = 'Dealer';
        let dealerCardsDiv = dealerDiv.querySelector('.cards');
        dealerCardsDiv.innerHTML = '';
        for (let i = 0; i < this.dealer.hand.length; i++) {
            let card = this.dealer.hand[i];
            let cardDiv = document.createElement('div');
            cardDiv.className = 'card' + (card.isRed() ? ' red' : '');
            if (this.phase === 'dealer' || i === 0) {
                cardDiv.innerText = card.toString();
            } else {
                cardDiv.innerText = '??';
            }
            dealerCardsDiv.appendChild(cardDiv);
        }
        dealerDiv.querySelector('.value').innerText = this.phase === 'dealer' ? `Value: ${this.dealer.getHandValue()}` : 'Value: ?';

        // Players
        for (let i = 0; i < this.players.length; i++) {
            let p = this.players[i];
            let div = document.getElementById(`player${i}`);
            div.classList.toggle('your-turn', i === this.currentPlayer && p.isHuman && this.phase === 'playing' && p.canHit());
            div.querySelector('.name').innerText = p.name;
            div.querySelector('.chips').innerText = `Chips: $${p.chips}`;
            div.querySelector('.bet').innerText = `Bet: $${p.bet}`;
            let valueText = p.hand.length > 0 ? `Value: ${p.getHandValue()}` : 'Value: 0';
            if (p.busted) valueText += ' (Busted)';
            div.querySelector('.value').innerText = valueText;
            let cardsDiv = div.querySelector('.cards');
            cardsDiv.innerHTML = '';
            for (let card of p.hand) {
                let cardDiv = document.createElement('div');
                cardDiv.className = 'card' + (card.isRed() ? ' red' : '');
                cardDiv.innerText = card.toString();
                cardsDiv.appendChild(cardDiv);
            }
        }
    }

    enableBetting() {
        document.getElementById('bet-amount').disabled = false;
        document.getElementById('place-bet').disabled = false;
    }

    disableBetting() {
        document.getElementById('bet-amount').disabled = true;
        document.getElementById('place-bet').disabled = true;
    }

    enableActions() {
        document.getElementById('hit').disabled = false;
        document.getElementById('stand').disabled = false;
    }

    disableActions() {
        document.getElementById('hit').disabled = true;
        document.getElementById('stand').disabled = true;
    }
}

let game = new Game();

document.getElementById('place-bet').addEventListener('click', () => {
    let amount = parseInt(document.getElementById('bet-amount').value);
    game.humanBet(amount);
});

document.getElementById('hit').addEventListener('click', () => {
    game.humanAction('hit');
});

document.getElementById('stand').addEventListener('click', () => {
    game.humanAction('stand');
});

document.getElementById('popup-close').addEventListener('click', () => {
    document.getElementById('popup').style.display = 'none';
});

// Start first round
game.startNewRound();