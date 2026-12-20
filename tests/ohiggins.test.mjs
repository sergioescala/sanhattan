import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptiveLevel, levels } from '../src/ohiggins/quality.js';
import { parseUrlState } from '../src/ohiggins/state.js';

test('Park quality presets round-trip through the URL parser', () => {
  for (const quality of ['auto', ...Object.keys(levels)]) {
    assert.equal(parseUrlState('?quality=' + quality).quality, quality);
  }
  assert.equal(parseUrlState('?quality=unknown').quality, undefined);
});

test('Adaptive quality waits for warmup and cooldown before lowering detail', () => {
  assert.equal(adaptiveLevel(2, 15, false, 4, 12), 2);
  assert.equal(adaptiveLevel(2, 15, false, 20, 7), 2);
  assert.equal(adaptiveLevel(2, 15, false, 20, 8), 1);
  assert.equal(adaptiveLevel(0, 15, true, 20, 8), 0);
});

test('Recovery respects device limits and leaves Ultra for manual selection', () => {
  for (const mobile of [true, false]) {
    const cap = mobile ? 1 : 2;
    assert.equal(adaptiveLevel(cap - 1, 60, mobile, 30, 10), cap);
    assert.equal(adaptiveLevel(cap, 60, mobile, 30, 10), cap);
    assert.equal(adaptiveLevel(cap, 43, mobile, 30, 10), cap);
  }
});

import { club, racePose } from '../src/ohiggins/race.js';

test('Club grounds clear Rondizzoni and the stand clears the outside rail', () => {
  assert.ok(club.z + club.halfDepth < 264 - 8);
  assert.ok(club.stand - 25 > -12 + 112 * .965);
});

test('Horses stay between the rails and face their direction of travel over two laps', () => {
  for (let i = 0; i < 5; i++) {
    for (let t = 0; t < 110; t += .05) {
      const p = racePose(i, t);
      const next = racePose(i, t + .01);
      const r = Math.hypot((p.x + 12) / 112, p.z / 162);
      assert.ok(r > .76 && r < .96);
      const dx = next.x - p.x, dz = next.z - p.z;
      const speed = Math.hypot(dx, dz) * 100;
      assert.ok(speed > 13.8 && speed < 16.4);
      assert.ok((dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) * 100 > .999 * speed);
      if (i) {
        const other = racePose(i - 1, t);
        assert.ok(Math.hypot(other.x - p.x, other.z - p.z) > 2.5);
      }
    }
  }
});

test('The parade flight can be opened directly without changing the static aerial view', () => {
  assert.equal(parseUrlState('?view=flight').view, 'flight');
  assert.equal(parseUrlState('?view=air').view, 'air');
});

import { gait } from '../src/ohiggins/people.js';

test('Pedestrians alternate planted feet while waiting passengers stay still', () => {
  for (let i = 0; i < 100; i++) {
    const phase = i * Math.PI / 50;
    const left = gait(phase, false, false, -1);
    const right = gait(phase, false, false, 1);
    assert.equal(Math.min(left[1], right[1]), .065);
    assert.equal(left[0] + right[0], 0);
    assert.deepEqual(gait(phase, false, true, 1), [0, .065]);
  }
});

test('Cyclists keep their feet on opposite sides of a circular pedal stroke', () => {
  for (let i = 0; i < 100; i++) {
    const [z, y] = gait(i, true, false, 1);
    const [otherZ, otherY] = gait(i, true, false, -1);
    assert.ok(Math.abs(Math.hypot(z - .095, y - .365) - .165) < 1e-8);
    assert.ok(Math.abs(z + otherZ - .19) + Math.abs(y + otherY - .73) < 1e-8);
  }
});

import { crossingTravel, junctions, signal } from '../src/ohiggins/streets.js';

