import {REAL_PCG_POLICY as POLICY} from "../engine/numerics/policy.js";
function multiply(multiplyA,multiplyCoordX,multiplyCoordY){
 const {rows:multiplyRows,cols:multiplyCols,values:multiplyVertex,stride:multiplyStride=6}=multiplyA;
 for(let multiplyIndex=0;multiplyIndex<multiplyRows.length-1;multiplyIndex++){
  let scaleX=0,scaleY=0,scaleZ=0;
  for(let rowIndex=multiplyRows[multiplyIndex];rowIndex<multiplyRows[multiplyIndex+1];rowIndex++){
   const multiplyFirst=rowIndex*multiplyStride,multiplyInnerIndex=3*multiplyCols[rowIndex],coordXEntry=multiplyCoordX[multiplyInnerIndex],coordXEntry2=multiplyCoordX[multiplyInnerIndex+1],coordXEntry3=multiplyCoordX[multiplyInnerIndex+2];
   scaleX+=multiplyVertex[multiplyFirst]*coordXEntry+multiplyVertex[multiplyFirst+1]*coordXEntry2+multiplyVertex[multiplyFirst+2]*coordXEntry3;
   scaleY+=multiplyVertex[multiplyFirst+1]*coordXEntry+multiplyVertex[multiplyFirst+3]*coordXEntry2+multiplyVertex[multiplyFirst+4]*coordXEntry3;
   scaleZ+=multiplyVertex[multiplyFirst+2]*coordXEntry+multiplyVertex[multiplyFirst+4]*coordXEntry2+multiplyVertex[multiplyFirst+5]*coordXEntry3;
  }
  multiplyCoordY[3*multiplyIndex]=scaleX;multiplyCoordY[3*multiplyIndex+1]=scaleY;multiplyCoordY[3*multiplyIndex+2]=scaleZ;
 }return multiplyCoordY;
}
 
