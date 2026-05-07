import pygame
from card import Card

class UI:
    def __init__(self, screen, game):
        self.screen = screen
        self.game = game
        self.font = pygame.font.SysFont(None, 24)
        self.button_font = pygame.font.SysFont(None, 36)
        self.card_width = 60
        self.card_height = 90
        self.colors = {
            'background': (34, 139, 34),  # Green
            'card_back': (0, 0, 0),
            'card_front': (255, 255, 255),
            'text': (255, 255, 255),
            'button': (70, 130, 180),
            'button_hover': (100, 149, 237)
        }

    def draw_card(self, card, x, y, hidden=False):
        if hidden:
            pygame.draw.rect(self.screen, self.colors['card_back'], (x, y, self.card_width, self.card_height))
        else:
            pygame.draw.rect(self.screen, self.colors['card_front'], (x, y, self.card_width, self.card_height))
            pygame.draw.rect(self.screen, (0, 0, 0), (x, y, self.card_width, self.card_height), 2)
            rank_text = self.font.render(str(card.rank), True, (0, 0, 0))
            suit_text = self.font.render(card.suit[0].upper(), True, (0, 0, 0))
            self.screen.blit(rank_text, (x + 5, y + 5))
            self.screen.blit(suit_text, (x + 5, y + 25))

    def draw_button(self, text, x, y, width, height, hover=False):
        color = self.colors['button_hover'] if hover else self.colors['button']
        pygame.draw.rect(self.screen, color, (x, y, width, height))
        pygame.draw.rect(self.screen, (0, 0, 0), (x, y, width, height), 2)
        text_surf = self.button_font.render(text, True, (255, 255, 255))
        self.screen.blit(text_surf, (x + 10, y + 10))

    def draw(self):
        self.screen.fill(self.colors['background'])
        # Draw community cards
        for i, card in enumerate(self.game.community_cards):
            self.draw_card(card, 200 + i * 70, 200)
        # Draw players
        positions = [(100, 400), (300, 50), (500, 50), (700, 400)]
        for i, player in enumerate(self.game.players):
            x, y = positions[i]
            # Chips
            chip_text = self.font.render(f"{player.name}: {player.chips}", True, self.colors['text'])
            self.screen.blit(chip_text, (x, y - 30))
            # Cards
            if player.is_human:
                for j, card in enumerate(player.hole_cards):
                    self.draw_card(card, x + j * 70, y)
            else:
                for j in range(2):
                    self.draw_card(None, x + j * 70, y, hidden=True)
        # Pot
        pot_text = self.font.render(f"Pot: {self.game.pot}", True, self.colors['text'])
        self.screen.blit(pot_text, (400, 300))
        # Buttons for human
        human = next(p for p in self.game.players if p.is_human)
        if not human.folded and self.game.active_players() > 1:
            self.draw_button("Fold", 300, 500, 80, 40)
            self.draw_button("Call", 400, 500, 80, 40)
            self.draw_button("Raise", 500, 500, 80, 40)
        pygame.display.flip()

    def handle_click(self, pos):
        x, y = pos
        human = next(p for p in self.game.players if p.is_human)
        if 300 <= x <= 380 and 500 <= y <= 540:  # Fold
            human.fold()
        elif 400 <= x <= 480 and 500 <= y <= 540:  # Call
            to_call = self.game.current_bet - human.current_bet
            amount = min(to_call, human.chips)
            human.bet(amount)
            self.game.pot += amount
        elif 500 <= x <= 580 and 500 <= y <= 540:  # Raise
            raise_amount = self.game.current_bet + 20
            to_raise = raise_amount - human.current_bet
            amount = min(to_raise, human.chips)
            human.bet(amount)
            self.game.pot += amount
            self.game.current_bet = human.current_bet
        self.game.waiting_for_human = False