// Pass an imported THREE namespace. Load via HTTP(S) with the unzipped folder as the base URL.
export async function loadTreeMaterials(THREE, root, key, season='summer') {
  const url = new URL(root, document.baseURI)
  const manifest = await (await fetch(new URL('manifest.json',url))).json()
  const species = manifest.species.find(s=>s.key===key)
  const state = species?.seasons[season]
  if (!state) throw Error('Unknown species or season')
  const loader = new THREE.TextureLoader()
  const fetchMap = async (file,color=false)=>{
    const t = await loader.loadAsync(new URL(key+'/'+file,url).href)
    if (color) t.colorSpace=THREE.SRGBColorSpace
    if(file.startsWith('bark/')) t.wrapS=t.wrapT=THREE.RepeatWrapping
    return t
  }
  const [map,normalMap,roughnessMap,barkHeight,base,leafNormal,leafRough,leafHeight,through] =
    await Promise.all([fetchMap('bark/basecolor.png',true),fetchMap('bark/normal.png'),fetchMap('bark/roughness.png'),fetchMap('bark/height.png'),fetchMap(state.leafColor,true),fetchMap('leaf/normal.png'),fetchMap('leaf/roughness.png'),fetchMap('leaf/height.png'),fetchMap('leaf/transmission.png')])
  const bark = new THREE.MeshStandardMaterial({map,normalMap,roughnessMap,roughness:1,metalness:0})
  const leaf = new THREE.MeshStandardMaterial({map:base,normalMap:leafNormal,roughnessMap:leafRough,roughness:1,metalness:0,side:THREE.DoubleSide,alphaTest:.38})
  leaf.visible=state.retention>0
  const sunDirection={value:new THREE.Vector3(.5,1,.4).normalize()}
  const intensity={value:state.transmissionGain}
  for (const material of [leaf,bark]){
    const foliage=material===leaf
    const bias=foliage?state.roughnessBias:state.barkRoughnessBias
    material.customProgramCacheKey=()=>['treeKit',foliage,bias].join('_')
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor + ('+bias.toFixed(5)+'),0.04,1.0);')
      if(!foliage)return
      Object.assign(shader.uniforms,{treeSun:sunDirection,treePower:intensity,treeThrough:{value:through}})
      shader.fragmentShader='uniform vec3 treeSun; uniform float treePower; uniform sampler2D treeThrough;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 sunView=normalize(mat3(viewMatrix)*treeSun);
        float backLight=max(0.0,-dot(normal,sunView));
        outgoingLight+=diffuseColor.rgb*vec3(1.18,1.0,.73)*texture2D(treeThrough,vMapUv).r*treePower*backLight;
        #include <opaque_fragment>`)
    }
  }
  return {leaf,bark,state,sunDirection,intensity,leafHeight,barkHeight,
    repeatBark(u,v){for(const t of [map,normalMap,roughnessMap,barkHeight])t.repeat.set(u,v)},
    dispose(){for(const t of [map,normalMap,roughnessMap,barkHeight,base,leafNormal,leafRough,leafHeight,through,leaf,bark])t.dispose()}}
}
