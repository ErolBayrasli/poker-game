import random
from card import Card

class Deck:
    def __init__(self):
        self.cards = []
        suits = ['hearts', 'diamonds', 'clubs', 'spades']
        ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']
        for suit in suits:
            for rank in ranks:
                self.cards.append(Card(suit, rank))

    def shuffle(self):
        random.shuffle(self.cards)

    def deal(self, num_cards=1):
        if len(self.cards) >= num_cards:
            dealt = self.cards[:num_cards]
            self.cards = self.cards[num_cards:]
            return dealt
        else:
            return []