function multiplyProjectDot(multiplyProjectDotA,multiplyProjectDotCoordX,multiplyProjectDotCoordY,multiplyProjectDotNormals){let multiplyProjectDotSum=0;
 const {rows:multiplyProjectDotRows,cols:multiplyProjectDotCols,values:multiplyProjectDotVertex,stride:multiplyProjectDotStride=6}=multiplyProjectDotA;
 for(let multiplyProjectDotIndex=0;multiplyProjectDotIndex<multiplyProjectDotRows.length-1;multiplyProjectDotIndex++){
  let scaleX=0,scaleY=0,scaleZ=0;
  for(let rowIndex=multiplyProjectDotRows[multiplyProjectDotIndex];rowIndex<multiplyProjectDotRows[multiplyProjectDotIndex+1];rowIndex++){
   const multiplyProjectDotFirst=rowIndex*multiplyProjectDotStride,multiplyProjectDotInnerIndex=3*multiplyProjectDotCols[rowIndex],coordXEntry=multiplyProjectDotCoordX[multiplyProjectDotInnerIndex],coordXEntry2=multiplyProjectDotCoordX[multiplyProjectDotInnerIndex+1],coordXEntry3=multiplyProjectDotCoordX[multiplyProjectDotInnerIndex+2];
   scaleX+=multiplyProjectDotVertex[multiplyProjectDotFirst]*coordXEntry+multiplyProjectDotVertex[multiplyProjectDotFirst+1]*coordXEntry2+multiplyProjectDotVertex[multiplyProjectDotFirst+2]*coordXEntry3;
   scaleY+=multiplyProjectDotVertex[multiplyProjectDotFirst+1]*coordXEntry+multiplyProjectDotVertex[multiplyProjectDotFirst+3]*coordXEntry2+multiplyProjectDotVertex[multiplyProjectDotFirst+4]*coordXEntry3;
   scaleZ+=multiplyProjectDotVertex[multiplyProjectDotFirst+2]*coordXEntry+multiplyProjectDotVertex[multiplyProjectDotFirst+4]*coordXEntry2+multiplyProjectDotVertex[multiplyProjectDotFirst+5]*coordXEntry3;
  }
  const multiplyProjectDotSecond=3*multiplyProjectDotIndex,multiplyProjectDotComponent=4*multiplyProjectDotIndex;if(multiplyProjectDotNormals&&multiplyProjectDotNormals[multiplyProjectDotComponent+3]){const multiplyProjectDotDifference=scaleX*multiplyProjectDotNormals[multiplyProjectDotComponent]+scaleY*multiplyProjectDotNormals[multiplyProjectDotComponent+1]+scaleZ*multiplyProjectDotNormals[multiplyProjectDotComponent+2];scaleX-=multiplyProjectDotDifference*multiplyProjectDotNormals[multiplyProjectDotComponent];scaleY-=multiplyProjectDotDifference*multiplyProjectDotNormals[multiplyProjectDotComponent+1];scaleZ-=multiplyProjectDotDifference*multiplyProjectDotNormals[multiplyProjectDotComponent+2];}multiplyProjectDotCoordY[multiplyProjectDotSecond]=scaleX;multiplyProjectDotCoordY[multiplyProjectDotSecond+1]=scaleY;multiplyProjectDotCoordY[multiplyProjectDotSecond+2]=scaleZ;multiplyProjectDotSum+=scaleX*multiplyProjectDotCoordX[multiplyProjectDotSecond]+scaleY*multiplyProjectDotCoordX[multiplyProjectDotSecond+1]+scaleZ*multiplyProjectDotCoordX[multiplyProjectDotSecond+2];
 }return multiplyProjectDotSum;
}
function project(projectCoordX,projectNormals){if(!projectNormals)return projectCoordX;for(let projectIndex=0;projectIndex<projectCoordX.length/3;projectIndex++){
 const projectFirst=4*projectIndex,projectInnerIndex=3*projectIndex;if(!projectNormals[projectFirst+3])continue;
 const projectDifference=projectCoordX[projectInnerIndex]*projectNormals[projectFirst]+projectCoordX[projectInnerIndex+1]*projectNormals[projectFirst+1]+projectCoordX[projectInnerIndex+2]*projectNormals[projectFirst+2];
 projectCoordX[projectInnerIndex]-=projectDifference*projectNormals[projectFirst];projectCoordX[projectInnerIndex+1]-=projectDifference*projectNormals[projectFirst+1];projectCoordX[projectInnerIndex+2]-=projectDifference*projectNormals[projectFirst+2];
}return projectCoordX;}
function makePreconditioner(preconditionerA,preconditionerWorkspace){
 const preconditionerElementCount=preconditionerA.rows.length-1,workspaceInverse=preconditionerWorkspace.inverse,preconditionerSample=preconditionerA.stride||6;
 for(let elementIndex=0;elementIndex<preconditionerElementCount;elementIndex++){
  let preconditionerAt=-1;for(let rowIndex=preconditionerA.rows[elementIndex];rowIndex<preconditionerA.rows[elementIndex+1];rowIndex++)if(preconditionerA.cols[rowIndex]===elementIndex){preconditionerAt=preconditionerSample*rowIndex;break;}
  if(preconditionerAt<0)throw Error('CPU preconditioner: missing diagonal');
  const aValues=preconditionerA.values,vertexEntry=aValues[preconditionerAt],vertexEntry2=aValues[preconditionerAt+1],vertexEntry3=aValues[preconditionerAt+2],vertexEntry4=aValues[preconditionerAt+3],vertexEntry5=aValues[preconditionerAt+4],vertexEntry6=aValues[preconditionerAt+5],determinant=vertexEntry*(vertexEntry4*vertexEntry6-vertexEntry5*vertexEntry5)-vertexEntry2*(vertexEntry2*vertexEntry6-vertexEntry3*vertexEntry5)+vertexEntry3*(vertexEntry2*vertexEntry5-vertexEntry3*vertexEntry4);
  if(!(vertexEntry>0&&vertexEntry*vertexEntry4-vertexEntry2*vertexEntry2>0&&determinant>0))throw Error('CPU preconditioner: non-SPD principal block');
  workspaceInverse.set([(vertexEntry4*vertexEntry6-vertexEntry5*vertexEntry5)/determinant,(vertexEntry3*vertexEntry5-vertexEntry2*vertexEntry6)/determinant,(vertexEntry2*vertexEntry5-vertexEntry3*vertexEntry4)/determinant,(vertexEntry*vertexEntry6-vertexEntry3*vertexEntry3)/determinant,(vertexEntry2*vertexEntry3-vertexEntry*vertexEntry5)/determinant,(vertexEntry*vertexEntry4-vertexEntry2*vertexEntry2)/determinant],6*elementIndex);
 }
 return (blockPcgResult,blockPcgCoordZ)=>{for(let elementIndex=0;elementIndex<preconditionerElementCount;elementIndex++){
  const blockPcgInnerIndex=3*elementIndex,blockPcgComponentIndex=6*elementIndex,resultEntry=blockPcgResult[blockPcgInnerIndex],resultEntry2=blockPcgResult[blockPcgInnerIndex+1],resultEntry3=blockPcgResult[blockPcgInnerIndex+2];
  blockPcgCoordZ[blockPcgInnerIndex]=workspaceInverse[blockPcgComponentIndex]*resultEntry+workspaceInverse[blockPcgComponentIndex+1]*resultEntry2+workspaceInverse[blockPcgComponentIndex+2]*resultEntry3;
  blockPcgCoordZ[blockPcgInnerIndex+1]=workspaceInverse[blockPcgComponentIndex+1]*resultEntry+workspaceInverse[blockPcgComponentIndex+3]*resultEntry2+workspaceInverse[blockPcgComponentIndex+4]*resultEntry3;
  blockPcgCoordZ[blockPcgInnerIndex+2]=workspaceInverse[blockPcgComponentIndex+2]*resultEntry+workspaceInverse[blockPcgComponentIndex+4]*resultEntry2+workspaceInverse[blockPcgComponentIndex+5]*resultEntry3;
 }return blockPcgCoordZ;};
}
export function createCPUWorkspace(cPUWorkspaceElementCount){return {x:new Float64Array(3*cPUWorkspaceElementCount),r:new Float64Array(3*cPUWorkspaceElementCount),ap:new Float64Array(3*cPUWorkspaceElementCount),z:new Float64Array(3*cPUWorkspaceElementCount),p:new Float64Array(3*cPUWorkspaceElementCount),inverse:new Float64Array(6*cPUWorkspaceElementCount)};}
 
