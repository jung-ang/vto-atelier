import {analyzeFit} from './math.js';
self.onmessage=({data:workerData})=>{try{const computedResult=analyzeFit(workerData);self.postMessage({result:computedResult},[computedResult.values.buffer]);}catch(caughtFailure){self.postMessage({error:caughtFailure.message});}};
