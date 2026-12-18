import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle } from '../engine/utils.js';

/** [question, right answer, three wrong answers] */
export const QUESTIONS = [
  ['Which planet is the biggest in our solar system?', 'Jupiter', 'Saturn', 'Earth', 'Mars'],
  ['How many legs does a spider have?', 'Eight', 'Six', 'Ten', 'Four'],
  ['What gas do plants take in from the air?', 'Carbon dioxide', 'Oxygen', 'Helium', 'Nitrogen'],
  ['Which is the largest ocean on Earth?', 'Pacific', 'Atlantic', 'Indian', 'Arctic'],
  ['How many sides does a hexagon have?', 'Six', 'Five', 'Seven', 'Eight'],
  ['What is the capital of France?', 'Paris', 'Rome', 'Madrid', 'Berlin'],
  ['Which animal is the tallest in the world?', 'Giraffe', 'Elephant', 'Horse', 'Camel'],
  ['How many days are there in a leap year?', '366', '365', '364', '360'],
  ['What colour do you get by mixing blue and yellow?', 'Green', 'Purple', 'Orange', 'Brown'],
  ['Which is the hardest natural material?', 'Diamond', 'Gold', 'Iron', 'Quartz'],
  ['How many continents are there?', 'Seven', 'Five', 'Six', 'Eight'],
  ['What do bees make?', 'Honey', 'Milk', 'Silk', 'Sugar'],
  ['Which planet is closest to the Sun?', 'Mercury', 'Venus', 'Mars', 'Neptune'],
  ['What is frozen water called?', 'Ice', 'Steam', 'Mist', 'Dew'],
  ['How many players are on a football (soccer) team on the pitch?', 'Eleven', 'Nine', 'Ten', 'Twelve'],
  ['Which animal is known as the King of the Jungle?', 'Lion', 'Tiger', 'Bear', 'Wolf'],
  ['What is the largest land animal?', 'African elephant', 'Rhino', 'Hippo', 'Bison'],
  ['How many minutes are in an hour?', '60', '50', '100', '30'],
  ['Which country is known for the kangaroo?', 'Australia', 'Brazil', 'India', 'Canada'],
  ['What is the opposite of north?', 'South', 'East', 'West', 'Up'],
  ['Which fruit is traditionally used to make a pumpkin pie?', 'Pumpkin', 'Apple', 'Pear', 'Plum'],
  ['How many colours are there in a rainbow?', 'Seven', 'Five', 'Six', 'Nine'],
  ['What is the name of our galaxy?', 'The Milky Way', 'Andromeda', 'Orion', 'Whirlpool'],
  ['Which bird cannot fly and lives in Antarctica?', 'Penguin', 'Ostrich', 'Eagle', 'Owl'],
  ['What is 12 multiplied by 12?', '144', '124', '122', '154'],
  ['Which metal is liquid at room temperature?', 'Mercury', 'Iron', 'Copper', 'Tin'],
  ['How many strings does a standard guitar have?', 'Six', 'Four', 'Five', 'Eight'],
  ['Which body part pumps blood around you?', 'Heart', 'Lungs', 'Brain', 'Stomach'],
  ['What is the longest river in Africa?', 'The Nile', 'The Congo', 'The Niger', 'The Zambezi'],
  ['What do caterpillars turn into?', 'Butterflies', 'Beetles', 'Spiders', 'Worms'],
  ['Which shape has three sides?', 'Triangle', 'Square', 'Circle', 'Pentagon'],
  ['What season comes after summer?', 'Autumn', 'Winter', 'Spring', 'Monsoon'],
  ['Which planet is known as the Red Planet?', 'Mars', 'Venus', 'Jupiter', 'Mercury'],
  ['How many months have 31 days?', 'Seven', 'Six', 'Eight', 'Five'],
  ['What is the main language spoken in Brazil?', 'Portuguese', 'Spanish', 'French', 'English'],
  ['Which instrument has black and white keys?', 'Piano', 'Drum', 'Flute', 'Violin'],
  ['What is the freezing point of water in Celsius?', '0', '10', '-10', '32'],
  ['Which sea creature has eight arms?', 'Octopus', 'Starfish', 'Crab', 'Jellyfish'],
  ['What is the biggest bird in the world?', 'Ostrich', 'Eagle', 'Albatross', 'Swan'],
  ['What is half of 100?', '50', '25', '40', '60'],
];

