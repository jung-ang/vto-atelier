 
 
 
export function fitDispatchSpans(vertexPositions,fitDispatchSpansOwners,fitDispatchSpansSeams,fitDispatchSpansDispatches,fitDispatchSpansShift,fitDispatchSpansMove){
 const dot=(dotFirst,dotSecond)=>dotFirst.reduce((spanPlacementSample,spanPlacementVertex,spanPlacementComponentIndex)=>spanPlacementSample+spanPlacementVertex*dotSecond[spanPlacementComponentIndex],0),sub=(subFirst,subSecond)=>subFirst.map((firstComponent,firstIndex)=>firstComponent-subSecond[firstIndex]);
 const point=pointIndex=>[vertexPositions[4*pointIndex],vertexPositions[4*pointIndex+1],vertexPositions[4*pointIndex+2]],meshGroups=new Map(),fitDispatchSpansLinks=[];
 for(const valueItem of fitDispatchSpansOwners.values()){const arrangementName=valueItem.panel.arrangement.name,fitDispatchSpansDifference=fitDispatchSpansDispatches.find(dispatchItem=>dispatchItem.name===arrangementName);
 if (/^(Arm|Wrist)(?:_|$)/.test(arrangementName)) continue;if(!fitDispatchSpansDifference)continue;
  if(!meshGroups.has(arrangementName))meshGroups.set(arrangementName,{name:arrangementName,d:fitDispatchSpansDifference,owners:[],neighbors:new Set()});meshGroups.get(arrangementName).owners.push(valueItem);
 }
 for(const [seamItem,seamItem2]of fitDispatchSpansSeams){const fitDispatchSpansA=fitDispatchSpansOwners.get(seamItem.slot),fitDispatchSpansB=fitDispatchSpansOwners.get(seamItem2.slot);if(!fitDispatchSpansA||!fitDispatchSpansB||seamItem.ids.length!==seamItem2.ids.length)continue;
  const fitDispatchSpansComponentU=meshGroups.get(fitDispatchSpansA.panel.arrangement.name),fitDispatchSpansVertex=meshGroups.get(fitDispatchSpansB.panel.arrangement.name);if(!fitDispatchSpansComponentU||!fitDispatchSpansVertex||fitDispatchSpansComponentU===fitDispatchSpansVertex)continue;
  const fitDispatchSpansPairs=[];for(let identifierIndex=0;identifierIndex<seamItem.ids.length;identifierIndex++)if(seamItem.ids[identifierIndex]<fitDispatchSpansA.panel.n&&seamItem2.ids[identifierIndex]<fitDispatchSpansB.panel.n)fitDispatchSpansPairs.push([fitDispatchSpansA.start+seamItem.ids[identifierIndex],fitDispatchSpansB.start+seamItem2.ids[identifierIndex]]);
  if(fitDispatchSpansPairs.length<2)continue;fitDispatchSpansComponentU.neighbors.add(fitDispatchSpansVertex.name);fitDispatchSpansVertex.neighbors.add(fitDispatchSpansComponentU.name);fitDispatchSpansLinks.push({u:fitDispatchSpansComponentU.name,v:fitDispatchSpansVertex.name,pairs:fitDispatchSpansPairs});
 }
 const fitDispatchSpansDiagnostics=[],fitDispatchSpansFitted=new Set();
 for(const valueItem of meshGroups.values()){
  if(valueItem.neighbors.size!==1)continue;const fitDispatchSpansParent=meshGroups.get([...valueItem.neighbors][0]);
  if(fitDispatchSpansParent.neighbors.size<2||valueItem.d.height>=fitDispatchSpansParent.d.height||fitDispatchSpansFitted.has(fitDispatchSpansParent.name))continue;
  const fitDispatchSpansAxis=fitDispatchSpansParent.d.matrix.map(matrixItem=>matrixItem[1]),spanLength=Math.hypot(...fitDispatchSpansAxis);if(spanLength<1e-8)continue;for(let fitDispatchSpansComponentIndex=0;fitDispatchSpansComponentIndex<3;fitDispatchSpansComponentIndex++)fitDispatchSpansAxis[fitDispatchSpansComponentIndex]/=spanLength;
  const fitDispatchSpansCapIds=new Set();for(const linkItem of fitDispatchSpansLinks){if(linkItem.u===fitDispatchSpansParent.name&&linkItem.v!==valueItem.name)for(const [pairItem]of linkItem.pairs)fitDispatchSpansCapIds.add(pairItem);else if(linkItem.v===fitDispatchSpansParent.name&&linkItem.u!==valueItem.name)for(const [,pairItem]of linkItem.pairs)fitDispatchSpansCapIds.add(pairItem);}
  if(fitDispatchSpansCapIds.size<2)continue;
  const average=averageIdentifiers=>{const averageSum=[0,0,0];for(const elementId of averageIdentifiers){const averagePoint=point(elementId);for(let averageComponentIndex=0;averageComponentIndex<3;averageComponentIndex++)averageSum[averageComponentIndex]+=averagePoint[averageComponentIndex]/averageIdentifiers.length;}return averageSum;};
  const fitDispatchSpansParentEndIds=new Set(),fitDispatchSpansTerminalEndIds=new Set();for(const linkItem of fitDispatchSpansLinks){
   if(linkItem.u===fitDispatchSpansParent.name&&linkItem.v===valueItem.name)for(const [pairItem,pairItem2]of linkItem.pairs){fitDispatchSpansParentEndIds.add(pairItem);fitDispatchSpansTerminalEndIds.add(pairItem2);}
   else if(linkItem.v===fitDispatchSpansParent.name&&linkItem.u===valueItem.name)for(const [pairItem,pairItem2]of linkItem.pairs){fitDispatchSpansTerminalEndIds.add(pairItem);fitDispatchSpansParentEndIds.add(pairItem2);}
  }
  if(fitDispatchSpansParentEndIds.size<2)continue;
  const fitDispatchSpansCap=average([...fitDispatchSpansCapIds]),fitDispatchSpansTerminalIds=valueItem.owners.flatMap(spanPlacementOffset=>Array.from({length:spanPlacementOffset.panel.n},(spanPlacementUnused,spanPlacementIndex)=>spanPlacementOffset.start+spanPlacementIndex)),fitDispatchSpansTerminalCenter=average(fitDispatchSpansTerminalIds),fitDispatchSpansTerminalTarget=valueItem.d.matrix.map((matrixItem,matrixIndex)=>matrixItem[3]*.001-fitDispatchSpansShift[matrixIndex]),fitDispatchSpansTerminalDelta=sub(fitDispatchSpansTerminalTarget,fitDispatchSpansTerminalCenter);
  const endOffset=average([...fitDispatchSpansParentEndIds]),fitDispatchSpansTerminalEdge=average([...fitDispatchSpansTerminalEndIds]),targetValue=fitDispatchSpansTerminalEdge.map((terminalEdgeItem,terminalEdgeIndex)=>terminalEdgeItem+fitDispatchSpansTerminalDelta[terminalEdgeIndex]);
  const fitDispatchSpansSpan=dot(sub(fitDispatchSpansCap,endOffset),fitDispatchSpansAxis),fitDispatchSpansTargetSpan=dot(sub(fitDispatchSpansCap,targetValue),fitDispatchSpansAxis),scaleFactor=fitDispatchSpansTargetSpan/fitDispatchSpansSpan;
   
   
  if(Math.abs(fitDispatchSpansSpan)<1e-5||!(scaleFactor>0&&scaleFactor<1)||!Number.isFinite(scaleFactor))continue;
  const fitDispatchSpansCapProjection=[...fitDispatchSpansCapIds].map(spanPlacementIndex=>dot(sub(point(spanPlacementIndex),fitDispatchSpansCap),fitDispatchSpansAxis));
  if(Math.max(...fitDispatchSpansCapProjection)-Math.min(...fitDispatchSpansCapProjection)>=Math.abs(fitDispatchSpansSpan))continue;
  const fitDispatchSpansDelta=sub(targetValue,endOffset),fitDispatchSpansT={delta:fitDispatchSpansDelta,apply:spanPlacementPoint=>{const spanPlacementFraction=dot(sub(fitDispatchSpansCap,spanPlacementPoint),fitDispatchSpansAxis)/fitDispatchSpansSpan;return spanPlacementPoint.map((pointItem,pointIndex)=>pointItem+spanPlacementFraction*fitDispatchSpansDelta[pointIndex]);}};
  for(const ownerItem of fitDispatchSpansParent.owners)fitDispatchSpansMove(ownerItem,fitDispatchSpansT,'dispatch-span');
   
   
  const fitDispatchSpansTerminalTransform={delta:fitDispatchSpansTerminalDelta,apply:spanPlacementPoint=>spanPlacementPoint.map((pointItem,pointIndex)=>pointItem+fitDispatchSpansTerminalDelta[pointIndex])};
  for(const ownerItem of valueItem.owners)fitDispatchSpansMove(ownerItem,fitDispatchSpansTerminalTransform,'dispatch-terminal');
  fitDispatchSpansFitted.add(fitDispatchSpansParent.name);fitDispatchSpansFitted.add(valueItem.name);fitDispatchSpansDiagnostics.push({parent:fitDispatchSpansParent.name,terminal:valueItem.name,scale:scaleFactor,sourceSpanMM:fitDispatchSpansSpan*1000,targetSpanMM:fitDispatchSpansTargetSpan*1000,temporaryInitialDeformation:true});
 }
 return fitDispatchSpansDiagnostics;
}
