// Approximate anchors for weather and district selection, not survey coordinates.
export const districts={
 sanhattan:{name:'Sanhattan',path:'./',lat:-33.417,lon:-70.606,neighbors:['park']},
 park:{name:"Parque O’Higgins",path:'./parque-ohiggins.html',lat:-33.463,lon:-70.66,neighbors:['sanhattan']}
};
export function connectDistrict(id,getLang,getSeason){
 const menu=document.querySelector('#viewMenu .list');
 for(const neighbor of districts[id].neighbors){
  const {path,name}=districts[neighbor],a=document.createElement('a');
  a.className='district';a.textContent=name+' ↗';
  function sync(){
   const url=new URL(path,location.href);
   url.searchParams.set('lang',getLang()?'en':'es');
   url.searchParams.set('season',getSeason()||'auto');
   a.href=url.href;
  }
  sync();
  new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  document.getElementById('season')?.addEventListener('change',()=>queueMicrotask(sync));
  a.addEventListener('click',sync);menu.parentElement.addEventListener('toggle',sync);menu.append(a);
 }
}
export const seasons=['summer','autumn','winter','spring'];
export function seasonOf(value,date=new Date()){
 const month=Number(new Intl.DateTimeFormat('en-US',{month:'numeric',timeZone:'America/Santiago'}).format(date));
 return value==='auto'?Math.floor((month%12)/3):Math.max(0,seasons.indexOf(value));
}
export const cameraPath=(T,points)=>new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));

const METERS_PER_DEG_LAT = 111320;
// Approximate local-tangent offsets (+X east, -Z north) between WGS84 coordinates and a district anchor.
export function geoToLocal(lat, lon, anchor = districts.sanhattan) {
  const cosLat = Math.cos((anchor.lat * Math.PI) / 180);
  return {
    x: (lon - anchor.lon) * METERS_PER_DEG_LAT * cosLat,
    z: -(lat - anchor.lat) * METERS_PER_DEG_LAT,
  };
}
export function localToGeo(x, z, anchor = districts.sanhattan) {
  const cosLat = Math.cos((anchor.lat * Math.PI) / 180);
  return {
    lat: anchor.lat - z / METERS_PER_DEG_LAT,
    lon: anchor.lon + x / (METERS_PER_DEG_LAT * cosLat),
  };
}
// Recursively dispose geometries and materials when unloading a district scene/tile.
export function disposeObject3D(root) {
  if (!root) return;
  const geometries = new Set();
  const materials = new Set();
  root.traverse((obj) => {
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) {
      for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        materials.add(m);
      }
    }
  });
  for (const g of geometries) g.dispose?.();
  for (const m of materials) m.dispose?.();
}
