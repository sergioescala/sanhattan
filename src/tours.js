import {cameraPath} from './engine/districts.js?v=48.2026.12.19.13.52';
// Lens and camera tracks are sampled by normalized distance for live playback and GIFs.
export const tours = {
  flight: { title: 'tourFlight', duration: 32, hour: 15, weather: 'clear', haze: .13 },
  gold: { title: 'tourGold', duration: 42, hour: 17.76, weather: 'clear', haze: .18 },
  highway: { title: 'tourHighway', duration: 20, hour: 16, weather: 'clear', haze: .14 },
  cable: { title: 'tourCable', duration: 48, hour: 13.5, weather: 'clear', haze: .06 },
  night: { title: 'tourNight', duration: 36, hour: 22, weather: 'clear', haze: .24 },
  storm: { title: 'tourStorm', duration: 28, hour: 18.7, weather: 'storm', haze: .39 }
};

export function createTracks(T, cable, riverZ, road) {
  const curve = points => cameraPath(T,points);
  const flight = curve([
    [-460,295,-355], [-235,242,-113], [-48,217,-14], [85,185,34],
    [172,174,-7], [309,213,9], [426,268,155]
  ]);
  const focus = curve([
    [-105,162,50], [-103,167,52], [31,114,105], [219,139,78],
    [232,137,77], [210,136,91], [62,117,66]
  ]);
  const target = new T.Vector3();
  return (key, progress, camera, look = target) => {
    const u = Math.max(0, Math.min(1, progress));
    const eye = camera.position;
    const portrait = Math.max(0, 1 - camera.aspect);
    const wave = Math.sin(Math.PI * u);
    let fov;
    switch (key) {
      case 'flight':
        flight.getPointAt(u, eye);
        focus.getPointAt(u, look);
        fov = 54 + 6 * wave;
        break;
      case 'gold': {
        const angle = 2 * Math.PI * u - 2.17;
        const radius = (345 - 62 * wave) * (1 + portrait * .48);
        eye.set(-104 + radius * Math.cos(angle), 169 + 100 * wave, 47 + radius * Math.sin(angle));
        look.set(-104, 151 + 11 * wave, 47);
        fov = 54 + 9 * wave;
        break;
      }
      case 'highway': {
        const x = -208 + 303 * u;
        eye.set(x, 1.89, road(x) + 1.65);
        look.set(x + 45, 6 + 4 * wave, road(x + 45) + 5 + wave * 10);
        fov = 73;
        break;
      }
      case 'cable': {
        // Follow the downhill wire from the hill to the river, offset from pylons.
        const k = .974 - .915 * u;
        cable.getPointAt(k, eye);
        cable.getPointAt(Math.max(0, k - .072), look);
        eye.x -= 9;
        eye.z += 9;
        eye.y += 3;
        look.y -= 5;
        fov = 58;
        break;
      }
      case 'night': {
        const angle = -2.65 + 2.21 * u;
        eye.set(56 + 920 * Math.cos(angle), 285 - 144 * wave, 90 + 790 * Math.sin(angle));
        look.set(12 + 105 * u, 110, 89);
        fov = 39 + 4 * wave;
        break;
      }
      case 'storm': {
        const x = -495 + 830 * u;
        eye.set(x, 54 + 73 * wave, riverZ(x) - 210);
        look.set(-94 + 322 * u, 144, 65);
        fov = 53 + 6 * wave;
        break;
      }
      default: throw new Error('Unknown camera track');
    }
    camera.fov = Math.min(90, fov + portrait * 28);
    camera.updateProjectionMatrix();
    camera.lookAt(look);
    camera.updateMatrixWorld();
  };
}