const PER_GAME = 10;
const SECONDS = 15;

/** The question as it is shown: the answers in a random order, and where the right one landed. */
export function dealQuestion(q, rng = Math.random) {
  const answers = shuffle(q.slice(1), rng);
  return { text: q[0], answers, right: answers.indexOf(q[1]) };
}

export default class TriviaTime extends Flat {
  start() {
    this.frame({ top: '#1a1a3a', bottom: '#05050f' });
    this.question = this.text('', 0, 5.2, 1.0, { width: 21, color: '#ffffff' });
    this.btns = [0, 1, 2, 3].map((i) => {
      const b = this.rect(-5.6 + (i % 2) * 11.2, 0.6 - ((i / 2) | 0) * 3.6, 10.4, 2.8, [PALETTE.cyan, PALETTE.pink, PALETTE.lime, PALETTE.amber][i], { d: 0.5 });
      b.userData = { i, label: this.text('', b.position.x, b.position.y, 1.0, { width: 9.4, color: '#0a0f1c', z: 1 }) };
      return b;
    });
    this.deck = shuffle([...QUESTIONS]);
    this.n = 0;
    this.right = 0;
    this.msg = this.text('', 0, -6.8, 0.9, { width: 14, color: '#9fb1d8' });
    this.next();
    this.hud.hint('Pick the right answer · faster answers earn more · ten questions');
  }

  next() {
    this.q = dealQuestion(this.deck.pop());
    this.n++;
    this.left = SECONDS;
    this.locked = 0;
    this.setText(this.question, this.q.text, '#ffffff');
    this.btns.forEach((b, i) => { this.setText(b.userData.label, this.q.answers[i], '#0a0f1c'); b.material.color.set([PALETTE.cyan, PALETTE.pink, PALETTE.lime, PALETTE.amber][i]); b.material.emissive.set(b.material.color); });
    this.setText(this.msg, '');
  }

  answer(i) {
    if (this.locked > 0) return;
    const ok = i === this.q.right;
    if (ok) { this.right++; this.score += 100 + Math.ceil(this.left) * 5; this.audio.good(); } else this.audio.bad();
    this.btns[this.q.right].material.color.set(PALETTE.lime); this.btns[this.q.right].material.emissive.set(PALETTE.lime);
    if (!ok && i >= 0) { this.btns[i].material.color.set(PALETTE.red); this.btns[i].material.emissive.set(PALETTE.red); }
    this.setText(this.msg, ok ? 'Correct!' : i < 0 ? 'Out of time' : 'Not quite', ok ? '#7bffb0' : '#ff5f6d');
    this.locked = 1.1;
  }

  update(dt) {
    if (this.locked > 0) {
      this.locked -= dt;
      if (this.locked <= 0) { if (this.n >= PER_GAME) { this.audio.win(); this.end(this.score, `${this.right} out of ${PER_GAME} right.`); return; } this.next(); }
    } else {
      this.left -= dt;
      if (this.left <= 0) this.answer(-1);
      for (let k = 1; k <= 4; k++) if (this.input.hit(`Digit${k}`)) this.answer(k - 1);
      if (this.clickedNow()) { const h = this.pickAt(this.btns); if (h) this.answer(h.object.userData.i); }
    }
    this.fx(dt);
    this.stat('Question', `${this.n}/${PER_GAME}`);
    this.stat('Right', this.right);
    this.stat('Time', Math.max(0, Math.ceil(this.left)), this.left < 5);
  }
}
