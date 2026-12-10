 
 
 
 
 
export const REAL_PCG_POLICY=Object.freeze({workgroupSize:64,maxIterations:50,relativeTolerance:1e-7,absoluteTolerance:1e-18,sourceStiffnessScale:.001});
export function realPCGPolicy(realPCGPolicySource,{positionTolerance:realPCGPolicyPositionTolerance=0,relativeTolerance:realPCGPolicyRelativeTolerance}={}){
 return {integrator:'bdf2',maxIterations:realPCGPolicySource?.finishMode===0?realPCGPolicySource.cgIterations:realPCGPolicySource?.finishMode===1?1001:REAL_PCG_POLICY.maxIterations,relativeTolerance:realPCGPolicyRelativeTolerance??(realPCGPolicySource?.finishMode===1?Math.max(REAL_PCG_POLICY.relativeTolerance,realPCGPolicySource.givenResidual):REAL_PCG_POLICY.relativeTolerance),positionTolerance:realPCGPolicyPositionTolerance};
}
