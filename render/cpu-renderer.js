import {buildCPUClothMaterials} from './cpu-cloth-materials.js';
import {createButtonDisplay} from './button-display.js';
import {createHeatmapRegionFilter,HEATMAP_REGION_OPTIONS} from './strain-map/region-filter.js';
import {HEATMAP_THRESHOLD,HEATMAP_OPAQUE} from './strain-map/overlay.js';
import {fitColor,displayFit} from './fit-review/math.js';
import {prepareStrain,evaluateStrain,displayStrain,strainColor} from './strain-map/math.js';
import {TORSO_MODE,prepareTorsoStrain,evaluateTorsoStrain,sampleTorsoStrain,torsoPaint} from './strain-map/torso.js';
import {prepareTorsoFrame,posedTorsoFrame} from './strain-map/torso-frame.js';
import {meta as defaultAvatarMeta} from '../avatar/loadAvatar/avatar.js';
import {SoftwareRasterizer} from './software-raster.js';
import {cameraMatrix,magnifierMatrix} from './camera-matrix.js';
import {createRoomLighting,roomLightingGLSL,roomLightUniforms} from './room-lighting.js';
import {createPresentationLighting} from './presentation-lights.js';
import {reconstructDisplay} from '../garment/simulation-mesh.js';
import {buildClothAtlas} from './cloth-appearance.js';
function normals(normalsPoint,normalsIndexBuffer){const outputBuffer=new Float32Array(normalsPoint.length/4*3);for(let indexOffset=0;indexOffset<normalsIndexBuffer.length;indexOffset+=3){const normalsFirst=4*normalsIndexBuffer[indexOffset],normalsSecond=4*normalsIndexBuffer[indexOffset+1],normalsComponent=4*normalsIndexBuffer[indexOffset+2],normalsCoordX=normalsPoint[normalsSecond]-normalsPoint[normalsFirst],normalsCoordY=normalsPoint[normalsSecond+1]-normalsPoint[normalsFirst+1],normalsCoordZ=normalsPoint[normalsSecond+2]-normalsPoint[normalsFirst+2],normalsX=normalsPoint[normalsComponent]-normalsPoint[normalsFirst],normalsY=normalsPoint[normalsComponent+1]-normalsPoint[normalsFirst+1],normalsZ=normalsPoint[normalsComponent+2]-normalsPoint[normalsFirst+2],normalX=normalsCoordY*normalsZ-normalsCoordZ*normalsY,normalY=normalsCoordZ*normalsX-normalsCoordX*normalsZ,normalZ=normalsCoordX*normalsY-normalsCoordY*normalsX;for(let normalsInnerIndex=0;normalsInnerIndex<3;normalsInnerIndex++){const normalsAt=3*normalsIndexBuffer[indexOffset+normalsInnerIndex];outputBuffer[normalsAt]+=normalX;outputBuffer[normalsAt+1]+=normalY;outputBuffer[normalsAt+2]+=normalZ;}}for(let outIndex=0;outIndex<outputBuffer.length;outIndex+=3){const normalsElementCount=Math.hypot(outputBuffer[outIndex],outputBuffer[outIndex+1],outputBuffer[outIndex+2])||1;outputBuffer[outIndex]/=normalsElementCount;outputBuffer[outIndex+1]/=normalsElementCount;outputBuffer[outIndex+2]/=normalsElementCount;}return outputBuffer;}
export function createCPURenderer(cPURendererCanvas,{software:cPURendererSoftware=false,cacheBody:cPURendererCacheBody=true}={}){
 const graphicsContext=cPURendererSoftware?null:cPURendererCanvas.getContext('webgl2',{alpha:true,antialias:true}),drawingContext=graphicsContext?null:cPURendererCanvas.getContext('2d',{alpha:true});if(!graphicsContext&&!drawingContext)throw Error('화면을 표시할 Canvas를 만들지 못했습니다.');
 let regionFilter=null,regionCache=null;
 let torso=null;
 let setRoomLighting; let detailTextures=[],buttonDisplay=null,cpuMaterials=null;
 let cPURendererScene=null,cPURendererAtlas=null,cPURendererBody=null,vertexPositions=null,cPURendererDisplayPositions=null,cPURendererProgram,textureData,cPURendererBodyGPU=null,cPURendererClothGPU=null,cPURendererAtlasPixels=null,cPURendererBodyNormals=null,cPURendererBodyVersion=0,cPURendererBodyCache=null;const cPURendererRaster=new SoftwareRasterizer();let cPURendererStrainState=null,cPURendererStrainPosition=null,cPURendererStrainValues=null,cPURendererGeometryPosition=null,cPURendererGeometryRevision=0,cPURendererClothPositions=null,cPURendererClothNormals=null;
 if(graphicsContext){const shader=(shaderType,shaderCode)=>{const shader2=graphicsContext.createShader(shaderType);graphicsContext.shaderSource(shader2,shaderCode);graphicsContext.compileShader(shader2);if(!graphicsContext.getShaderParameter(shader2,graphicsContext.COMPILE_STATUS))throw Error(graphicsContext.getShaderInfoLog(shader2));return shader2;};cPURendererProgram=graphicsContext.createProgram();graphicsContext.attachShader(cPURendererProgram,shader(graphicsContext.VERTEX_SHADER,`#version 300 es
 layout(location=0)in vec3 position;layout(location=1)in vec3 normal;layout(location=2)in vec2 uv;layout(location=3)in vec3 color;layout(location=4)in float opacity;layout(location=5)in vec4 heat;uniform mat4 matrix;out vec3 P;out vec3 N;out vec2 UV;out vec3 C;out float O;out vec4 Heat;void main(){gl_Position=matrix*vec4(position,1.);gl_Position.z=2.*gl_Position.z-gl_Position.w;P=position;N=normal;UV=uv;C=color;O=opacity;Heat=heat;}`));graphicsContext.attachShader(cPURendererProgram,shader(graphicsContext.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec3 P;in vec3 N;in vec2 UV;in vec3 C;in float O;in vec4 Heat;uniform int opacityPass;uniform bool useHeatmap;
 uniform bool useTorsoAlpha;
 uniform float pantsStyle;
 uniform sampler2D atlas;
 uniform highp sampler2DArray clothMaps;uniform sampler2D materialTable;
 uniform int materialGrid;uniform bool materialHasBack,useSourceColor;
 uniform vec3 eye;
 uniform bool useTexture;
 out vec4 outputColor;
 ${roomLightingGLSL}
 vec3 compositeHeatmap(vec3 shaded){
  if(!useHeatmap)return shaded;
  float alpha=useTorsoAlpha?clamp(Heat.a,0.,1.):smoothstep(${HEATMAP_THRESHOLD.toFixed(1)},${HEATMAP_OPAQUE.toFixed(1)},abs(Heat.a));
  if(alpha<=0.)return shaded;
  return encodeSrgb(mix(decodeSrgb(shaded),decodeSrgb(Heat.rgb),alpha));
 }
 void main(){
  vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
  vec3 color=C;float alpha=O;float roughness=.65,reflection=0.,metallic=0.;vec3 specularColor=vec3(1.);
  if(UV.x>=0.){
   ivec2 tile=ivec2(clamp(floor(UV*float(materialGrid)),vec2(0.),vec2(float(materialGrid-1))));
   int panel=tile.y*materialGrid+tile.x,side=gl_FrontFacing?0:1;
   vec4 base=texelFetch(materialTable,ivec2(panel,side*3),0),finish=texelFetch(materialTable,ivec2(panel,side*3+1),0),spec=texelFetch(materialTable,ivec2(panel,side*3+2),0);
   if(useSourceColor)color=base.rgb;
   alpha*=base.a;roughness=finish.x;reflection=finish.y;metallic=finish.z;specularColor=spec.rgb;
   if(useTexture){
    float layer=materialHasBack?float(side*3):0.;
    vec4 albedo=texture(clothMaps,vec3(UV,layer));
    color=encodeSrgb(decodeSrgb(color)*decodeSrgb(albedo.rgb));alpha*=albedo.a;
    vec3 surface=texture(clothMaps,vec3(UV,layer+2.)).rgb;roughness=surface.r;metallic=surface.g;alpha*=surface.b;
    vec3 dp1=dFdx(P),dp2=dFdy(P);vec2 duv1=dFdx(UV),duv2=dFdy(UV);
    float det=duv1.x*duv2.y-duv1.y*duv2.x;
    if(abs(det)>1e-12){
     vec3 t=(dp1*duv2.y-dp2*duv1.y)/det,b=(-dp1*duv2.x+dp2*duv1.x)/det;
     t=normalize(t-n*dot(n,t));b=normalize(b-n*dot(n,b));
     vec3 encoded=texture(clothMaps,vec3(UV,layer+1.)).xyz;
     vec3 mapN=vec3((encoded.xy*255.-vec2(128.))/127.,encoded.z*2.-1.);
     n=normalize(t*mapN.x+b*mapN.y+n*max(mapN.z,.001));
    }
   }
   if(spec.a==1.&&alpha<finish.w)discard;
  }
  if(alpha<.0039)discard;
  if(opacityPass==1&&alpha<.999)discard;if(opacityPass==2&&alpha>=.999)discard;
  if(UV.x < -1.5 && pantsStyle>0.){
   vec3 q=P*900.;float fade=sin(q.x*.031)*sin(q.y*.022);
   color*=.90+.055*sin(q.x+q.y*.65)+.025*sin(q.y*2.3)+(pantsStyle==2.?.09:.025)*fade;
  }
  if(useHeatmap&&!useTorsoAlpha&&abs(Heat.a)>=${HEATMAP_OPAQUE.toFixed(1)}){outputColor=vec4(Heat.rgb,alpha);return;}
  if(useRoomLighting){
   vec3 v=normalize(eye-P),h=normalize(roomKey+v);
   float power=clamp(2./pow(max(roughness,.04),4.)-2.,2.,512.);
   float highlight=pow(max(dot(n,h),0.),power)*reflection*.3;
   vec3 reflected=mix(specularColor,decodeSrgb(color),metallic);
   outputColor=vec4(compositeHeatmap(encodeSrgb(shadeRoomLinear(color,n,roomFillWeight(P.y))+highlight*reflected*(vec3(1.)+roomKeyTintDelta))),alpha);return;
  }
  float light=.35+.65*max(0.,dot(n,normalize(vec3(-.4,.7,1.))));
  outputColor=vec4(compositeHeatmap(color*light),alpha);
 }`));graphicsContext.linkProgram(cPURendererProgram);if(!graphicsContext.getProgramParameter(cPURendererProgram,graphicsContext.LINK_STATUS))throw Error(graphicsContext.getProgramInfoLog(cPURendererProgram));textureData=graphicsContext.createTexture();
  setRoomLighting=roomLightUniforms(graphicsContext,cPURendererProgram);
 }
 function releaseWebGLResources(){if(graphicsContext){for(const t of detailTextures)graphicsContext.deleteTexture(t);detailTextures=[];}if(graphicsContext)for(const releaseWebGLResourcesGpu of [cPURendererBodyGPU,cPURendererClothGPU])if(releaseWebGLResourcesGpu){graphicsContext.deleteVertexArray(releaseWebGLResourcesGpu.vao);graphicsContext.deleteBuffer(releaseWebGLResourcesGpu.vertices);graphicsContext.deleteBuffer(releaseWebGLResourcesGpu.indices);}cPURendererBodyGPU=cPURendererClothGPU=null;}
 function setScene(targetAvatar,meshData){torso=null;regionFilter=null;regionCache=null;cPURendererStrainState=null;cPURendererStrainPosition=null;cPURendererStrainValues=null;releaseWebGLResources();cPURendererBodyVersion++;cPURendererBodyCache=null;cPURendererScene={avatar:targetAvatar,mesh:meshData};cpuMaterials=graphicsContext?buildCPUClothMaterials(meshData.display?.groups||meshData.groups,meshData.display?.count||meshData.p.length/4):null;cPURendererAtlas=cpuMaterials?.albedo||buildClothAtlas(meshData.display?.groups||meshData.groups,meshData.display?.count||meshData.p.length/4);cPURendererAtlasPixels=cPURendererAtlas.canvas.getContext('2d').getImageData(0,0,cPURendererAtlas.size,cPURendererAtlas.size);if(graphicsContext){
   const gl=graphicsContext;
   const maps=gl.createTexture();detailTextures.push(maps);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,maps);
   gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,cpuMaterials.size,cpuMaterials.size,cpuMaterials.layers.length);
   cpuMaterials.layers.forEach((canvas,i)=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,cpuMaterials.size,cpuMaterials.size,1,gl.RGBA,gl.UNSIGNED_BYTE,canvas));
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   const table=gl.createTexture();detailTextures.push(table);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,table);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,cpuMaterials.width,6,0,gl.RGBA,gl.FLOAT,cpuMaterials.table);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
   gl.useProgram(cPURendererProgram);gl.uniform1i(gl.getUniformLocation(cPURendererProgram,'clothMaps'),1);gl.uniform1i(gl.getUniformLocation(cPURendererProgram,'materialTable'),2);gl.uniform1i(gl.getUniformLocation(cPURendererProgram,'materialGrid'),cpuMaterials.grid);gl.uniform1i(gl.getUniformLocation(cPURendererProgram,'materialHasBack'),cpuMaterials.hasBack);
   graphicsContext.activeTexture(graphicsContext.TEXTURE0);
   buttonDisplay??=createButtonDisplay(graphicsContext);buttonDisplay.setScene(cPURendererAtlas,meshData.display?.idx||meshData.idx);cPURendererCanvas.dataset.cpuZipperMeshes=String(buttonDisplay.decorations);cPURendererCanvas.dataset.cpuMaterialPanels=String(cpuMaterials.width);cPURendererCanvas.dataset.cpuBackMaterial=String(cpuMaterials.hasBack);
  }cPURendererBody=new Float32Array(targetAvatar.vertices.length/6*4);for(let sceneIndex=0;sceneIndex<cPURendererBody.length/4;sceneIndex++){cPURendererBody.set(targetAvatar.vertices.subarray(6*sceneIndex,6*sceneIndex+3),4*sceneIndex);cPURendererBody[4*sceneIndex+3]=1;}vertexPositions=meshData.p.slice();cPURendererDisplayPositions=meshData.display?new Float32Array(meshData.display.count*4):null;cPURendererBodyNormals=normals(cPURendererBody,targetAvatar.indices);if(graphicsContext){graphicsContext.bindTexture(graphicsContext.TEXTURE_2D,textureData);graphicsContext.texImage2D(graphicsContext.TEXTURE_2D,0,graphicsContext.RGBA,graphicsContext.RGBA,graphicsContext.UNSIGNED_BYTE,cPURendererAtlas.canvas);graphicsContext.texParameteri(graphicsContext.TEXTURE_2D,graphicsContext.TEXTURE_MIN_FILTER,graphicsContext.LINEAR);graphicsContext.texParameteri(graphicsContext.TEXTURE_2D,graphicsContext.TEXTURE_MAG_FILTER,graphicsContext.LINEAR);}}
 let lastLensView=null,lastLensOptions=null,lensTarget=null;
 function render(sceneCamera,{color:colorValue=true,images:renderImages=true,lowerColor:renderLowerColor='#34465c',lowerStyle:renderLowerStyle=0,clear:renderClear={r:.055,g:.07,b:.09},bodyOnly:renderBodyOnly=false,strain:renderStrain=null,bodyColor:renderBodyColor='#b9937b',roomLighting:renderRoomLighting=false,renderTarget=null,projection=null}={}){if(!cPURendererScene)return;if(!renderTarget){lastLensView=sceneCamera;lastLensOptions={color:colorValue,images:renderImages,lowerColor:renderLowerColor,lowerStyle:renderLowerStyle,clear:renderClear,bodyOnly:renderBodyOnly,strain:renderStrain,bodyColor:renderBodyColor,roomLighting:renderRoomLighting};}const renderRect=renderTarget||cPURendererCanvas.getBoundingClientRect(),scaleFactor=renderTarget?1:Math.min(devicePixelRatio||1,1.5),renderWeight=Math.max(1,Math.round(renderRect.width*scaleFactor)),renderHeight=Math.max(1,Math.round(renderRect.height*scaleFactor));if(!renderTarget&&(cPURendererCanvas.width!==renderWeight||cPURendererCanvas.height!==renderHeight)){cPURendererCanvas.width=renderWeight;cPURendererCanvas.height=renderHeight;}const transformMatrix=projection||cameraMatrix(sceneCamera,renderWeight,renderHeight),sceneMesh=cPURendererScene.mesh,renderIndexBuffer=sceneMesh.display?.idx||sceneMesh.idx;
  if(cPURendererGeometryPosition!==vertexPositions){cPURendererClothPositions=sceneMesh.display?reconstructDisplay(vertexPositions,sceneMesh.display,cPURendererDisplayPositions):vertexPositions;cPURendererClothNormals=normals(cPURendererClothPositions,renderIndexBuffer);cPURendererGeometryPosition=vertexPositions;}
  const renderPoint=cPURendererClothPositions,renderNs=cPURendererClothNormals,renderBn=cPURendererBodyNormals||(cPURendererBodyNormals=normals(cPURendererBody,cPURendererScene.avatar.indices)),renderColors=/^#[0-9a-f]{6}$/i.test(renderLowerColor)?[1,3,5].map(cpuRendererIndex=>parseInt(renderLowerColor.slice(cpuRendererIndex,cpuRendererIndex+2),16)/255):[.2,.27,.36],renderOwner=sceneMesh.display?.owner||sceneMesh.owner;
  const torsoMode=renderStrain?.mode===TORSO_MODE;
  if(renderStrain?.enabled&&!renderStrain.snapshot&&!renderBodyOnly){
   if(torsoMode){
    if(!torso || torso.scene!==cPURendererScene){
     const avatar=cPURendererScene.avatar;
     torso={scene:cPURendererScene,field:prepareTorsoStrain(sceneMesh),frame:prepareTorsoFrame({vertices:avatar.vertices,meta:avatar.meta||defaultAvatarMeta})};
    }
    if(torso.revision!==cPURendererGeometryRevision){
     if(torso.bodyRevision!==cPURendererBodyVersion){torso.pose=posedTorsoFrame(torso.frame,cPURendererBody);torso.bodyRevision=cPURendererBodyVersion;}
     evaluateTorsoStrain(torso.field,vertexPositions,torso.pose?.up,torso.pose);
     torso.revision=cPURendererGeometryRevision;
    }
   }else if(cPURendererStrainPosition!==vertexPositions){cPURendererStrainState??=prepareStrain(sceneMesh);cPURendererStrainValues=evaluateStrain(cPURendererStrainState,vertexPositions);cPURendererStrainPosition=vertexPositions;}
  }
  const renderStrainOn=!!renderStrain?.enabled&&!renderBodyOnly;
  const renderBodyRGB=/^#[0-9a-f]{6}$/i.test(renderBodyColor)?[1,3,5].map(cpuRendererIndex=>parseInt(renderBodyColor.slice(cpuRendererIndex,cpuRendererIndex+2),16)/255):[.58,.61,.64];
  const material=i=>renderOwner[i]===0?renderColors:colorValue?Array.from(cPURendererAtlas.packed.data.subarray(12*i+4,12*i+7)):[.86,.86,.86];
  let heatmapValues=renderStrain?.values||cPURendererStrainValues;
  const heatMode=renderStrain?.mode||0;
  if(HEATMAP_REGION_OPTIONS.enabled&&renderStrainOn&&heatMode<=4&&document.body.dataset.ui==='studio'&&heatmapValues){
   regionFilter??=createHeatmapRegionFilter(sceneMesh);
   if(!regionCache||regionCache.source!==heatmapValues||regionCache.mode!==heatMode||regionCache.revision!==cPURendererGeometryRevision||regionCache.snapshot!==renderStrain.revision){
    regionCache={source:heatmapValues,mode:heatMode,revision:cPURendererGeometryRevision,snapshot:renderStrain.revision,result:regionFilter.apply(heatmapValues,heatMode===4?0:heatMode)};
    cPURendererCanvas.dataset.heatmapRegionKept=regionCache.result.kept;cPURendererCanvas.dataset.heatmapRegionRemoved=regionCache.result.removed;
   }
   heatmapValues=regionCache.result.values;
  }
  const heatmap=i=>{
   if(!renderStrainOn||renderOwner[i]===0)return {value:0,color:[0,0,0]};
   const mode=renderStrain.mode||0;
   if(torsoMode)return torsoPaint(sampleTorsoStrain(torso.field.values,i,sceneMesh.display),renderStrain.range);
   const value=mode>=4?displayFit(heatmapValues,i,sceneMesh.display,mode):displayStrain(heatmapValues,i,sceneMesh.display,mode);
   return {value:mode>=5?HEATMAP_OPAQUE+1:Number.isFinite(value)?value:0,color:mode>=4?fitColor(value,mode):strainColor(value,renderStrain.range)};
  };
  heatmap.directAlpha=torsoMode;
  const renderClearAlpha=renderClear.a??1;
  const avatarHeight=cPURendererScene.avatar.meta?.height;
  const renderRoom=renderRoomLighting?(document.body.dataset.ui==='studio'?createPresentationLighting(sceneCamera,avatarHeight):createRoomLighting(sceneCamera)):null;
  if(graphicsContext){graphicsContext.bindFramebuffer(graphicsContext.FRAMEBUFFER,renderTarget?.framebuffer||null);graphicsContext.viewport(0,0,renderWeight,renderHeight);graphicsContext.clearColor(renderClear.r*renderClearAlpha,renderClear.g*renderClearAlpha,renderClear.b*renderClearAlpha,renderClearAlpha);graphicsContext.clear(graphicsContext.COLOR_BUFFER_BIT|graphicsContext.DEPTH_BUFFER_BIT);graphicsContext.enable(graphicsContext.DEPTH_TEST);graphicsContext.useProgram(cPURendererProgram);graphicsContext.uniformMatrix4fv(graphicsContext.getUniformLocation(cPURendererProgram,'matrix'),false,transformMatrix);graphicsContext.uniform1i(graphicsContext.getUniformLocation(cPURendererProgram,'useSourceColor'),colorValue);graphicsContext.uniform1f(graphicsContext.getUniformLocation(cPURendererProgram,'pantsStyle'),renderLowerStyle);graphicsContext.uniform1i(graphicsContext.getUniformLocation(cPURendererProgram,'useTexture'),renderImages);graphicsContext.bindTexture(graphicsContext.TEXTURE_2D,textureData);
   const viewEye=[sceneCamera.target[0]+Math.sin(sceneCamera.yaw)*Math.cos(sceneCamera.pitch)*sceneCamera.distance,sceneCamera.target[1]+Math.sin(sceneCamera.pitch)*sceneCamera.distance,sceneCamera.target[2]+Math.cos(sceneCamera.yaw)*Math.cos(sceneCamera.pitch)*sceneCamera.distance];graphicsContext.uniform3fv(graphicsContext.getUniformLocation(cPURendererProgram,'eye'),viewEye);
   setRoomLighting(renderRoom);
   function makeMesh(meshPoint,meshIndexBuffer){const meshGpu={vao:graphicsContext.createVertexArray(),vertices:graphicsContext.createBuffer(),indices:graphicsContext.createBuffer(),data:new Float32Array(meshPoint.length/4*16),count:meshIndexBuffer.length,key:null};graphicsContext.bindVertexArray(meshGpu.vao);graphicsContext.bindBuffer(graphicsContext.ARRAY_BUFFER,meshGpu.vertices);graphicsContext.bufferData(graphicsContext.ARRAY_BUFFER,meshGpu.data.byteLength,graphicsContext.DYNAMIC_DRAW);for(const [meshLoc,meshElementCount,dataOffset]of [[0,3,0],[1,3,12],[2,2,24],[3,3,32],[4,1,44],[5,4,48]]){graphicsContext.enableVertexAttribArray(meshLoc);graphicsContext.vertexAttribPointer(meshLoc,meshElementCount,graphicsContext.FLOAT,false,64,dataOffset);}graphicsContext.bindBuffer(graphicsContext.ELEMENT_ARRAY_BUFFER,meshGpu.indices);graphicsContext.bufferData(graphicsContext.ELEMENT_ARRAY_BUFFER,meshIndexBuffer,graphicsContext.STATIC_DRAW);return meshGpu;}
   function draw(drawPoint,drawNs,drawIndexBuffer,drawCloth){let drawGpu=drawCloth?cPURendererClothGPU:cPURendererBodyGPU;if(!drawGpu){drawGpu=makeMesh(drawPoint,drawIndexBuffer);if(drawCloth)cPURendererClothGPU=drawGpu;else cPURendererBodyGPU=drawGpu;}
    const lookupKey=drawCloth?[colorValue,renderLowerColor,renderStrainOn,renderStrain?.mode,renderStrain?.range,renderStrain?.revision].join(':'):[cPURendererBodyVersion,...renderBodyRGB].join(':'),hasChanged=drawGpu.key!==lookupKey,gpuData=drawGpu.data,packedData=cPURendererAtlas.packed.data;
    if(hasChanged||drawCloth&&drawGpu.revision!==cPURendererGeometryRevision){for(let drawIndex=0;drawIndex<drawPoint.length/4;drawIndex++){const drawDestination=16*drawIndex,drawSource=4*drawIndex,drawElementCount=3*drawIndex;gpuData[drawDestination+11]=1;gpuData[drawDestination]=drawPoint[drawSource];gpuData[drawDestination+1]=drawPoint[drawSource+1];gpuData[drawDestination+2]=drawPoint[drawSource+2];gpuData[drawDestination+3]=drawNs[drawElementCount];gpuData[drawDestination+4]=drawNs[drawElementCount+1];gpuData[drawDestination+5]=drawNs[drawElementCount+2];if(hasChanged||drawCloth&&renderStrainOn){gpuData[drawDestination+6]=drawCloth?(renderOwner[drawIndex]===0?-2:packedData[12*drawIndex]):-1;gpuData[drawDestination+7]=drawCloth?packedData[12*drawIndex+1]:-1;for(let drawComponentIndex=0;drawComponentIndex<3;drawComponentIndex++)gpuData[drawDestination+8+drawComponentIndex]=drawCloth?(renderOwner[drawIndex]===0?renderColors[drawComponentIndex]:colorValue?packedData[12*drawIndex+4+drawComponentIndex]:.86):renderBodyRGB[drawComponentIndex];}}if(drawCloth&&renderStrainOn)for(let i=0;i<drawPoint.length/4;i++){const h=heatmap(i),offset=16*i;for(let k=0;k<3;k++)gpuData[offset+12+k]=h.color[k];gpuData[offset+15]=h.value;}
    graphicsContext.bindBuffer(graphicsContext.ARRAY_BUFFER,drawGpu.vertices);graphicsContext.bufferSubData(graphicsContext.ARRAY_BUFFER,0,gpuData);drawGpu.key=lookupKey;drawGpu.revision=cPURendererGeometryRevision;}
    graphicsContext.uniform1i(graphicsContext.getUniformLocation(cPURendererProgram,'useHeatmap'),drawCloth&&renderStrainOn);
    graphicsContext.uniform1i(graphicsContext.getUniformLocation(cPURendererProgram,'useTorsoAlpha'),torsoMode);
    graphicsContext.bindVertexArray(drawGpu.vao);graphicsContext.drawElements(graphicsContext.TRIANGLES,drawGpu.count,graphicsContext.UNSIGNED_INT,0);
   }
   const drawBoth=()=>{draw(cPURendererBody,renderBn,cPURendererScene.avatar.indices,false);if(!renderBodyOnly)draw(renderPoint,renderNs,renderIndexBuffer,true);};
   graphicsContext.disable(graphicsContext.BLEND);graphicsContext.depthMask(true);graphicsContext.uniform1i(graphicsContext.getUniformLocation(cPURendererProgram,'opacityPass'),(cpuMaterials?.transparent)?1:0);drawBoth();
   if(cpuMaterials?.transparent){graphicsContext.enable(graphicsContext.BLEND);graphicsContext.blendFunc(graphicsContext.SRC_ALPHA,graphicsContext.ONE_MINUS_SRC_ALPHA);graphicsContext.depthMask(false);graphicsContext.uniform1i(graphicsContext.getUniformLocation(cPURendererProgram,'opacityPass'),2);drawBoth();graphicsContext.depthMask(true);graphicsContext.disable(graphicsContext.BLEND);}if(!renderBodyOnly)buttonDisplay?.draw(renderPoint,transformMatrix,renderRoom,viewEye,cPURendererGeometryRevision);return;
  }
  const renderLightKey=renderRoom?[...renderRoom.key,...renderRoom.fill,...(renderRoom.keyTint||[1,1,1]),...(renderRoom.fillTint||[1,1,1]),renderRoom.keyStrength??1,renderRoom.fillStrength??1,...(renderRoom.diffuse||[]),...(renderRoom.fillZone||[])]:[];
  const renderCacheKey=cPURendererCacheBody?[renderWeight,renderHeight,cPURendererBodyVersion,...transformMatrix,...renderBodyRGB,renderClear.r,renderClear.g,renderClear.b,renderClearAlpha,...renderLightKey].join(','):null;
  if(cPURendererBodyCache&&renderCacheKey!==null&&cPURendererBodyCache.key===renderCacheKey){
   cPURendererRaster.pixels.set(cPURendererBodyCache.pixels);cPURendererRaster.depth.set(cPURendererBodyCache.depth);
  }else{
   cPURendererRaster.reset(renderWeight,renderHeight,renderClear);
   cPURendererRaster.mesh(cPURendererBody,renderBn,cPURendererScene.avatar.indices,transformMatrix,()=>renderBodyRGB,null,null,renderRoom);
   if(renderCacheKey!==null){
    if(!cPURendererBodyCache||cPURendererBodyCache.pixels.length!==cPURendererRaster.pixels.length)cPURendererBodyCache={pixels:new Uint8ClampedArray(cPURendererRaster.pixels.length),depth:new Float32Array(cPURendererRaster.depth.length)};
    cPURendererBodyCache.key=renderCacheKey;cPURendererBodyCache.pixels.set(cPURendererRaster.pixels);cPURendererBodyCache.depth.set(cPURendererRaster.depth);
   }
  }
  if(!renderBodyOnly)cPURendererRaster.mesh(renderPoint,renderNs,renderIndexBuffer,transformMatrix,material,cPURendererAtlas.packed.data,renderImages?cPURendererAtlasPixels:null,renderRoom,renderStrainOn?heatmap:null);
  (renderTarget?.context||drawingContext).putImageData(new ImageData(cPURendererRaster.pixels,renderWeight,renderHeight),0,0);
 }

 function releaseLens(){if(!lensTarget||!graphicsContext)return;graphicsContext.deleteFramebuffer(lensTarget.framebuffer);graphicsContext.deleteRenderbuffer(lensTarget.depth);graphicsContext.deleteTexture(lensTarget.texture);lensTarget=null;}
 function renderMagnifier(target,region){
  if(!lastLensView||!cPURendererScene)return false;
  const width=target.width,height=target.height,context=target.getContext('2d'),projection=magnifierMatrix(lastLensView,region);
  if(!graphicsContext){render(lastLensView,{...lastLensOptions,renderTarget:{width,height,context},projection});return true;}
  const gl=graphicsContext;
  try{
   if(!lensTarget||lensTarget.width!==width||lensTarget.height!==height){
    releaseLens();const framebuffer=gl.createFramebuffer(),texture=gl.createTexture(),depth=gl.createRenderbuffer();
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,width,height);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    lensTarget={framebuffer,texture,depth,width,height,pixels:new Uint8Array(width*height*4),image:context.createImageData(width,height)};
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('돋보기 렌더링 대상을 만들지 못했습니다.');
   }
   render(lastLensView,{...lastLensOptions,renderTarget:lensTarget,projection});
   gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,lensTarget.pixels);
   const stride=width*4;for(let row=0;row<height;row++)lensTarget.image.data.set(lensTarget.pixels.subarray(row*stride,(row+1)*stride),(height-1-row)*stride);
   context.putImageData(lensTarget.image,0,0);return true;
  }finally{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cPURendererCanvas.width,cPURendererCanvas.height);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textureData);}
 }
 const cPURendererDebugGL=graphicsContext?.getExtension('WEBGL_debug_renderer_info'),cPURendererAdapter=graphicsContext?graphicsContext.getParameter(cPURendererDebugGL?cPURendererDebugGL.UNMASKED_RENDERER_WEBGL:graphicsContext.RENDERER):'software';
 return {appearanceStats:()=>({...cPURendererAtlas?.stats,buttons:buttonDisplay?.count||0,zipperMeshes:buttonDisplay?.decorations||0}),bodySnapshot:()=>cPURendererBody.slice(),adapter:cPURendererAdapter,kind:graphicsContext?'WebGL2 표시 / CPU 물리':'소프트웨어 Canvas 표시 / CPU 물리',setScene,update(cpuRendererPoint,cpuRendererSecond){vertexPositions=cpuRendererPoint;cPURendererGeometryPosition=null;cPURendererGeometryRevision++;cPURendererStrainPosition=null;if(cpuRendererSecond){cPURendererBody=cpuRendererSecond;cPURendererBodyNormals=null;cPURendererBodyVersion++;}},render,renderMagnifier,dispose(){if(graphicsContext){releaseLens();releaseWebGLResources();buttonDisplay?.dispose();graphicsContext.deleteTexture(textureData);graphicsContext.deleteProgram(cPURendererProgram);}}};
}
