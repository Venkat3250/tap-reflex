// ---------------- CRAZYGAMES SAFE WRAPPER ----------------
window.CrazyGames = window.CrazyGames || {};

function requestAd(type = "midgame", onFinish = null) {
  try {

    if (!window.CrazyGames?.SDK?.ad) {
      if(onFinish) onFinish();
      return;
    }

    window.CrazyGames.SDK.ad.requestAd(type, {

      adStarted: () => {
        isPaused = true;
        if(bgMusic) bgMusic.pause();
      },

      adFinished: () => {
        isPaused = false;
        if(bgMusic && musicStarted) bgMusic.resume();
        if(onFinish) onFinish();
      },

      adError: () => {
        isPaused = false;
        if(bgMusic && musicStarted) bgMusic.resume();
        if(onFinish) onFinish();
      }
    });

  } catch(e) {
    if(onFinish) onFinish();
  }
}

// ---------------- PHASER CONFIG ----------------
const config = {
  type: Phaser.AUTO,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: window.innerWidth,
    height: window.innerHeight
  },
  backgroundColor: "#000",
  scene: { preload, create }
};

new Phaser.Game(config);

// ---------------- GLOBALS ----------------
let circle, timerText, levelText, scoreText;
let pauseOverlay, pauseBox, soundBtn;

let creatureGroup, leftEye, rightEye, mouth;

let bgMusic, tapSound;
let musicStarted = false;

let isPaused = false;
let isLevelEnding = false;
let canTap = false;

let level = 1;
let timeLeft = 60;
let hits = 0;
let targetHits = 5;
let score = 0;
let greenDuration = 260;

// ---------------- PRELOAD ----------------
function preload() {
  this.load.audio("bgm","assets/bgm.mp3");
  this.load.audio("tap","assets/sup.mp3");
}

// ---------------- CREATE ----------------
function create() {

  const scene = this;
  const cx = scene.scale.width/2;
  const cy = scene.scale.height/2;

  // UI
  levelText = scene.add.text(20,20,"",{fontSize:"20px",fill:"#ffd700"});
  timerText = scene.add.text(scene.scale.width-170,20,"",{fontSize:"20px",fill:"#fff"});
  scoreText = scene.add.text(20,60,"",{fontSize:"18px",fill:"#0f0"});

  // Circle
  circle = scene.add.circle(cx,cy,150,0xff0000).setInteractive();

  // Audio
  bgMusic = scene.sound.add("bgm",{loop:true,volume:0.4});
  tapSound = scene.sound.add("tap",{volume:0.3});

  // Creature
  createCreature(scene);

  // Pause button
  const pauseBtn = scene.add.text(scene.scale.width-60,70,"⏸",
    {fontSize:"28px",fill:"#fff"}).setInteractive();

  pauseBtn.on("pointerdown",togglePause);

  // Tap logic
  circle.on("pointerdown",()=>{

    if(isPaused || isLevelEnding) return;

    if(!musicStarted){
      bgMusic.play();
      musicStarted = true;
    }

    if(canTap){

      hits++;
      score++;
      tapSound.play();

      canTap = false;
      circle.setFillStyle(0xff0000);
      updateUI();

    } else {

      wrongTapReaction(scene);
    }
  });

  // Timer
  scene.time.addEvent({
    delay:1000,
    loop:true,
    callback:()=>{

      if(isPaused || isLevelEnding) return;

      timeLeft = Math.max(0,timeLeft-1);
      updateUI();

      if(timeLeft<=0){
        endLevel(scene);
      }
    }
  });

  createPauseUI(scene);
  startLevel();
  greenLoop(scene);
  drawBorder(scene);
}

// ---------------- BORDER ----------------
function drawBorder(scene){
  const g = scene.add.graphics();
  g.lineStyle(4,0x00ffcc,1);
  g.strokeRect(6,6,scene.scale.width-12,scene.scale.height-12);
}

// ---------------- LEVEL ----------------
function startLevel(){

  isPaused = false;
  isLevelEnding = false;

  hits = 0;
  score = 0;

  greenDuration = Math.max(120,260-(level*10));

  targetHits = 5 + ((level-1)*5);
  timeLeft   = 40 + ((level-1)*10);

  updateUI();
}

// ---------------- GREEN LOOP ----------------
function greenLoop(scene){

  if(isLevelEnding) return;

  scene.time.delayedCall(
    Phaser.Math.Between(600,2000),
    ()=>{

      if(isPaused || isLevelEnding){
        greenLoop(scene);
        return;
      }

      canTap = true;
      circle.setFillStyle(0x00ff00);

      scene.time.delayedCall(greenDuration,()=>{

        if(isPaused || isLevelEnding){
          greenLoop(scene);
          return;
        }

        canTap = false;
        circle.setFillStyle(0xff0000);
        greenLoop(scene);
      });
    }
  );
}

// ---------------- CREATURE ----------------
function createCreature(scene){

  creatureGroup = scene.add.container(scene.scale.width/2,100);

  const rope = scene.add.rectangle(0,-52,5,80,0xffffff);
  const body = scene.add.circle(0,3,28,0x8888ff);

  leftEye  = scene.add.ellipse(-7,-5,6,10,0x8888ff);
  rightEye = scene.add.ellipse( 7,-5,6,10,0x8888ff);

  mouth = scene.add.arc(0,8,8,0,180,false,0x000000);

  creatureGroup.add([rope,body,leftEye,rightEye,mouth]);

  scene.tweens.add({
    targets: creatureGroup,
    angle:{from:-3,to:3},
    duration:2000,
    yoyo:true,
    repeat:-1
  });
}

