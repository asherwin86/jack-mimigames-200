/**
 * The catalogue. One entry per mini-game; `id` must match the module filename
 * in this folder (src/games/<id>.js), which is loaded on demand.
 *
 *   unit             suffix shown after the score ('pts', 'm', 's', …)
 *   higherIsBetter   false for time-attack games
 *   sandbox          true for open-ended games with no score
 *   tags             used by the menu filter chips
 */
export const TARGET = 200;

export const CATALOG = [
  {
    id: 'cube-dodger', n: 1, name: 'Cube Dodger', tags: ['reflex', 'runner'],
    blurb: 'Sprint down a neon corridor and weave through the oncoming traffic.',
    controls: 'A / D or ← → to steer · Shift to boost', unit: 'm',
  },
  {
    id: 'sky-hoops', n: 2, name: 'Sky Hoops', tags: ['flight', 'skill'],
    blurb: 'Fly a glider through floating rings before the clock runs out.',
    controls: 'Move the mouse to steer · rings add time', unit: 'rings',
  },
  {
    id: 'block-stacker', n: 3, name: 'Block Stacker', tags: ['timing', 'puzzle'],
    blurb: 'Drop sliding slabs on top of each other. Overhang gets sliced off.',
    controls: 'Click or Space to drop', unit: 'floors',
  },
  {
    id: 'whack-a-cube', n: 4, name: 'Whack-a-Cube', tags: ['aim', 'reflex'],
    blurb: 'Cubes pop out of the grid. Smash the lit ones, spare the red.',
    controls: 'Click the glowing cubes', unit: 'pts',
  },
  {
    id: 'marble-maze', n: 5, name: 'Marble Maze', tags: ['physics', 'skill'],
    blurb: 'Tilt the board to roll a marble to the goal without dropping it.',
    controls: 'WASD or arrows to tilt the board', unit: 's', higherIsBetter: false,
  },
  {
    id: 'asteroid-blaster', n: 6, name: 'Asteroid Blaster', tags: ['aim', 'shooter'],
    blurb: 'Rocks are inbound. Shoot them down before they reach your hull.',
    controls: 'Aim with the mouse · click to fire', unit: 'pts',
  },
  {
    id: 'simon-cubes', n: 7, name: 'Simon Cubes', tags: ['memory', 'puzzle'],
    blurb: 'Watch the pillars flash, then repeat the sequence back. It grows.',
    controls: 'Click the pillars in order', unit: 'rounds',
  },
  {
    id: 'paddle-rally', n: 8, name: 'Paddle Rally', tags: ['reflex', 'sport'],
    blurb: 'Three-dimensional squash against a wall that keeps speeding up.',
    controls: 'Move the mouse to position the paddle', unit: 'rally',
  },
  {
    id: 'platform-hop', n: 9, name: 'Platform Hop', tags: ['platformer', 'skill'],
    blurb: 'Hop up a tower of drifting platforms. Miss one and it is a long way down.',
    controls: 'WASD to move · Space to jump', unit: 'floors',
  },
  {
    id: 'gem-grab', n: 10, name: 'Gem Grab', tags: ['arcade', 'chase'],
    blurb: 'Collect gems in an arena while hunter drones close in on you.',
    controls: 'WASD or arrows to run · Space to dash', unit: 'gems',
  },
  {
    id: 'snake-cube', n: 11, name: 'Snake Cube', tags: ['arcade', 'puzzle'],
    blurb: 'Snake on a floating board. Every meal makes you longer and faster.',
    controls: 'Arrows or WASD to turn', unit: 'long',
  },
  {
    id: 'sumo-arena', n: 12, name: 'Sumo Arena', tags: ['physics', 'chase'],
    blurb: 'Shoulder-barge rival spheres off a shrinking disc before they do it to you.',
    controls: 'WASD to shove · Space to dash', unit: 'pushed',
  },
  {
    id: 'tunnel-run', n: 13, name: 'Tunnel Run', tags: ['reflex', 'flight'],
    blurb: 'Walls rush at you with one gap each. Line up and thread it.',
    controls: 'WASD or arrows to fly', unit: 'walls',
  },
  {
    id: 'beat-lanes', n: 14, name: 'Beat Lanes', tags: ['rhythm', 'timing'],
    blurb: 'Notes stream down four lanes. Hit them as they cross the pads.',
    controls: 'D F J K or the arrow keys', unit: 'pts',
  },
  {
    id: 'colour-rush', n: 15, name: 'Colour Rush', tags: ['reflex', 'memory'],
    blurb: 'Match the beacon before the timer runs out — unless it says invert.',
    controls: 'Click the matching pad', unit: 'pts',
  },
  {
    id: 'maze-escape', n: 16, name: 'Maze Escape', tags: ['puzzle', 'first-person'],
    blurb: 'A fresh maze every run, seen from the inside. Find the green exit.',
    controls: 'Click to lock the mouse · WASD to walk · Q / E to turn',
    unit: 's', higherIsBetter: false,
  },
  {
    id: 'brick-wall', n: 17, name: 'Brick Wall', tags: ['arcade', 'sport'],
    blurb: 'Breakout with a paddle you steer by feel. Clear every brick.',
    controls: 'Move the mouse to slide the paddle', unit: 'pts',
  },
  {
    id: 'lava-floor', n: 18, name: 'Lava Floor', tags: ['platformer', 'survival'],
    blurb: 'Every tile you touch crumbles, and the lava is coming up. Keep moving.',
    controls: 'WASD to run · Space to jump', unit: 's',
  },
  {
    id: 'orbit-dodge', n: 19, name: 'Orbit Dodge', tags: ['space', 'skill'],
    blurb: 'Climb and drop between orbits to slip past debris rings and grab stars.',
    controls: 'W / S or ↑ ↓ to change orbit', unit: 'stars',
  },
  {
    id: 'artillery-duel', n: 20, name: 'Artillery Duel', tags: ['aim', 'physics'],
    blurb: 'Twelve shells, distant towers, and a crosswind that never sits still.',
    controls: 'Mouse aims · hold click to charge, release to fire', unit: 'pts',
  },
  {
    id: 'blockcraft', n: 21, name: 'Blockcraft', tags: ['sandbox', 'first-person'],
    blurb: 'A voxel world to mine and build in: hills, caves of ore, water, trees.',
    controls: 'Click to lock · WASD + Space · left click mines, right click places · 1-9 picks a block · F to fly',
    unit: 'blocks', sandbox: true,
    // Blockcraft shows its own landing screen (world picker, multiplayer
    // connect/host, a Play button) instead of the generic one — see main.js.
    customStart: true,
    // Its start screen and pause screen are full of DOM buttons (worlds, servers): give a controller a cursor there.
    padCursor: true,
  },
  {
    id: 'fruit-slice', n: 22, name: 'Fruit Slice', tags: ['arcade', 'aim'],
    blurb: 'Fruit arcs up from below. Drag through it to slice — just mind the bombs.',
    controls: 'Hold and drag across the fruit', unit: 'pts',
  },
  {
    id: 'wrecking-ball', n: 23, name: 'Wrecking Ball', tags: ['physics', 'aim'],
    blurb: 'Swing a chained ball into a tower of blocks and knock it flat.',
    controls: 'Move the mouse to swing the ball', unit: 'pts',
  },
  {
    id: 'frog-hopper', n: 24, name: 'Frog Hopper', tags: ['arcade', 'timing'],
    blurb: 'Cross traffic and ride the river logs to reach the far bank. Repeat, faster.',
    controls: 'WASD or arrows to hop', unit: 'crossings',
  },
  {
    id: 'hurdle-runner', n: 25, name: 'Hurdle Runner', tags: ['runner', 'reflex'],
    blurb: 'A neon track with hurdles to clear and bars to duck. Speed keeps climbing.',
    controls: 'A / D to change lane · Space to jump · S to duck', unit: 'm',
  },
  {
    id: 'free-throw', n: 26, name: 'Free Throw', tags: ['sport', 'aim'],
    blurb: 'Charge your shot and sink baskets from wherever the spot lands next.',
    controls: 'Hold click to charge, release to shoot', unit: 'pts',
  },
  {
    id: 'plate-spinner', n: 27, name: 'Plate Spinner', tags: ['skill', 'reflex'],
    blurb: 'Keep every plate spinning. Click one before it wobbles too far and falls.',
    controls: 'Click a wobbling plate to save it', unit: 's',
  },
  {
    id: 'grapple-gap', n: 28, name: 'Grapple Gap', tags: ['platformer', 'skill'],
    blurb: 'Fire a grapple to the floating anchors and swing yourself across the chasm.',
    controls: 'Space or click near an anchor to grapple it · A / D to steer', unit: 'm',
  },
  {
    id: 'skeet-range', n: 29, name: 'Skeet Range', tags: ['aim', 'reflex'],
    blurb: 'Clay pairs launch across the sky. Click fast before they land.',
    controls: 'Click a target while it is airborne', unit: 'pts',
  },
  {
    id: 'arena-fighter', n: 30, name: 'Arena Fighter', tags: ['fighting', 'arcade'],
    blurb: 'A 3D one-on-one brawl. Land punches and kicks, block theirs, outlast the clock.',
    controls: 'WASD to move · click or J to punch · K to kick · hold Shift to block',
    unit: 'dmg',
  },
  {
    id: 'kart-circuit', n: 31, name: 'Kart Circuit', tags: ['racing', 'arcade'],
    blurb: 'A 3D arcade kart racer: drift for mini-turbos, grab items and coins, race rivals across 14 tracks and cups.',
    controls: 'Arrows / WASD, mouse, touch or gamepad · Shift to drift · Space uses an item · Esc for the menu',
    unit: 'laps',
    // It brings its own front end (mode, driver, cup, track, difficulty), so skip the generic start card — see main.js.
    customStart: true,
  },
  {
    id: 'memory-match', n: 32, name: 'Memory Match', tags: ['puzzle', 'memory'],
    blurb: 'Flip cards two at a time and match all eight pairs. Every wrong pair costs a second.',
    controls: 'Click a card to flip it', unit: 's', higherIsBetter: false,
  },
  {
    id: 'sliding-puzzle', n: 33, name: 'Sliding Puzzle', tags: ['puzzle'],
    blurb: 'Slide the numbered tiles into the gap until 1 to 8 are back in order.',
    controls: 'Click a tile next to the gap · or arrow keys', unit: 's', higherIsBetter: false,
  },
  {
    id: 'lights-out', n: 34, name: 'Lights Out', tags: ['puzzle', 'timing'],
    blurb: 'Pressing a light flips it and its neighbours. Turn every light off, then do it again, against the clock.',
    controls: 'Click a light', unit: 'puzzles',
  },
  {
    id: 'color-flood', n: 35, name: 'Colour Flood', tags: ['puzzle'],
    blurb: 'Flood the board from the corner one colour at a time. Fill it all before your moves run out.',
    controls: 'Click a colour button (or any square)', unit: 'pts',
  },
  {
    id: 'connect-four', n: 36, name: 'Connect Four', tags: ['puzzle', 'strategy'],
    blurb: 'Drop discs and connect four before the bot does. Each win makes the next bot sharper.',
    controls: 'Click a column to drop a disc', unit: 'wins',
  },
  {
    id: 'invader-grid', n: 37, name: 'Invader Grid', tags: ['shooter', 'arcade'],
    blurb: 'Rows of invaders march down the screen. Shoot them before they land, and watch for the bonus saucer.',
    controls: 'A / D or ← → to move · Space or click to fire', unit: 'pts',
  },
  {
    id: 'pac-cube', n: 38, name: 'Pac-Cube', tags: ['arcade', 'chase'],
    blurb: 'Eat every pellet in the maze while three ghosts hunt you. A big pellet turns the tables.',
    controls: 'WASD or arrows to steer', unit: 'pts',
  },
  {
    id: 'flappy-cube', n: 39, name: 'Flappy Cube', tags: ['reflex', 'skill'],
    blurb: 'Flap through the gaps between the pipes. One touch and it is over.',
    controls: 'Click, tap or Space to flap', unit: 'gaps',
  },
  {
    id: 'gravity-flip', n: 40, name: 'Gravity Flip', tags: ['reflex', 'runner'],
    blurb: 'Race down a corridor and flip between the floor and the ceiling to slip past the blocks.',
    controls: 'Space, click or tap to flip gravity', unit: 'm',
  },
  {
    id: 'catch-the-stars', n: 41, name: 'Catch the Stars', tags: ['reflex', 'arcade'],
    blurb: 'Slide a basket under falling stars. Gold is worth triple; bombs cost a life.',
    controls: 'Mouse or A / D to move the basket', unit: 'pts',
  },
  {
    id: 'tank-battle', n: 42, name: 'Tank Battle', tags: ['shooter', 'arcade'],
    blurb: 'Drive a tank around a walled arena and blow up waves of enemy tanks before they wreck you.',
    controls: 'WASD to drive · mouse or right stick to aim · click / Space to fire', unit: 'pts',
  },
  {
    id: 'horde-survivor', n: 43, name: 'Horde Survivor', tags: ['arcade', 'chase'],
    blurb: 'Endless swarms close in. You shoot on your own — collect gems to level up and survive as long as you can.',
    controls: 'WASD to move (you fire automatically)', unit: 'kills',
  },
  {
    id: 'rocket-lander', n: 44, name: 'Rocket Lander', tags: ['skill', 'physics'],
    blurb: 'Tilt and thrust a rocket down onto a small landing pad. Land slowly and upright, with fuel to spare.',
    controls: 'A / D to tilt · W, Space or hold click to thrust', unit: 'pts',
  },
  {
    id: 'slalom-ski', n: 45, name: 'Slalom Ski', tags: ['skill', 'runner'],
    blurb: 'Carve down the mountain through the gates. Every gate adds time; missing one or hitting a tree costs it.',
    controls: 'A / D or ← → to carve', unit: 'gates',
  },
  {
    id: 'air-hockey', n: 46, name: 'Air Hockey', tags: ['sport', 'reflex'],
    blurb: 'A fast table game against a bot that improves with every goal you score. Concede five and you are out.',
    controls: 'Move the mouse (or stick) to slide your mallet', unit: 'goals',
  },
  {
    id: 'tetra-drop', n: 47, name: 'Tetra Drop', tags: ['puzzle', 'arcade'],
    blurb: 'Falling blocks: turn and slot them into complete rows to clear them. The stack speeds up as you go.',
    controls: '← → move · ↑ rotate · ↓ soft drop · Space hard drop', unit: 'pts',
  },
  {
    id: 'merge-2048', n: 48, name: '2048 Merge', tags: ['puzzle'],
    blurb: 'Slide the whole board and merge equal tiles to build bigger numbers. Run out of moves and it is over.',
    controls: 'Arrows / WASD or swipe', unit: 'pts',
  },
  {
    id: 'parking-panic', n: 49, name: 'Parking Panic', tags: ['skill', 'racing'],
    blurb: 'Squeeze the car into the one free bay before time runs out. Every bump costs seconds; every park adds them.',
    controls: 'W / S throttle and reverse · A / D steer', unit: 'cars',
  },
  {
    id: 'battleship', n: 50, name: 'Battleship', tags: ['puzzle', 'strategy'],
    blurb: 'Five ships are hidden on an eight-by-eight sea. Sink the fleet in as few shots as you can.',
    controls: 'Click a square to fire', unit: 'shots', higherIsBetter: false,
  },
  {
    id: 'bubble-pop', n: 51, name: 'Bubble Pop', tags: ['aim', 'reflex'],
    blurb: 'Bubbles float up the screen. Pop as many as you can in 45 seconds; chain pops for a multiplier and avoid the black bombs.',
    controls: 'Click or tap the bubbles', unit: 'pts',
  },
  {
    id: 'dart-board', n: 52, name: 'Dart Board', tags: ['aim', 'sport'],
    blurb: 'Fifteen darts at the board with a wobbling sight. Time your throw for the bullseye.',
    controls: 'Move the mouse to aim · click to throw', unit: 'pts',
  },
  {
    id: 'reaction-test', n: 53, name: 'Reaction Test', tags: ['reflex'],
    blurb: 'Wait for the light to turn green, then click as fast as you can. Five rounds; jump the light and it costs you.',
    controls: 'Click (or Space) when it turns green', unit: 'ms', higherIsBetter: false,
  },
  {
    id: 'fishing-pond', n: 54, name: 'Fishing Pond', tags: ['skill', 'timing'],
    blurb: 'Cast into the pond, hook the bite, then reel in before the fish gets away. Bigger fish fight harder.',
    controls: 'Click the water to cast · click to hook and reel', unit: 'pts',
  },
  {
    id: 'crane-claw', n: 55, name: 'Crane Claw', tags: ['skill', 'arcade'],
    blurb: 'Steer the claw over the prizes, drop it, and carry your catch to the chute. Eight tries.',
    controls: 'WASD or stick to move · Space or click to drop', unit: 'pts',
  },
  {
    id: 'bowling-lane', n: 56, name: 'Bowling Lane', tags: ['sport', 'aim'],
    blurb: 'Five frames of ten-pin bowling. Pick your line, time the power bar and knock them all down.',
    controls: 'Mouse to aim · click to roll (middle of the power bar is straightest)', unit: 'pts',
  },
  {
    id: 'mini-golf', n: 57, name: 'Mini Golf', tags: ['sport', 'skill'],
    blurb: 'Three holes of crazy golf. Hold, pull back and let go to putt. Fewest strokes wins.',
    controls: 'Hold, pull back and release to putt', unit: 'strokes', higherIsBetter: false,
  },
  {
    id: 'archery-range', n: 58, name: 'Archery Range', tags: ['aim', 'sport'],
    blurb: 'Ten arrows at a distant target. Draw the bow, allow for drop and the wind, and aim for the gold.',
    controls: 'Mouse to aim · hold click to draw, release to shoot', unit: 'pts',
  },
  {
    id: 'skee-ball', n: 59, name: 'Skee-Ball', tags: ['aim', 'arcade'],
    blurb: 'Roll balls up the ramp and launch them into the scoring holes. Roll harder to fly further; the 100 is at the back.',
    controls: 'Mouse to aim · hold click to charge, release to roll', unit: 'pts',
  },
  {
    id: 'bubble-shooter', n: 60, name: 'Bubble Shooter', tags: ['puzzle', 'aim'],
    blurb: 'Fire bubbles up into the cluster. Match three or more to pop them, and anything left hanging falls too.',
    controls: 'Mouse to aim · click to fire', unit: 'pts',
  },
  {
    id: 'minesweeper', n: 61, name: 'Minesweeper', tags: ['puzzle', 'strategy'],
    blurb: 'The classic mine field. Dig safe tiles, read the numbers, flag the mines and clear the board as fast as you can.',
    controls: 'Click to dig · right-click or F to flag · click a number to clear around it', unit: 'pts',
  },
  {
    id: 'crate-push', n: 62, name: 'Crate Push', tags: ['puzzle', 'strategy'],
    blurb: 'Push every crate onto a goal. You can only push, never pull, so plan ahead. Seven warehouse levels.',
    controls: 'Arrows or WASD to move · Z to undo · R to restart the level', unit: 'pts',
  },
  {
    id: 'tower-of-hanoi', n: 63, name: 'Tower of Hanoi', tags: ['puzzle', 'strategy'],
    blurb: 'Move the whole stack of discs to the far tower, one at a time, never a big disc on a small one. Each round adds a disc.',
    controls: 'Click a tower to lift its top disc, click another to drop it', unit: 'pts',
  },
  {
    id: 'peg-solitaire', n: 64, name: 'Peg Solitaire', tags: ['puzzle', 'strategy'],
    blurb: 'Jump pegs over each other to capture them. Leave just one peg, ideally in the centre, and you have cracked it.',
    controls: 'Click a peg, then click the empty hole to jump into', unit: 'pts',
  },
  {
    id: 'knights-tour', n: 65, name: 'Knight\'s Tour', tags: ['puzzle', 'strategy'],
    blurb: 'Hop a chess knight around the board, landing on every square exactly once. Look ahead or get stuck.',
    controls: 'Click a square to start, then click where the knight jumps next', unit: 'squares',
  },
  {
    id: 'eight-queens', n: 66, name: 'Eight Queens', tags: ['puzzle', 'strategy'],
    blurb: 'Place queens so that none can capture another. The board grows from 5x5 up to the full eight queens.',
    controls: 'Click a square to place or remove a queen', unit: 'pts',
  },
  {
    id: 'water-sort', n: 67, name: 'Water Sort', tags: ['puzzle', 'skill'],
    blurb: 'Pour coloured liquid between tubes until every tube holds a single colour. More colours every level.',
    controls: 'Click a tube, then click where to pour (or press 1-9)', unit: 'pts',
  },
  {
    id: 'pipe-turn', n: 68, name: 'Pipe Turn', tags: ['puzzle', 'skill'],
    blurb: 'Turn the pipe pieces until every one is connected to the glowing source. The network grows with each level.',
    controls: 'Click a tile to turn it a quarter', unit: 'pts',
  },
  {
    id: 'gem-swap', n: 69, name: 'Gem Swap', tags: ['puzzle', 'arcade'],
    blurb: 'Swap neighbouring gems to line up three or more. Chain reactions score big and buy you extra seconds.',
    controls: 'Click a gem, then click a neighbour to swap', unit: 'pts',
  },
  {
    id: 'odd-cube', n: 70, name: 'Odd Cube', tags: ['skill', 'puzzle'],
    blurb: 'One tile is a slightly different shade. Spot it before the clock runs out. The board grows and the shades get closer.',
    controls: 'Click the odd tile out', unit: 'found',
  },
  {
    id: 'math-dash', n: 71, name: 'Math Dash', tags: ['skill', 'puzzle'],
    blurb: 'Sixty seconds of quick sums. Pick the right answer out of four; streaks score more and the sums get harder.',
    controls: 'Click an answer · 1-4 keys · A / B / X / Y on a controller', unit: 'pts',
  },
  {
    id: 'colour-clash', n: 72, name: 'Colour Clash', tags: ['skill', 'puzzle'],
    blurb: 'The word says one colour but is written in another. Pick the colour of the ink and ignore the word. Harder than it sounds.',
    controls: 'Click the matching colour · 1-4 keys · A / B / X / Y on a controller', unit: 'right',
  },
  {
    id: 'tic-tac-toe', n: 73, name: 'Tic-Tac-Toe', tags: ['strategy', 'puzzle'],
    blurb: 'Eight games of noughts and crosses against a bot that starts sloppy and finishes perfect. Win three points, draw one.',
    controls: 'Click a square', unit: 'pts',
  },
  {
    id: 'reversi', n: 74, name: 'Reversi', tags: ['strategy', 'puzzle'],
    blurb: 'Trap the white discs between your black ones to flip them. Most discs wins, and each win brings a sharper bot.',
    controls: 'Click a lit square to place a disc', unit: 'wins',
  },
  {
    id: 'five-in-a-row', n: 75, name: 'Five in a Row', tags: ['strategy', 'puzzle'],
    blurb: 'Gomoku: take turns placing stones on an 11x11 board and be first to line up five. The bot learns to block.',
    controls: 'Click a point to place a stone', unit: 'wins',
  },
  {
    id: 'mancala', n: 76, name: 'Mancala', tags: ['strategy', 'puzzle'],
    blurb: 'Sow seeds round the board, land in your store for another turn, and capture what sits opposite. Most seeds wins.',
    controls: 'Click one of your pits (front row)', unit: 'wins',
  },
  {
    id: 'dots-and-boxes', n: 77, name: 'Dots and Boxes', tags: ['strategy', 'puzzle'],
    blurb: 'Draw lines between dots and close the fourth side of a box to claim it and go again. Don\'t hand the bot a chain.',
    controls: 'Click the gap between two dots', unit: 'wins',
  },
  {
    id: 'blackjack', n: 78, name: 'Blackjack', tags: ['strategy', 'arcade'],
    blurb: 'Beat the dealer to 21 without going bust. Twenty hands, a pile of chips, and the choice to hit, stand or double.',
    controls: 'Click the buttons · 1-4 bets · H hit · S stand · D double', unit: 'chips',
  },
  {
    id: 'pig-dice', n: 79, name: 'Pig Dice', tags: ['strategy', 'arcade'],
    blurb: 'Push your luck: keep rolling to build your turn total, but a 1 wipes it out. First to 100 wins, then the bot gets greedier.',
    controls: 'R, A or click to roll · H, B or click HOLD to bank', unit: 'wins',
  },
  {
    id: 'slot-machine', n: 80, name: 'Slot Machine', tags: ['arcade', 'skill'],
    blurb: 'Twenty-five spins of the reels. Line up three for a jackpot, and hold your best reels for one respin per spin.',
    controls: 'Space or click SPIN · click reels to hold, then HOLD & RESPIN', unit: 'coins',
  },
  {
    id: 'star-fighter', n: 81, name: 'Star Fighter', tags: ['shooter', 'arcade'],
    blurb: 'A side-scrolling space shooter. Blast waves of drones, gunships and tanks, and grab spread-shot and rapid-fire drops.',
    controls: 'WASD or stick to fly · hold Space, click or A to fire', unit: 'pts',
  },
  {
    id: 'missile-defence', n: 82, name: 'Missile Defence', tags: ['shooter', 'aim'],
    blurb: 'Enemy missiles rain on your six cities. Click the sky to launch counter-missiles and blow them up before they land.',
    controls: 'Click (or A) to launch a counter-missile', unit: 'pts',
  },
  {
    id: 'turret-defence', n: 83, name: 'Turret Defence', tags: ['shooter', 'aim'],
    blurb: 'Hold the centre against waves of zombies. Aim, fire, reload, and keep them off your base as the waves get bigger.',
    controls: 'Mouse to aim · hold click or A to fire · R to reload', unit: 'pts',
  },
  {
    id: 'light-cycles', n: 84, name: 'Light Cycles', tags: ['arcade', 'chase'],
    blurb: 'Race a glowing cycle that leaves a wall behind it. Trap the rival cycles and don\'t touch a wall, a trail or a head-on crash.',
    controls: 'Arrows or WASD to point your cycle', unit: 'pts',
  },
  {
    id: 'ghost-hunt', n: 85, name: 'Ghost Hunt', tags: ['aim', 'shooter'],
    blurb: 'Hold your torch on the ghosts drifting out of the graveyard until they pop. Five getting through ends the night.',
    controls: 'Mouse to aim the torch · hold click or A to shine it', unit: 'pts',
  },
  {
    id: 'jetpack-run', n: 86, name: 'Jetpack Run', tags: ['runner', 'reflex'],
    blurb: 'Hold to fire your jetpack and rise, let go to drop. Weave through zappers and rockets and scoop up coins.',
    controls: 'Hold Space, click or A to rise', unit: 'm',
  },
  {
    id: 'sky-climb', n: 87, name: 'Sky Climb', tags: ['platformer', 'skill'],
    blurb: 'Bounce endlessly upward. Steer onto platforms, ride the springs, and don\'t trust the crumbly brown ones.',
    controls: 'A / D or the mouse to steer', unit: 'm',
  },
  {
    id: 'tightrope', n: 88, name: 'Tightrope', tags: ['skill', 'timing'],
    blurb: 'Cross a rope high above the clouds. Lean against every wobble and the gusts that try to push you off.',
    controls: 'A / D or the mouse to lean', unit: 'm',
  },
  {
    id: 'highway-rush', n: 89, name: 'Highway Rush', tags: ['racing', 'skill'],
    blurb: 'Weave through five lanes of traffic. Speed up, brake, and squeeze past cars for chained near-miss bonuses.',
    controls: 'A / D change lane · W faster · S brake', unit: 'pts',
  },
  {
    id: 'numbers-blast', n: 90, name: 'Numbers Blast', tags: ['shooter', 'arcade'],
    blurb: 'Blocks with numbers fall from above. Your cannon fires on its own; slide under them and pop each one before it lands.',
    controls: 'Mouse or A / D to slide the cannon', unit: 'pts',
  },
  {
    id: 'penalty-kicks', n: 91, name: 'Penalty Kicks', tags: ['sport', 'aim'],
    blurb: 'Ten penalties against a goalkeeper who learns to read you. Aim, time the power bar, and go for the top corners.',
    controls: 'Mouse to aim · click to start the power bar, click again to shoot', unit: 'pts',
  },
  {
    id: 'goalkeeper', n: 92, name: 'Goalkeeper', tags: ['sport', 'reflex'],
    blurb: 'Now you\'re in goal. Get your gloves to each shot before it crosses the line. Shots get faster and start to bend.',
    controls: 'Mouse to move your gloves · or WASD / stick', unit: 'pts',
  },
  {
    id: 'home-run-derby', n: 93, name: 'Home Run Derby', tags: ['sport', 'timing'],
    blurb: 'Ten pitches, fastballs, curves and changeups. Line the bat up with the ball, time the swing and send it over the fence.',
    controls: 'Mouse to position the bat · click to swing', unit: 'pts',
  },
  {
    id: 'curling', n: 94, name: 'Curling', tags: ['sport', 'skill'],
    blurb: 'Slide six stones down the ice towards the house. Set the aim and the power, sweep to carry them, and knock rivals out of the way.',
    controls: 'Mouse to aim · hold click to set power, release to throw · Space to sweep · C for curl', unit: 'pts',
  },
  {
    id: 'plinko', n: 95, name: 'Plinko', tags: ['arcade', 'skill'],
    blurb: 'Drop discs down a field of pegs and watch them bounce into the bins. The edge bins pay 50, but the middle is where they like to land.',
    controls: 'Mouse to choose where · click to drop', unit: 'pts',
  },
  {
    id: 'track-sprint', n: 96, name: 'Track Sprint', tags: ['sport', 'reflex'],
    blurb: 'A 100 metre dash against three rivals. Wait for the gun, then mash left and right as fast as you can. Four heats.',
    controls: 'Alternate A and D (or the arrow keys, or click) as fast as you can', unit: 'pts',
  },
  {
    id: 'keepie-uppie', n: 97, name: 'Keepie Uppie', tags: ['sport', 'skill'],
    blurb: 'Keep the ball in the air with your foot. Where you meet it decides where it goes, and gravity gets stronger the longer you last.',
    controls: 'Mouse to move your foot · click to kick', unit: 'touches',
  },
  {
    id: 'ski-jump', n: 98, name: 'Ski Jump', tags: ['sport', 'timing'],
    blurb: 'Race down the in-run, jump at the very edge, and steer your body angle for the longest glide. Three jumps, best distance wins.',
    controls: 'Space to jump and flare · W / S or the mouse to change body angle', unit: 'pts',
  },
  {
    id: 'pool-break', n: 99, name: 'Pool Break', tags: ['sport', 'aim'],
    blurb: 'Break the rack and pot ten balls in fourteen shots. Line up the ghost ball, pull back and let fly. Watch out for the scratch.',
    controls: 'Mouse to aim · hold click to pull back, release to shoot', unit: 'pts',
  },
  {
    id: 'slingshot-smash', n: 100, name: 'Slingshot Smash', tags: ['aim', 'physics'],
    blurb: 'Fling balls at wooden and stone towers and pop every green pig. Three levels, four shots each, bonus for shots to spare.',
    controls: 'Drag back and release to fire', unit: 'pts',
  },
  {
    id: 'meteor-shower', n: 101, name: 'Meteor Shower', tags: ['reflex', 'dodge'],
    blurb: 'Rocks rain down the screen. Slide your ship out of their way and see how long you last.',
    controls: 'Mouse or A / D to move', unit: 'rocks',
  },
  {
    id: 'balloon-pop', n: 102, name: 'Balloon Pop', tags: ['reflex', 'aim'],
    blurb: 'Balloons float up from the floor. Pop them before they escape, chain pops for a combo and chase the gold ones.',
    controls: 'Click the balloons', unit: 'pts',
  },
  {
    id: 'lane-switcher', n: 103, name: 'Lane Switcher', tags: ['reflex', 'runner'],
    blurb: 'Four lanes, a stream of coins and a stream of blocks. Switch lanes to grab the first and dodge the second.',
    controls: 'A / D or ← → to switch lane (or click either side of the car)', unit: 'pts',
  },
  {
    id: 'laser-grid', n: 104, name: 'Laser Grid', tags: ['reflex', 'dodge'],
    blurb: 'Red beams flash a warning, then fire across the screen. Be somewhere else when they do.',
    controls: 'Mouse or WASD to move', unit: 'pts',
  },
  {
    id: 'spark-chase', n: 105, name: 'Spark Chase', tags: ['reflex', 'skill'],
    blurb: 'A nervous little spark is loose. Touch it with your dot before the clock runs out, but it runs from you and gets quicker.',
    controls: 'Move the mouse', unit: 'catches',
  },
  {
    id: 'ufo-abduct', n: 106, name: 'UFO Abduction', tags: ['arcade', 'skill'],
    blurb: 'Fly the saucer over the field and beam up every cow that wanders by. Be quick: there are only sixty seconds.',
    controls: 'Mouse to fly · hold click or Space for the beam', unit: 'cows',
  },
  {
    id: 'ricochet', n: 107, name: 'Ricochet', tags: ['aim', 'puzzle'],
    blurb: 'Twelve shots, and every one bounces. Bank them off the walls to chain several blocks in one go.',
    controls: 'Mouse to aim · click to fire', unit: 'pts',
  },
  {
    id: 'falling-letters', n: 108, name: 'Falling Letters', tags: ['typing', 'reflex'],
    blurb: 'Letters fall from the sky. Type each one before it hits the ground. Streaks score more.',
    controls: 'Type the letters on your keyboard', unit: 'pts',
  },
  {
    id: 'bee-garden', n: 109, name: 'Bee Garden', tags: ['arcade', 'skill'],
    blurb: 'Buzz round the garden collecting pollen from flowers that open and wilt. Wasps are hunting you.',
    controls: 'Move the mouse', unit: 'pollen',
  },
  {
    id: 'stroop-rush', n: 110, name: 'Stroop Rush', tags: ['brain', 'reflex'],
    blurb: 'The word says one colour but is written in another. Click the swatch for the ink, not the word. Harder than it sounds.',
    controls: 'Click the matching swatch', unit: 'pts',
  },
  {
    id: 'word-scramble', n: 111, name: 'Word Scramble', tags: ['word', 'brain'],
    blurb: 'The letters are all mixed up. Type the word they spell before the clock runs out.',
    controls: 'Type the letters · Backspace to delete · Space to skip', unit: 'pts',
  },
  {
    id: 'hangman', n: 112, name: 'Hangman', tags: ['word', 'brain'],
    blurb: 'Guess the secret word one letter at a time. Six wrong guesses and the drawing is finished.',
    controls: 'Type letters', unit: 'pts',
  },
  {
    id: 'sudoku-mini', n: 113, name: 'Mini Sudoku', tags: ['puzzle', 'brain'],
    blurb: 'A four by four sudoku. Every row, column and box needs the numbers one to four once each. New puzzle every time you finish.',
    controls: 'Click a cell, press 1-4 or click a number', unit: 'pts',
  },
  {
    id: 'nim-sticks', n: 114, name: 'Nim Sticks', tags: ['board', 'brain'],
    blurb: 'Three piles of sticks. Take a stick, and all those above it, in turn with the computer. Whoever takes the last stick wins.',
    controls: 'Click a stick', unit: 'pts',
  },
  {
    id: 'chain-reaction', n: 115, name: 'Chain Reaction', tags: ['puzzle', 'physics'],
    blurb: 'One click is all you get. Place your blast where the dots will drift into it and watch the chain go.',
    controls: 'Click to set off the blast', unit: 'pts',
  },
  {
    id: 'cup-shuffle', n: 116, name: 'Cup Shuffle', tags: ['brain', 'reflex'],
    blurb: 'Watch the ball, then watch the cups. They swap faster every round. Which one is hiding it?',
    controls: 'Click a cup', unit: 'pts',
  },
  {
    id: 'colour-mixer', n: 117, name: 'Colour Mixer', tags: ['brain', 'skill'],
    blurb: 'Mix red, green and blue to match the colour shown. Ten rounds, a thousand points, and a sharp eye.',
    controls: 'Drag the bars · click MATCH or press Enter', unit: 'pts',
  },
  {
    id: 'pattern-recall', n: 118, name: 'Pattern Recall', tags: ['brain', 'memory'],
    blurb: 'Squares light up for a moment. Remember them and click the same ones. The grid grows as you go.',
    controls: 'Click the squares', unit: 'pts',
  },
  {
    id: 'schulte-table', n: 119, name: 'Schulte Table', tags: ['brain', 'speed'],
    blurb: 'Twenty-five numbers in a jumble. Find them in order from one to twenty-five as fast as you can.',
    controls: 'Click the numbers in order', unit: 's', higherIsBetter: false,
  },
  {
    id: 'sum-pairs', n: 120, name: 'Sum Pairs', tags: ['puzzle', 'brain'],
    blurb: 'Find two numbers in the grid that add up to the target. They vanish and new ones drop in. How many pairs in seventy-five seconds?',
    controls: 'Click two numbers', unit: 'pts',
  },
  {
    id: 'higher-lower', n: 121, name: 'Higher or Lower', tags: ['card', 'brain'],
    blurb: 'A card is turned over. Will the next one be higher or lower? Build a streak for big points.',
    controls: 'Click HIGHER / LOWER or press ↑ / ↓', unit: 'pts',
  },
  {
    id: 'dice-poker', n: 122, name: 'Dice Poker', tags: ['dice', 'luck'],
    blurb: 'Five dice, three rolls a hand. Hold the ones you like and chase pairs, full houses and fives of a kind.',
    controls: 'Click dice to hold · ROLL (Space) · SCORE (Enter)', unit: 'pts',
  },
  {
    id: 'rps-streak', n: 123, name: 'Rock Paper Scissors', tags: ['luck', 'brain'],
    blurb: 'Beat the computer at rock paper scissors, but it studies how you play. Build streaks, lose three and it is over.',
    controls: 'Click, or R / P / S, or 1 2 3', unit: 'pts',
  },
  {
    id: 'roulette', n: 124, name: 'Roulette', tags: ['luck', 'casino'],
    blurb: 'Put chips on red, black, a dozen or zero and spin the wheel. Twelve spins to grow your pile.',
    controls: 'Click bets, then SPIN or Space', unit: 'cash',
  },
  {
    id: 'video-poker', n: 125, name: 'Video Poker', tags: ['card', 'luck'],
    blurb: 'Jacks or better. Hold what you want, draw the rest, and aim for a flush or better.',
    controls: 'Click cards to hold · DEAL / DRAW or Space', unit: 'cash',
  },
  {
    id: 'bingo', n: 126, name: 'Bingo', tags: ['luck', 'reflex'],
    blurb: 'Numbers are called, you mark them on your card. Be quick and be right: complete lines for a bonus.',
    controls: 'Click numbers on your card', unit: 'pts',
  },
  {
    id: 'lucky-marker', n: 127, name: 'Lucky Marker', tags: ['timing', 'luck'],
    blurb: 'A marker sweeps across the prizes. Stop it on a big one and dodge the red ones. It speeds up every try.',
    controls: 'Click or Space to stop it', unit: 'pts',
  },
  {
    id: 'cash-out', n: 128, name: 'Cash Out', tags: ['luck', 'nerve'],
    blurb: 'The multiplier climbs and could crash at any moment. Cash out in time and keep the winnings.',
    controls: 'Click CASH OUT or Space · ↑ / ↓ to change stake', unit: 'cash',
  },
  {
    id: 'sort-cards', n: 129, name: 'Sort the Cards', tags: ['puzzle', 'brain'],
    blurb: 'Seven cards out of order. Swap neighbours until they run from one to seven, in as few swaps as you can.',
    controls: 'Click two neighbouring cards', unit: 'pts',
  },
  {
    id: 'scratch-cards', n: 130, name: 'Scratch Cards', tags: ['luck', 'casual'],
    blurb: 'Scratch away the silver and hope for three alike. Ten cards, a prize for every match.',
    controls: 'Click the squares', unit: 'pts',
  },
  {
    id: 'hoop-shot', n: 131, name: 'Hoop Shot', tags: ['sport', 'aim'],
    blurb: 'Aim, charge and shoot. The hoop moves after every shot, and there are three points for a long one.',
    controls: 'Mouse to aim · hold to charge, release to shoot', unit: 'pts',
  },
  {
    id: 'chip-shot', n: 132, name: 'Chip Shot', tags: ['sport', 'skill'],
    blurb: 'Six little golf holes seen from above. Get the ball in the cup in as few strokes as you can, and keep out of the water.',
    controls: 'Mouse to aim · hold to charge, release to hit', unit: 'strokes', higherIsBetter: false,
  },
  {
    id: 'bean-toss', n: 133, name: 'Bean Toss', tags: ['sport', 'timing'],
    blurb: 'Toss the bean bag onto the board and into the hole. Line up with the mouse, click when the power marker is where you want it.',
    controls: 'Mouse to line up · click to throw', unit: 'pts',
  },
  {
    id: 'shuffle-board', n: 134, name: 'Shuffleboard', tags: ['sport', 'skill'],
    blurb: 'Slide eight pucks up the board into the high-scoring zones. Knock the other pucks out of the way. Do not overshoot.',
    controls: 'Mouse to line up · click to slide', unit: 'pts',
  },
  {
    id: 'javelin', n: 135, name: 'Javelin', tags: ['sport', 'timing'],
    blurb: 'Run up fast, pick the right angle and throw. Cross the line first and it is a foul. Three throws.',
    controls: 'Mash A and D to run · Space to start the angle meter and again to throw', unit: 'm',
  },
  {
    id: 'tug-of-war', n: 136, name: 'Tug of War', tags: ['sport', 'reflex'],
    blurb: 'Pull the flag to your side by hitting A and D as fast as you can. Five rounds, and the other side gets stronger every time.',
    controls: 'Alternate A and D (or ← →)', unit: 'pts',
  },
  {
    id: 'tennis-return', n: 137, name: 'Tennis Return', tags: ['sport', 'timing'],
    blurb: 'The ball is coming. Slide under it and swing as it reaches you. Keep the rally going while it gets faster.',
    controls: 'Mouse to move the racket · click to swing', unit: 'pts',
  },
  {
    id: 'balance-board', n: 138, name: 'Balance Board', tags: ['skill', 'physics'],
    blurb: 'Balls roll on a plank that you tilt. Keep every one of them on as more join. Do not let one fall.',
    controls: 'Mouse (or A / D) to tilt', unit: 'pts',
  },
  {
    id: 'mini-pinball', n: 139, name: 'Mini Pinball', tags: ['arcade', 'physics'],
    blurb: 'Three balls, five bumpers and a pair of flippers. Keep it alive and run up the score.',
    controls: 'Space to launch · A / D or ← / → for the flippers', unit: 'pts',
  },
  {
    id: 'drag-race', n: 140, name: 'Drag Race', tags: ['racing', 'timing'],
    blurb: 'Launch on the green light, then change gear in the green zone each time. Four hundred metres against the clock.',
    controls: 'Space to launch and to change gear', unit: 's', higherIsBetter: false,
  },
  {
    id: 'shooting-gallery', n: 141, name: 'Shooting Gallery', tags: ['aim', 'reflex'],
    blurb: 'Three rows of targets glide past. Ducks, rabbits and stars score. Friends in red do not. Sixty seconds.',
    controls: 'Click to shoot', unit: 'pts',
  },
  {
    id: 'parry-duel', n: 142, name: 'Parry Duel', tags: ['reflex', 'fight'],
    blurb: 'The enemy swordsman telegraphs where the next blow lands. Read it, block it, and wear him down.',
    controls: '← ↑ → (or A W D) to parry', unit: 'pts',
  },
  {
    id: 'wall-hopper', n: 143, name: 'Wall Hopper', tags: ['reflex', 'runner'],
    blurb: 'Hop from wall to wall while spikes slide down both sides. Coins float in the gap between.',
    controls: 'Click, Space or ↑ to jump', unit: 'pts',
  },
  {
    id: 'wire-cut', n: 144, name: 'Wire Cut', tags: ['puzzle', 'brain'],
    blurb: 'A bomb, a ticking clock and a rule printed on the case. Read it carefully and cut exactly the right wire.',
    controls: 'Click a wire', unit: 'pts',
  },
  {
    id: 'deep-dive', n: 145, name: 'Deep Dive', tags: ['arcade', 'skill'],
    blurb: 'Take a submarine down a twisting cave. Dodge the mines, grab treasure and bubbles of air before yours runs out.',
    controls: 'Mouse up and down to steer', unit: 'm',
  },
  {
    id: 'type-racer', n: 146, name: 'Type Racer', tags: ['typing', 'skill'],
    blurb: 'Type each sentence as quickly and as exactly as you can. Your car races along the bottom as you go.',
    controls: 'Type the sentence', unit: 'wpm',
  },
  {
    id: 'traffic-control', n: 147, name: 'Traffic Control', tags: ['puzzle', 'reflex'],
    blurb: 'One crossroads, two roads, one set of lights. Decide who goes and who waits. Crashes end the shift.',
    controls: 'Click or Space to swap the green light', unit: 'pts',
  },
  {
    id: 'quick-draw', n: 148, name: 'Quick Draw', tags: ['reflex', 'western'],
    blurb: 'Wait for DRAW, then fire. Each gunslinger is a little faster than the last. Fire too early and you lose.',
    controls: 'Click or Space', unit: 'pts',
  },
  {
    id: 'window-shot', n: 149, name: 'Window Shot', tags: ['aim', 'reflex'],
    blurb: 'Bandits and townsfolk pop up in nine windows. Hit the bandits, spare the townsfolk.',
    controls: 'Click the red figures', unit: 'pts',
  },
  {
    id: 'bug-squash', n: 150, name: 'Bug Squash', tags: ['arcade', 'reflex'],
    blurb: 'Bugs are marching on your birthday cake. Squash them before they take a bite.',
    controls: 'Click the bugs', unit: 'pts',
  },
  {
    id: 'pixel-art', n: 151, name: 'Pixel Art', tags: ['sandbox', 'creative'],
    blurb: 'A sixteen by sixteen canvas and a box of colours. Draw whatever you like. Nothing is scored.',
    controls: 'Click or drag to paint · C clears', unit: 'pixels', sandbox: true,
  },
  {
    id: 'fireworks', n: 152, name: 'Fireworks', tags: ['sandbox', 'creative'],
    blurb: 'Light the sky. Click to fire a shell that bursts where you aim, in rounds, rings or hearts. Hold Space for a finale.',
    controls: 'Click to fire · 1 2 3 change the shape · Space for a finale', unit: 'bursts', sandbox: true,
  },
  {
    id: 'music-pad', n: 153, name: 'Music Pad', tags: ['sandbox', 'music'],
    blurb: 'Switch squares on to make a looping tune. Every combination sounds good.',
    controls: 'Click squares · ↑ / ↓ speed · C clears', unit: 'notes', sandbox: true,
  },
  {
    id: 'gravity-sandbox', n: 154, name: 'Gravity Sandbox', tags: ['sandbox', 'physics'],
    blurb: 'Drop balls and play with gravity. Tilt it any way, or switch it off and watch them float.',
    controls: 'Click to drop · arrows tilt gravity · Space for zero gravity · C clears', unit: 'balls', sandbox: true,
  },
  {
    id: 'fidget-spinner', n: 155, name: 'Fidget Spinner', tags: ['sandbox', 'casual'],
    blurb: 'Drag round the spinner to spin it up, then watch it slow to a stop. Count the turns.',
    controls: 'Drag round the spinner', unit: 'turns', sandbox: true,
  },
  {
    id: 'bubble-wrap', n: 156, name: 'Bubble Wrap', tags: ['casual', 'reflex'],
    blurb: 'Pop the whole sheet, then pop the next. Drag across the bubbles to get lots at once.',
    controls: 'Click or drag', unit: 'pts',
  },
  {
    id: 'light-painter', n: 157, name: 'Light Painter', tags: ['sandbox', 'creative'],
    blurb: 'Paint with glowing colours that slowly fade. Turn on the mirrors for kaleidoscope patterns.',
    controls: 'Hold and drag · M mirrors · C clears', unit: 'mirrors', sandbox: true,
  },
  {
    id: 'steady-hand', n: 158, name: 'Steady Hand', tags: ['skill', 'precision'],
    blurb: 'Guide the cursor along a narrow track from the green circle to the red one. Touch the edge and you pay a time penalty.',
    controls: 'Click the green circle, then follow the track', unit: 's', higherIsBetter: false,
  },
  {
    id: 'trivia-time', n: 159, name: 'Trivia Time', tags: ['brain', 'quiz'],
    blurb: 'Ten questions on everything from planets to pianos. Four answers each, and quicker answers earn more.',
    controls: 'Click an answer or press 1-4', unit: 'pts',
  },
  {
    id: 'dot-compare', n: 160, name: 'Dot Compare', tags: ['brain', 'reflex'],
    blurb: 'Two clouds of dots. Which has more? There is no time to count, and the gap gets smaller as you go.',
    controls: 'Click a side or press ← / →', unit: 'pts',
  },
  {
    id: 'checkers-mini', n: 161, name: 'Checkers', tags: ['board', 'strategy'],
    blurb: 'Classic draughts against the computer. Jump whenever you can, get a piece to the far row to crown it, and beat a computer that looks four moves ahead.',
    controls: 'Click a piece, then a green square', unit: 'pts',
  },
  {
    id: 'snakes-ladders', n: 162, name: 'Snakes and Ladders', tags: ['board', 'luck'],
    blurb: 'Race the computer to square one hundred. Ladders lift you, snakes drop you, and the dice decide the rest.',
    controls: 'Click ROLL or press Space', unit: 'pts',
  },
  {
    id: 'word-search', n: 163, name: 'Word Search', tags: ['word', 'puzzle'],
    blurb: 'Five words are hidden in the letters, across, down, diagonal or backwards. Find them all, then do it again with new ones.',
    controls: 'Click the first letter, then the last', unit: 'pts',
  },
  {
    id: 'nonogram', n: 164, name: 'Nonogram', tags: ['puzzle', 'brain'],
    blurb: 'A picture hides in the grid. The numbers say how many squares in a row to fill, in order. Work out which.',
    controls: 'Click to fill, again to cross, again to clear', unit: 'pts',
  },
  {
    id: 'scale-balance', n: 165, name: 'Scale Balance', tags: ['puzzle', 'maths'],
    blurb: 'A weight sits on one pan. Pick the right weights for the other pan until the scale balances exactly.',
    controls: 'Click the weights', unit: 'pts',
  },
  {
    id: 'rush-hour', n: 166, name: 'Rush Hour', tags: ['puzzle', 'logic'],
    blurb: 'A car park jam. Slide the cars forwards and back to clear a path for the red one to the exit.',
    controls: 'Click a car, then where it should go · or use the arrow keys', unit: 'pts',
  },
  {
    id: 'ice-slide', n: 167, name: 'Ice Slide', tags: ['puzzle', 'logic'],
    blurb: 'You cannot stop on the ice until you hit something. Plan your slides to land exactly on the star.',
    controls: 'Arrow keys or WASD · or click the side you want', unit: 'pts',
  },
  {
    id: 'number-memory', n: 168, name: 'Number Memory', tags: ['brain', 'memory'],
    blurb: 'A row of digits flashes up and vanishes. Type them back. Each time you get it right it grows by one.',
    controls: 'Type the digits · Enter to check', unit: 'pts',
  },
  {
    id: 'lock-picker', n: 169, name: 'Lock Picker', tags: ['skill', 'timing'],
    blurb: 'Five pins, one white marker going round. Click when it is over the green gap. The gaps get narrower on every lock.',
    controls: 'Click or Space', unit: 'pts',
  },
  {
    id: 'shape-sorter', n: 170, name: 'Shape Sorter', tags: ['reflex', 'sorting'],
    blurb: 'Circles, squares and diamonds fall. Send each one to the bin with its shape before it lands.',
    controls: '← / A circle · ↓ / S square · → / D diamond', unit: 'pts',
  },
  {
    id: 'fruit-catch', n: 171, name: 'Fruit Catch', tags: ['reflex', 'action'],
    blurb: 'Slide your basket under the falling fruit, grab the gold ones, and keep clear of the bombs.',
    controls: 'Mouse or ← →', unit: 'pts',
  },
  {
    id: 'sheep-herd', n: 172, name: 'Sheep Herd', tags: ['action', 'skill'],
    blurb: 'You are the sheepdog. The sheep run away from you, so steer them where you want them: into the pen.',
    controls: 'Mouse', unit: 'pts',
  },
  {
    id: 'fog-maze', n: 173, name: 'Fog Maze', tags: ['maze', 'adventure'],
    blurb: 'A maze you can only see two squares of at a time. Find your way to the star, three times, in bigger and bigger mazes.',
    controls: 'Arrow keys or WASD', unit: 'pts',
  },
  {
    id: 'lemonade-stand', n: 174, name: 'Lemonade Stand', tags: ['strategy', 'business'],
    blurb: 'Set the price, decide how many cups to make, and open for the day. Watch the weather and see how much money you can make in ten days.',
    controls: '↑↓ price · ←→ cups · Enter opens', unit: '$',
  },
  {
    id: 'clock-read', n: 175, name: 'Clock Reader', tags: ['brain', 'maths'],
    blurb: 'A clock face and four times to choose from. Read it fast. The minutes get harder the more you get right.',
    controls: 'Click or 1–4', unit: 'pts',
  },
  {
    id: 'mastermind', n: 176, name: 'Code Breaker', tags: ['puzzle', 'logic'],
    blurb: 'A secret code of four colours. Guess it in ten tries using the black and white pegs as clues. Crack three codes.',
    controls: 'Click colours · CHECK', unit: 'pts',
  },
  {
    id: 'twenty-four', n: 177, name: 'Make 24', tags: ['maths', 'puzzle'],
    blurb: 'Four numbers, four operators. Combine them one pair at a time until you are left with exactly 24.',
    controls: 'Click number, operator, number', unit: 'pts',
  },
  {
    id: 'binary-bits', n: 178, name: 'Binary Bits', tags: ['brain', 'maths'],
    blurb: 'A number shows up in plain old decimal. Flip the switches so the binary adds up to it. The switches double each time.',
    controls: 'Click the switches or press 1–8', unit: 'pts',
  },
  {
    id: 'pendulum-swing', n: 179, name: 'Pendulum Swing', tags: ['skill', 'timing'],
    blurb: 'A ball on a rope swings back and forth. Let go at just the right moment to land it on a platform.',
    controls: 'Click or Space', unit: 'pts',
  },
  {
    id: 'knife-throw', n: 180, name: 'Knife Throw', tags: ['skill', 'timing'],
    blurb: 'Throw knives into a spinning log without touching the ones already in it. Each level spins faster.',
    controls: 'Click or Space', unit: 'pts',
  },
  {
    id: 'pizza-slicer', n: 181, name: 'Pizza Slicer', tags: ['skill', 'precision'],
    blurb: 'Drag a knife straight across the pizza to cut it in two. The closer to half and half, the more points you score.',
    controls: 'Press, drag across, let go', unit: 'pts',
  },
  {
    id: 'colour-guess', n: 182, name: 'Colour Match', tags: ['creative', 'eye'],
    blurb: 'A colour is shown. Mix red, green and blue with three sliders until yours matches it as closely as you can.',
    controls: 'Drag the sliders · CHECK', unit: 'pts',
  },
  {
    id: 'metronome-tap', n: 183, name: 'Metronome Tap', tags: ['rhythm', 'timing'],
    blurb: 'Four beats play, then the sound stops. Keep the beat going yourself and tap exactly where each of the next eight would be.',
    controls: 'Click or Space', unit: 'pts',
  },
  {
    id: 'treasure-hunt', n: 184, name: 'Treasure Hunt', tags: ['puzzle', 'strategy'],
    blurb: 'Three treasures are buried in the sand. Every dig tells you how far the nearest one is. Find them all in fourteen digs.',
    controls: 'Click a square', unit: 'pts',
  },
  {
    id: 'number-line', n: 185, name: 'Number Line', tags: ['brain', 'maths'],
    blurb: 'A number appears. Click where it should go on a line that runs from nothing up to a bigger number. No counting.',
    controls: 'Click the line', unit: 'pts',
  },
  {
    id: 'dot-to-dot', n: 186, name: 'Dot to Dot', tags: ['creative', 'puzzle'],
    blurb: 'Join the dots in number order and a picture takes shape: a star, a house and a heart. A wrong dot costs you two seconds.',
    controls: 'Click the next number', unit: 'pts',
  },
  {
    id: 'burger-stack', n: 187, name: 'Burger Stack', tags: ['speed', 'kitchen'],
    blurb: 'The order shows what goes in the burger, in order. Pile it up from the bottom bun and serve it before the clock runs out.',
    controls: 'Click ingredients · SERVE', unit: 'pts',
  },
  {
    id: 'angle-guess', n: 188, name: 'Angle Guess', tags: ['brain', 'maths'],
    blurb: 'Two lines meet at a point. How wide is the gap between them in degrees? Slide your guess to match.',
    controls: 'Drag the slider · CHECK', unit: 'pts',
  },
  {
    id: 'night-watch', n: 189, name: 'Night Watch', tags: ['action', 'spooky'],
    blurb: 'Ghosts are creeping towards your house in the dark. Shine your torch on them and they fade away. Do not let five get in.',
    controls: 'Mouse', unit: 'pts',
  },
  {
    id: 'rail-switch', n: 190, name: 'Rail Switch', tags: ['action', 'logic'],
    blurb: 'Red trains for the red station, blue trains for the blue. Flip the points at the fork to send each one the right way.',
    controls: 'Click or ← →', unit: 'pts',
  },
  {
    id: 'domino-run', n: 191, name: 'Domino Run', tags: ['puzzle', 'physics'],
    blurb: 'A line of dominoes with gaps in it. Fill the gaps so that the whole chain goes over and rings the bell at the end.',
    controls: 'Click the ground to place, TOPPLE to start', unit: 'pts',
  },
  {
    id: 'space-trader', n: 192, name: 'Space Trader', tags: ['strategy', 'business'],
    blurb: 'Buy cheap on one planet, fly to another, sell dear. Twenty days to turn a few hundred credits into as many as you can.',
    controls: 'Click the buttons', unit: 'credits',
  },
  {
    id: 'aquarium', n: 193, name: 'Aquarium', tags: ['sandbox', 'relaxing'],
    blurb: 'Fill your own fish tank. Add minnows, angelfish, jellyfish and starfish, and sprinkle food to watch them go for it.',
    controls: 'Click to add · 1–4 pick · F food', unit: 'min', sandbox: true,
  },
  {
    id: 'pet-care', n: 194, name: 'Pet Care', tags: ['sandbox', 'relaxing'],
    blurb: 'A little pet that needs feeding, playing with and putting to bed. Keep it happy and watch it grow.',
    controls: 'FEED · PLAY · SLEEP', unit: 'min', sandbox: true,
  },
  {
    id: 'marble-race', n: 195, name: 'Marble Race', tags: ['luck', 'watching'],
    blurb: 'Six marbles tumble down a field of pegs. Back one and cheer it on. First past the line wins big.',
    controls: 'Click a marble · GO', unit: 'pts',
  },
  {
    id: 'jug-pour', n: 196, name: 'Jug Pour', tags: ['puzzle', 'logic'],
    blurb: 'Two or three jugs with no markings. Fill, empty and pour between them until one holds exactly the amount you need.',
    controls: 'Click jugs and buttons', unit: 'pts',
  },
  {
    id: 'laser-mirrors', n: 197, name: 'Laser Mirrors', tags: ['puzzle', 'logic'],
    blurb: 'A laser fires across the room. Place mirrors so it bends round the walls and hits the gold target.',
    controls: 'Click a square to place or turn a mirror', unit: 'pts',
  },
  {
    id: 'tiny-quest', n: 198, name: 'Tiny Quest', tags: ['adventure', 'strategy'],
    blurb: 'A tiny turn-based adventure. Fight six monsters, from a slime to a dragon, with attacks, defence, potions and a special move.',
    controls: '1–4 or click', unit: 'pts',
  },
  {
    id: 'dungeon-dash', n: 199, name: 'Dungeon Dash', tags: ['adventure', 'maze'],
    blurb: 'Grab the key, reach the door, and do not touch the slimes. They creep closer every time you move.',
    controls: 'Arrow keys or WASD', unit: 'pts',
  },
  {
    id: 'crowd-search', n: 200, name: 'Crowd Search', tags: ['eye', 'skill'],
    blurb: 'A crowd of people, one of whom matches the description exactly. Spot them before the time runs out.',
    controls: 'Click the person', unit: 'pts',
  },
  {
    id: 'orange-slash', n: 201, name: 'Orange Slash', tags: ['action', 'reflex'],
    blurb: 'Oranges fly up from below. Hold the button and swipe through them to slash them in half. Slash a few in one go for a bonus, and chase the golden ones.',
    controls: 'Hold the mouse button and swipe', unit: 'pts',
  },
  {
    id: 'corruption', n: 202, name: 'Corruption', tags: ['sandbox', 'glitch'],
    blurb: 'A bonus game: a copy of the arcade menu and a corruption panel to wreck it with. Glitch it, scramble it, melt it, crash it. It is only a copy, so the real arcade is never touched.',
    controls: 'Click a tile to corrupt it (Shift-click repairs) · use the panel on the right · C hides it · Space corrupts a random tile',
    unit: 'tiles', sandbox: true,
  },
];

export const BY_ID = new Map(CATALOG.map((e) => [e.id, e]));
export const ALL_TAGS = [...new Set(CATALOG.flatMap((e) => e.tags))].sort();
