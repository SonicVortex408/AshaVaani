// Injected into the app frame for the scripted demo: stands in for the mic and speaker.
(() => {
  if (window.top === window) return;
  const post = (who, text) => window.parent.postMessage({ who, text }, '*');
  window.__utter = [];
  class MockRec {
    constructor() { this.lang = 'hi-IN'; this.done = false; }
    start() {
      const text = window.__utter.shift();
      if (!text) { this._t = setTimeout(() => this._end(), 2500); return; }
      const words = text.split(' '); let i = 0;
      const step = () => {
        if (this.done) return;
        i++;
        const t = words.slice(0, i).join(' ');
        post('asha', t);
        const fin = i >= words.length;
        const res = [{ 0: { transcript: t }, length: 1, isFinal: fin }];
        this.onresult && this.onresult({ results: res });
        if (!fin) this._t = setTimeout(step, 230); else this._t = setTimeout(() => this._end(), 900);
      };
      this._t = setTimeout(step, 600);
    }
    _end() { if (this.done) return; this.done = true; clearTimeout(this._t); setTimeout(() => post('asha', ''), 1200); this.onend && this.onend(); }
    stop() { this._end(); }
    abort() { this.done = true; clearTimeout(this._t); post('asha', ''); }
  }
  window.SpeechRecognition = MockRec; window.webkitSpeechRecognition = MockRec;
  const synth = {
    _t: null, getVoices: () => [], onvoiceschanged: null,
    speak(u) { post('app', u.text); clearTimeout(this._t); this._t = setTimeout(() => { post('app', ''); u.onend && u.onend(); }, 900 + u.text.length * 48); },
    cancel() { clearTimeout(this._t); post('app', ''); },
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();