function wrongTapReaction(scene){

  leftEye.setFillStyle(0x000000);
  rightEye.setFillStyle(0x000000);

  scene.tweens.add({
    targets:[leftEye,rightEye],
    scaleY:2.2,
    scaleX:1.3,
    duration:120,
    yoyo:true,
    hold:180,
    onComplete:()=>{
      leftEye.scaleY = 0.2;
      rightEye.scaleY = 0.2;
      leftEye.setFillStyle(0x8888ff);
      rightEye.setFillStyle(0x8888ff);
    }
  });

  mouth.setEndAngle(360);

  scene.time.delayedCall(300,()=>{
    mouth.setEndAngle(180);
  });
}

// ---------------- PAUSE UI ----------------
function createPauseUI(scene){

  pauseOverlay = scene.add.rectangle(
    scene.scale.width/2,
    scene.scale.height/2,
    scene.scale.width,
    scene.scale.height,
    0x000000,0.7
  ).setVisible(false);

  const resume = createBtn(scene,0,-60,"RESUME");
  const restart = createBtn(scene,0,0,"RESTART");
  soundBtn = createBtn(scene,0,60,"SOUND ON");

  pauseBox = scene.add.container(
    scene.scale.width/2,
    scene.scale.height/2,
    [resume,restart,soundBtn]
  ).setVisible(false);

  resume.on("pointerdown",togglePause);
  restart.on("pointerdown",()=>location.reload());

  soundBtn.on("pointerdown",()=>{
    scene.sound.mute=!scene.sound.mute;
    soundBtn.list[1].setText(scene.sound.mute?"SOUND OFF":"SOUND ON");
  });
}

function createBtn(scene,x,y,text){
  const bg = scene.add.rectangle(0,0,220,60,0x333);
  const label = scene.add.text(0,0,text,{fontSize:"22px"}).setOrigin(0.5);
  return scene.add.container(x,y,[bg,label]).setSize(220,60).setInteractive();
}

function togglePause(){
  isPaused=!isPaused;
  pauseOverlay.setVisible(isPaused);
  pauseBox.setVisible(isPaused);
}

// ---------------- LEVEL END ----------------
function endLevel(scene){

  if(isLevelEnding) return;

  isLevelEnding=true;

  requestAd("midgame");

  const cleared = hits>=targetHits;

  const overlay = scene.add.rectangle(
    scene.scale.width/2,
    scene.scale.height/2,
    scene.scale.width,
    scene.scale.height,
    0x000000,0.8
  );

  const text = scene.add.text(
    scene.scale.width/2,
    scene.scale.height/2-80,
    cleared?"LEVEL CLEARED":"LEVEL FAILED",
    {fontSize:"32px",fill:"#fff"}
  ).setOrigin(0.5);

  const btn = scene.add.text(
    scene.scale.width/2,
    scene.scale.height/2+60,
    cleared?"NEXT":"RETRY",
    {fontSize:"26px",backgroundColor:"#333",padding:10}
  ).setOrigin(0.5).setInteractive();

  btn.on("pointerdown",()=>{
    overlay.destroy();
    text.destroy();
    btn.destroy();

    if(cleared) level++;

    startLevel();
    greenLoop(scene);
  });

  // 🎁 REWARD ADS
  if(!cleared){

    const rewardContainer = scene.add.container(0,0);
    const baseY = scene.scale.height/2+140;
    const centerX = scene.scale.width/2;

    function createRewardBtn(x,seconds,ads){

      const c = scene.add.circle(x,baseY,28,0x1e1e1e)
        .setStrokeStyle(2,0x00ffcc)
        .setInteractive();

        const p = scene.add.triangle(x+2, baseY, 0, -10, 0, 17, 25, 2, 0xffffff);      const t = scene.add.text(x,baseY+18,`+${seconds}s`,
        {fontSize:"14px",fill:"#00ffcc"}).setOrigin(0.5);

      const a = scene.add.text(x,baseY-40,
        ads===2?"2 ADS":"AD",
        {fontSize:"11px",fill:"#fff"}).setOrigin(0.5);

      rewardContainer.add([c,p,t,a]);

      c.on("pointerdown",()=>{

        if(ads===1){

          requestAd("rewarded",()=>{
            timeLeft+=seconds;
            cleanup();
          });

        } else {

          requestAd("rewarded",()=>{
            requestAd("rewarded",()=>{
              timeLeft+=seconds;
              cleanup();
            });
          });
        }
      });
    }

    function cleanup(){

      overlay.destroy();
      text.destroy();
      btn.destroy();
      rewardContainer.destroy();

      isLevelEnding=false;
      isPaused=false;

      greenLoop(scene);
      updateUI();
    }

    createRewardBtn(centerX-100,5,1);
    createRewardBtn(centerX,10,1);
    createRewardBtn(centerX+100,30,2);
  }
}

// ---------------- UI ----------------
function updateUI(){
  levelText.setText("Level: "+level);
  timerText.setText("Time: "+timeLeft);
  scoreText.setText("Score: "+score+" / "+targetHits);
}
