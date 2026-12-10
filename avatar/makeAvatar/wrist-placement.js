 
 
export function wristPlacement(pointList,wristPlacementFaces,wristPlacementMask,wristPlacementSide,wristPlacementFirst,wristPlacementCoordY,wristPlacementCoordX,wristPlacementCoordZ,spanLength,wristPlacementClearance){
 const dot=(dotFirst,dotSecond)=>dotFirst.reduce((wristPlacementSample,wristPlacementVertex,wristPlacementComponentIndex)=>wristPlacementSample+wristPlacementVertex*dotSecond[wristPlacementComponentIndex],0);
 const wristPlacementLocal=Array.from({length:pointList.length/3},(wristPlacementUnused,wristPlacementIndex)=>{
  const wristPlacementSample=[pointList[3*wristPlacementIndex]-wristPlacementFirst[0],pointList[3*wristPlacementIndex+1]-wristPlacementFirst[1],pointList[3*wristPlacementIndex+2]-wristPlacementFirst[2]];
  return [dot(wristPlacementSample,wristPlacementCoordX),dot(wristPlacementSample,wristPlacementCoordY),dot(wristPlacementSample,wristPlacementCoordZ)];
 });
 const wristPlacementCandidates=[];
 for(let faceIndex=0;faceIndex<wristPlacementFaces.length;faceIndex+=3){const wristPlacementIdentifiers=[wristPlacementFaces[faceIndex],wristPlacementFaces[faceIndex+1],wristPlacementFaces[faceIndex+2]],wristPlacementYs=wristPlacementIdentifiers.map(elementId=>wristPlacementLocal[elementId][1]);
  if(wristPlacementIdentifiers.some(elementId=>!wristPlacementMask[elementId]||pointList[3*elementId]*wristPlacementSide<=0)||Math.max(...wristPlacementYs)<0||Math.min(...wristPlacementYs)>spanLength)continue;
  wristPlacementCandidates.push(wristPlacementIdentifiers);
 }
 const hull=hullPs=>{const hullPoint=hullPs.slice().sort((wristPlacementFirst2,wristPlacementSecond)=>wristPlacementFirst2[0]-wristPlacementSecond[0]||wristPlacementFirst2[1]-wristPlacementSecond[1]),cross=(crossFirst,crossSecond,crossComponent)=>(crossSecond[0]-crossFirst[0])*(crossComponent[1]-crossFirst[1])-(crossSecond[1]-crossFirst[1])*(crossComponent[0]-crossFirst[0]),hullLowerBound=[],hullUpperBound=[];
  for(const pointItem of hullPoint){while(hullLowerBound.length>1&&cross(hullLowerBound.at(-2),hullLowerBound.at(-1),pointItem)<=0)hullLowerBound.pop();hullLowerBound.push(pointItem);}
  for(const reverseItem of hullPoint.reverse()){while(hullUpperBound.length>1&&cross(hullUpperBound.at(-2),hullUpperBound.at(-1),reverseItem)<=0)hullUpperBound.pop();hullUpperBound.push(reverseItem);}
  return hullLowerBound.slice(0,-1).concat(hullUpperBound.slice(0,-1));
 };
 const at=atSample=>{const atPs=[];for(const candidateItem of wristPlacementCandidates)for(let atComponentIndex=0;atComponentIndex<3;atComponentIndex++){
  const localEntry=wristPlacementLocal[candidateItem[atComponentIndex]],localEntry2=wristPlacementLocal[candidateItem[(atComponentIndex+1)%3]];
  if((localEntry[1]<=atSample&&localEntry2[1]>atSample)||(localEntry2[1]<=atSample&&localEntry[1]>atSample)){const atFraction=(atSample-localEntry[1])/(localEntry2[1]-localEntry[1]);atPs.push([localEntry[0]+atFraction*(localEntry2[0]-localEntry[0]),localEntry[2]+atFraction*(localEntry2[2]-localEntry[2])]);}
 }
  if(atPs.length<6)return null;const atHeight=hull(atPs);let atArea=0;for(let heightIndex=0;heightIndex<atHeight.length;heightIndex++){const heightEntry=atHeight[heightIndex],heightEntry2=atHeight[(heightIndex+1)%atHeight.length];atArea+=heightEntry[0]*heightEntry2[1]-heightEntry2[0]*heightEntry[1];}
  const atXs=atPs.map(pItem=>pItem[0]),atZs=atPs.map(pItem=>pItem[1]),atLowerBound=[Math.min(...atXs),Math.min(...atZs)],atUpperBound=[Math.max(...atXs),Math.max(...atZs)];
  return {s:atSample,area:Math.abs(atArea)/2,lo:atLowerBound,hi:atUpperBound,points:atPs};
 };
 const wristPlacementCoarse=Array.from({length:21},(wristPlacementUnused,wristPlacementIndex)=>at(wristPlacementIndex*spanLength/20)).filter(fromItem=>fromItem&&fromItem.area>0);
 if(wristPlacementCoarse.length<3)return null;
 let wristPlacementBest=wristPlacementCoarse.reduce((wristPlacementFirst2,wristPlacementSecond)=>wristPlacementFirst2.area<wristPlacementSecond.area?wristPlacementFirst2:wristPlacementSecond),wristPlacementLowerBound=Math.max(0,wristPlacementBest.s-spanLength/20),wristPlacementUpperBound=Math.min(spanLength,wristPlacementBest.s+spanLength/20);
  
 while(wristPlacementUpperBound-wristPlacementLowerBound>.001){const wristPlacementLower=wristPlacementLowerBound+(wristPlacementUpperBound-wristPlacementLowerBound)/3,wristPlacementResult=wristPlacementUpperBound-(wristPlacementUpperBound-wristPlacementLowerBound)/3,wristPlacementA=at(wristPlacementLower),wristPlacementB=at(wristPlacementResult);if(!wristPlacementA||!wristPlacementB)break;
  for(const wristPlacementSample of [wristPlacementA,wristPlacementB])if(wristPlacementSample.area<wristPlacementBest.area)wristPlacementBest=wristPlacementSample;
  if(wristPlacementA.area<=wristPlacementB.area)wristPlacementUpperBound=wristPlacementResult;else wristPlacementLowerBound=wristPlacementLower;
 }
 const wristPlacementHeight=Math.min(spanLength-wristPlacementBest.s,Math.max(wristPlacementBest.hi[0]-wristPlacementBest.lo[0],wristPlacementBest.hi[1]-wristPlacementBest.lo[1])+2*wristPlacementClearance);
 if(wristPlacementHeight<=2*wristPlacementClearance)return null;
 const wristPlacementCenter=wristPlacementBest.lo.map((lowerBoundItem,lowerBoundIndex)=>(lowerBoundItem+wristPlacementBest.hi[lowerBoundIndex])/2),wristPlacementSamples=[];
 for(let wristPlacementIndex=0;wristPlacementIndex<=6;wristPlacementIndex++){const wristPlacementSample=at(wristPlacementBest.s+wristPlacementHeight*wristPlacementIndex/6);if(wristPlacementSample)wristPlacementSamples.push(...wristPlacementSample.points.map(pointItem=>pointItem.map((pointItem2,pointIndex)=>pointItem2-wristPlacementCenter[pointIndex])));}
 if(wristPlacementSamples.length<12)return null;
 const wristPlacementAxial=wristPlacementBest.s+wristPlacementHeight/2,wristPlacementOrigin=wristPlacementFirst.map((firstComponent,firstIndex)=>firstComponent+wristPlacementCoordY[firstIndex]*wristPlacementAxial+wristPlacementCoordX[firstIndex]*wristPlacementCenter[0]+wristPlacementCoordZ[firstIndex]*wristPlacementCenter[1]);
 return {origin:wristPlacementOrigin,height:wristPlacementHeight,samples:wristPlacementSamples,diagnostics:{method:'surface-throat/forearm-band-v1',throatFromHandMM:wristPlacementBest.s*1000,centerFromHandMM:wristPlacementAxial*1000,bandLengthMM:wristPlacementHeight*1000,sectionAreaMM2:wristPlacementBest.area*1e6}};
}
