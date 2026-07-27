import { useCallback, useEffect, useRef, useState } from 'react';
import { buildXml, detectFifths, detectTab, sanitizeMusicXML } from '../../shared/lib/musicxml';

/* Owns OSMD, the audio player and the metronome clock.
 * Extracted from the 521-line SheetViewerPage so the view can be pure markup. */
export default function useSheetPlayer({ xmlText, scrollTargetRef }) {
  const containerRef = useRef(null);
  const osmdRef = useRef(null);
  const playerRef = useRef(null);
  const originalXmlRef = useRef(null);
  const bpmRef = useRef(120);
  const transposeRef = useRef(0);
  const solfegeRef = useRef(false);
  const autoScrollRef = useRef(false);
  const isTabRef = useRef(false);
  const firstIterRef = useRef(true);

  const metroCtxRef = useRef(null);
  const metroIdRef = useRef(null);
  const metroNextRef = useRef(0);

  const [ready, setReady] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [error, setError] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(120);
  const [transpose, setTranspose] = useState(0);
  const [originalFifths, setOriginalFifths] = useState(0);
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [solfegeOn, setSolfegeOn] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);
  const [isTab, setIsTab] = useState(false);
  const [measure, setMeasure] = useState(0);
  const [totalMeasures, setTotalMeasures] = useState(0);

  /* ---- metronome: Web Audio lookahead scheduler ---- */
  const stopMetronome = useCallback(() => {
    clearInterval(metroIdRef.current); metroIdRef.current = null;
    metroCtxRef.current?.close(); metroCtxRef.current = null;
  }, []);

  const startMetronome = useCallback((startTime) => {
    stopMetronome();
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    metroCtxRef.current = ctx;
    metroNextRef.current = startTime ?? ctx.currentTime;

    const tick = () => {
      const c = metroCtxRef.current;
      if (!c) return;
      while (metroNextRef.current < c.currentTime + 0.1) {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.connect(gain); gain.connect(c.destination);
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.4, metroNextRef.current);
        gain.gain.exponentialRampToValueAtTime(0.001, metroNextRef.current + 0.04);
        osc.start(metroNextRef.current); osc.stop(metroNextRef.current + 0.05);
        metroNextRef.current += 60 / bpmRef.current;
      }
    };
    tick();
    metroIdRef.current = setInterval(tick, 25);
  }, [stopMetronome]);

  /* ---- OSMD setup ---- */
  const setup = useCallback(async (xml, keepBpm = false) => {
    if (!containerRef.current) return;
    const { OpenSheetMusicDisplay } = await import('opensheetmusicdisplay');
    const { default: AudioPlayer } = await import('osmd-audio-player');

    playerRef.current?.stop();
    osmdRef.current?.clear();

    const osmd = new OpenSheetMusicDisplay(containerRef.current, {
      autoResize: true,
      drawTitle: false,
      followCursor: false,
      drawingParameters: 'default',
    });
    osmdRef.current = osmd;
    await osmd.load(xml);
    osmd.render();
    setTotalMeasures(osmd.Sheet?.SourceMeasures?.length ?? 0);

    const player = new AudioPlayer();
    playerRef.current = player;
    await player.loadScore(osmd);

    if (isTabRef.current) {
      try {
        const Soundfont = await import('soundfont-player');
        const guitar = await Soundfont.default.instrument(player.ac, 'acoustic_guitar_nylon');
        player.instrumentPlayer.players.set(24, guitar);
        player.sheet?.Instruments?.forEach((inst) => {
          inst.Voices?.forEach((v) => { v.midiInstrumentId = 24; });
        });
      } catch { /* falls back to piano */ }
    }

    const scoreBpm = player.playbackSettings?.bpm ?? 120;
    if (keepBpm) player.setBpm(bpmRef.current);
    else { bpmRef.current = scoreBpm; setBpm(scoreBpm); }

    firstIterRef.current = true;

    player.on('iteration', () => {
      if (!osmd.cursor) return;
      if (firstIterRef.current) firstIterRef.current = false;
      else osmd.cursor.next();

      const iter = osmd.cursor.Iterator ?? osmd.cursor.iterator;
      setMeasure((iter?.CurrentMeasureIndex ?? iter?.currentMeasureIndex ?? 0) + 1);

      if (autoScrollRef.current) {
        const box = scrollTargetRef?.current;
        const cursor = osmd.cursor.cursorElement;
        if (box && cursor) {
          const boxRect = box.getBoundingClientRect();
          const curRect = cursor.getBoundingClientRect();
          box.scrollTo({
            top: box.scrollTop + curRect.top - boxRect.top - boxRect.height / 2,
            behavior: 'smooth',
          });
        }
      }
    });

    player.on('state-change', (state) => {
      if (state === 'STOPPED') { setIsPlaying(false); stopMetronome(); }
    });

    osmd.cursor.show();
    setIsPlaying(false);
    setMeasure(0);
  }, [scrollTargetRef, stopMetronome]);

  /* ---- initial load ---- */
  useEffect(() => {
    if (!xmlText) return undefined;
    let alive = true;

    (async () => {
      try {
        const clean = sanitizeMusicXML(xmlText);
        originalXmlRef.current = clean;
        const tab = detectTab(clean);
        isTabRef.current = tab;
        if (!alive) return;
        setIsTab(tab);
        setOriginalFifths(detectFifths(clean));
        await setup(buildXml(clean, 0, false, tab));
        if (alive) setReady(true);
      } catch {
        if (alive) setError('악보를 표시할 수 없습니다.');
      }
    })();

    return () => {
      alive = false;
      stopMetronome();
      playerRef.current?.stop();
      osmdRef.current?.clear();
    };
  }, [xmlText, setup, stopMetronome]);

  const reload = useCallback(async (semitones, solfege) => {
    if (!originalXmlRef.current) return;
    setReloading(true);
    playerRef.current?.stop();
    try {
      await setup(buildXml(originalXmlRef.current, semitones, solfege, isTabRef.current), true);
    } finally {
      setReloading(false);
    }
  }, [setup]);

  /* ---- controls ---- */
  const changeBpm = useCallback((value) => {
    const next = Math.max(50, Math.min(200, Math.round(value)));
    bpmRef.current = next;
    setBpm(next);
    playerRef.current?.setBpm(next);
  }, []);

  const shiftKey = useCallback(async (delta) => {
    const next = Math.max(-6, Math.min(6, transposeRef.current + delta));
    if (next === transposeRef.current) return;
    transposeRef.current = next;
    setTranspose(next);
    await reload(next, solfegeRef.current);
  }, [reload]);

  const toggleSolfege = useCallback(async () => {
    const next = !solfegeRef.current;
    solfegeRef.current = next;
    setSolfegeOn(next);
    await reload(transposeRef.current, next);
  }, [reload]);

  const toggleAutoScroll = useCallback(() => {
    setAutoScroll((prev) => { autoScrollRef.current = !prev; return !prev; });
  }, []);

  const toggleMetronome = useCallback(() => {
    setMetronomeOn((prev) => {
      if (prev) stopMetronome(); else startMetronome();
      return !prev;
    });
  }, [startMetronome, stopMetronome]);

  const togglePlay = useCallback(async () => {
    const player = playerRef.current;
    const osmd = osmdRef.current;
    if (!player || !osmd) return;

    if (isPlaying) {
      player.pause();
      setIsPlaying(false);
      if (metronomeOn) stopMetronome();
      return;
    }
    const iter = osmd.cursor.Iterator ?? osmd.cursor.iterator;
    if (iter?.EndReached) {
      osmd.cursor.reset();
      firstIterRef.current = true;
      setMeasure(0);
    }
    await player.play();
    setIsPlaying(true);
    if (metronomeOn) startMetronome();
  }, [isPlaying, metronomeOn, startMetronome, stopMetronome]);

  const stop = useCallback(() => {
    playerRef.current?.stop();
    osmdRef.current?.cursor.reset();
    firstIterRef.current = true;
    setIsPlaying(false);
    setMeasure(0);
    if (metronomeOn) stopMetronome();
  }, [metronomeOn, stopMetronome]);

  return {
    containerRef,
    state: {
      ready, reloading, error, isPlaying, bpm, transpose, originalFifths,
      metronomeOn, solfegeOn, autoScroll, isTab, measure, totalMeasures,
    },
    actions: { changeBpm, shiftKey, toggleSolfege, toggleAutoScroll, toggleMetronome, togglePlay, stop },
  };
}
