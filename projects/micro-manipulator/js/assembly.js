/* The steps of the 3D assembly guide. The parts come from model.js (made by hardware/cad/src/guide.py), guide.js shows them. */
const COLOURS = {
  mount: '#2f6fed', motor: '#3a3f47', block: '#ffcf3f', base: '#c9a063', bracket_left: '#6fa8c4', bracket_right: '#6fa8c4',
  horn: '#e6261f', magnet_north: '#d8dde3', magnet_south: '#5b6470', board: '#7b3fc4', chip: '#16181b', stage: '#00a05a',
  gauge: '#ff7bd0', foot: '#222222', pcb: '#1d6b3a', pcb_dark: '#24282e', pcb_light: '#9db7cf', ball_plate: '#8fd14f',
  ball: '#d8dde3', tube: '#c9a227', collet: '#f08c28', open_cord: '#17b3a3', tied_cord: '#17b3a3', insert: '#a85f00',
  dowel: '#aeb6c0', grub: '#8d96a1', screw_m3x6: '#8d96a1', screw_m3x10: '#8d96a1', screw_m3x16: '#8d96a1', screw_m2x8: '#8d96a1',
};

const UNIT = ['mount', 'motor', 'screw_motor', 'screw_motor_short', 'encoder', 'screw_encoder'];
const HORN = ['horn', 'magnet_north', 'magnet_south', 'limit_pin'];
const TOP = ['block', 'insert_block', 'dowel_block', 'screw_block', 'screw_block_short', 'grub', ...UNIT, ...HORN];
const PLATE_STAGE = ['plate_stage', 'ball_stage', 'open_cord_stage'];
const PLATE_HORN = ['plate_horn', 'ball_horn', 'open_cord_horn'];
const ON_STAGE = ['stage', 'plate_stage', 'ball_stage', 'tied_cord_stage', 'dowel_plate_stage', 'screw_plate_stage', 'tube', 'collet'];

