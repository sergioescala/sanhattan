import { crossingTravel } from './streets.js?v=56.2026.12.19.22.23';
import { batch } from './activity.js?v=56.2026.12.19.22.23';
import { people } from './people.js?v=56.2026.12.19.22.23';

export const stops = [
  [-239, -208],
  [-239, -76],
  [-239, 121],
  [-239, 213],
  [190, -208],
  [190, -76],
  [190, 121],
  [190, 213],
];
import {rightTurn,arcPose,approachSpeed} from '../engine/traffic.js?v=65.2026.12.19.22.23';
export {rightTurn,arcPose,approachSpeed};
export function mobility(T, scene, lanes, fleet) {
  const lights = batch(T, scene, new T.BoxGeometry(), fleet.length * 3, new T.MeshBasicMaterial());
  const root = new T.Object3D();
  const guests = people(T, scene, stops.length * 3);
  const curbs = stops.map(([x, z]) => ({ x, z, bus: null }));
  for (const lane of lanes) {
    lane.exit = lanes.find((l) => l.coord === rightTurn(lane));
    lane.stops = curbs.filter((s) => s.x === lane.coord);
  }
  for (const v of fleet) {
    v.velocity = v.speed;
    v.loop =
      !v.isBus &&
      v.lane.exit &&
      v.threshold < 0.5 &&
      (v.lane.axis === 'z' ? v.p > -230 && v.p < 240 : v.p > -218 && v.p < 170);
  }
  function step(v, dt, scale, time, density, power = 1) {
    const l = v.lane,
      span = l.max - l.min;
    let target = Math.min(v.limit ?? Infinity,v.speed * scale),
      limit = Infinity;
    if (v.turn !== undefined) {
      v.velocity=approachSpeed(v.velocity, Math.min(6,target),dt);
      v.turn += (dt * v.velocity) / ((7 * Math.PI) / 2);
      const pose = arcPose(l, l.exit.coord, Math.min(1, v.turn));
      if (v.turn >= 1) {
        l.vehicles.splice(l.vehicles.indexOf(v), 1);
        v.lane = l.exit;
        v.lane.vehicles.push(v);
        v.p = v.lane.axis === 'x' ? pose.x : pose.z;
        v.turn = undefined;
        v.blink = false;
      }
      return pose;
    }
    if (v.loop) {
      const gap = (l.exit.coord - v.p) * l.dir - 7;
      if (gap >= 0 && gap < 32) {
        target = Math.min(target, Math.sqrt(36 + 6 * gap));
        const blocked = l.exit.vehicles.some(
          (other) => other.threshold < density && Math.abs(other.p - l.coord) < 16,
        );
        if (blocked) limit = Math.max(0, gap - 1);
        v.blink = true;
      }
    }
    if (v.isBus)
      for (const stop of l.stops) {
        const gap = (stop.z - v.p) * l.dir;
        if (stop === v.served) {
          if (Math.abs(gap) > 14) v.served = null;
          else if (v.wait > 0) {
            v.wait = Math.max(0, v.wait - dt);
            if (!v.wait) stop.bus = null;
            else limit = 0;
          }
        } else if (gap >= 0 && gap < 40) {
          limit = Math.min(limit, gap);
          if (gap < 0.025) {
            v.served = stop;
            stop.bus = v;
            v.wait = 5;
          }
        }
      }
    if (l.vehicles)
      for (const lead of l.vehicles) {
        if (lead === v || lead.threshold >= density) continue;
        const gap = ((((lead.p - v.p) * l.dir) % span) + span) % span - (lead.len + v.len) / 2 - 1.6;
        limit = Math.min(limit, Math.max(0, gap));
        target = Math.min(target, Math.max(0, gap * 0.95));
      }
    const signalGap = crossingTravel(l.coord, v.p, l.dir, v.len, 32, time, l.axis, limit, power);
    if (signalGap < 32) limit = Math.min(limit, signalGap);
    target = Math.min(target, Math.sqrt(8 * limit));
    const old = v.velocity;
    if (dt > 0) v.velocity = Math.min(limit / dt, approachSpeed(old, target, dt));
    v.braking = v.velocity < old - 0.001 || v.velocity < 0.3;
    let travel = v.velocity * dt;
    if (v.loop) {
      const gap = (l.exit.coord - v.p) * l.dir - 7;
      if (gap >= 0 && travel >= gap && v.velocity > 0) {
        travel = gap;
        v.turn = 0;
        v.velocity = Math.max(2, Math.min(6, v.velocity));
      }
    }
    v.p += l.dir * travel;
    if (v.p > l.max) v.p -= span;
    if (v.p < l.min) v.p += span;
    return l.axis === 'z'
      ? { x: l.coord, z: v.p, yaw: l.dir > 0 ? 0 : Math.PI }
      : { x: v.p, z: l.coord, yaw: (l.dir * Math.PI) / 2 };
  }
  function illuminate(v, x, z, yaw, time) {
    root.position.set(x, v.lane.y, z);
    root.rotation.y = yaw;
    root.updateMatrix();
    if (v.braking)
      lights(root, '#ff2510', 0, v.isBus ? 2.85 : 1.12, -v.len * 0.5 - 0.045, v.w * 0.54, 0.12, 0.055);
    if (v.blink && Math.sin(time * 8) > 0)
      for (const end of [-1, 1])
        lights(root, '#ffb407', -v.w * 0.39, 0.68, end * (v.len * 0.5 + 0.047), 0.27, 0.18, 0.07);
  }
  function finish(eye, density) {
    lights.finish();
    guests.reset();
    curbs.forEach(({ x, z, bus }, i) => {
      if ((eye.x - x) ** 2 + eye.y ** 2 + (eye.z - z) ** 2 > 155 ** 2) return;
      const dir = x < 0 ? -1 : 1,
        age = bus && bus.threshold < density ? 5 - bus.wait : 0;
      for (let j = 0; j < 3; j++) {
        const f = j === 2 ? 0 : Math.min(1, Math.max(0, (age - j * 2) / 1.9));
        const u = j === 0 ? 1 - f : f;
        if ((j === 0 && !age) || u === 1) continue;
        const px = x - dir * (5.6 - 4.28 * u),
          pz = z + dir * ((j - 1) * 1.6 * (1 - u) + (j === 0 ? -2 : 3.8) * u);
        guests.draw(
          i * 3 + j,
          px,
          0.15,
          pz,
          Math.atan2(dir * 4.28, dir * (j === 0 ? -0.4 : 3.8)) + (j === 0 ? Math.PI : 0),
          ['#d95732', '#057779', '#344575'][j],
          u * 22,
          u ? 'walk' : 'stand',
          true,
        );
      }
    });
    guests.finish();
  }
  return { step, illuminate, finish };
}
