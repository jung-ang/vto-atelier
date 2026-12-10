 
 
import {linearToSrgb,roomLightingFactor,srgbToLinear} from './room-lighting.js';
import {heatmapOpacity} from './strain-map/overlay.js';

function litColor(litColorLinearColor,normalX,normalY,normalZ,litColorLighting,height){
 const litColorFactor=roomLightingFactor(normalX,normalY,normalZ,litColorLighting,height);
 return litColorLinearColor.map((linearColorItem,linearColorIndex)=>linearToSrgb(linearColorItem*litColorFactor[linearColorIndex]));
}

export class SoftwareRasterizer {
 reset(spanWidth,resetHeight,resetBackground){if(this.width!==spanWidth||this.height!==resetHeight){this.width=spanWidth;this.height=resetHeight;this.pixels=new Uint8ClampedArray(spanWidth*resetHeight*4);this.depth=new Float32Array(spanWidth*resetHeight);}this.depth.fill(Infinity);const resetResult=resetBackground.r*255,resetGroup=resetBackground.g*255,resetSecond=resetBackground.b*255,resetFirst=(resetBackground.a??1)*255;for(let pixelIndex=0;pixelIndex<this.pixels.length;pixelIndex+=4){this.pixels[pixelIndex]=resetResult;this.pixels[pixelIndex+1]=resetGroup;this.pixels[pixelIndex+2]=resetSecond;this.pixels[pixelIndex+3]=resetFirst;}}
 triangle(triangleFirst,triangleSecond,triangleComponent,textureData=null,triangleTwoSided=false,heatmap=false){const triangleArea=(triangleSecond[0]-triangleFirst[0])*(triangleComponent[1]-triangleFirst[1])-(triangleSecond[1]-triangleFirst[1])*(triangleComponent[0]-triangleFirst[0]);if(Math.abs(triangleArea)<1e-9)return;const triangleLoX=Math.max(0,Math.floor(Math.min(triangleFirst[0],triangleSecond[0],triangleComponent[0]))),triangleHiX=Math.min(this.width-1,Math.ceil(Math.max(triangleFirst[0],triangleSecond[0],triangleComponent[0]))),triangleLoY=Math.max(0,Math.floor(Math.min(triangleFirst[1],triangleSecond[1],triangleComponent[1]))),triangleHiY=Math.min(this.height-1,Math.ceil(Math.max(triangleFirst[1],triangleSecond[1],triangleComponent[1]))),triangleInv=1/triangleArea;
   
  const triangleRgb=triangleTwoSided&&triangleArea>0?9:4;
  for(let hiYIndex=triangleLoY;hiYIndex<=triangleHiY;hiYIndex++)for(let hiXIndex=triangleLoX;hiXIndex<=triangleHiX;hiXIndex++){const trianglePx=hiXIndex+.5,trianglePy=hiYIndex+.5,triangleW0=((triangleSecond[0]-trianglePx)*(triangleComponent[1]-trianglePy)-(triangleSecond[1]-trianglePy)*(triangleComponent[0]-trianglePx))*triangleInv,triangleW1=((triangleComponent[0]-trianglePx)*(triangleFirst[1]-trianglePy)-(triangleComponent[1]-trianglePy)*(triangleFirst[0]-trianglePx))*triangleInv,triangleW2=1-triangleW0-triangleW1;if(triangleW0< -1e-6||triangleW1< -1e-6||triangleW2< -1e-6)continue;const triangleCoordZ=triangleW0*triangleFirst[2]+triangleW1*triangleSecond[2]+triangleW2*triangleComponent[2],triangleAt=hiYIndex*this.width+hiXIndex;if(triangleCoordZ<0||triangleCoordZ>1||triangleCoordZ>=this.depth[triangleAt])continue;this.depth[triangleAt]=triangleCoordZ;const outputBuffer=4*triangleAt;let triangleTr=1,triangleTg=1,triangleTb=1;
   let heatAlpha=0,heatColor=null;
   if(heatmap){
    const weights=[triangleW0,triangleW1,triangleW2],vertices=[triangleFirst,triangleSecond,triangleComponent];
    const inverseW=weights.reduce((sum,w,i)=>sum+w*vertices[i][3],0);
    const value=weights.reduce((sum,w,i)=>sum+w*vertices[i][15]*vertices[i][3],0)/inverseW;
    heatAlpha=heatmap==='coverage'?Math.max(0,Math.min(1,value)):heatmapOpacity(value);
    if(heatAlpha>0){heatColor=[0,1,2].map(k=>weights.reduce((sum,w,i)=>sum+w*vertices[i][12+k]*vertices[i][3],0)/inverseW);}
    if(heatAlpha>=1){for(let k=0;k<3;k++)this.pixels[outputBuffer+k]=255*heatColor[k];this.pixels[outputBuffer+3]=255;continue;}
   }
   if(textureData){const triangleIw=triangleW0*triangleFirst[3]+triangleW1*triangleSecond[3]+triangleW2*triangleComponent[3],triangleComponentU=(triangleW0*triangleFirst[7]+triangleW1*triangleSecond[7]+triangleW2*triangleComponent[7])/triangleIw,triangleVertex=(triangleW0*triangleFirst[8]+triangleW1*triangleSecond[8]+triangleW2*triangleComponent[8])/triangleIw,triangleTx=Math.max(0,Math.min(textureData.width-1,Math.floor(triangleComponentU*textureData.width))),triangleTy=Math.max(0,Math.min(textureData.height-1,Math.floor(triangleVertex*textureData.height))),trianglePoint=4*(triangleTy*textureData.width+triangleTx);triangleTr=textureData.data[trianglePoint]/255;triangleTg=textureData.data[trianglePoint+1]/255;triangleTb=textureData.data[trianglePoint+2]/255;}
   this.pixels[outputBuffer]=255*(triangleW0*triangleFirst[triangleRgb]+triangleW1*triangleSecond[triangleRgb]+triangleW2*triangleComponent[triangleRgb])*triangleTr;this.pixels[outputBuffer+1]=255*(triangleW0*triangleFirst[triangleRgb+1]+triangleW1*triangleSecond[triangleRgb+1]+triangleW2*triangleComponent[triangleRgb+1])*triangleTg;this.pixels[outputBuffer+2]=255*(triangleW0*triangleFirst[triangleRgb+2]+triangleW1*triangleSecond[triangleRgb+2]+triangleW2*triangleComponent[triangleRgb+2])*triangleTb;this.pixels[outputBuffer+3]=255;
   if(heatAlpha>0)for(let k=0;k<3;k++){const base=srgbToLinear(this.pixels[outputBuffer+k]/255),over=srgbToLinear(heatColor[k]);this.pixels[outputBuffer+k]=255*linearToSrgb(base*(1-heatAlpha)+over*heatAlpha);}
  }
 }
 mesh(meshPoint,meshNormals,elementIndices,transformMatrix,colorValue,meshAppearance=null,textureData=null,meshLighting=null,heatmap=null){
  const meshProjected=new Array(meshPoint.length/4),spanWidth=this.width,meshHeight=this.height;
  for(let projectedIndex=0;projectedIndex<meshProjected.length;projectedIndex++){
   const pointEntry=meshPoint[4*projectedIndex],pointEntry2=meshPoint[4*projectedIndex+1],pointEntry3=meshPoint[4*projectedIndex+2],meshW=transformMatrix[3]*pointEntry+transformMatrix[7]*pointEntry2+transformMatrix[11]*pointEntry3+transformMatrix[15];
   if(meshW<=0){meshProjected[projectedIndex]=null;continue;}
   const meshIw=1/meshW,normalX=meshNormals[3*projectedIndex],normalY=meshNormals[3*projectedIndex+1],normalZ=meshNormals[3*projectedIndex+2],meshComponent=colorValue(projectedIndex);
   const meshScreenX=(transformMatrix[0]*pointEntry+transformMatrix[4]*pointEntry2+transformMatrix[8]*pointEntry3+transformMatrix[12])*meshIw*spanWidth/2+spanWidth/2;
   const meshScreenY=meshHeight/2-(transformMatrix[1]*pointEntry+transformMatrix[5]*pointEntry2+transformMatrix[9]*pointEntry3+transformMatrix[13])*meshIw*meshHeight/2;
   const meshDepth=(transformMatrix[2]*pointEntry+transformMatrix[6]*pointEntry2+transformMatrix[10]*pointEntry3+transformMatrix[14])*meshIw;
   const meshPoint2=[meshScreenX,meshScreenY,meshDepth,meshIw,0,0,0,meshAppearance?meshAppearance[12*projectedIndex]*meshIw:0,meshAppearance?meshAppearance[12*projectedIndex+1]*meshIw:0];
   if(meshLighting){
    const meshLinearColor=meshComponent.map(srgbToLinear);
    const meshFront=litColor(meshLinearColor,normalX,normalY,normalZ,meshLighting,pointEntry2);
    meshPoint2[4]=meshFront[0];meshPoint2[5]=meshFront[1];meshPoint2[6]=meshFront[2];
    meshPoint2.push(...litColor(meshLinearColor,-normalX,-normalY,-normalZ,meshLighting,pointEntry2));
   }else{
    const meshLight=.35+.65*Math.abs((-.4*normalX+.7*normalY+normalZ)/1.285);
    meshPoint2[4]=meshComponent[0]*meshLight;meshPoint2[5]=meshComponent[1]*meshLight;meshPoint2[6]=meshComponent[2]*meshLight;
   }
   if(heatmap){const h=heatmap(projectedIndex);while(meshPoint2.length<12)meshPoint2.push(0);meshPoint2.push(...h.color,h.value);}
   meshProjected[projectedIndex]=meshPoint2;
  }
  for(let indexIndex=0;indexIndex<elementIndices.length;indexIndex+=3){
   const projectedEntry=meshProjected[elementIndices[indexIndex]],projectedEntry2=meshProjected[elementIndices[indexIndex+1]],projectedEntry3=meshProjected[elementIndices[indexIndex+2]];
   if(projectedEntry&&projectedEntry2&&projectedEntry3)this.triangle(projectedEntry,projectedEntry2,projectedEntry3,textureData,!!meshLighting,heatmap?.directAlpha?'coverage':!!heatmap);
  }
 }
}