// guide.js explains the fields of a step.
const STEPS = [
  {title: 'Inserts into the middle block', room: 1.2, view: [1, 0.8, 0.75], only: ['block', 'insert_block'],
    text: 'Four in each of the three faces. Melt them in with a soldering iron, slow and straight, until flush.',
    add: [{g: ['block'], name: 'Middle block'}, {g: ['insert_block'], name: 'M3 insert', small: 1}]},
  {title: 'Inserts into the base', view: [0.75, 0.5, 1.5], only: ['base', 'insert_base', 'insert_bracket'],
    text: 'Six where the motor mounts will sit, four in the floor for the board brackets.',
    add: [{g: ['base'], name: 'Base'}, {g: ['insert_base', 'insert_bracket'], name: 'M3 insert', small: 1}]},
  {title: 'Rubber feet', view: [0.6, 0.5, -1], only: ['base', 'foot'],
    text: 'Turn the base over. Feet go in the four shallow recesses; the two deeper ones stay empty.',
    add: [{g: ['foot'], name: '12 mm rubber foot', small: 1}]},
  {title: 'Magnets and limit pin into the horn', room: 1.25, times: 3, one: 1, view: [-1, -0.75, -0.8], only: HORN,
    text: 'Glue the magnets in a row along the curved edge, lying flat, <b>every second one upside down</b>. The dowel is the limit pin: leave 2 mm sticking out.',
    add: [{g: ['horn'], name: 'Horn'}, {g: ['magnet_north', 'magnet_south'], name: 'magnet 3 × 1.5', small: 1}, {g: ['limit_pin'], name: '2 × 8 dowel', small: 1}]},
  {title: 'Motor onto the mount', room: 1.25, times: 3, one: 1, view: [0.55, -0.75, 1.1], only: ['mount', 'motor', 'screw_motor', 'screw_motor_short'],
    text: 'The motor wires come out on the side with the two tall posts. The short M3×6 goes in the deep round pocket.',
    add: [{g: ['mount'], name: 'Motor mount'}, {g: ['motor'], name: 'NEMA 17 motor'}, {g: ['screw_motor'], name: 'M3×10', small: 1}, {g: ['screw_motor_short'], name: 'M3×6', small: 1}]},
  {title: 'Encoder board', times: 3, one: 1, view: [-1, -0.55, 0.45], only: UNIT,
    text: '<b>First join DIR to GND on the board</b> (<a href="/projects/micro-manipulator/wiring/#step-3">wiring guide, step 3</a>). Chip towards the motor shaft. The screws bite into plastic: tighten gently.',
    add: [{g: ['encoder'], name: 'AS5600 board', n: 1}, {g: ['screw_encoder'], name: 'M3×10', small: 1}]},
  {title: 'Mounts onto the middle block', view: [1, 0.8, 0.75], only: ['block', 'insert_block', 'dowel_block', 'screw_block', 'screw_block_short', ...UNIT],
    text: 'Dowels first. On each mount, M3×16 in the two raised holes and M3×10 in the two low ones. <b>Longer screws crack the block.</b>',
    add: [{g: ['dowel_block'], name: '2 × 8 dowel', small: 1}, {g: UNIT, name: 'Mount with motor', n: 3, together: 45}, {g: ['screw_block'], name: 'M3×16', small: 1, far: 85}, {g: ['screw_block_short'], name: 'M3×10', small: 1, far: 85}]},
  {title: 'Horns onto the shafts', times: 3, one: 1, view: [0.55, 1, 0.65], only: ['gauge', 'grub', ...UNIT, ...HORN],
    text: 'Slide the gauge between mount and horn, press the horn down on it, tighten both screws a little at a time. Then <b>pull the gauge out</b>. On a round shaft, file two small flats under the screws first.',
    add: [{g: ['gauge'], name: '0.6 mm gauge'}, {g: HORN, name: 'Horn', n: 1, together: 32}, {g: ['grub'], name: 'M3×6 grub screw', small: 1}]},
  {title: 'Everything onto the base', room: 1.15, drop: ['gauge'], view: [1, 0.75, 0.7],
    text: 'Set the block on the base. Start all six screws, then tighten each a bit at a time.',
    add: [{g: TOP, name: 'Block with motors', n: 1, move: [0, 0, 75]}, {g: ['screw_base'], name: 'M3×16', small: 1}]},
  {title: 'Board brackets', view: [0.1, 0.45, 1.6], only: ['base', 'insert_base', 'insert_bracket', 'bracket', 'screw_bracket', 'foot'],
    text: 'They carry the controller board. Screws go in from above.',
    add: [{g: ['bracket'], name: 'Board bracket'}, {g: ['screw_bracket'], name: 'M3×10', small: 1}]},
  {title: 'Controller board', view: [-0.75, 0.45, 0.8],
    text: 'Lay it on the brackets, motor connectors at the low edge, against the lip.',
    add: [{g: ['controller'], name: 'Controller PCB', n: 1}]},
  {title: 'Stop here: wire it and calibrate', view: [-0.35, 1, 0.4],
    text: 'Follow the <a href="/projects/micro-manipulator/wiring/">wiring guide</a>, then <a href="https://github.com/spr4bhu/micro-manipulator/blob/main/docs/guide.md#5-test-and-calibrate">test and calibrate</a>. <b>Add the rods only when all three motors pass.</b>', add: []},
  {title: 'Balls into the ball plates', room: 1.5, times: 6, one: 1, view: [-1, -0.6, 0.5], only: ['plate_stage', 'ball_stage'],
    text: 'A tiny drop of superglue in each pocket, then the ball. Keep the top of the ball clean: the rod turns on it.',
    add: [{g: ['plate_stage'], name: 'Ball plate'}, {g: ['ball_stage'], name: '2 mm ball', small: 1}]},
  {title: 'Cords through the plates', times: 6, one: 1, view: [-1, -0.6, 0.5], only: PLATE_STAGE,
    text: '10 cm of cord per ball. Push both ends through from the back, one on each side of the ball.',
    add: [{g: ['open_cord_stage'], name: '1 mm cord', small: 1}]},
  {title: 'Collets onto the rods', times: 3, one: 1, view: [1, -0.7, 0.3], only: ['tube', 'collet'],
    text: 'Cut all six tubes to the same length, 71 mm. Each collet sits 10 mm from its end: use the printed round spacer. Line up the slots of both collets, then a drop of glue on the outside.',
    add: [{g: ['tube'], name: 'Rod, 71 mm'}, {g: ['collet'], name: 'Collet', small: 1}]},
  {title: 'Plates onto the stage', room: 1.25, view: [-0.5, -0.85, 0.55], only: ['stage', 'dowel_plate_stage', 'screw_plate_stage', ...PLATE_STAGE],
    text: 'One plate on each of the three faces, balls outwards. Dowel first, then the screws.',
    add: [{g: ['stage'], name: 'Stage'}, {g: PLATE_STAGE, name: 'Ball plate', n: 3, together: 24}, {g: ['dowel_plate_stage'], name: '2 × 8 dowel', small: 1, far: 44}, {g: ['screw_plate_stage'], name: 'M2×8', small: 1, far: 44}]},
  {title: 'Plates onto the horns', times: 3, one: 1, view: [0.6, -1, 0.6], only: ['grub', 'dowel_plate_horn', 'screw_plate_horn', ...UNIT, ...HORN, ...PLATE_HORN],
    text: 'Dowel first, then the screws. The small ears of the plate point away from the motor shaft.',
    add: [{g: PLATE_HORN, name: 'Ball plate', n: 1, together: 24}, {g: ['dowel_plate_horn'], name: '2 × 8 dowel', small: 1, far: 44}, {g: ['screw_plate_horn'], name: 'M2×8', small: 1, far: 44}]},
  {title: 'Rods onto the stage', drop: ['open_cord_stage'], view: [-0.5, -0.85, 0.55], only: ON_STAGE,
    text: 'Set each tube on its ball, pull the cord into the two slots of the collet and tie it on the outer side.',
    add: [{g: ['tube', 'collet'], name: 'Rod', n: 6, together: 1}, {g: ['tied_cord_stage'], name: 'Tie the cord', small: 1}]},
  {title: 'Stage onto the horns', drop: ['open_cord_horn'], view: [0.9, 0.7, 0.55],
    text: 'Power off. Hold the stage and join one pair of rods at a time: tube on the ball, cord into the slots, knot.',
    add: [{g: ON_STAGE, name: 'Stage with rods', n: 1, move: [40, 40, 40]}, {g: ['tied_cord_horn'], name: 'Tie the cord', small: 1}]},
  {title: 'Push it gently', view: [1, 0.75, 0.6],
    text: 'Power off. Push the stage by hand: it should glide and stay level, with every rod on its ball.', add: []},
];

const PARTS = [
  ['mount', 'Motor mount', 'frame/motor_mount.stl', 3], ['block', 'Middle block', 'frame/middle_block.stl', 1],
  ['base', 'Base', 'frame/base.stl', 1], ['bracket_left', 'Board bracket', 'frame/board_bracket_left.stl and _right.stl', 2],
  ['horn', 'Motor horn', 'motion/motor_horn.stl', 3], ['stage', 'Stage', 'motion/end_effector.stl', 1],
  ['ball_plate', 'Ball plate', 'motion/ball_plate.stl', 6], ['collet', 'Cord collet', 'motion/cord_collet.stl', 12],
  ['gauge', 'Horn height gauge', 'tools/horn_height_gauge_0.6mm.stl', 1],
];