test('Approaching buses and cars stop before the zebra crossing in either direction', () => {
  for (const [x, center, dir, length] of [[190, 56, 1, 11.4], [-239, -12, -1, 4.5], [-245, 170, 1, 5]]) {
    let z = center - dir * 24;
    for (let i = 0; i < 60; i++) z += dir * crossingTravel(x, z, dir, length, 1.5, 30 + i * .1);
    assert.ok(Math.abs((center - z) * dir - length / 2 - 4) < .001);
    assert.equal(crossingTravel(x, z, dir, length, 1.5, 56), 1.5);
  }
});

test('A changing signal allows traffic already in the intersection to clear it', () => {
  assert.equal(crossingTravel(190, 55, 1, 4, 1.4, 30), 1.4);
  assert.equal(crossingTravel(209, 48, 1, 4, 1.4, 30), 1.4);
});

import { readFileSync, readdirSync } from 'node:fs';
import { APP_VERSION } from '../src/ohiggins/config.js';

test('Park release matches the page and all local module URLs', () => {
  assert.match(APP_VERSION, /^V-\d+\.\d{4}(\.\d{2}){4}$/);
  const key = '?v=' + APP_VERSION.slice(2);
  const page = readFileSync(new URL('../parque-ohiggins.html', import.meta.url), 'utf8');
  for (const tag of ['name="ohiggins-version"', '<title>', 'class="build-version"']) {
    assert.ok(page.split(tag)[1].split('<')[0].includes(APP_VERSION), tag);
  }
  assert.ok(page.includes('src/ohiggins/main.js' + key + '"'));
  const base = new URL('../src/ohiggins/', import.meta.url);
  for (const name of readdirSync(base).filter(name => name.endsWith('.js'))) {
    const source = readFileSync(new URL(name, base), 'utf8');
    for (const [, query] of source.matchAll(/from ['"]\.\/[\w-]+\.js([^'"]*)['"]/g)) {
      assert.equal(query, key, name);
    }
  }
});

test('New park views support direct links', () => {
  for (const view of ['piscina', 'cupula', 'museo']) assert.equal(parseUrlState('?view=' + view).view, view);
});

test('Signals alternate and stop traffic in both directions at every new junction', () => {
  for (let t = 0; t < 56; t += 0.5) {
    assert.ok(signal(t,'x') === 'red' || signal(t,'z') === 'red');
  }
  assert.equal(junctions.length, 8);
  for (const {x,z} of junctions) for (const d of [-1,1]) {
    for (const [axis,lane,pos,stop,go] of [['x',z+3*d,x-15*d,3,32],['z',x-3*d,z-16*d,32,3]]) {
      assert.equal(crossingTravel(lane,pos,d,4,1,stop,axis), 0);
      assert.equal(crossingTravel(lane,pos,d,4,1,28,axis), 0);
      assert.equal(crossingTravel(lane,pos,d,4,1,go,axis), 1);
    }
  }
});

import { across, spine, perimeter } from '../src/ohiggins/paths.js';
import { trafficRank } from '../src/ohiggins/transit.js';

test('Both promenades reach the perimeter and the full path clears the Elipse', () => {
  for (const route of [spine, across]) {
    for (const d of [0, route.length]) {
      const { x, z } = route.at(d);
      assert.ok(perimeter.segments.some(({a,b,dx,dz,size}) => {
        const t = (x-a)*dx + (z-b)*dz;
        return t >= 0 && t <= size && Math.hypot(x-a-t*dx,z-b-t*dz) < 0.01;
      }));
    }
    for (let d = 0; d < route.length; d++) {
      for (const side of [-1,1]) {
        const { x, z } = route.at(d, side * route.width / 2);
        assert.ok(((x+14)/88)**2 + ((z-138)/55)**2 > 1);
      }
    }
  }
});

test('Perimeter pedestrians stay on a continuous loop in both directions', () => {
  for (const offset of [-0.75, 0.75]) {
    const start = perimeter.at(0, offset);
    const end = perimeter.at(perimeter.length, offset);
    assert.ok(Math.hypot(start.x-end.x, start.z-end.z) < 0.001);
    for (const {start} of perimeter.segments.slice(1)) {
      const a = perimeter.at(start-0.01, offset);
      const b = perimeter.at(start+0.01, offset);
      assert.ok(Math.hypot(a.x-b.x, a.z-b.z) < 0.03);
    }
  }
});

