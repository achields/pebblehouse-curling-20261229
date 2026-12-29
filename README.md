# Pebblehouse — a curling match at Lantern Rink

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/achields/pebblehouse-curling-20261229/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/achields/pebblehouse-curling-20261229/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Pebblehouse is a complete top-down curling match at Lantern Rink. You skip for Amber against Indigo over 4 or 8 ends, at Club, Skip or Champion difficulty, with last-stone hammer deciding who throws the final stone of each end.

## The shot

Draw to the button, tuck a guard in front of the house, freeze to a stone, or take one out. The mouse sets the line, dragging back from the hog sets the weight — guard, draw, control and takeout weights are labelled as you pull — and Q/E choose the turn. Release to throw, then sweep: hold the mouse or Space and brush the ice. The broom leaves a frost trail, the stone carries farther, and its curl straightens while you work.

## The match

Eight stones a side, alternating, with the free-guard zone protecting guards among the first five stones of an end. Only stones nearer the tee than every opponent stone score; a blank end keeps the hammer, otherwise the scored-on side takes it, and a tie after the last end goes to an extra end. The club board shows end, hammer, score, stones left and the end-by-end card throughout.

Indigo's skip does not guess: it simulates draws, guards, freezes and take-outs on the same ice physics and throws the shot that leaves the best house, with error scaled by difficulty. Slide, collision, sweep and scoring sounds are synthesised in the browser, with M to mute.

## Controls

- Mouse: aim, drag back for weight, release to throw, hold and brush to sweep
- Q / E or arrow keys: in-turn and out-turn curl
- Space: sweep; A / D steer the broom
- M mute, R restart, Escape or P pause, Enter confirm

## Run it

`node serve.ts`, then open http://localhost:8080 in desktop Chrome. The game is static files under `game/` and makes no network requests. The hand-in program writes the game, four screenshots and `dossier.json`: `MAKEFUN_OUTPUT_DIR=out node main.ts`.

Entry for the Make.fun bounty: https://make.fun/bounty/best-curling-game-20261228-2125
