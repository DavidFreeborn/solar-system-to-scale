import * as T from 'three'

// Render the nearest resolved irregular mesh from the direction of
// sunlight. The shadow camera and body shader both use units of body radii.
export function surfaceShadows(renderer){
  const size=1536
  const lightScene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,8)
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide})
  const shadow=new T.Mesh(new T.BufferGeometry(),depth)
  shadow.frustumCulled=false
  lightScene.add(shadow)
  let target,lastGeometry
  const prior=new T.Matrix4()
  return root=>{
    const source=root.children[0],u=root.userData.u
    if(!target){
      const depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType)
      depthTexture.minFilter=depthTexture.magFilter=T.NearestFilter
      target=new T.WebGLRenderTarget(size,size,{depthTexture,format:T.RedFormat})
    }
    shadow.geometry=source.geometry
    shadow.quaternion.copy(root.quaternion)
    shadow.scale.copy(source.scale)
    if(!shadow.geometry.boundingSphere)shadow.geometry.computeBoundingSphere()
    const bound=shadow.geometry.boundingSphere
    const extent=(bound.radius+bound.center.length())*Math.max(...shadow.scale.toArray())*1.015
    Object.assign(camera,{top:extent,bottom:-extent,left:-extent,right:extent,near:extent*.25,far:extent*4.25})
    camera.position.copy(u.light.value).multiplyScalar(2.25*extent)
    camera.lookAt(0,0,0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const matrix=u.shadeMatrix.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    shadow.updateMatrix()
    const key=matrix.clone().multiply(shadow.matrix)
    if(shadow.geometry!==lastGeometry||!prior.equals(key)){
      const save=renderer.getRenderTarget()
      try{
        renderer.setRenderTarget(target)
        renderer.render(lightScene,camera)
      }finally{renderer.setRenderTarget(save)}
      prior.copy(key);lastGeometry=source.geometry
    }
    u.shadeEnabled.value=true
    u.shadeMap.value=target.depthTexture
  }
}
