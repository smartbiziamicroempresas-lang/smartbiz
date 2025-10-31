(function(window, document){
  'use strict';
  // SmartBiz Audio Pack (non-intrusive) + widget support
  var LS_ENABLED = (window.SmartBizAudio && window.SmartBizAudio.storageKeyEnabled) || 'smartbiz_audio_enabled';
  var LS_VOLUME  = (window.SmartBizAudio && window.SmartBizAudio.storageKeyVolume)  || 'smartbiz_audio_volume';

  function readBool(k, def){ try{ var v = localStorage.getItem(k); return v===null?def:(v==='1'); }catch(_){ return def; } }
  function readNum(k, def){ try{ var v = parseFloat(localStorage.getItem(k)); return isNaN(v)?def:v; }catch(_){ return def; } }
  function write(k, v){ try{ localStorage.setItem(k, v); }catch(_){ } }

  var SBA = window.SmartBizAudio = window.SmartBizAudio || {};
  if(typeof SBA.enabled === 'undefined') SBA.enabled = readBool(LS_ENABLED, true);
  if(typeof SBA.volume  === 'undefined') SBA.volume  = readNum(LS_VOLUME, 1.0);
  SBA.storageKeyEnabled = LS_ENABLED;
  SBA.storageKeyVolume  = LS_VOLUME;

  function saveState(){ write(LS_ENABLED, SBA.enabled ? '1' : '0'); write(LS_VOLUME, String(SBA.volume)); }

  function byId(id){ return document.getElementById(id); }
  function qsel(sel){ return document.querySelector(sel); }
  function on(el, ev, fn){ if(el && el.addEventListener){ el.addEventListener(ev, fn, false); } }

  var sounds = {};
  function ensureSound(id, src){
    if(sounds[id]) return sounds[id];
    var a = document.createElement('audio');
    a.setAttribute('preload','auto');
    a.setAttribute('src', src);
    a.style.display = 'none';
    a.volume = SBA.volume;
    document.body.appendChild(a);
    sounds[id] = a;
    return a;
  }
  function play(id){
    try{
      if(!SBA.enabled) return;
      var el = sounds[id];
      if(!el) return;
      el.volume = SBA.volume;
      el.currentTime = 0;
      var p = el.play();
      if(p && typeof p.catch === 'function'){ p.catch(function(){}); }
    }catch(_){}
  }
  function prime(){
    document.removeEventListener('click', prime, true);
    play('ready'); try{ sounds['ready'] && sounds['ready'].pause(); }catch(_){}
  }

  function init(){
    ensureSound('ready',      'audio/sounds/ready.mp3');
    ensureSound('registered', 'audio/sounds/registered.mp3');
    ensureSound('warn',       'audio/sounds/warn.mp3');
    ensureSound('due',        'audio/sounds/due.mp3');

    document.addEventListener('click', prime, true);

    // Hooks (no intrusivo)
    on(byId('btn-add-loan'), 'click', function(){ play('ready'); });
    on(byId('loan-form'), 'submit', function(ev){
      var sub = ev && ev.submitter;
      if(sub && sub.value === 'cancel') return;
      setTimeout(function(){ play('registered'); }, 0);
    });
    on(qsel('#tbl-schedule tbody'), 'click', function(e){
      var t = e.target || e.srcElement;
      if(t && t.getAttribute && t.getAttribute('data-pay')){
        setTimeout(function(){ play('registered'); }, 50);
      }
    });
    on(byId('btn-notif'), 'click', function(){ setTimeout(function(){ play('ready'); }, 300); });

    // Decorate notify
    var _notify = window.notify;
    if(typeof _notify === 'function'){
      window.notify = function(title, body){
        try{ _notify(title, body); }catch(_){}
        try{
          if(/Recordatorio: cuota en 3 d\u00EDas/i.test(title)) play('warn');
          else if(/\u00A1Vence hoy tu cuota!/i.test(title) || /Vence hoy tu cuota/i.test(title)) play('due');
          else if(/Recordatorios activados/i.test(title)) play('ready');
        }catch(_){}
      };
    }

    // Listen for widget events
    document.addEventListener('smartbiz-audio-change', function(e){
      try{
        if(e && e.detail){
          if(typeof e.detail.enabled === 'boolean') SBA.enabled = e.detail.enabled;
          if(typeof e.detail.volume  === 'number')  SBA.volume  = e.detail.volume;
          saveState();
        }
      }catch(_){}
    });
  }

  if(document.readyState === 'loading'){ document.addEventListener('DOMContentLoaded', init); } else { init(); }
})(window, document);