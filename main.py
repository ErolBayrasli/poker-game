import pygame
from game import Game
from player import Player
from ui import UI

pygame.init()
screen = pygame.display.set_mode((800, 600))
pygame.display.set_caption("Texas Hold'em Poker")

players = [Player("Human", is_human=True), Player("AI1"), Player("AI2"), Player("AI3")]
game = Game(players)
ui = UI(screen, game)

running = True
state = 'deal'
clock = pygame.time.Clock()

while running:
    ui.draw()
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False
        elif event.type == pygame.MOUSEBUTTONDOWN and game.waiting_for_human:
            ui.handle_click(event.pos)

    if state == 'deal':
        game.deal_hole_cards()
        game.post_blinds()
        state = 'bet_pre'
    elif state == 'bet_pre':
        if game.betting_round():
            if game.active_players() > 1:
                state = 'flop'
            else:
                state = 'showdown'
    elif state == 'flop':
        game.deal_flop()
        state = 'bet_flop'
    elif state == 'bet_flop':
        if game.betting_round():
            if game.active_players() > 1:
                state = 'turn'
            else:
                state = 'showdown'
    elif state == 'turn':
        game.deal_turn()
        state = 'bet_turn'
    elif state == 'bet_turn':
        if game.betting_round():
            if game.active_players() > 1:
                state = 'river'
            else:
                state = 'showdown'
    elif state == 'river':
        game.deal_river()
        state = 'bet_river'
    elif state == 'bet_river':
        if game.betting_round():
            state = 'showdown'
    elif state == 'showdown':
        game.showdown()
        running = False  # End after one hand

    clock.tick(60)

pygame.quit()