// Keep the original hierarchy for animation and picking. Pack opaque primitives
// by material each frame, after parent transforms and event visibility change.
export function batchProps(T,scene,primitives){
 const groups=new Map(),point=new T.Vector3(),sphere=new T.Sphere();
 scene.traverse(o=>{
  if(!o.isMesh||(o.isInstancedMesh&&!o.userData.packable)||!primitives.includes(o.geometry)||o.children.length)return;
  const m=o.material;
  if(!m.isMeshStandardMaterial||m.transparent||m.map||m.vertexColors||m.side!==T.FrontSide||m.flatShading||m.alphaTest)return;
  const plain=m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&!m.emissive.getHex()&&!m.normalMap;
  const key=[o.geometry.id,plain?[m.roughness,m.metalness].join('/'):m.uuid,o.castShadow,o.receiveShadow].join(':');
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
  pools.push({mesh,objects,multi});
 }
 const local=new T.Matrix4();
 const frustum=new T.Frustum(),vp=new T.Matrix4();
 return camera=>{
  scene.updateMatrixWorld();camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const {mesh,objects,multi} of pools){
   let n=0;
   for(const o of objects){
    let node=o;
    while(node&&node.visible&&node!==scene)node=node.parent;
    if(node!==scene||!o.material.visible)continue;
    if(o.isInstancedMesh){
     if(!o.count||!frustum.intersectsObject(o))continue;
     for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,local);
      mesh.setMatrixAt(n,local.premultiply(o.matrixWorld));
      if(multi)mesh.setColorAt(n,o.material.color);
      n++;
     }
     continue;
    }
    if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
    sphere.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
    if(!frustum.intersectsSphere(sphere)||sphere.radius<.001*point.copy(sphere.center).distanceTo(camera.position))continue;
    mesh.setMatrixAt(n,o.matrixWorld);
    if(multi)mesh.setColorAt(n,o.material.color);
    n++;
   }
   mesh.count=n;mesh.visible=n>0;mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
 };
}
