const videoElement = document.getElementById('video');
const canvasElement = document.getElementById('output');
const canvasCtx = canvasElement.getContext('2d');
const startBtn = document.getElementById('startBtn');
const exerciseSelect = document.getElementById('exercise');
const guidanceText = document.getElementById('guidance');

let isStarted = false;
let currentExercise = exerciseSelect.value;
exerciseSelect.addEventListener('change',()=>{ currentExercise=exerciseSelect.value; resetCounters(); });
startBtn.addEventListener('click',()=>{ isStarted=true; resetCounters(); speak("Start your exercise"); });

const audio = new Audio("https://www.soundjay.com/button/beep-07.mp3");
let reps = { right:0, left:0 };
let state = { right:"down", left:"down" };
const angleHistory = {};

function resetCounters(){
  reps.right=0; reps.left=0;
  state.right="down"; state.left="down";
  document.getElementById('repsRight').innerText=reps.right;
  document.getElementById('repsLeft').innerText=reps.left;
  guidanceText.innerText="-";
}

function smoothAngle(name,angle){
  if(!angleHistory[name]) angleHistory[name]=angle;
  let sm=angleHistory[name]*0.8+angle*0.2;
  angleHistory[name]=sm; return sm;
}

function calculateAngle(a,b,c){
  const rad=Math.atan2(c.y-b.y,c.x-b.x)-Math.atan2(a.y-b.y,a.x-b.x);
  let angle=Math.abs(rad*180/Math.PI);
  return angle>180?360-angle:angle;
}

// Voice Feedback
function speak(text){
  const utter = new SpeechSynthesisUtterance(text);
  window.speechSynthesis.speak(utter);
}

// Confetti Effect
function confettiBurst(x,y){
  for(let i=0;i<30;i++){
    const particle=document.createElement('div');
    particle.style.position='absolute';
    particle.style.width='5px'; particle.style.height='5px';
    particle.style.background=['#ff0','#0f0','#0ff','#f0f','#f90'][Math.floor(Math.random()*5)];
    particle.style.left=x+'px'; particle.style.top=y+'px';
    particle.style.borderRadius='50%'; particle.style.opacity=1;
    document.body.appendChild(particle);
    gsap.to(particle,{x:(Math.random()-0.5)*100, y:(Math.random()-0.5)*100, opacity:0, duration:1, onComplete:()=>particle.remove()});
  }
}

// Draw limb line with gradient + glow
function drawLimb(a,b,color1,color2){
  const grad=canvasCtx.createLinearGradient(a.x*640,a.y*480,b.x*640,b.y*480);
  grad.addColorStop(0,color1); grad.addColorStop(1,color2);
  canvasCtx.lineWidth=10; canvasCtx.shadowColor=color1; canvasCtx.shadowBlur=15;
  canvasCtx.strokeStyle=grad;
  canvasCtx.beginPath();
  canvasCtx.moveTo(a.x*640,a.y*480);
  canvasCtx.lineTo(b.x*640,b.y*480); canvasCtx.stroke();
  canvasCtx.shadowBlur=0;
}

// Exercise logic
function processExercise(lm,side){
  let angle=0, guidance="-";
  let s,e,h,k,a; // keypoints

  if(currentExercise==="armRaise"){
    // shoulder-elbow-hip
    if(side==="right"){ s=lm[12]; e=lm[14]; h=lm[24]; }
    else { s=lm[11]; e=lm[13]; h=lm[23]; }
    angle=smoothAngle(side+"ArmRaise",calculateAngle(e,s,h));
    drawLimb(s,e,angle<60?'#0f0':angle<140?'#ff0':'#f00','#0ff');
    if(state[side]==="down" && angle<60) state[side]="up";
    else if(state[side]==="up" && angle>140){ state[side]="down"; reps[side]++; audio.play(); confettiBurst(e.x*640,e.y*480); speak("Good job"); }
    guidance=(angle<60)?"Raise your arms":(angle>140)?"Lower your arms":"Good posture";
  }

  if(currentExercise==="bicepCurl"){
    // shoulder-elbow-wrist
    if(side==="right"){ s=lm[12]; e=lm[14]; w=lm[16]; }
    else { s=lm[11]; e=lm[13]; w=lm[15]; }
    angle=smoothAngle(side+"BicepCurl",calculateAngle(s,e,w));
    drawLimb(s,e,angle<40?'#0f0':angle<160?'#ff0':'#f00','#0ff');
    if(state[side]==="down" && angle<40) state[side]="up";
    else if(state[side]==="up" && angle>160){ state[side]="down"; reps[side]++; audio.play(); confettiBurst(e.x*640,e.y*480); speak("Nice curl"); }
    guidance=(angle<40)?"Curl up":(angle>160)?"Extend down":"Keep control";
  }

  if(currentExercise==="squat"){
    // hip-knee-ankle
    if(side==="right"){ h=lm[24]; k=lm[26]; a=lm[28]; }
    else { h=lm[23]; k=lm[25]; a=lm[27]; }
    angle=smoothAngle(side+"Squat",calculateAngle(h,k,a));
    drawLimb(h,k,angle<90?'#0f0':angle<150?'#ff0':'#f00','#0ff');
    if(state[side]==="down" && angle<90) state[side]="up";
    else if(state[side]==="up" && angle>150){ state[side]="down"; reps[side]++; audio.play(); confettiBurst(k.x*640,k.y*480); speak("Great squat"); }
    guidance=(angle<90)?"Go lower":(angle>150)?"Stand tall":"Hold steady";
  }

  if(currentExercise==="lunge"){
    // hip-knee-ankle (like squat but one leg)
    if(side==="right"){ h=lm[24]; k=lm[26]; a=lm[28]; }
    else { h=lm[23]; k=lm[25]; a=lm[27]; }
    angle=smoothAngle(side+"Lunge",calculateAngle(h,k,a));
    drawLimb(h,k,angle<90?'#0f0':angle<150?'#ff0':'#f00','#0ff');
    if(state[side]==="down" && angle<90) state[side]="up";
    else if(state[side]==="up" && angle>150){ state[side]="down"; reps[side]++; audio.play(); confettiBurst(k.x*640,k.y*480); speak("Good lunge"); }
    guidance=(angle<90)?"Go deeper":(angle>150)?"Step up":"Hold position";
  }

  return guidance;
}

// Mediapipe Pose
const pose = new Pose({locateFile:(file)=>`https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.4/${file}`});
pose.setOptions({modelComplexity:1,smoothLandmarks:true,enableSegmentation:false,minDetectionConfidence:0.5,minTrackingConfidence:0.5});

pose.onResults(results=>{
  if(!isStarted) return;
  canvasCtx.save();
  canvasCtx.clearRect(0,0,canvasElement.width,canvasElement.height);
  canvasCtx.drawImage(results.image,0,0,canvasElement.width,canvasElement.height);

  if(results.poseLandmarks){
    const lm = results.poseLandmarks;
    let gR=processExercise(lm,"right");
    let gL=processExercise(lm,"left");

    document.getElementById('repsRight').innerText=reps.right;
    document.getElementById('repsLeft').innerText=reps.left;
    guidanceText.innerText=gR || gL;
  }
  canvasCtx.restore();
});

const camera=new Camera(videoElement,{onFrame:async()=>{await pose.send({image:videoElement});},width:640,height:480});
camera.start();

