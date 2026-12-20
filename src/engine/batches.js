// Keep the original hierarchy for animation and picking. Pack opaque primitives
// by material each frame, after parent transforms and event visibility change.
export function batchProps(T,scene,primitives){
 const groups=new Map(),point=new T.Vector3(),sphere=new T.Sphere();
 scene.traverse(o=>{
  if(!o.isMesh||(o.isInstancedMesh&&!o.userData.packable)||!primitives.includes(o.geometry)||o.children.length)return;
  const m=o.material;
  if(!m.isMeshStandardMaterial||m.transparent||m.map||m.vertexColors||m.side!==T.FrontSide||m.flatShading||m.alphaTest||m.roughnessMap||m.metalnessMap||m.bumpMap||m.aoMap)return;
  const plain=m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&!m.emissive.getHex()&&!m.normalMap;
  const key=[o.geometry.id,plain?[m.roughness,m.metalness,m.envMapIntensity].join('/'):m.uuid,o.castShadow,o.receiveShadow].join(':');
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(o);
 });
 const pools=[];
 for(const objects of groups.values()){
  if(objects.length<2)continue;
  const first=objects[0],multi=objects.some(o=>o.material!==first.material);
  const mat=multi?first.material.clone():first.material;
  if(multi)mat.color.set(0xffffff);
  const mesh=new T.InstancedMesh(first.geometry,mat,objects.reduce((n,o)=>n+(o.isInstancedMesh?o.instanceMatrix.count:1),0));
  mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
  mesh.frustumCulled=false;
  for(const o of objects)o.layers.disable(0);
  scene.add(mesh);
  pools.push({mesh,objects,multi,lastCount:-1});
 }
 const local=new T.Matrix4(), prevVP=new T.Matrix4();
 const frustum=new T.Frustum(),vp=new T.Matrix4();
 return camera=>{
  camera.updateMatrixWorld();
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const camMoved=!prevVP.equals(vp);
  prevVP.copy(vp);
  frustum.setFromProjectionMatrix(vp);
  const arr=local.elements;
  for(const pool of pools){
   const {mesh,objects,multi}=pool;
   let n=0,dirty=camMoved;
   const mArr=mesh.instanceMatrix.array;
   for(const o of objects){
    let node=o;
    while(node&&node.visible&&node!==scene)node=node.parent;
    if(node!==scene||!o.material.visible)continue;
    if(o.isInstancedMesh){
     if(!o.count||!frustum.intersectsObject(o))continue;
     for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,local);
      local.premultiply(o.matrixWorld);
      const off=n*16;
      if(!dirty){for(let j=0;j<16;j++)if(mArr[off+j]!==arr[j]){dirty=true;break;}}
      mesh.setMatrixAt(n,local);
      if(multi)mesh.setColorAt(n,o.material.color);
      n++;
     }
     continue;
    }
    if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
    sphere.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
    if(!frustum.intersectsSphere(sphere)||sphere.radius<.001*point.copy(sphere.center).distanceTo(camera.position))continue;
    const oArr=o.matrixWorld.elements,off=n*16;
    if(!dirty){for(let j=0;j<16;j++)if(mArr[off+j]!==oArr[j]){dirty=true;break;}}
    mesh.setMatrixAt(n,o.matrixWorld);
    if(multi)mesh.setColorAt(n,o.material.color);
    n++;
   }
   if(n!==pool.lastCount||dirty){
    mesh.count=n;mesh.visible=n>0;pool.lastCount=n;
    if(n>0){
     mesh.instanceMatrix.needsUpdate=true;
     if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
   }
  }
 };
}
