 
 
 
export function faceEnvelope(pointList, faceEnvelopeEpsilon=1e-8) {
  const sub=(subFirst,subSecond)=>subFirst.map((firstComponent,firstIndex)=>firstComponent-subSecond[firstIndex]);
  const dot=(a,b)=>0+a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(crossFirst,crossSecond)=>[crossFirst[1]*crossSecond[2]-crossFirst[2]*crossSecond[1],crossFirst[2]*crossSecond[0]-crossFirst[0]*crossSecond[2],crossFirst[0]*crossSecond[1]-crossFirst[1]*crossSecond[0]];
  const maxBy=callback=>{let maxByBest=0,fieldValue=-Infinity;pointList.forEach((pointItem,pointIndex)=>{const faceEnvelopeVertex=callback(pointItem);if(faceEnvelopeVertex>fieldValue){maxByBest=pointIndex;fieldValue=faceEnvelopeVertex;}});return maxByBest;};
  const faceEnvelopeFirst=maxBy(faceEnvelopePoint=>-faceEnvelopePoint[0]),faceEnvelopeSecond=maxBy(faceEnvelopePoint=>faceEnvelopePoint[0]),faceEnvelopeAb=sub(pointList[faceEnvelopeSecond],pointList[faceEnvelopeFirst]);
  const faceEnvelopeComponent=maxBy(faceEnvelopePoint=>Math.hypot(...cross(faceEnvelopeAb,sub(faceEnvelopePoint,pointList[faceEnvelopeFirst]))));
  const faceEnvelopeNormal=cross(faceEnvelopeAb,sub(pointList[faceEnvelopeComponent],pointList[faceEnvelopeFirst]));
  const faceEnvelopeDifference=maxBy(faceEnvelopePoint=>Math.abs(dot(faceEnvelopeNormal,sub(faceEnvelopePoint,pointList[faceEnvelopeFirst]))));
  const faceEnvelopeSeed=[faceEnvelopeFirst,faceEnvelopeSecond,faceEnvelopeComponent,faceEnvelopeDifference];
  if(new Set(faceEnvelopeSeed).size!==4)throw Error('Face envelope requires a 3D point set');
  const faceEnvelopeInside=[0,1,2].map(faceEnvelopeComponentIndex=>faceEnvelopeSeed.reduce((faceEnvelopeSample,faceEnvelopeIndex)=>faceEnvelopeSample+pointList[faceEnvelopeIndex][faceEnvelopeComponentIndex]/4,0));
  const plane=(planeFirst,planeSecond,planeComponent)=>{
    let planeElementCount=cross(sub(pointList[planeSecond],pointList[planeFirst]),sub(pointList[planeComponent],pointList[planeFirst])),spanLength=Math.hypot(...planeElementCount);
    if(spanLength<1e-14)return null;
    planeElementCount=planeElementCount.map(elementCountItem=>elementCountItem/spanLength);
    if(dot(planeElementCount,sub(faceEnvelopeInside,pointList[planeFirst]))>0){[planeSecond,planeComponent]=[planeComponent,planeSecond];planeElementCount=planeElementCount.map(elementCountItem=>-elementCountItem);}
    return {ids:[planeFirst,planeSecond,planeComponent],n:planeElementCount,d:dot(planeElementCount,pointList[planeFirst])};
  };
  const faceEnvelopePlanes=[[faceEnvelopeFirst,faceEnvelopeSecond,faceEnvelopeComponent],[faceEnvelopeFirst,faceEnvelopeDifference,faceEnvelopeSecond],[faceEnvelopeSecond,faceEnvelopeDifference,faceEnvelopeComponent],[faceEnvelopeComponent,faceEnvelopeDifference,faceEnvelopeFirst]].map(faceEnvelopeFraction=>plane(...faceEnvelopeFraction));
  const faceEnvelopeSeedSet=new Set(faceEnvelopeSeed);
  const visible=[];
  for(let pointIndex=0;pointIndex<pointList.length;pointIndex++){
    if(faceEnvelopeSeedSet.has(pointIndex))continue;
    const point=pointList[pointIndex];
    let remaining=0;
    visible.length=0;
    for(const face of faceEnvelopePlanes){
      if(dot(face.n,point)-face.d>faceEnvelopeEpsilon)visible.push(face);
      else faceEnvelopePlanes[remaining++]=face;
    }
    if(!visible.length)continue;
    faceEnvelopePlanes.length=remaining;
    const faceEnvelopeHorizon=new Map();
    for(const visibleItem of visible)for(let faceEnvelopeComponentIndex=0;faceEnvelopeComponentIndex<3;faceEnvelopeComponentIndex++){
      const identifierEntry=visibleItem.ids[faceEnvelopeComponentIndex],identifierEntry2=visibleItem.ids[(faceEnvelopeComponentIndex+1)%3],lookupKey=Math.min(identifierEntry,identifierEntry2)+','+Math.max(identifierEntry,identifierEntry2);
      if(faceEnvelopeHorizon.has(lookupKey))faceEnvelopeHorizon.delete(lookupKey);else faceEnvelopeHorizon.set(lookupKey,[identifierEntry,identifierEntry2]);
    }
    for(const [valueItem,valueItem2] of faceEnvelopeHorizon.values()){const faceEnvelopeFace=plane(valueItem,valueItem2,pointIndex);if(faceEnvelopeFace)faceEnvelopePlanes.push(faceEnvelopeFace);}
  }
  const faceEnvelopeFront=faceEnvelopePlanes.filter(planeItem=>planeItem.n[2]>1e-6);
   
   
  const height=(x,y)=>{
    let minimum=Infinity;
    for(const {n,d} of faceEnvelopeFront)minimum=Math.min(minimum,(d-n[0]*x-n[1]*y)/n[2]);
    return minimum;
  };
  return {planes:faceEnvelopePlanes,front:faceEnvelopeFront,height};
}
