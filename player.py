class Player:
    def __init__(self, name, chips=1000, is_human=False):
        self.name = name
        self.chips = chips
        self.hole_cards = []
        self.is_human = is_human
        self.folded = False
        self.current_bet = 0
        self.total_bet = 0

    def receive_cards(self, cards):
        self.hole_cards = cards

    def bet(self, amount):
        if amount > self.chips:
            amount = self.chips
        self.chips -= amount
        self.current_bet += amount
        self.total_bet += amount
        return amount

    def fold(self):
        self.folded = True

    def reset_for_round(self):
        self.current_bet = 0
        self.folded = False

    def reset_for_hand(self):
        self.total_bet = 0
        self.reset_for_round()

    def __str__(self):
        return f"{self.name}: {self.chips} chips"