export function buildPants({meta:metadata,hullAt:pantsHullAt,sdfRaw:pantsSdfRaw,ZC:pantsZC,GAP:pantsGAP,hem:pantsHem=.09,legHem:pantsLegHem=.42,nu:pantsNu=64,kg:pantsKg=12,spacing:pantsSpacing=.025,slim:pantsSlim=false}){
  const pantsTAU=2*Math.PI,pantsHalf=pantsNu/2,pantsPl=pantsHalf+pantsKg;
  if(pantsNu%4||pantsKg<2||!Number.isFinite(pantsLegHem)||pantsLegHem<=0)throw Error("Invalid pants dimensions");
  const pantsPoint=[],pantsResult=[],pantsIndexBuffer=[],pantsLines=[],pantsEdges=[],pantsSeen=new Set();
  function vertex(vertexSample,vertexRest=vertexSample,vertexWeight=1){const vertexIndex=pantsPoint.length/4;pantsPoint.push(...vertexSample,vertexWeight);pantsResult.push(...vertexRest,vertexWeight);return vertexIndex;}
  const xyz=(xyzFirst,xyzIndex)=>xyzFirst.slice(xyzIndex*4,xyzIndex*4+3);
  const distance=(distanceFirst,distanceSecond)=>Math.hypot(distanceFirst[0]-distanceSecond[0],distanceFirst[1]-distanceSecond[1],distanceFirst[2]-distanceSecond[2]);
  function add(addFirst,addSecond,addComponentIndex){if(addFirst===addSecond)return;const lookupKey=Math.min(addFirst,addSecond)+":"+Math.max(addFirst,addSecond);if(pantsSeen.has(lookupKey))return;pantsSeen.add(lookupKey);const addL=distance(xyz(pantsResult,addFirst),xyz(pantsResult,addSecond));if(!(addL>1e-7))throw Error("Degenerate pants constraint");pantsEdges.push([addFirst,addSecond,addL,addComponentIndex]);}
  function mesh(meshRows,meshReverse=false){const rowLength=meshRows[0].length;for(let rowIndex=0;rowIndex<meshRows.length;rowIndex++)for(let elementIndex=0;elementIndex<rowLength;elementIndex++){
    const rowEntry=meshRows[rowIndex][elementIndex],rowEntry2=meshRows[rowIndex][(elementIndex+1)%rowLength];add(rowEntry,rowEntry2,0);add(rowEntry,meshRows[rowIndex][(elementIndex+2)%rowLength],2);pantsLines.push(rowEntry,rowEntry2);
    if(rowIndex+1<meshRows.length){const rowEntry3=meshRows[rowIndex+1][elementIndex],rowEntry4=meshRows[rowIndex+1][(elementIndex+1)%rowLength];add(rowEntry,rowEntry3,0);add(rowEntry,rowEntry4,1);add(rowEntry2,rowEntry3,1);if(meshReverse)pantsIndexBuffer.push(rowEntry,rowEntry2,rowEntry3,rowEntry2,rowEntry4,rowEntry3);else pantsIndexBuffer.push(rowEntry,rowEntry3,rowEntry2,rowEntry2,rowEntry3,rowEntry4);pantsLines.push(rowEntry,rowEntry3);}
    if(rowIndex+2<meshRows.length)add(rowEntry,meshRows[rowIndex+2][elementIndex],2);
  }}
  const originEntry=metadata.origin[0], pantsXmax=originEntry+(metadata.dims[0]-1)*metadata.cell, originEntry2=metadata.origin[2],pantsZmax=originEntry2+(metadata.dims[2]-1)*metadata.cell;
  const metaYWaist=metadata.yWaist,metaYHip=metadata.yHip;
   
  let pantsCrotch=null;
  for(let maximumIndex=Math.min(metaYWaist-.03,metaYHip+.08);maximumIndex>=Math.max(pantsHem+.08,metaYHip-.30);maximumIndex-=.002){
    let pantsDifference=Infinity;for(let zmaxIndex=originEntry2;zmaxIndex<=pantsZmax;zmaxIndex+=.004)pantsDifference=Math.min(pantsDifference,pantsSdfRaw(0,maximumIndex,zmaxIndex));
    if(pantsDifference>.004){pantsCrotch=maximumIndex-.025;break;}
  }
  if(pantsCrotch===null||metaYWaist<=pantsCrotch+.04||pantsCrotch<=pantsHem+.04)throw Error("가랑이를 찾지 못했습니다. 두 다리가 분리된 정지 자세와 바지 길이를 확인하세요.");
  const pantsNvW=Math.max(4,Math.round((metaYWaist-pantsCrotch)/pantsSpacing)+1), pantsNvL=Math.max(4,Math.round((pantsCrotch-pantsHem)/pantsSpacing)+1);
  const ray=(rayHeight,rayFirst)=>{const rayCoordX=Math.cos(rayFirst),rayCoordZ=Math.sin(rayFirst);let rayRr=0;for(let heightIndex=0;heightIndex<rayHeight.length;heightIndex++){const heightEntry=rayHeight[heightIndex],heightEntry2=rayHeight[(heightIndex+1)%rayHeight.length],rayEx=heightEntry2[0]-heightEntry[0],rayEz=heightEntry2[1]-heightEntry[1],rayDenominator=rayCoordX*rayEz-rayCoordZ*rayEx;if(Math.abs(rayDenominator)<1e-9)continue;const rayFraction=(heightEntry[0]*rayEz-heightEntry[1]*rayEx)/rayDenominator,raySample=(heightEntry[0]*rayCoordZ-heightEntry[1]*rayCoordX)/rayDenominator;if(rayFraction>0&&raySample>=-1e-6&&raySample<=1+1e-6)rayRr=Math.max(rayRr,rayFraction);}return rayRr;};
  const pantsW=[];
  for(let nvWIndex=0;nvWIndex<pantsNvW;nvWIndex++){const pantsFraction=nvWIndex/(pantsNvW-1),pantsCoordY=metaYWaist+(pantsCrotch-metaYWaist)*pantsFraction,pantsHeight=pantsHullAt(pantsCoordY);if(pantsHeight.h.length<3)throw Error("허리/골반 외곽을 측정하지 못했습니다: "+pantsCoordY);
    const pantsEase=pantsSlim?0:pantsCoordY>=metaYHip?.008+.042*(metaYWaist-pantsCoordY)/Math.max(.01,metaYWaist-metaYHip):.05+.01*(metaYHip-pantsCoordY)/Math.max(.01,metaYHip-pantsCrotch);
    const pantsRow=[];for(let nuIndex=0;nuIndex<pantsNu;nuIndex++){const pantsFirst=pantsTAU*nuIndex/pantsNu,pantsRad=ray(pantsHeight.h,pantsFirst)+pantsGAP+pantsEase/pantsTAU;pantsRow.push(vertex([pantsRad*Math.cos(pantsFirst),pantsCoordY,pantsZC+pantsRad*Math.sin(pantsFirst)],undefined,nvWIndex<2?0:1));}pantsW.push(pantsRow);
  }
  const pantsLast=pantsW.at(-1), lastEntry=pantsLast[pantsNu/4],lastEntry2=pantsLast[3*pantsNu/4],pantsGus=[lastEntry2],pantsFront=xyz(pantsPoint,lastEntry),pantsBack=xyz(pantsPoint,lastEntry2);
  for(let kgIndex=1;kgIndex<pantsKg;kgIndex++){const pantsFraction=kgIndex/pantsKg;pantsGus.push(vertex([0,pantsCrotch-.012*Math.sin(Math.PI*pantsFraction),pantsBack[2]+(pantsFront[2]-pantsBack[2])*pantsFraction]));}pantsGus.push(lastEntry);
   
  const pantsStep=Math.max(.004,metadata.cell/2), pantsSections=[];
  function section(sectionCoordY,sectionSign,previousState){
    const spanWidth=sectionSign>0?pantsXmax:-originEntry,normalX=Math.max(1,Math.floor(spanWidth/pantsStep)+1),normalZ=Math.floor((pantsZmax-originEntry2)/pantsStep)+1;
    const sectionMask=new Uint8Array(normalX*normalZ);for(let normalZIndex=0;normalZIndex<normalZ;normalZIndex++)for(let normalXIndex=0;normalXIndex<normalX;normalXIndex++)if(pantsSdfRaw(sectionSign*normalXIndex*pantsStep,sectionCoordY,originEntry2+normalZIndex*pantsStep)<0)sectionMask[normalZIndex*normalX+normalXIndex]=1;
    const sectionComps=[];for(let maskIndex=0;maskIndex<sectionMask.length;maskIndex++)if(sectionMask[maskIndex]===1){const sectionQueue=[maskIndex];sectionMask[maskIndex]=2;let scaleX=0,scaleZ=0,sectionInner=Infinity;const sectionBoundary=[];
      for(let queueIndex=0;queueIndex<sectionQueue.length;queueIndex++){const queueEntry=sectionQueue[queueIndex],sectionCoordX=queueEntry%normalX,sectionCoordZ=Math.floor(queueEntry/normalX);scaleX+=sectionCoordX*pantsStep;scaleZ+=originEntry2+sectionCoordZ*pantsStep;sectionInner=Math.min(sectionInner,sectionCoordX*pantsStep);
        let sectionEdge=false;for(const [sectionXx,sectionZz] of [[sectionCoordX-1,sectionCoordZ],[sectionCoordX+1,sectionCoordZ],[sectionCoordX,sectionCoordZ-1],[sectionCoordX,sectionCoordZ+1]]){if(sectionXx<0||sectionXx>=normalX||sectionZz<0||sectionZz>=normalZ){sectionEdge=true;continue;}const sectionLower=sectionZz*normalX+sectionXx;if(sectionMask[sectionLower]===0)sectionEdge=true;else if(sectionMask[sectionLower]===1){sectionMask[sectionLower]=2;sectionQueue.push(sectionLower);}}
        if(sectionEdge)sectionBoundary.push([sectionCoordX*pantsStep,originEntry2+sectionCoordZ*pantsStep]);}
      if(sectionQueue.length>=8&&sectionBoundary.length>=3)sectionComps.push({cx:scaleX/sectionQueue.length,cz:scaleZ/sectionQueue.length,inner:sectionInner,boundary:sectionBoundary,n:sectionQueue.length});
    }
    if(!sectionComps.length)return null;
    const score=scoreComponent=>previousState?Math.hypot(scoreComponent.cx-previousState.cx,scoreComponent.cz-previousState.cz)-.000001*scoreComponent.n: -scoreComponent.n;
    sectionComps.sort((garmentFirst,garmentSecond)=>score(garmentFirst)-score(garmentSecond));const compEntry=sectionComps[0],sectionPs=compEntry.boundary.sort((garmentFirst,garmentSecond)=>garmentFirst[0]-garmentSecond[0]||garmentFirst[1]-garmentSecond[1]);
    const cross=(crossFirst,crossSecond,crossComponent)=>(crossSecond[0]-crossFirst[0])*(crossComponent[1]-crossFirst[1])-(crossSecond[1]-crossFirst[1])*(crossComponent[0]-crossFirst[0]);
    const chain=chainFirst=>{const chainHeight=[];for(const firstComponent of chainFirst){while(chainHeight.length>=2&&cross(chainHeight.at(-2),chainHeight.at(-1),firstComponent)<=0)chainHeight.pop();chainHeight.push(firstComponent);}return chainHeight;};
    const sectionH=chain(sectionPs).slice(0,-1).concat(chain(sectionPs.slice().reverse()).slice(0,-1));
    let sectionPer=0;for(let sectionIndex=0;sectionIndex<sectionH.length;sectionIndex++)sectionPer+=Math.hypot(sectionH[sectionIndex][0]-sectionH[(sectionIndex+1)%sectionH.length][0],sectionH[sectionIndex][1]-sectionH[(sectionIndex+1)%sectionH.length][1]);
    return {...compEntry,H:sectionH,per:sectionPer+pantsTAU*pantsGAP};
  }
  const pantsLegs=[];
  for(const pantsSign of [1,-1]){
    const pantsRow0=[];for(let halfIndex=0;halfIndex<=pantsHalf;halfIndex++)pantsRow0.push(pantsLast[(pantsNu/4-pantsSign*halfIndex+pantsNu)%pantsNu]);for(let kgIndex=1;kgIndex<pantsKg;kgIndex++)pantsRow0.push(pantsGus[kgIndex]);
    let pantsC0=0;for(let plIndex=0;plIndex<pantsPl;plIndex++)pantsC0+=distance(xyz(pantsPoint,pantsRow0[plIndex]),xyz(pantsPoint,pantsRow0[(plIndex+1)%pantsPl]));
    const pantsRows=[],pantsLeg=[pantsRow0];let pantsPrevious=null;
    for(let nvLIndex=1;nvLIndex<pantsNvL;nvLIndex++){const pantsFraction=nvLIndex/(pantsNvL-1),pantsCoordY=pantsCrotch+(pantsHem-pantsCrotch)*pantsFraction;
      const pantsAnkle=metadata.ankleY??.24;const pantsSample=(pantsCoordY<pantsAnkle&&pantsPrevious)?pantsPrevious:section(pantsCoordY,pantsSign,pantsPrevious);
      if(!pantsSample)throw Error("다리 외곽을 찾지 못했습니다: "+pantsCoordY.toFixed(3)+" / "+pantsSign);pantsPrevious=pantsSample;
      pantsRows.push({y:pantsCoordY,t:pantsFraction,cx:pantsSample.cx,cz:pantsSample.cz,eps:Math.min(.012,Math.max(.001,pantsSample.inner-pantsGAP)),Ct:Math.max(pantsC0+(pantsLegHem-pantsC0)*pantsFraction,pantsSample.per+.06),Ch:Math.max(pantsC0,pantsSample.per+.06),q:pantsSample});
    }
    function smooth(smoothComponentIndex,smoothWeight=Math.max(1,Math.round(.042/pantsSpacing)),smoothPasses=2){for(let passeIndex=0;passeIndex<smoothPasses;passeIndex++){const smoothSource=pantsRows.map(rowItem=>rowItem[smoothComponentIndex]);pantsRows.forEach((rowItem,rowIndex)=>{let garmentSum=0,garmentElementCount=0;for(let minimumIndex=Math.max(0,rowIndex-smoothWeight);minimumIndex<=Math.min(pantsRows.length-1,rowIndex+smoothWeight);minimumIndex++){garmentSum+=smoothSource[minimumIndex];garmentElementCount++;}rowItem[smoothComponentIndex]=garmentSum/garmentElementCount;});}}
    for(const pantsComponentIndex of ["cx","cz","eps","Ct","Ch"])smooth(pantsComponentIndex);
    for(const rowItem of pantsRows){
      rowItem.eps=Math.min(rowItem.eps,rowItem.cx*.8);const pantsFirst=rowItem.cx-rowItem.eps;
      const perD=perDR=>perDR<=pantsFirst?pantsTAU*perDR:2*perDR*(Math.PI-Math.acos(pantsFirst/perDR))+2*Math.sqrt(perDR*perDR-pantsFirst*pantsFirst);
      const radius=radiusC=>{let radiusLowerBound=0,radiusUpperBound=Math.max(1,radiusC);for(let radiusIndex=0;radiusIndex<42;radiusIndex++){const radiusMatrix=(radiusLowerBound+radiusUpperBound)/2;if(perD(radiusMatrix)<radiusC)radiusLowerBound=radiusMatrix;else radiusUpperBound=radiusMatrix;}return radiusUpperBound;};
      let pantsMinimum=0;for(const hItem of rowItem.q.H)pantsMinimum=Math.max(pantsMinimum,Math.hypot(hItem[0]-rowItem.cx,hItem[1]-rowItem.cz)+pantsGAP+pantsStep);
      rowItem.R=Math.max(radius(rowItem.Ct),pantsMinimum);rowItem.Rh=Math.min(rowItem.R,Math.max(radius(Math.min(rowItem.Ch,rowItem.Ct)),pantsMinimum));
    }
     
     
    const pantsAngles=pantsRow0.map(row0Item=>{const startOffset=xyz(pantsPoint,row0Item);return Math.atan2(startOffset[2]-pantsRows[0].cz,pantsSign*startOffset[0]-pantsRows[0].cx);});
    if(pantsSlim){
       
       
      for(const rowItem of pantsRows){const pantsH=rowItem.q.H.map(([hItem,hItem2])=>[hItem-rowItem.cx,hItem2-rowItem.cz]);rowItem.radial=pantsAngles.map(angleItem=>ray(pantsH,angleItem)+pantsGAP+pantsStep);
        const pantsPerimeter=rowItem.radial.reduce((garmentSum,garmentR,garmentComponentU)=>{const garmentInnerIndex=(garmentComponentU+1)%pantsPl;return garmentSum+Math.hypot(garmentR*Math.cos(pantsAngles[garmentComponentU])-rowItem.radial[garmentInnerIndex]*Math.cos(pantsAngles[garmentInnerIndex]),garmentR*Math.sin(pantsAngles[garmentComponentU])-rowItem.radial[garmentInnerIndex]*Math.sin(pantsAngles[garmentInnerIndex]));},0);
        const scaleFactor=Math.max(1,pantsLegHem/pantsPerimeter);rowItem.radial=rowItem.radial.map(radialItem=>radialItem*scaleFactor);
      }
       
      for(let pantsPass=0;pantsPass<2;pantsPass++){const pantsSource=pantsRows.map(rowItem=>rowItem.radial.slice());for(let rowIndex=0;rowIndex<pantsRows.length;rowIndex++)for(let plIndex=0;plIndex<pantsPl;plIndex++)pantsRows[rowIndex].radial[plIndex]=Math.max(pantsSource[rowIndex][plIndex],(pantsSource[Math.max(0,rowIndex-1)][plIndex]+2*pantsSource[rowIndex][plIndex]+pantsSource[Math.min(pantsRows.length-1,rowIndex+1)][plIndex])/4);}
    }
    function ring(ringSample,ringR,ringComponentU){const angleEntry=pantsAngles[ringComponentU],ringComponent=Math.cos(angleEntry),ringSample2=Math.sin(angleEntry),searchRadius=pantsSlim?ringSample.radial[ringComponentU]:ringR,ringRr=ringComponent<0?Math.min(searchRadius,(ringSample.cx-ringSample.eps)/-ringComponent):searchRadius;return [pantsSign*(ringSample.cx+ringRr*ringComponent),ringSample.y,ringSample.cz+ringRr*ringSample2];}
    pantsRows.forEach(rowItem=>{const garmentFraction=Math.min(1,(pantsCrotch-rowItem.y)/.084),garmentSecond=garmentFraction*garmentFraction*(3-2*garmentFraction),garmentRow=[];for(let plIndex=0;plIndex<pantsPl;plIndex++){const startOffset=xyz(pantsPoint,pantsRow0[plIndex]),garmentFirst=ring(rowItem,rowItem.Rh,plIndex),garmentRest=ring(rowItem,rowItem.R,plIndex);const blend=blendCoordX=>[startOffset[0]+(blendCoordX[0]-startOffset[0])*garmentSecond,rowItem.y,startOffset[2]+(blendCoordX[2]-startOffset[2])*garmentSecond];garmentRow.push(vertex(blend(garmentFirst),blend(garmentRest)));}pantsLeg.push(garmentRow);});
    pantsSections.push(pantsRows.map(rowItem=>({y:rowItem.y,cx:pantsSign*rowItem.cx,cz:rowItem.cz,R:rowItem.R,Rh:rowItem.Rh})));pantsLegs.push(pantsLeg);
  }
   
   
  mesh(pantsW,true);mesh(pantsLegs[0]);mesh(pantsLegs[1],true);
  for(let plIndex=0;plIndex<pantsPl;plIndex++){if(plIndex<=pantsHalf){for(let pantsInnerIndex=0;pantsInnerIndex<2;pantsInnerIndex++){const pantsSign=pantsInnerIndex===0?1:-1;add(pantsW[pantsNvW-2][(pantsNu/4-pantsSign*plIndex+pantsNu)%pantsNu],pantsLegs[pantsInnerIndex][1][plIndex],2);}}if(plIndex===0||plIndex>=pantsHalf)add(pantsLegs[0][1][plIndex],pantsLegs[1][1][plIndex],2);}
  const pantsElementCount=pantsPoint.length/4,pantsUsed=Array.from({length:pantsElementCount},()=>new Set()),meshGroups=[];
  for(const edgeItem of pantsEdges){const [pantsFirst,pantsSecond]=edgeItem;let pantsComponentIndex=0;while(pantsUsed[pantsFirst].has(pantsComponentIndex)||pantsUsed[pantsSecond].has(pantsComponentIndex))pantsComponentIndex++;pantsUsed[pantsFirst].add(pantsComponentIndex);pantsUsed[pantsSecond].add(pantsComponentIndex);(meshGroups[pantsComponentIndex]??=[]).push(edgeItem);}
  const pantsRanges=[];let pantsOff=0;for(const currentGroup of meshGroups){pantsRanges.push([pantsOff,currentGroup.length]);pantsOff+=currentGroup.length;}
  const pantsAb=new ArrayBuffer(pantsEdges.length*16),pantsU32=new Uint32Array(pantsAb),pantsF32=new Float32Array(pantsAb);meshGroups.flat().forEach(([flatItem,flatItem2,flatItem3,flatItem4],flatIndex)=>{pantsU32[flatIndex*4]=flatItem;pantsU32[flatIndex*4+1]=flatItem2;pantsF32[flatIndex*4+2]=flatItem3;pantsU32[flatIndex*4+3]=flatItem4;});
  return {p:new Float32Array(pantsPoint),r:new Float32Array(pantsResult),idx:new Uint32Array(pantsIndexBuffer),lines:new Uint32Array(pantsLines),ab:pantsAb,ranges:pantsRanges,cons:pantsEdges.length,edges:pantsEdges,crotch:pantsCrotch,nvW:pantsNvW,nvL:pantsNvL,sections:pantsSections};
}