test('Lower traffic densities preserve coverage around each lane', () => {
  for (const count of [8,16]) {
    const slots = Array.from({length:count}, (_, i) => i);
    for (const density of [0,0.25,0.5,1]) {
      const active = slots.filter(i => trafficRank(i,count) < density);
      assert.equal(active.length, count*density);
      active.forEach((i,j) => assert.equal(i,j/density));
    }
  }
});

import { footfall, dogPose } from '../src/ohiggins/dogs.js';

test('Dogs plant each paw, then swing it to the next foothold in four beats', () => {
  for (const stride of [.7, .96, 1.04]) {
    const contacts = new Set();
    for (let leg = 0; leg < 4; leg++) {
      let previous = footfall(0, stride, leg);
      for (let step = 1; step <= 200; step++) {
        const current = footfall(step * stride / 200, stride, leg);
        assert.ok(current.lift >= 0 && current.lift <= 1.000001);
        if (!current.lift && !previous.lift) assert.ok(Math.abs(current.anchor - previous.anchor) < 1e-8);
        if (!current.lift && previous.lift) contacts.add(step);
        assert.ok(Math.abs(current.anchor - previous.anchor) < .02 * stride);
        previous = current;
      }
    }
    assert.equal(contacts.size, 4);
  }
});

test('Dog heading and position remain continuous at bends in both directions', () => {
  for (const dir of [-1, 1]) {
    for (const { start } of across.segments.slice(1)) {
      const a = dogPose(across, start - .01, dir, 1);
      const b = dogPose(across, start + .01, dir, 1);
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < .03);
      assert.ok(Math.cos(a.yaw - b.yaw) > .999);
    }
  }
});

import { arcPose, rightTurn, approachSpeed } from '../src/ohiggins/mobility.js';
import { rideClock } from '../src/ohiggins/activity.js';

test('Right turns join the four lanes tangentially with a continuous heading', () => {
  const lanes = [
    { axis: 'z', dir: -1, coord: -239 },
    { axis: 'x', dir: 1, coord: -253 },
    { axis: 'z', dir: 1, coord: 190 },
    { axis: 'x', dir: -1, coord: 261 },
  ];
  lanes.forEach((lane,i) => {
    const exit = lanes[(i+1)%4];
    assert.equal(rightTurn(lane),exit.coord);
    const start = arcPose(lane,exit.coord,0);
    const end = arcPose(lane,exit.coord,1);
    assert.equal(start[exit.axis],lane.coord);
    assert.equal(end[lane.axis],exit.coord);
    assert.ok(Math.abs(Math.cos(end.yaw - arcPose(exit,rightTurn(exit),0).yaw)-1)<1e-8);
    assert.equal(end[exit.axis],lane.coord+7*exit.dir);
  });
});

test('Vehicle acceleration and deceleration respect elapsed time and target speed', () => {
  assert.equal(approachSpeed(4, 15, 0),4);
  assert.equal(approachSpeed(4, 15, 1),6.6);
  assert.equal(approachSpeed(4, 0, 1),0);
  assert.equal(approachSpeed(12, 0, 1),6.2);
  assert.equal(approachSpeed(4, 5, 1),5);
});

test('Coaster gains speed downhill and returns to the start after one circuit', () => {
  const sample=rideClock({
    getLength:()=>300,
    getPointAt:u=>({x:0,z:0,y:13+12*Math.cos(2*Math.PI*u)}),
  });
  const {period,speed}=sample(0);
  assert.ok(sample(period/2).speed>speed*2);
  assert.ok(Math.abs(sample(period/2).u-.5)<1e-6);
  assert.equal(sample(period).u,0);
  let prev=-1;
  for(let i=0;i<100;i++){
    const {u}=sample(i*period/100);
    assert.ok(u>prev && u<1);
    prev=u;
  }
});
