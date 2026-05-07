from deck import Deck
from player import Player

class Game:
    def __init__(self, players):
        self.players = players
        self.deck = Deck()
        self.community_cards = []
        self.pot = 0
        self.current_bet = 0
        self.dealer_button = 0
        self.small_blind = 10
        self.big_blind = 20
        self.waiting_for_human = False

    def deal_hole_cards(self):
        self.deck = Deck()
        self.deck.shuffle()
        for player in self.players:
            player.reset_for_hand()
        for player in self.players:
            player.receive_cards(self.deck.deal(2))

    def post_blinds(self):
        sb_pos = (self.dealer_button + 1) % len(self.players)
        bb_pos = (self.dealer_button + 2) % len(self.players)
        sb_amount = min(self.small_blind, self.players[sb_pos].chips)
        bb_amount = min(self.big_blind, self.players[bb_pos].chips)
        self.players[sb_pos].bet(sb_amount)
        self.players[bb_pos].bet(bb_amount)
        self.pot += sb_amount + bb_amount
        self.current_bet = self.big_blind

    def deal_flop(self):
        self.community_cards.extend(self.deck.deal(3))

    def deal_turn(self):
        self.community_cards.extend(self.deck.deal(1))

    def deal_river(self):
        self.community_cards.extend(self.deck.deal(1))

    def betting_round(self):
        self.waiting_for_human = False
        # Reset current bets for the round
        for player in self.players:
            player.current_bet = 0
        self.current_bet = 0
        active = [p for p in self.players if not p.folded]
        if len(active) <= 1:
            return True
        start_pos = (self.dealer_button + 3) % len(self.players)  # After BB
        current_pos = start_pos
        raised = True
        while raised:
            raised = False
            for _ in range(len(self.players)):
                player = self.players[current_pos]
                if player.folded:
                    current_pos = (current_pos + 1) % len(self.players)
                    continue
                if player.is_human:
                    self.waiting_for_human = True
                    return False  # Wait for input
                else:
                    action = self.ai_action(player)
                    if action == 'fold':
                        player.fold()
                    elif action == 'call':
                        to_call = self.current_bet - player.current_bet
                        amount = min(to_call, player.chips)
                        player.bet(amount)
                        self.pot += amount
                    elif action == 'raise':
                        raise_amount = self.current_bet + 20
                        to_raise = raise_amount - player.current_bet
                        amount = min(to_raise, player.chips)
                        player.bet(amount)
                        self.pot += amount
                        self.current_bet = player.current_bet
                        raised = True
                current_pos = (current_pos + 1) % len(self.players)
                if current_pos == start_pos and not raised:
                    break
            if not raised:
                break
        return True

    def ai_action(self, player):
        hand_strength = self.evaluate_hand_strength(player.hole_cards + self.community_cards)
        if hand_strength < 0.3:
            return 'fold'
        elif hand_strength < 0.7:
            return 'call'
        else:
            return 'raise'

    def evaluate_hand_strength(self, cards):
        ranks = [c.get_value() for c in cards]
        rank_count = {}
        for r in ranks:
            rank_count[r] = rank_count.get(r, 0) + 1
        pairs = sum(1 for count in rank_count.values() if count == 2)
        threes = sum(1 for count in rank_count.values() if count == 3)
        fours = sum(1 for count in rank_count.values() if count == 4)
        if fours:
            return 1.0
        elif threes and pairs:
            return 0.9
        elif threes:
            return 0.8
        elif pairs >= 2:
            return 0.7
        elif pairs:
            return 0.5
        else:
            return 0.2

    def active_players(self):
        return len([p for p in self.players if not p.folded])

    def determine_winners(self):
        active = [p for p in self.players if not p.folded]
        if not active:
            return []
        best_score = 0
        winners = []
        for player in active:
            score = self.evaluate_hand_score(player.hole_cards + self.community_cards)
            if score > best_score:
                best_score = score
                winners = [player]
            elif score == best_score:
                winners.append(player)
        return winners

    def evaluate_hand_score(self, cards):
        # Simplified scoring
        values = sorted([c.get_value() for c in cards], reverse=True)
        return sum(v * (14 ** i) for i, v in enumerate(values))

    def showdown(self):
        winners = self.determine_winners()
        if winners:
            share = self.pot // len(winners)
            for winner in winners:
                winner.chips += share
        self.dealer_button = (self.dealer_button + 1) % len(self.players)