function projectDot(projectDotCoordX,projectDotResult,projectDotNormals){
 let projectDotSum=0;for(let coordXIndex=0;coordXIndex<projectDotCoordX.length;coordXIndex+=3){let coordXEntry=projectDotCoordX[coordXIndex],coordXEntry2=projectDotCoordX[coordXIndex+1],coordXEntry3=projectDotCoordX[coordXIndex+2];
  const projectDotInnerIndex=4*(coordXIndex/3);if(projectDotNormals?.[projectDotInnerIndex+3]){const projectDotDifference=coordXEntry*projectDotNormals[projectDotInnerIndex]+coordXEntry2*projectDotNormals[projectDotInnerIndex+1]+coordXEntry3*projectDotNormals[projectDotInnerIndex+2];coordXEntry-=projectDotDifference*projectDotNormals[projectDotInnerIndex];coordXEntry2-=projectDotDifference*projectDotNormals[projectDotInnerIndex+1];coordXEntry3-=projectDotDifference*projectDotNormals[projectDotInnerIndex+2];projectDotCoordX[coordXIndex]=coordXEntry;projectDotCoordX[coordXIndex+1]=coordXEntry2;projectDotCoordX[coordXIndex+2]=coordXEntry3;}
  projectDotSum+=coordXEntry*projectDotResult[coordXIndex]+coordXEntry2*projectDotResult[coordXIndex+1]+coordXEntry3*projectDotResult[coordXIndex+2];
 }return projectDotSum;
}
export function solveCPUBlockPCG(solveCPUBlockPCGA,solveCPUBlockPCGSecond,solveCPUBlockPCGInitial,{workspace:solveCPUBlockPCGWorkspace=createCPUWorkspace(solveCPUBlockPCGA.rows.length-1),normals:solveCPUBlockPCGNormals=null,maxIterations:solveCPUBlockPCGMaxIterations=POLICY.maxIterations,relativeTolerance:solveCPUBlockPCGRelativeTolerance=POLICY.relativeTolerance,absoluteTolerance:solveCPUBlockPCGAbsoluteTolerance=POLICY.absoluteTolerance,residualThreshold:solveCPUBlockPCGResidualThreshold=null}={}){
 const startOffset=performance.now();
 const preconditioner=makePreconditioner(solveCPUBlockPCGA,solveCPUBlockPCGWorkspace),solveCPUBlockPCGFactorMs=performance.now()-startOffset;
 const {x:solveCPUBlockPCGCoordX,r:solveCPUBlockPCGResult,ap:solveCPUBlockPCGAp,z:solveCPUBlockPCGCoordZ,p:solveCPUBlockPCGPoint}=solveCPUBlockPCGWorkspace;solveCPUBlockPCGCoordX.set(solveCPUBlockPCGInitial);solveCPUBlockPCGResult.set(solveCPUBlockPCGSecond);
 multiply(solveCPUBlockPCGA,solveCPUBlockPCGCoordX,solveCPUBlockPCGAp);for(let resultIndex=0;resultIndex<solveCPUBlockPCGResult.length;resultIndex++)solveCPUBlockPCGResult[resultIndex]-=solveCPUBlockPCGAp[resultIndex];project(solveCPUBlockPCGResult,solveCPUBlockPCGNormals);
 preconditioner(solveCPUBlockPCGResult,solveCPUBlockPCGCoordZ);let solveCPUBlockPCGRho=projectDot(solveCPUBlockPCGCoordZ,solveCPUBlockPCGResult,solveCPUBlockPCGNormals);solveCPUBlockPCGPoint.set(solveCPUBlockPCGCoordZ);
 const solveCPUBlockPCGInitialRho=solveCPUBlockPCGRho;
 let solveCPUBlockPCGThreshold=solveCPUBlockPCGResidualThreshold??Math.max(solveCPUBlockPCGAbsoluteTolerance,solveCPUBlockPCGRho*solveCPUBlockPCGRelativeTolerance),solveCPUBlockPCGIterations=0,solveCPUBlockPCGStatus=0;
 if(!Number.isFinite(solveCPUBlockPCGRho)||solveCPUBlockPCGRho<0)throw Error('Invalid CPU PCG residual');
 while(solveCPUBlockPCGIterations<solveCPUBlockPCGMaxIterations&&solveCPUBlockPCGRho>solveCPUBlockPCGThreshold){
  const solveCPUBlockPCGDenominator=multiplyProjectDot(solveCPUBlockPCGA,solveCPUBlockPCGPoint,solveCPUBlockPCGAp,solveCPUBlockPCGNormals);
  if(!(solveCPUBlockPCGDenominator>0)||!Number.isFinite(solveCPUBlockPCGDenominator)){solveCPUBlockPCGStatus=2;break;}
  const blendAmount=solveCPUBlockPCGRho/solveCPUBlockPCGDenominator;for(let coordXIndex=0,coordXIndex2=0;coordXIndex<solveCPUBlockPCGCoordX.length;coordXIndex+=3,coordXIndex2+=4){solveCPUBlockPCGCoordX[coordXIndex]+=blendAmount*solveCPUBlockPCGPoint[coordXIndex];solveCPUBlockPCGResult[coordXIndex]-=blendAmount*solveCPUBlockPCGAp[coordXIndex];solveCPUBlockPCGCoordX[coordXIndex+1]+=blendAmount*solveCPUBlockPCGPoint[coordXIndex+1];solveCPUBlockPCGResult[coordXIndex+1]-=blendAmount*solveCPUBlockPCGAp[coordXIndex+1];solveCPUBlockPCGCoordX[coordXIndex+2]+=blendAmount*solveCPUBlockPCGPoint[coordXIndex+2];solveCPUBlockPCGResult[coordXIndex+2]-=blendAmount*solveCPUBlockPCGAp[coordXIndex+2];if(solveCPUBlockPCGNormals&&solveCPUBlockPCGNormals[coordXIndex2+3]){const solveCPUBlockPCGDifference=solveCPUBlockPCGResult[coordXIndex]*solveCPUBlockPCGNormals[coordXIndex2]+solveCPUBlockPCGResult[coordXIndex+1]*solveCPUBlockPCGNormals[coordXIndex2+1]+solveCPUBlockPCGResult[coordXIndex+2]*solveCPUBlockPCGNormals[coordXIndex2+2];solveCPUBlockPCGResult[coordXIndex]-=solveCPUBlockPCGDifference*solveCPUBlockPCGNormals[coordXIndex2];solveCPUBlockPCGResult[coordXIndex+1]-=solveCPUBlockPCGDifference*solveCPUBlockPCGNormals[coordXIndex2+1];solveCPUBlockPCGResult[coordXIndex+2]-=solveCPUBlockPCGDifference*solveCPUBlockPCGNormals[coordXIndex2+2];}}
  preconditioner(solveCPUBlockPCGResult,solveCPUBlockPCGCoordZ);const solveCPUBlockPCGNext=projectDot(solveCPUBlockPCGCoordZ,solveCPUBlockPCGResult,solveCPUBlockPCGNormals);if(!Number.isFinite(solveCPUBlockPCGNext)||solveCPUBlockPCGNext<0)throw Error('CPU PCG breakdown');
  const solveCPUBlockPCGBeta=solveCPUBlockPCGNext/solveCPUBlockPCGRho;for(let pointIndex=0,pointIndex2=0;pointIndex<solveCPUBlockPCGPoint.length;pointIndex+=3,pointIndex2+=4){solveCPUBlockPCGPoint[pointIndex]=solveCPUBlockPCGCoordZ[pointIndex]+solveCPUBlockPCGBeta*solveCPUBlockPCGPoint[pointIndex];solveCPUBlockPCGPoint[pointIndex+1]=solveCPUBlockPCGCoordZ[pointIndex+1]+solveCPUBlockPCGBeta*solveCPUBlockPCGPoint[pointIndex+1];solveCPUBlockPCGPoint[pointIndex+2]=solveCPUBlockPCGCoordZ[pointIndex+2]+solveCPUBlockPCGBeta*solveCPUBlockPCGPoint[pointIndex+2];if(solveCPUBlockPCGNormals&&solveCPUBlockPCGNormals[pointIndex2+3]){const solveCPUBlockPCGDifference=solveCPUBlockPCGPoint[pointIndex]*solveCPUBlockPCGNormals[pointIndex2]+solveCPUBlockPCGPoint[pointIndex+1]*solveCPUBlockPCGNormals[pointIndex2+1]+solveCPUBlockPCGPoint[pointIndex+2]*solveCPUBlockPCGNormals[pointIndex2+2];solveCPUBlockPCGPoint[pointIndex]-=solveCPUBlockPCGDifference*solveCPUBlockPCGNormals[pointIndex2];solveCPUBlockPCGPoint[pointIndex+1]-=solveCPUBlockPCGDifference*solveCPUBlockPCGNormals[pointIndex2+1];solveCPUBlockPCGPoint[pointIndex+2]-=solveCPUBlockPCGDifference*solveCPUBlockPCGNormals[pointIndex2+2];}}solveCPUBlockPCGRho=solveCPUBlockPCGNext;solveCPUBlockPCGIterations++;
 }
 if(solveCPUBlockPCGRho<=solveCPUBlockPCGThreshold)solveCPUBlockPCGStatus=1;
 return {x:solveCPUBlockPCGCoordX,rho:solveCPUBlockPCGRho,initialRho:solveCPUBlockPCGInitialRho,threshold:solveCPUBlockPCGThreshold,iterations:solveCPUBlockPCGIterations,status:solveCPUBlockPCGStatus,factorMs:solveCPUBlockPCGFactorMs,totalMs:performance.now()-startOffset};
}
