class Card:
    def __init__(self, suit, rank):
        self.suit = suit  # 'hearts', 'diamonds', 'clubs', 'spades'
        self.rank = rank  # 2-10, 'J', 'Q', 'K', 'A'

    def __str__(self):
        return f"{self.rank}{self.suit[0].upper()}"

    def __repr__(self):
        return self.__str__()

    def get_value(self):
        if self.rank == 'A':
            return 14
        elif self.rank == 'K':
            return 13
        elif self.rank == 'Q':
            return 12
        elif self.rank == 'J':
            return 11
        else:
            return int(self.rank)