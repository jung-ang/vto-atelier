try{
 await import('./cpu-main.js');
}catch(caughtFailure){console.error(caughtFailure);const errorControl=document.getElementById('error');if(errorControl)errorControl.textContent=caughtFailure.message;else document.body.textContent='실행 실패: '+caughtFailure.message;}
