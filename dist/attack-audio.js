const attackAudio = (() => {
  // Layers specify start time, duration, pitch sweep, amplitude, and texture.
  const recipes = {
    blade: [[0,.13,1250,450,.29,'air'],[.035,.18,940,660,.25,'metal']],
    daggers: [[0,.075,2300,780,.28,'air'],[.022,.09,1900,1100,.21,'metal'],[.054,.08,2600,1300,.16,'air']],
    charge: [[0,.13,145,57,.33,'tone'],[.03,.18,550,200,.18,'air'],[.06,.19,710,430,.20,'metal']],
    heavy: [[0,.2,1000,270,.28,'air'],[.055,.21,185,61,.36,'metal']],
    stomp: [[0,.27,97,33,.42,'tone'],[.018,.32,270,82,.31,'air']],
    bow: [[0,.10,470,160,.26,'metal'],[.012,.105,2050,510,.20,'air']],
    tower: [[0,.12,310,94,.26,'metal'],[.025,.14,1450,380,.17,'air']],
    volley: [[0,.084,690,290,.25,'metal'],[.008,.08,2400,890,.19,'air'],[.039,.095,880,380,.23,'metal'],[.048,.09,2100,730,.16,'air']],
    fire: [[0,.27,160,59,.28,'tone'],[0,.28,580,1530,.37,'air'],[.07,.18,350,110,.16,'metal']],
    heal: [[0,.21,523,529,.20,'tone'],[.045,.23,659,665,.18,'tone'],[.085,.26,784,789,.14,'tone']],
    song: [[0,.18,330,320,.22,'metal'],[.048,.19,392,383,.19,'metal'],[.09,.23,494,483,.18,'metal']],
    spear: [[0,.17,1700,280,.33,'air'],[.09,.19,410,145,.25,'metal'],[.10,.12,143,68,.19,'tone']]
  };
  const buffers=new Map();
  const lastSound=new Map();
  let audio;
  let mix;
  let volume=.55;

  function synthesize(layers){
    const rate=audio.sampleRate;
    const samples=Math.ceil(rate*Math.max(...layers.map(([start,duration])=>start+duration)));
    const buffer=audio.createBuffer(1,samples,rate);
    const data=buffer.getChannelData(0);
    for(const [start,duration,high,low,amplitude,texture] of layers){
      const count=Math.floor(duration*rate);
      const offset=Math.floor(start*rate);
      let phase=0;
      let softNoise=0;
      let lowerNoise=0;
      let seed=45+Math.round(high);
      for(let i=0;i<count;i++){
        const progress=i/count;
        const frequency=high*(low/high)**progress;
        phase+=2*Math.PI*frequency/rate;
        const envelope=Math.min(1,i/(rate*.006))*((1-progress)**2.1);
        let value=Math.sin(phase);
        if(texture==='air'){
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          const white=seed/2147483648-1;
          const coefficient=1-Math.exp(-2*Math.PI*frequency/rate);
          softNoise+=(white-softNoise)*coefficient;
          lowerNoise+=(white-lowerNoise)*coefficient*.28;
          value=(softNoise-lowerNoise)*3.8;
        }else if(texture==='metal'){
          value=value*.6+Math.sin(phase*2.37)*.26+Math.sin(phase*4.16)*.14;
        }
        data[offset+i]+=value*amplitude*envelope;
      }
    }
    return buffer;
  }
  function unlock(){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return Promise.resolve();
    if(!audio){
      try{audio=new Context();}catch{return Promise.resolve();}
      mix=audio.createGain();
      mix.gain.value=volume;
      const compressor=audio.createDynamicsCompressor();
      compressor.threshold.value=-13;
      mix.connect(compressor);
      compressor.connect(audio.destination);
    }
    return audio.state==='suspended'?audio.resume().catch(()=>{}):Promise.resolve();
  }
  function setVolume(level){
    volume=level;
    if(mix)mix.gain.setTargetAtTime(level,audio.currentTime,.025);
  }
  function play(kind,preview=false){
    if(audio?.state!=='running'||!volume||!recipes[kind])return;
    const time=audio.currentTime;
    // Identical simultaneous attacks share a voice instead of clipping the mix.
    if(!preview&&time-(lastSound.get(kind)??-Infinity)<.055)return;
    lastSound.set(kind,time);
    if(!buffers.has(kind))buffers.set(kind,synthesize(recipes[kind]));
    const source=audio.createBufferSource();
    source.buffer=buffers.get(kind);
    source.connect(mix);
    source.start();
  }
  return {unlock,setVolume,play};
})();
