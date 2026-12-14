'use strict';

// routes[level][trip] = [[direction, frames, jumpOnFirstFrame?], ...]
// At each trip boundary press Enter (save). Time advances only through step().
const routes = [
  // 1. 踩住左侧的 A，第二轮向右。
  [
    [[-1,31],[0,15]],
    [[1,20],[1,104,true],[1,46,true]],
  ],
  // 2. 留在墙脚，下一轮借肩翻墙。
  [
    [[1,88],[0,15]],
    [[1,64],[1,38,true],[0,12],[1,78,true],[1,50,true]],
  ],
  // 3. 在下降途中保存，下一轮在崖边等回声先跳。
  [
    [[1,49],[1,39,true]],
    [[1,49],[0,23],[1,39,true],[0,14],[1,72,true],[1,41,true]],
  ],
  // 4. 先留在 A，再等门开后去 B。
  [
    [[-1,10],[-1,34,true],[0,12]],
    [[1,20],[0,20],[1,22],[1,34,true],[0,16]],
    [[1,20],[0,20],[1,22],[1,85,true],[1,44,true]],
  ],
  // 5. 第一次从缺口落下，第二次越过缺口。
  [
    [[1,172],[0,10]],
    [[1,29],[1,181,true]],
  ],
  // 6. 把回声留在桥中央，带晶体跳回去。
  [
    [[1,88],[0,12]],
    [[1,148],[1,49,true],[0,12],[-1,70],[-1,38,true],[0,12],[-1,101,true]],
  ],
  // 7. 先走过玻璃桥，再起跳拿晶体，松开方向键乘船。
  [
    [[1,181],[0,12]],
    [[1,39,true],[0,154],[1,29]],
  ],
  // 8. 在墙脚留下回声，向左开门，向右搭台阶。
  [
    [[1,42],[0,12]],
    [[1,20],[1,38,true],[0,10],[1,23,true],[0,22],[-1,66,true],[0,12]],
    [[1,20],[1,38,true],[0,10],[1,89,true],[0,12]],
    [[1,20],[1,38,true],[0,10],[1,52,true],[1,37,true],[0,16],[1,70,true]],
  ],
  // 9. 先开 A 门，第二个回声运送乘客并踩住 B。
  [
    [[-1,26],[0,14]],
    [[1,175],[0,10]],
    [[1,29],[1,39,true],[0,118],[1,42,true]],
  ],
  // 挑战关 · 倒序、等待和双层协作。
  [[[1,174],[0,16],[-1,98],[0,13]],[[1,29],[1,274,true]]],
  [[[1,41],[0,186],[1,126],[0,8]],[[-1,57],[1,58],[1,37,true],[0,220],[1,8]]],
  [[[1,175],[0,14],[-1,99],[0,13]],[[1,18],[1,280,true]],[[1,18],[1,43,true],[1,40,true],[0,208],[1,13]]],
];
module.exports = routes;

if (require.main === module) {
  const assert = require('node:assert/strict');
  const { Chamber } = require('../src/sim.js');
  const { maps, FPS } = require('../src/levels.js');
  assert.equal(routes.length, maps.length, 'Missing level route');
  for (const [level, trips] of routes.entries()) {
    const room = new Chamber(level);
    const title = `${level + 1}. ${maps[level].name}`;
    const times = [];
    for (const [trip, actions] of trips.entries()) {
      const label = `${title}, trip ${trip + 1}`;
      let elapsed = 0;
      for (const [dir, frames, jump = false] of actions) {
        assert([-1, 0, 1].includes(dir) && Number.isInteger(frames) && frames > 0, label);
        for (let i = 0; i < frames; i++) {
          assert(!room.win, `${label} continues after win`);
          room.step(dir, jump && i === 0);
          elapsed++;
          assert.equal(room.tick, elapsed, `${label} stalled or reset at frame ${elapsed}`);
        }
      }
      times.push((elapsed / FPS).toFixed(2));
      if (trip < trips.length - 1) {
        room.save();
        assert.equal(room.tapes.length, trip + 1, `${label} failed to save`);
      }
    }
    assert(room.win, `${title} did not reach exit`);
    assert.equal(room.fails, 0, title);
    console.log(`PASS ${title} (${times.join(' + ')} s)`);
  }
}
