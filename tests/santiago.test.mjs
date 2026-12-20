import test from 'node:test';
import assert from 'node:assert/strict';
import { santiagoTime, seasonalSunDirection, currentConditions, fetchConditions } from '../src/santiago.js';
import { parseUrlState } from '../src/state.js';

const now = Date.parse('2026-12-14T16:30:00Z');
const sample = {time:now/1000,temperature_2m:23.4,weather_code:0,precipitation:0,cloud_cover:10};
test('Santiago handles both UTC offsets and local midnight', () => {
  for (const [iso, hour] of [['2026-01-15T15:00Z',12],['2026-07-15T15:00Z',11],['2026-01-15T03:00Z',0]]) {
    assert.equal(santiagoTime(new Date(iso)).hour,hour);
  }
});
test('Sun rises in +X, sets in -X and passes to the north of Santiago', () => {
  for (const hour of [4,13,17,21]) {
    const {direction} = santiagoTime(new Date(Date.UTC(2026,5,21,hour)));
    assert.ok(Math.abs(Math.hypot(...direction)-1)<1e-8);
    if (hour===4) assert.ok(direction[1]<0);
    if (hour===13) assert.ok(direction[0]>0);
    if (hour===17) assert.ok(direction[1]>.5 && direction[2]<0);
    if (hour===21) assert.ok(direction[0]<0);
  }
});
test('Seasonal solar direction gives higher sun and longer days in summer than winter', () => {
  const summerNoon = seasonalSunDirection(13, 0);
  const winterNoon = seasonalSunDirection(13, 2);
  assert.ok(summerNoon[1] > winterNoon[1] + 0.35);
  assert.ok(seasonalSunDirection(19.5, 0)[1] > 0);
  assert.ok(seasonalSunDirection(19.5, 2)[1] < 0);
});
test('Weather codes, cloud cover and precipitation drive the scene', () => {
  for(const [code,mode] of [[0,'clear'],[45,'cloud'],[61,'rain'],[65,'heavy'],[73,'snow'],[86,'snow'],[95,'storm']]){
    assert.equal(currentConditions({...sample,weather_code:code},now).weather,mode);
  }
  assert.equal(currentConditions({...sample,cloud_cover:93},now).weather,'cloud');
  assert.equal(currentConditions({...sample,precipitation:1.4},now).weather,'heavy');
});
test('Incomplete, stale or invalid observations cannot replace the scene', () => {
  for(const invalid of [{temperature_2m:null},{cloud_cover:110},{precipitation:-1},{time:0},{time:now/1000+3600}]){
    assert.throws(()=>currentConditions({...sample,...invalid},now));
  }
});
test('Weather request uses fixed coordinates and propagates HTTP errors', async t => {
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    assert.equal(url.hostname,'api.open-meteo.com');
    assert.equal(url.searchParams.get('latitude'),'-33.417');
    assert.equal(opts.credentials,'omit');
    return new Response('',{status:403});
  });
  await assert.rejects(fetchConditions(),/403/);
});
test('Ultra is explicitly selectable and unrelated values are ignored',()=>{
  assert.equal(parseUrlState('?quality=ultra').quality,'ultra');
  assert.equal(parseUrlState('?quality=invalid').quality,undefined);
});
