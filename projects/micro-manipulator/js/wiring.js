/* The steps of the 3D wiring guide. The parts come from wiring_model.js (made by hardware/cad/src/wiring_guide.py), guide.js shows them. */
const COLOURS = {}, PARTS = [];
const MOTOR_WIRES = [['#e02828', 'B1 red'], ['#2a6cf0', 'B2 blue'], ['#17a045', 'A2 green'], ['#5a626d', 'A1 black']];
const ENCODER_WIRES = [['#ff8c1a', '3V3 to VCC'], ['#5a626d', 'GND to GND'], ['#2a6cf0', 'SDA to SDA'], ['#b7791f', 'SCL to SCL']];

// guide.js explains the fields of a step.
const STEPS = [
  {title: 'Motor drivers', view: [-0.15, -1, 1.1], room: 1.15,
    text: 'Match the pin names on each driver to the names on the board.',
    add: [{g: ['board'], name: 'Controller board', n: 1, aim: [40, 10, 0]}, {g: ['driver'], name: 'TB6612 driver', n: 3}]},
  {title: 'ESP32 and jumper', view: [-0.35, -1, 1.1], room: 1.15,
    text: 'USB end to the left. The jumper sends the buck converter\'s 5 V to the ESP32: <b>set the buck to 5 V first</b> (<a href="https://github.com/spr4bhu/micro-manipulator/blob/main/docs/guide.md#3-wire-it">how</a>).',
    add: [{g: ['esp32'], name: 'ESP32-S3', n: 1}, {g: ['jumper'], name: 'Jumper JP1', small: 1}]},
  {title: 'Join DIR to GND', times: 3, view: [-0.15, -0.7, 1], room: 1.25, only: ['bench_encoder', 'bench_direction'],
    text: 'Solder a short wire on each encoder board. It fixes the counting direction.',
    add: [{g: ['bench_encoder'], name: 'AS5600 board', n: 1, aim: [0, 0, 3]}, {g: ['bench_direction'], name: 'Short wire', n: 1, aim: [-5.6, 2, 2.6]}]},
  {title: 'Plug in the motors', drop: ['bench_encoder', 'bench_direction'], view: [-0.35, -0.8, 1], room: 1.4,
    text: 'Motor 1 is the one whose shaft points up. Tape off yellow and white. <b>Never plug or unplug a motor with the power on.</b>',
    legend: MOTOR_WIRES, add: [{g: ['motor'], name: 'Motor', n: 3}]},
  {title: 'Plug in the encoders', view: [0.35, -0.8, 1], only: ['board', 'driver', 'esp32', 'jumper', 'encoder'],
    text: 'Each encoder gets the number of the motor beside it. Go by the printed pin names.',
    legend: ENCODER_WIRES, add: [{g: ['encoder'], name: 'Encoder', n: 3}]},
  {title: 'Plug in the 9 V adapter', view: [-0.15, -1, 1],
    text: 'Red to +, black to GND. It powers the whole board.',
    add: [{g: ['adapter'], name: '9 V adapter', n: 1, aim: [60, -133, 18]}]},
  {title: 'USB to the computer', view: [-0.15, -1, 1],
    text: 'The board is wired. Next: <a href="https://github.com/spr4bhu/micro-manipulator/blob/main/docs/guide.md#4-install-the-software">install the software and calibrate</a>.',
    add: [{g: ['usb'], name: 'USB cable', n: 1, aim: [-82, -18, 17]}]},
];

/* Text on the parts. On the board, positions are those of hardware/pcb/controller/preview_top.png. */
const on = (words, px, py, size = 2.4, turned = 0) => [words, (px - 883.5) / 10.36, (744 - py) / 10.36, size, turned];
const row = (names, px, py, step, size, turned) => names.split(' ').map((name, i) => on(name, px + i * step[0], py + i * step[1], size, turned));
const BOARD_TEXT = [
  on('MICROMANIPULATOR CONTROLLER', 560, 1290, 2.6), on('← USB END    ESP32-S3', 541, 838, 4),
  on('5V', 475, 1126), on('GND', 485, 1205), on('3V3', 949, 790), on('VMOT', 1265, 1040), on('JP1', 831, 1092),
  on('OUT+', 868, 1150, 1.7), on('OUT−', 868, 1231, 1.7), on('+', 1397, 1178, 3.4), on('GND', 1452, 1178, 2), on('9 V IN', 1290, 1300),
  ...[318, 686, 1055].flatMap((px, i) => [
    on('MOTOR ' + (i + 1), px + 185, 217, 3), ...row('B1 B2 A2 A1', px + 26, 182, [26.3, 0], 1.7),
    ...row('GND BO1 BO2 AO2 AO1 GND VCC VM', px, 424, [26.3, 0], 1.5, 1), ...row('GND PWMB BIN2 BIN1 STBY AIN1 AIN2 PWMA', px, 508, [26.3, 0], 1.5, 1)]),
  ...[625, 783, 941].flatMap((py, i) => [on('ENCODER ' + (i + 1), 1582, py + 40, 2.2, 1), ...row('3V3 GND SDA SCL', 1488, py, [0, 26.3], 1.6)]),
];
const ENCODER_TEXT = [['DIR', -3.81, 5.4, 0.85], ['SCL', -1.27, 5.4, 0.85], ['SDA', 1.27, 5.4, 0.85], ['GPO', 3.81, 5.4, 0.85],
  ['VCC', -2.54, -9.7, 0.85], ['OUT', 0, -9.7, 0.85], ['GND', 2.54, -9.7, 0.85]];

const DECALS = [
  {group: 'board', width: 139.7, height: 114.3, scale: 24, at: [0, 0, 0.03], text: BOARD_TEXT},
  {group: 'board', width: 20, height: 4, at: [12.7, -48.3, 2.65], text: [['BUCK 5 V', 0, 0, 2.4]]},
  ...[410, 778, 1147].map((px, i) => ({group: 'driver', number: i + 1, width: 20, height: 4, at: [(px - 883.5) / 10.36, 22, 12.65], text: [['TB6612', 0, 0, 2.6]]})),
  {group: 'esp32', width: 28, height: 6, at: [-42, -12.7, 12.65], text: [['ESP32-S3', 0, 0, 4]]},
  {group: 'bench_encoder', width: 23, height: 22, scale: 60, at: [0, 0, 1.53], text: ENCODER_TEXT},
  ...[42, 0, -42].map((y, i) => ({group: 'encoder', number: i + 1, width: 23, height: 22, scale: 40, at: [128, y, 1.53], text: ENCODER_TEXT})),
  ...[-66, -12, 42].map((x, i) => ({group: 'motor', number: i + 1, width: 40, height: 9, at: [x, 150, 28.1], colour: '#111418', text: [['MOTOR ' + (i + 1), 0, 0, 6]]})),
];
