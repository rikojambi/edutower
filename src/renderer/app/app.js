(function () {
  const statusText = document.getElementById('statusText');
  const versionText = document.getElementById('versionText');
  const btnFullscreen = document.getElementById('btnFullscreen');
  let phaserGame = null;
  let currentSessionId = null;
  let towersCache = [];
  let stagesCache = [];

  function setStatus(msg) { if (statusText) statusText.textContent = 'Status: ' + msg; }

  async function init() {
    try { if (window.api?.app?.getVersion) { const v = await window.api.app.getVersion(); if (versionText) versionText.textContent = 'v' + v; } } catch(e){}
    try { if (window.EdaAudio && window.EdaAudio.init) window.EdaAudio.init(); } catch(e){}
    if (btnFullscreen) {
      btnFullscreen.addEventListener('click', async () => {
        try {
          const isFs = await window.api.window.isFullscreen();
          const next = !isFs;
          await window.api.window.setFullscreen(next);
          btnFullscreen.textContent = next ? 'Exit Fullscreen' : 'Fullscreen';
        } catch(e){ setStatus('Gagal toggle fullscreen'); }
      });
    }
    document.getElementById('mainMenu')?.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button[data-action]');
      if (!btn) return;
      handleMenuAction(btn.getAttribute('data-action'));
    });
    setupQuestionModal();
    try { towersCache = await window.api?.db?.getTowers?.() || []; } catch(e){ towersCache = []; }
    try { stagesCache = await window.api?.db?.getStages?.() || []; } catch(e){ stagesCache = []; }
    startPhaser();
    setStatus('Siap');
  }

  function handleMenuAction(action) {
    if (action === 'play' || action === 'campaign') { startBattle(1, false); return; }
    if (action === 'quick') { showQuickBattle(); return; }
    if (action === 'teacher') { showSimplePanel('Teacher Dashboard', '<p>Mode guru: kelola soal (Question Bank), aset (Asset Manager). Data lokal di userData.</p>'); return; }
    if (action === 'questions') { showQuestionBankPanel(); return; }
    if (action === 'assets') { showSimplePanel('Asset Manager', '<p>Upload/replace aset (lanjutan). Saat ini gunakan default bundel.</p>'); return; }
    if (action === 'analytics') { showAnalyticsPanel(); return; }
    if (action === 'settings') { showSettingsPanel(); return; }
    if (action === 'classroom') { showSimplePanel('Classroom Battle', '<p>Mode tim bergantian (lanjutan). Untuk demo gunakan Quick Battle.</p>'); return; }
    if (action === 'endless') { startEndless(); return; }
    if (action === 'boss') { startBattle(5, false); return; }
    setStatus('Menu: ' + action);
  }

  function removeOverlay(){ const el=document.getElementById('edaOverlay'); if(el) el.remove(); }
  function showOverlay(html){
    removeOverlay();
    const d=document.createElement('div'); d.id='edaOverlay';
    d.style.cssText='position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;padding:16px;';
    d.innerHTML='<div style="max-width:1100px;width:100%;max-height:90vh;overflow:auto;background:#0f1733;border:1px solid #2a3a74;border-radius:16px;padding:18px;color:#e8eeff;">'+html+'<div style="margin-top:14px;text-align:right;"><button class="btn" id="edaOverlayClose">Tutup</button></div></div>';
    document.body.appendChild(d);
    document.getElementById('edaOverlayClose')?.addEventListener('click', removeOverlay);
    d.addEventListener('click',(e)=>{ if(e.target===d) removeOverlay(); });
  }
  function showSimplePanel(title, body){ showOverlay('<h2 style="font-family:Orbitron,sans-serif;margin:0 0 10px 0;">'+title+'</h2>'+body); }
  async function showQuickBattle(){
    let stages=[]; try{ stages = await window.api?.db?.getStages?.()||[]; }catch(e){}
    const opts = stages.map(s=>'<option value="'+s.number+'">'+s.number+'. '+s.name+'</option>').join('');
    showOverlay('<h2 style="font-family:Orbitron,sans-serif;margin:0 0 10px 0;">Quick Battle</h2>'+
      '<div style="margin-bottom:10px;">Pilih Stage:</div><select id="qbStage" style="padding:10px;font-size:16px;width:100%;max-width:400px;">'+(opts||'<option value="1">1. Training Ground</option>')+'</select>'+
      '<div style="margin-top:14px;"><button class="btn" id="qbStart">Mulai</button></div>');
    document.getElementById('qbStart')?.addEventListener('click', ()=>{
      const n = parseInt(document.getElementById('qbStage').value||'1',10);
      removeOverlay(); startBattle(n, false);
    });
  }
  async function showQuestionBankPanel(){
    let q=null; try{ q = await window.api?.db?.getRandomQuestion?.(); }catch(e){}
    const txt = q ? ('<b>Contoh soal acak:</b><div style="margin-top:8px;">'+(q.stem||'')+'</div>') : 'Belum ada soal.';
    showOverlay('<h2 style="font-family:Orbitron,sans-serif;margin:0 0 10px 0;">Question Bank</h2>'+
      '<p>Soal di SQLite (userData). Import Word/editor lanjutan bisa ditambahkan.</p>'+txt);
  }
  async function showAnalyticsPanel(){
    let rows=[]; try{ rows = await window.api?.db?.getAllResults?.()||[]; }catch(e){}
    let html = '<h2 style="font-family:Orbitron,sans-serif;margin:0 0 10px 0;">Learning Analytics</h2>';
    html += '<p>Total sesi tersimpan: <b>'+rows.length+'</b></p>';
    if(rows.length>0){
      html += '<table style="width:100%;border-collapse:collapse;font-size:14px;"><tr style="text-align:left;border-bottom:1px solid #2a3a74;"><th style="padding:6px;">ID</th><th>Mode</th><th>Stage</th><th>Score</th><th>✔</th><th>✘</th><th>Akurasi</th></tr>';
      rows.slice(0,50).forEach(r=>{
        html += '<tr style="border-bottom:1px solid rgba(255,255,255,0.08);"><td style="padding:6px;">'+r.id+'</td><td>'+(r.mode||'')+'</td><td>'+(r.stage_id||'-')+'</td><td>'+(r.score||0)+'</td><td>'+(r.correct_count||0)+'</td><td>'+(r.wrong_count||0)+'</td><td>'+(((r.accuracy||0)*100).toFixed(0))+'%</td></tr>';
      });
      html += '</table>';
    } else { html += '<p>Belum ada data. Mainkan beberapa battle terlebih dahulu.</p>'; }
    html += '<div style="margin-top:12px;"><button class="btn" id="exportCsvBtn">Export CSV</button></div>';
    showOverlay(html);
    document.getElementById('exportCsvBtn')?.addEventListener('click', ()=>exportResultsCsv(rows));
  }
  function exportResultsCsv(rows){
    if(!rows || rows.length===0){ alert('Tidak ada data untuk diexport.'); return; }
    const headers=['id','mode','stage_id','started_at','ended_at','score','correct_count','wrong_count','accuracy','coins_earned','enemies_killed','base_hp_left'];
    const lines=[headers.join(',')];
    rows.forEach(r=>{ lines.push(headers.map(h=>JSON.stringify(r[h]??'')).join(',')); });
    const blob=new Blob([lines.join('\n')],{type:'text/csv;charset=utf-8;'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='eda_results.csv'; a.click();
    URL.revokeObjectURL(a.href);
  }
  function showSettingsPanel(){
    const st = window.EdaAudio ? window.EdaAudio.getState() : {muted:false};
    showOverlay('<h2 style="font-family:Orbitron,sans-serif;margin:0 0 10px 0;">Settings</h2>'+
      '<p>Gunakan Fullscreen untuk IFP. Audio manager: <b>'+(st.muted?'Muted':'On (placeholder)')+'</b>.</p>'+
      '<div style="margin-top:10px;"><button class="btn" id="toggleMuteBtn">'+(st.muted?'Unmute':'Mute')+'</button></div>');
    document.getElementById('toggleMuteBtn')?.addEventListener('click', ()=>{
      if(window.EdaAudio){ const s=window.EdaAudio.getState(); window.EdaAudio.setMuted(!s.muted); removeOverlay(); showSettingsPanel(); }
    });
  }

  async function startBattle(stageNum, endless){
    try {
      if (window.api?.db?.createSession) {
        const session = await window.api.db.createSession(endless?'endless':'quick', endless?null:(stageNum||1));
        currentSessionId = session?.id || null;
      }
    } catch(e){ currentSessionId=null; }
    const scene = phaserGame?.scene?.getScene('BattleScene');
    if (scene) {
      phaserGame.scene.stop('MenuScene');
      phaserGame.scene.start('BattleScene', { sessionId: currentSessionId, stageNum: stageNum||1, towers: towersCache, endless: !!endless });
      setStatus(endless ? 'Endless Defense dimulai' : ('Battle Stage '+(stageNum||1)+' dimulai'));
    } else { setStatus('BattleScene belum siap'); }
  }
  async function startEndless(){ startBattle(1, true); }

  // Question modal
  let qResolver=null;
  let qTimerInterval=null;
  let qTimeLeft=15;
  function clearQTimer(){ if(qTimerInterval){ clearInterval(qTimerInterval); qTimerInterval=null; } }
  function setupQuestionModal(){
    const modal=document.getElementById('qModal');
    document.getElementById('qCloseBtn')?.addEventListener('click', ()=>{
      clearQTimer();
      hideQuestionModal();
      if(qResolver){ qResolver({answered:false,correct:false,timeout:true}); qResolver=null; }
      resumeBattleScene();
    });
    modal?.addEventListener('click',(e)=>{
      if(e.target===modal){
        clearQTimer();
        hideQuestionModal();
        if(qResolver){ qResolver({answered:false,correct:false,timeout:true}); qResolver=null; }
        resumeBattleScene();
      }
    });
  }
  function pauseBattleScene(){ try{ const s=phaserGame?.scene?.getScene('BattleScene'); if(s && s.scene && s.scene.isActive()) s.scene.pause(); }catch(e){} }
  function resumeBattleScene(){ try{ const s=phaserGame?.scene?.getScene('BattleScene'); if(s && s.scene && s.scene.isPaused()) s.scene.resume(); }catch(e){} }
  function hideQuestionModal(){ clearQTimer(); const m=document.getElementById('qModal'); m?.classList.remove('show'); m?.setAttribute('aria-hidden','true'); }
  function showQuestionModal(question){
    const modal=document.getElementById('qModal');
    const stemEl=document.getElementById('qStem'), optsEl=document.getElementById('qOptions'), fbEl=document.getElementById('qFeedback'), metaEl=document.getElementById('qMeta');
    fbEl.textContent=''; qTimeLeft=15;
    metaEl.textContent='Jawab dalam '+qTimeLeft+' detik. Benar = tembakan mengenai, waktu habis/salah = meleset.';
    stemEl.textContent=question?.stem||'(Tidak ada soal)';
    optsEl.innerHTML='';
    const options=question?.options||[];
    if(options.length===0){ optsEl.innerHTML='<div style="color:#a9b6e8">Tidak ada opsi.</div>'; }
    options.forEach((opt)=>{
      const b=document.createElement('button'); b.className='qopt'; b.textContent=opt.label+'. '+opt.content;
      b.addEventListener('click', async ()=>{
        clearQTimer();
        const correct=!!opt.is_correct;
        [...optsEl.querySelectorAll('.qopt')].forEach(btn=>btn.disabled=true);
        b.classList.add(correct?'correct':'wrong');
        fbEl.textContent=correct?'Benar! Tembakan diluncurkan.':'Salah! Tembakan meleset.';
        try{ if(window.EdaAudio) window.EdaAudio.playSfx(correct?'correct':'wrong'); }catch(e){}
        try{ if(window.api?.db?.logAnswer && currentSessionId){ await window.api.db.logAnswer({session_id:currentSessionId,question_id:question.id,question_type:question.type,is_correct:correct,time_taken_ms:(15-qTimeLeft)*1000,damage_dealt:correct?10:0}); } }catch(e){}
        setTimeout(()=>{
          hideQuestionModal(); resumeBattleScene();
          if(qResolver){ qResolver({answered:true,correct,questionId:question.id,timeout:false}); qResolver=null; }
        },550);
      });
      optsEl.appendChild(b);
    });
    modal.classList.add('show'); modal.setAttribute('aria-hidden','false');
    clearQTimer();
    qTimerInterval = setInterval(()=>{
      qTimeLeft--;
      if(qTimeLeft<=0){
        clearQTimer();
        [...optsEl.querySelectorAll('.qopt')].forEach(btn=>btn.disabled=true);
        fbEl.textContent='Waktu habis! Tembakan meleset.';
        metaEl.textContent='Waktu habis (0 detik).';
        try{ if(window.api?.db?.logAnswer && currentSessionId){ window.api.db.logAnswer({session_id:currentSessionId,question_id:question.id,question_type:question.type,is_correct:false,time_taken_ms:15000,damage_dealt:0}); } }catch(e){}
        setTimeout(()=>{
          hideQuestionModal(); resumeBattleScene();
          if(qResolver){ qResolver({answered:true,correct:false,timeout:true,questionId:question?.id}); qResolver=null; }
        },650);
        return;
      }
      metaEl.textContent='Sisa waktu: '+qTimeLeft+' detik. Jawab benar agar tembakan mengenai.';
    }, 1000);
  }
  async function askQuestion(){
    if(!window.api?.db?.getRandomQuestion) return {answered:true,correct:true};
    try{
      const q=await window.api.db.getRandomQuestion();
      if(!q) return {answered:true,correct:true};
      pauseBattleScene();
      return await new Promise(res=>{ qResolver=res; showQuestionModal(q); });
    } catch(e){ resumeBattleScene(); return {answered:true,correct:true}; }
  }

  function startPhaser(){
    const container=document.getElementById('gameContainer');
    if(!container||!window.Phaser){ setStatus('Phaser tidak tersedia'); return; }
    const w=Math.max(640,container.clientWidth||960), h=Math.max(360,container.clientHeight||540);
    phaserGame = new Phaser.Game({
      type:Phaser.AUTO, parent:'gameContainer', width:w, height:h, backgroundColor:'#0a1230',
      scene:[BootScene, MenuScene, BattleScene],
      scale:{mode:Phaser.Scale.RESIZE, autoCenter:Phaser.Scale.CENTER_BOTH}
    });
    window.__edaAskQuestion=askQuestion; window.__edaSetStatus=setStatus;
    window.__edaEndSession = async (status, summary)=>{
      try{
        if(window.api?.db?.endSession && currentSessionId) await window.api.db.endSession(currentSessionId,status);
        if(window.api?.db?.saveResult && currentSessionId && summary) await window.api.db.saveResult({session_id:currentSessionId,...summary});
      }catch(e){}
    };
  }

  class BootScene extends Phaser.Scene{ constructor(){super('BootScene');} create(){ this.scene.start('MenuScene'); } }
  class MenuScene extends Phaser.Scene{
    constructor(){super('MenuScene');}
    create(){
      const {width,height}=this.scale;
      this.add.rectangle(width/2,height/2,width,height,0x0a1230).setDepth(-1);
      this.add.text(width/2,height/2-60,'EDU TOWER DEFENSE ARENA',{fontFamily:'Orbitron,Arial',fontSize:Math.max(18,Math.floor(width*0.026))+'px',color:'#e8eeff'}).setOrigin(0.5);
      this.add.text(width/2,height/2-5,'Pilih menu. Endless ada di Menu Utama. Tower: pilih di panel, klik map pasang, klik tower upgrade.',{fontFamily:'Source Sans 3,Arial',fontSize:Math.max(12,Math.floor(width*0.011))+'px',color:'#a9b6e8',wordWrap:{width:width*0.85}}).setOrigin(0.5);
      const dot=this.add.circle(width/2,height/2+55,8,0x5ee7ff);
      this.tweens.add({targets:dot,alpha:0.2,yoyo:true,repeat:-1,duration:700});
    }
  }
  class BattleScene extends Phaser.Scene{
    constructor(){super('BattleScene');}
    init(data){ this.sessionId=data?.sessionId||null; this.stageNum=data?.stageNum||1; this.towersData=data?.towers||[]; this.endless=!!data?.endless; this.coins=180; this.baseHp=this.endless?15:20; this.waveIndex=0; this.enemiesAlive=0; this.killed=0; this.correct=0; this.wrong=0; this.gameOver=false; this.placedTowers=[]; this.selectedTowerKey='arrow'; this.endlessWave=0; }
    create(){
      const {width,height}=this.scale;
      this.cameras.main.setBackgroundColor('#071028');
      const midY = height*(0.48);
      this.pathPoints=[new Phaser.Math.Vector2(40,midY), new Phaser.Math.Vector2(width*0.20,midY), new Phaser.Math.Vector2(width*0.20,height*0.22), new Phaser.Math.Vector2(width*0.70,height*0.22), new Phaser.Math.Vector2(width*0.70,height*0.78), new Phaser.Math.Vector2(width-60,height*0.78)];
      this.path=new Phaser.Curves.Path(this.pathPoints[0].x,this.pathPoints[0].y);
      for(let i=1;i<this.pathPoints.length;i++) this.path.lineTo(this.pathPoints[i].x,this.pathPoints[i].y);
      const g=this.add.graphics(); g.lineStyle(28,0x1b2a55,1); this.path.draw(g); g.lineStyle(4,0x5ee7ff,0.7); this.path.draw(g);
      this.add.rectangle(width-30,height*0.78,44,44,0x7c5cff).setStrokeStyle(2,0xe8eeff);
      this.enemies=this.add.group(); this.projectiles=[];
      this.uiText=this.add.text(14,12,'',{fontFamily:'Source Sans 3,Arial',fontSize:'14px',color:'#e8eeff',wordWrap:{width:width-30}});
      // Tower panel (top)
      this.add.text(14,62,'Tower:',{fontFamily:'Source Sans 3,Arial',fontSize:'13px',color:'#a9b6e8'});
      const towerKeys=['arrow','cannon','ice','lightning','laser','fire','magic','plasma'];
      this.towerButtons=[];
      towerKeys.forEach((k,idx)=>{
        const def=this.towersData.find(t=>t.key===k)||{key:k,name:k,cost_base:50};
        const col = idx%4, row = Math.floor(idx/4);
        const bx = 14 + col*150, by = 84 + row*44;
        const bg=this.add.rectangle(bx+68,by+16,142,34,0x1b2a55).setStrokeStyle(1,0x2a3a74).setInteractive({useHandCursor:true});
        const label=this.add.text(bx+6,by+6,(def.name||k).slice(0,14)+'\n$'+(def.cost_base||50),{fontFamily:'Source Sans 3,Arial',fontSize:'11px',color:'#e8eeff'});
        bg.on('pointerdown',()=>{ this.selectedTowerKey=k; this.highlightTowerButtons(); window.__edaSetStatus&&window.__edaSetStatus('Dipilih: '+(def.name||k)); });
        this.towerButtons.push({key:k,bg,label});
      });
      this.highlightTowerButtons();

      if(this.endless){
        this.waves=[];
      } else {
        const baseWaves = 3 + Math.floor((this.stageNum-1)/2);
        this.waves=[]; for(let i=0;i<Math.min(baseWaves+2,8);i++){ this.waves.push({count:4+i*2, hp:20+i*14, speed:75+i*7, reward:8+i*3, interval:Math.max(420,900-i*55)}); }
      }
      this.input.on('pointerdown',(p)=>this.onMapClick(p));
      this.time.delayedCall(400,()=>this.spawnWave());
      this.updateUI();
    }
    highlightTowerButtons(){
      if(!this.towerButtons) return;
      this.towerButtons.forEach(tb=>{
        const isSel = tb.key===this.selectedTowerKey;
        tb.bg.setFillStyle(isSel?0x2f4ea8:0x1b2a55);
        tb.bg.setStrokeStyle(isSel?2:1, isSel?0x5ee7ff:0x2a3a74);
      });
    }
    updateUI(){
      const tdef = (this.towersData.find(t=>t.key===this.selectedTowerKey)||this.towersData[0]||{name:'Arrow',cost_base:50});
      const modeTxt = this.endless ? ('Endless Wave '+(this.endlessWave)) : ('Stage '+this.stageNum+' Wave '+Math.min(this.waveIndex+1,Math.max(1,this.waves.length))+'/'+this.waves.length);
      this.uiText.setText(modeTxt+' | Coins: '+this.coins+' | HP: '+this.baseHp+' | Kills: '+this.killed+' | ✔'+this.correct+' ✘'+this.wrong+'\nSelected: '+(tdef.name||'Arrow')+' ($'+(tdef.cost_base||50)+') | Klik map pasang, klik tower upgrade');
    }
    onMapClick(pointer){
      if(this.gameOver) return;
      const x=pointer.worldX, y=pointer.worldY;
      for(const t of this.placedTowers){
        const dx=x-t.x, dy=y-t.y;
        if(Math.sqrt(dx*dx+dy*dy)<30){ this.tryUpgradeTower(t); return; }
      }
      const def = this.towersData.find(t=>t.key===this.selectedTowerKey) || this.towersData.find(t=>t.key==='arrow') || {key:'arrow',name:'Arrow Tower',cost_base:50,damage_base:12,attack_speed_base:1.4,range_base:220};
      const cost = def.cost_base||50;
      if(this.coins < cost){ window.__edaSetStatus&&window.__edaSetStatus('Koin tidak cukup (butuh '+cost+')'); return; }
      if(y > this.pathPoints[0].y-50 && y < this.pathPoints[0].y+50 && x < this.pathPoints[1].x+30) return;
      this.coins -= cost;
      const towerObj = { x,y, key:def.key, name:def.name, range:def.range_base||220, damage:def.damage_base||12, cooldown:0, cooldownMax: Math.max(200, 1000/(def.attack_speed_base||1)), level:1, costBase:cost };
      this.placedTowers.push(towerObj);
      towerObj.baseGfx = this.add.ellipse(x,y+8,44,18,0x2a2f4a).setStrokeStyle(2,0x6b7bb8);
      towerObj.gfx = this.add.graphics();
      this.drawTowerGraphics(towerObj);
      towerObj.rangeGfx = this.add.circle(x,y,towerObj.range,0x5ee7ff,0.04).setStrokeStyle(1,0x5ee7ff,0.2);
      towerObj.lbl = this.add.text(x,y+30,(def.key||'A').slice(0,3).toUpperCase()+' L1',{fontSize:'10px',color:'#e8eeff'}).setOrigin(0.5);
      try{ if(window.EdaAudio) window.EdaAudio.playSfx('place'); }catch(e){}
      this.updateUI();
    }
    drawTowerGraphics(t){
      if(!t.gfx) return;
      t.gfx.clear();
      const colors = {arrow:0x6fb3ff,cannon:0xff9f43,ice:0x7dd3fc,lightning:0xfacc15,laser:0xa78bfa,fire:0xfb7185,magic:0xc084fc,plasma:0x34d399};
      const col = colors[t.key]||0x6fb3ff;
      // base platform already drawn; draw tower body
      t.gfx.fillStyle(0x3b4266,1); t.gfx.fillRect(t.x-14,t.y-30,28,30);
      t.gfx.fillStyle(col,1); t.gfx.fillRect(t.x-10,t.y-46,20,20); // top
      t.gfx.lineStyle(2,0xe8eeff,0.9); t.gfx.strokeRect(t.x-14,t.y-30,28,30); t.gfx.strokeRect(t.x-10,t.y-46,20,20);
      t.gfx.fillStyle(0xe8eeff,1); t.gfx.fillCircle(t.x, t.y-18, 4); // gun detail
    }
    tryUpgradeTower(t){
      const cost = Math.floor((t.costBase||50) * (0.6 + t.level*0.5));
      if(this.coins < cost){ window.__edaSetStatus&&window.__edaSetStatus('Upgrade butuh '+cost+' koin'); return; }
      this.coins -= cost; t.level++; t.damage *= 1.3; t.range += 18; t.cooldownMax = Math.max(140, t.cooldownMax*0.9);
      if(t.rangeGfx) t.rangeGfx.setRadius(t.range);
      if(t.gfx) this.drawTowerGraphics(t);
      if(t.lbl) t.lbl.setText((t.key||'A').slice(0,3).toUpperCase()+' L'+t.level);
      try{ if(window.EdaAudio) window.EdaAudio.playSfx('upgrade'); }catch(e){}
      window.__edaSetStatus&&window.__edaSetStatus((t.name||'Tower')+' Lv'+t.level); this.updateUI();
    }
    spawnWave(){
      if(this.gameOver) return;
      if(this.endless){
        this.endlessWave++;
        const n = 5 + this.endlessWave*2;
        const hp = 18 + this.endlessWave*10;
        const spd = 70 + this.endlessWave*5;
        const rew = 6 + this.endlessWave*2;
        const interval = Math.max(300, 850 - this.endlessWave*30);
        this.spawnTimer=this.time.addEvent({delay:interval, repeat:n-1, callback:()=>this.spawnEnemy(hp,spd,rew)});
        this.updateUI();
        return;
      }
      if(this.waveIndex>=this.waves.length) return;
      const w=this.waves[this.waveIndex];
      this.spawnTimer=this.time.addEvent({delay:w.interval, repeat:w.count-1, callback:()=>this.spawnEnemy(w.hp,w.speed,w.reward)});
    }
    spawnEnemy(hp,speed,reward){
      // Matchstick-like "manusia korek" enemy (simple graphics)
      const container = this.add.container(0,0);
      const g = this.add.graphics();
      g.lineStyle(3, 0xffe0a0, 1);
      g.strokeCircle(0, -18, 7); // head
      g.lineBetween(0,-11, 0, 6); // body
      g.lineBetween(0,-2, -10, 8); // left arm
      g.lineBetween(0,-2, 10, 8); // right arm
      g.lineBetween(0,6, -8, 22); // left leg
      g.lineBetween(0,6, 8, 22); // right leg
      container.add(g);
      container.setSize(30,50);
      const enemy={sprite:container,gfx:g,hp,maxHp:hp,speed,reward,t:0,alive:true};
      enemy.hpBg=this.add.rectangle(0,0,28,4,0x000000,0.6);
      enemy.hpFg=this.add.rectangle(0,0,28,4,0x4dffb5,1);
      this.enemies.add(container);
      container.setData('enemyRef',enemy);
      this.enemiesAlive++; this.updateUI();
    }
    update(time,delta){
      if(this.gameOver) return;
      this.enemies.getChildren().forEach((sprite)=>{
        const e=sprite.getData('enemyRef'); if(!e||!e.alive) return;
        const dist=this.path.getLength(); e.t += (e.speed*(delta/1000))/dist;
        if(e.t>=1){ e.alive=false; sprite.destroy(); if(e.hpBg) e.hpBg.destroy(); if(e.hpFg) e.hpFg.destroy(); this.enemiesAlive=Math.max(0,this.enemiesAlive-1); this.baseHp-=1; this.updateUI(); this.checkGameState(); return; }
        const p=this.path.getPoint(e.t); sprite.setPosition(p.x,p.y);
        if(e.hpBg&&e.hpFg){ e.hpBg.setPosition(p.x,p.y-30); const ratio=Math.max(0,e.hp/e.maxHp); e.hpFg.setPosition(p.x-14+14*ratio,p.y-30); e.hpFg.width=28*ratio; }
        // bobbing animation for matchstick
        if(sprite.setScale){ sprite.setScale(1, 1 + Math.sin((this.time.now||0)/180)*0.04); }
      });
      for(const t of this.placedTowers){
        if(t.cooldown>0) t.cooldown-=delta;
        if(t.cooldown<=0){ const target=this.findTargetInRangeForTower(t); if(target){ t.cooldown=t.cooldownMax; this.tryShootAt(t,target); } }
      }
      for(let i=this.projectiles.length-1;i>=0;i--){
        const pr=this.projectiles[i]; if(!pr.active){ this.projectiles.splice(i,1); continue; }
        const dx=pr.tx-pr.x, dy=pr.ty-pr.y, dist=Math.sqrt(dx*dx+dy*dy), step=500*(delta/1000);
        if(dist<=step){ pr.sprite.destroy(); pr.active=false; if(pr.willHit && pr.enemyRef && pr.enemyRef.alive){ pr.enemyRef.hp -= pr.damage; if(pr.enemyRef.hp<=0) this.killEnemy(pr.enemyRef); } this.projectiles.splice(i,1); }
        else{ pr.x+=(dx/dist)*step; pr.y+=(dy/dist)*step; pr.sprite.setPosition(pr.x,pr.y); }
      }
      if(!this.gameOver && this.spawnTimer && this.spawnTimer.getOverallProgress()===1 && this.enemiesAlive===0){
        if(!this._advancing){ this._advancing=true; this.time.delayedCall(500,()=>{ this._advancing=false; if(this.endless){ this.spawnWave(); } else { this.waveIndex++; this.updateUI(); if(this.waveIndex<this.waves.length) this.spawnWave(); else this.endBattle(true); } }); }
      }
    }
    findTargetInRangeForTower(t){
      let best=null,bestT=-1;
      this.enemies.getChildren().forEach((sprite)=>{
        const e=sprite.getData('enemyRef'); if(!e||!e.alive) return;
        const dx=sprite.x-t.x, dy=sprite.y-t.y, d=Math.sqrt(dx*dx+dy*dy);
        if(d<=t.range && e.t>bestT){ bestT=e.t; best={sprite,ref:e}; }
      });
      return best;
    }
    async tryShootAt(tower,target){
      if(window.__edaSetStatus) window.__edaSetStatus('Menjawab pertanyaan...');
      const result = await (window.__edaAskQuestion?window.__edaAskQuestion():Promise.resolve({correct:true}));
      if(window.__edaSetStatus) window.__edaSetStatus(this.endless?('Endless Wave '+this.endlessWave):('Stage '+this.stageNum));
      const willHit=!!result.correct;
      if(willHit) this.correct++; else this.wrong++; this.updateUI();
      const prSprite=this.add.circle(tower.x,tower.y-10,5, willHit?0x4dffb5:0xff5c7a);
      this.projectiles.push({sprite:prSprite,x:tower.x,y:tower.y-10,tx:target.sprite.x,ty:target.sprite.y,willHit,enemyRef:target.ref,damage:tower.damage,active:true});
    }
    killEnemy(enemy){
      if(!enemy.alive) return; enemy.alive=false; if(enemy.sprite) enemy.sprite.destroy(); if(enemy.hpBg) enemy.hpBg.destroy(); if(enemy.hpFg) enemy.hpFg.destroy();
      this.enemiesAlive=Math.max(0,this.enemiesAlive-1); this.coins += (enemy.reward||10); this.killed++; this.updateUI();
    }
    checkGameState(){ if(this.baseHp<=0 && !this.gameOver){ this.gameOver=true; this.endBattle(false); } }
    async endBattle(win){
      const acc=(this.correct+this.wrong)>0?(this.correct/(this.correct+this.wrong)):0;
      const label = this.endless ? ('Endless Wave '+this.endlessWave) : ('Stage '+this.stageNum);
      if(window.__edaSetStatus) window.__edaSetStatus(win?('MENANG! '+label):('KALAH! '+label));
      try{
        if(window.__edaEndSession){
          await window.__edaEndSession(win?'won':'lost',{score:this.killed*10+this.correct*5,correct_count:this.correct,wrong_count:this.wrong,accuracy:acc,coins_earned:this.killed*10,coins_spent:0,enemies_killed:this.killed,base_hp_left:Math.max(0,this.baseHp), highest_stage_cleared: (!this.endless && win)?this.stageNum:0});
        }
      }catch(e){}
      const {width,height}=this.scale;
      this.add.rectangle(width/2,height/2,width,height,0x000000,0.55).setDepth(1000);
      this.add.text(width/2,height/2-20, win?'VICTORY!':'DEFEAT',{fontFamily:'Orbitron,Arial',fontSize:'40px',color:win?'#4dffb5':'#ff5c7a'}).setOrigin(0.5).setDepth(1001);
      this.add.text(width/2,height/2+30,label+' | Kills: '+this.killed+' | ✔'+this.correct+' ✘'+this.wrong,{fontFamily:'Source Sans 3,Arial',fontSize:'18px',color:'#e8eeff'}).setOrigin(0.5).setDepth(1001);
    }
  }
  window.addEventListener('DOMContentLoaded', init);
})();