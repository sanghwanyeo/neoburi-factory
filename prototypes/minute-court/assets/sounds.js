/* 1분 법정 — Web Audio 합성 효과음 3종 (Step 3 적용용 스니펫)
   사용법: index.html에 <script src="assets/sounds.js"><\/script> 를 추가한 뒤
   window.CourtAudioExtra.stamp() / .paperFlip() / .bell() 을 호출한다.
   기존 CourtAudio와 별도 AudioContext를 쓰지 않는다: CourtAudio가 이미 만든
   컨텍스트를 재사용할 수 없을 때만 자체 컨텍스트를 만든다. 음소거는
   CourtAudio.isMuted()가 있으면 그 값을 따르고, 없으면 자체 토글을 쓴다.
   모든 소리는 첫 사용자 조작 이후에만 재생(자동재생 정책).
   계약서 목록 3종: stamp(평결 도장), paperFlip(서류 넘김), bell(법정 종소리).
   기존 CourtAudio에 이미 있는 소리(gavel/flip/chime/win/lose 등)와 중복되지 않는다. */
(function () {
  "use strict";
  var ctx = null, master = null, muted = false;
  try { muted = localStorage.getItem("minute-court.muted") === "1"; } catch (e) {}
  function courtMuted() {
    try {
      if (window.CourtAudio && typeof window.CourtAudio.isMuted === "function") {
        return window.CourtAudio.isMuted();
      }
    } catch (e) {}
    return muted;
  }
  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return true;
  }
  function ready() {
    if (courtMuted()) return false;
    return ensure();
  }
  function now() { return ctx.currentTime; }
  function tone(freq, t0, dur, type, vol, slideTo) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(t0, dur, vol, filterFreq, type) {
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = type || "lowpass"; f.frequency.value = filterFreq || 800;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }
  window.CourtAudioExtra = {
    /* 평결 도장: 저음 쿵 + 잉크 탁 + 잔향 */
    stamp: function () {
      if (!ready()) return; var t = now();
      tone(110, t, 0.22, "sine", 0.55, 55);
      noise(t, 0.05, 0.4, 700);
      tone(1800, t, 0.05, "square", 0.05);
      tone(90, t + 0.05, 0.3, "sine", 0.25, 45);
    },
    /* 서류 넘김: 거친 종이 스윽 + 가벼운 탁 (증거 카드 뒤집기용) */
    paperFlip: function () {
      if (!ready()) return; var t = now();
      noise(t, 0.22, 0.22, 3200, "bandpass");
      noise(t + 0.05, 0.16, 0.12, 1400, "highpass");
      tone(300, t + 0.16, 0.06, "triangle", 0.08, 180);
    },
    /* 법정 종소리: 맑은 종 2타 (개정·평결 선고) */
    bell: function () {
      if (!ready()) return; var t = now();
      [659.25, 987.77, 1318.5].forEach(function (f) { tone(f, t, 0.9, "sine", 0.10); });
      tone(493.88, t + 0.45, 1.1, "sine", 0.12);
      [987.77, 1480].forEach(function (f) { tone(f, t + 0.45, 0.8, "sine", 0.07); });
    }
  };
})();
