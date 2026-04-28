import { useState, useEffect, useRef, useCallback } from "react";
import { Pause, Play, SkipForward, Shuffle, ChevronLeft, X, Check } from "lucide-react";

// ─── Exercise repository ────────────────────────────────────────────────────
const EXERCISES = [
  { name: "Desk Push-ups", description: "Hands on desk edge, body in a straight line. Lower chest toward the desk, then push back up." },
  { name: "Chair Squats", description: "Stand up from your chair and sit back down with control. Keep your chest tall." },
  { name: "Calf Raises", description: "Rise onto the balls of your feet, hold a beat, then lower with control." },
  { name: "Standing Marches", description: "March in place, lifting knees as high as is comfortable. Pump the arms." },
  { name: "Shoulder Rolls", description: "Roll your shoulders forward in big slow circles, then reverse direction." },
  { name: "Arm Circles", description: "Arms out to your sides. Small circles, then big circles. Then reverse." },
  { name: "Standing Side Bends", description: "Reach one arm overhead and bend toward the opposite side. Alternate." },
  { name: "Seated Leg Extensions", description: "Sit tall. Straighten one leg out, lower with control. Switch legs." },
  { name: "Wall Push-ups", description: "Stand arm's length from a wall. Lower your chest toward it, push back out." },
  { name: "Chair Tricep Dips", description: "Hands on chair edge, slide hips off the seat. Lower, then press back up." },
  { name: "Knee-to-Elbow", description: "Bring opposite knee and elbow together in front of your body. Alternate sides." },
  { name: "Toe Touches", description: "Hinge forward at the hips, reach toward your toes, then roll back up." },
  { name: "Air Punches", description: "Throw alternating punches forward at a steady, snappy pace." },
  { name: "Heel Kicks", description: "Jog in place, kicking your heels up toward your glutes." },
  { name: "High Knees", description: "Run in place, driving your knees up toward your chest." },
  { name: "Jumping Jacks", description: "Jump your feet wide, arms overhead. Jump back to start. Repeat." },
  { name: "Wrist Circles", description: "Slow, controlled circles with both wrists. Reverse halfway through." },
  { name: "Neck Rolls", description: "Gently roll your head in a half circle. Switch direction every few reps." },
  { name: "Standing Forward Fold", description: "Hinge at the hips, fold forward, let your arms hang. Breathe deeply." },
  { name: "Seated Spinal Twist", description: "Sit tall. Twist your torso to one side, hold, then twist to the other." },
  { name: "Hip Circles", description: "Hands on hips. Make big circles with your hips. Switch direction halfway." },
  { name: "Desk Mountain Climbers", description: "Hands on desk, body angled forward. Drive knees toward chest, alternating fast." },
  { name: "Squat Pulses", description: "Sit into a low squat. Pulse up and down a few inches at a steady rhythm." },
  { name: "Reverse Lunges", description: "Step one leg back into a lunge, return to standing. Alternate legs." },
  { name: "Side Steps", description: "Step side to side at a brisk pace, swinging arms for momentum." },
  { name: "Standing Cat-Cow", description: "Hands on desk. Alternately arch your back, then round it, with breath." },
  { name: "Glute Squeezes", description: "Stand tall. Squeeze your glutes hard. Hold three seconds. Release. Repeat." },
  { name: "Standing Twists", description: "Feet shoulder-width. Swing arms across your body, twisting at the waist." },
  { name: "Quad Stretch Holds", description: "Pull one heel toward your glute, hold. Switch sides. Use a wall for balance." },
  { name: "Chest Openers", description: "Clasp hands behind your back, lift your chest, draw shoulders back." },
];

// ─── Routine generation ─────────────────────────────────────────────────────
function generateRoutine(durationMinutes) {
  const totalSlots = durationMinutes * 2; // 30-second slots
  let numExercises;
  if (durationMinutes === 1) {
    numExercises = Math.random() < 0.4 ? 1 : 2;
  } else if (durationMinutes === 2) {
    numExercises = 2 + Math.floor(Math.random() * 3); // 2–4
  } else {
    numExercises = 3 + Math.floor(Math.random() * 3); // 3–5
  }

  const shuffled = [...EXERCISES].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, numExercises);

  const slots = new Array(numExercises).fill(1);
  let remaining = totalSlots - numExercises;
  while (remaining > 0) {
    const idx = Math.floor(Math.random() * numExercises);
    slots[idx] += 1;
    remaining -= 1;
  }

  return selected.map((ex, i) => ({ ...ex, duration: slots[i] * 30 }));
}

const formatTotal = (s) => {
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r === 0 ? `${m}:00` : `${m}:${r.toString().padStart(2, "0")}`;
};

// ─── Audio cues (Web Audio API) ─────────────────────────────────────────────
function useBeep() {
  const ctxRef = useRef(null);
  return useCallback((freq = 700, dur = 200, vol = 0.08) => {
    try {
      if (!ctxRef.current) {
        ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = ctxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur / 1000);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + dur / 1000);
    } catch (e) {
      // audio not available, silent fail
    }
  }, []);
}

// ─── Circular timer SVG ─────────────────────────────────────────────────────
function CircularTimer({ timeLeft, totalTime, accent = "#E25339" }) {
  const r = 90;
  const c = 2 * Math.PI * r;
  const progress = totalTime > 0 ? timeLeft / totalTime : 0;
  return (
    <svg viewBox="0 0 200 200" className="w-64 h-64 sm:w-72 sm:h-72">
      <circle cx="100" cy="100" r={r} fill="none" stroke="#E8DCC6" strokeWidth="6" />
      <circle
        cx="100"
        cy="100"
        r={r}
        fill="none"
        stroke={accent}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - progress)}
        transform="rotate(-90 100 100)"
        style={{ transition: "stroke-dashoffset 1s linear" }}
      />
      <text
        x="100"
        y="100"
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="'Fraunces', serif"
        fontWeight="700"
        fontSize="68"
        fill="#1F1815"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {timeLeft}
      </text>
    </svg>
  );
}

// ─── Decorative ornament ────────────────────────────────────────────────────
function Sparkle({ className = "" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M12 2 L13.5 10.5 L22 12 L13.5 13.5 L12 22 L10.5 13.5 L2 12 L10.5 10.5 Z" fill="currentColor" />
    </svg>
  );
}

// ─── Main app ───────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("home"); // home | preview | workout | done
  const [duration, setDuration] = useState(2);
  const [routine, setRoutine] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [preCountdown, setPreCountdown] = useState(0);
  const beep = useBeep();

  const currentEx = routine[currentIdx];
  const totalRoutineTime = routine.reduce((s, e) => s + e.duration, 0);

  const handlePickDuration = (mins) => {
    setDuration(mins);
    setRoutine(generateRoutine(mins));
    setScreen("preview");
  };

  const handleReshuffle = () => setRoutine(generateRoutine(duration));

  const handleStart = () => {
    setCurrentIdx(0);
    setIsPaused(false);
    setPreCountdown(3);
    setScreen("workout");
  };

  const handleHome = () => {
    setScreen("home");
    setRoutine([]);
    setCurrentIdx(0);
    setTimeLeft(0);
    setIsPaused(false);
    setPreCountdown(0);
  };

  // Pre-workout 3-2-1 countdown
  useEffect(() => {
    if (screen !== "workout" || preCountdown <= 0) return;
    beep(440, 120);
    const t = setTimeout(() => {
      if (preCountdown === 1) {
        setPreCountdown(0);
        if (routine[0]) setTimeLeft(routine[0].duration);
        beep(880, 250, 0.1);
      } else {
        setPreCountdown((p) => p - 1);
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [screen, preCountdown, routine, beep]);

  // Main exercise timer
  useEffect(() => {
    if (screen !== "workout" || preCountdown > 0 || isPaused || timeLeft <= 0) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 4 && prev > 1) beep(500, 70, 0.05);
        if (prev <= 1) {
          if (currentIdx + 1 >= routine.length) {
            beep(1100, 600, 0.12);
            setTimeout(() => beep(1320, 400, 0.12), 220);
            setScreen("done");
            return 0;
          }
          beep(880, 250, 0.1);
          setCurrentIdx((i) => i + 1);
          return routine[currentIdx + 1].duration;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [screen, preCountdown, isPaused, currentIdx, routine, timeLeft, beep]);

  const handleSkip = () => {
    if (currentIdx + 1 >= routine.length) {
      beep(1100, 600, 0.12);
      setScreen("done");
    } else {
      beep(880, 250, 0.1);
      setCurrentIdx((i) => i + 1);
      setTimeLeft(routine[currentIdx + 1].duration);
    }
  };

  const totalElapsedThroughCurrent = routine.slice(0, currentIdx).reduce((s, e) => s + e.duration, 0);
  const overallProgress = totalRoutineTime > 0
    ? (totalElapsedThroughCurrent + (currentEx ? currentEx.duration - timeLeft : 0)) / totalRoutineTime
    : 0;

  return (
    <div className="min-h-screen w-full bg-[#F5EFE3] text-[#1F1815] relative overflow-hidden">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;0,9..144,700;0,9..144,900;1,9..144,400;1,9..144,600&family=Geist:wght@400;500;600;700&display=swap');
        .font-display { font-family: 'Fraunces', serif; font-variation-settings: "opsz" 144, "soft" 100; letter-spacing: -0.02em; }
        .font-italic { font-family: 'Fraunces', serif; font-style: italic; font-variation-settings: "opsz" 144, "soft" 100; }
        .font-body { font-family: 'Geist', system-ui, sans-serif; }
        .tabular { font-variant-numeric: tabular-nums; }
        .grain {
          position: fixed; inset: 0; pointer-events: none; z-index: 0; opacity: 0.4; mix-blend-mode: multiply;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.12 0 0 0 0 0.09 0 0 0 0 0.07 0 0 0 0.18 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
        }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulseSoft { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.04); } }
        .fade-up { animation: fadeUp 0.5s ease-out both; }
        .pulse-soft { animation: pulseSoft 1.6s ease-in-out infinite; }
      `}</style>

      <div className="grain" />

      <div className="relative z-10 font-body min-h-screen flex flex-col">

        {/* ═══════ HOME SCREEN ═══════ */}
        {screen === "home" && (
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 fade-up">
            <div className="max-w-2xl w-full">

              {/* Header */}
              <div className="flex items-center gap-2 mb-8 text-[#3B5C42]">
                <Sparkle className="w-3 h-3" />
                <span className="text-xs uppercase tracking-[0.25em] font-medium">A small movement break</span>
              </div>

              <h1 className="font-display font-bold text-[clamp(3.5rem,12vw,7rem)] leading-[0.92] mb-4">
                Exercise<br />
                <span className="font-italic text-[#E25339]">snacks.</span>
              </h1>

              <p className="font-display text-2xl sm:text-3xl mb-14 max-w-xl leading-snug">
                A little burst of movement, sized for your desk and your day.
              </p>

              {/* Duration prompt */}
              <div className="mb-6">
                <p className="text-sm uppercase tracking-[0.2em] text-[#1F1815]/60 mb-5 font-medium">How long do you have?</p>

                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                  {[1, 2, 3].map((n) => (
                    <button
                      key={n}
                      onClick={() => handlePickDuration(n)}
                      className="group relative bg-white border-2 border-[#1F1815] rounded-2xl p-5 sm:p-7 text-left transition-all hover:bg-[#E25339] hover:text-white hover:-translate-y-1 hover:shadow-[6px_6px_0_0_#1F1815]"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex gap-1">
                          {Array.from({ length: n }).map((_, i) => (
                            <div key={i} className="w-1.5 h-1.5 rounded-full bg-[#1F1815] group-hover:bg-white" />
                          ))}
                        </div>
                      </div>
                      <div className="font-display font-bold text-5xl sm:text-6xl tabular leading-none">{n}</div>
                      <div className="mt-2 text-xs sm:text-sm uppercase tracking-wider text-[#1F1815]/60 group-hover:text-white/90 font-medium">
                        {n === 1 ? "minute" : "minutes"}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-xs text-[#1F1815]/50 mt-10 max-w-md">
                Each snack is built from a rotating pantry of {EXERCISES.length} desk-friendly moves. Sound is on.
              </p>
            </div>
          </div>
        )}

        {/* ═══════ PREVIEW SCREEN ═══════ */}
        {screen === "preview" && (
          <div className="flex-1 flex flex-col px-6 py-8 fade-up">
            <div className="max-w-2xl w-full mx-auto flex-1 flex flex-col">

              <button
                onClick={handleHome}
                className="self-start flex items-center gap-1 text-sm text-[#1F1815]/60 hover:text-[#1F1815] mb-8 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> back
              </button>

              <div className="flex items-center gap-2 mb-3 text-[#3B5C42]">
                <Sparkle className="w-3 h-3" />
                <span className="text-xs uppercase tracking-[0.25em] font-medium">Today's snack</span>
              </div>

              <h2 className="font-display font-bold text-5xl sm:text-6xl mb-2 leading-none">
                {duration} <span className="font-italic text-[#E25339]">{duration === 1 ? "minute" : "minutes"}</span>
              </h2>
              <p className="text-sm text-[#1F1815]/60 mb-10">
                {routine.length} {routine.length === 1 ? "exercise" : "exercises"} · randomized intervals
              </p>

              {/* Routine list */}
              <ol className="space-y-2 mb-10">
                {routine.map((ex, i) => (
                  <li
                    key={i}
                    className="flex items-baseline gap-4 p-4 bg-white border-2 border-[#1F1815]/10 rounded-xl"
                  >
                    <span className="font-display font-bold text-2xl text-[#E25339] tabular w-8 shrink-0">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="font-display font-semibold text-xl leading-tight">{ex.name}</div>
                      <div className="text-sm text-[#1F1815]/60 mt-0.5">{ex.description}</div>
                    </div>
                    <span className="font-display font-semibold text-lg tabular shrink-0 text-[#3B5C42]">
                      {ex.duration}s
                    </span>
                  </li>
                ))}
              </ol>

              {/* Actions */}
              <div className="flex flex-col-reverse sm:flex-row gap-3 sm:items-center sm:justify-between mt-auto pt-4 border-t border-[#1F1815]/10">
                <button
                  onClick={handleReshuffle}
                  className="flex items-center justify-center gap-2 text-sm text-[#1F1815]/70 hover:text-[#1F1815] py-2 transition-colors"
                >
                  <Shuffle className="w-4 h-4" /> shuffle again
                </button>
                <button
                  onClick={handleStart}
                  className="bg-[#1F1815] text-[#F5EFE3] rounded-full px-8 py-4 font-display font-semibold text-xl hover:bg-[#E25339] transition-all hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#1F1815]"
                >
                  Start →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════ WORKOUT SCREEN ═══════ */}
        {screen === "workout" && (
          <div className="flex-1 flex flex-col px-6 py-6">

            {/* Top bar */}
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={handleHome}
                className="flex items-center gap-1 text-sm text-[#1F1815]/60 hover:text-[#1F1815]"
              >
                <X className="w-4 h-4" /> exit
              </button>
              {preCountdown === 0 && currentEx && (
                <div className="text-xs uppercase tracking-[0.2em] text-[#1F1815]/60 font-medium tabular">
                  {currentIdx + 1} / {routine.length}
                </div>
              )}
              <div className="w-10" />
            </div>

            {/* Overall progress bar */}
            {preCountdown === 0 && (
              <div className="h-1 bg-[#E8DCC6] rounded-full overflow-hidden mb-10 max-w-xl mx-auto w-full">
                <div
                  className="h-full bg-[#E25339]"
                  style={{ width: `${overallProgress * 100}%`, transition: "width 1s linear" }}
                />
              </div>
            )}

            {/* Pre-workout 3-2-1 */}
            {preCountdown > 0 && (
              <div className="flex-1 flex flex-col items-center justify-center fade-up">
                <p className="text-sm uppercase tracking-[0.25em] text-[#1F1815]/60 mb-4 font-medium">Get ready</p>
                <div
                  key={preCountdown}
                  className="font-display font-bold text-[14rem] leading-none text-[#E25339] tabular"
                  style={{ animation: "fadeUp 0.4s ease-out both" }}
                >
                  {preCountdown}
                </div>
                <p className="font-display text-xl mt-2">
                  starting with <span className="font-italic">{routine[0]?.name}</span>
                </p>
              </div>
            )}

            {/* Active exercise */}
            {preCountdown === 0 && currentEx && (
              <div className="flex-1 flex flex-col items-center justify-center text-center max-w-xl mx-auto w-full">
                <div className={`mb-6 ${isPaused ? "" : "pulse-soft"}`}>
                  <CircularTimer timeLeft={timeLeft} totalTime={currentEx.duration} />
                </div>

                <h2 className="font-display font-bold text-4xl sm:text-5xl leading-tight mb-3 fade-up" key={currentEx.name}>
                  {currentEx.name}
                </h2>
                <p className="text-base sm:text-lg text-[#1F1815]/70 max-w-md mb-8">
                  {currentEx.description}
                </p>

                {/* Up next */}
                {currentIdx + 1 < routine.length && (
                  <div className="text-xs uppercase tracking-[0.2em] text-[#1F1815]/50 font-medium mb-8">
                    next: <span className="text-[#1F1815]/80">{routine[currentIdx + 1].name}</span>
                  </div>
                )}

                {/* Controls */}
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setIsPaused((p) => !p)}
                    className="w-16 h-16 rounded-full bg-[#1F1815] text-[#F5EFE3] flex items-center justify-center hover:bg-[#E25339] transition-all hover:scale-105"
                    aria-label={isPaused ? "Resume" : "Pause"}
                  >
                    {isPaused ? <Play className="w-6 h-6 ml-0.5" fill="currentColor" /> : <Pause className="w-6 h-6" fill="currentColor" />}
                  </button>
                  <button
                    onClick={handleSkip}
                    className="w-14 h-14 rounded-full border-2 border-[#1F1815]/20 flex items-center justify-center hover:border-[#1F1815] hover:bg-white transition-all"
                    aria-label="Skip"
                  >
                    <SkipForward className="w-5 h-5" />
                  </button>
                </div>

                {isPaused && (
                  <p className="text-sm uppercase tracking-[0.25em] text-[#E25339] mt-6 font-medium">paused</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* ═══════ DONE SCREEN ═══════ */}
        {screen === "done" && (
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center fade-up">
            <div className="max-w-xl w-full">

              <div className="w-20 h-20 mx-auto mb-8 rounded-full bg-[#3B5C42] text-[#F5EFE3] flex items-center justify-center">
                <Check className="w-10 h-10" strokeWidth={3} />
              </div>

              <p className="text-xs uppercase tracking-[0.25em] text-[#3B5C42] mb-3 font-medium">all done</p>

              <h2 className="font-display font-bold text-6xl sm:text-7xl leading-[0.95] mb-4">
                That's a <span className="font-italic text-[#E25339]">snack.</span>
              </h2>

              <p className="font-display text-xl text-[#1F1815]/70 mb-10">
                {formatTotal(totalRoutineTime)} of movement, {routine.length} {routine.length === 1 ? "exercise" : "exercises"}. Back to it.
              </p>

              {/* Summary */}
              <div className="bg-white border-2 border-[#1F1815]/10 rounded-xl p-5 mb-10 text-left">
                <p className="text-xs uppercase tracking-[0.2em] text-[#1F1815]/50 mb-3 font-medium">You did</p>
                <ul className="space-y-1.5">
                  {routine.map((ex, i) => (
                    <li key={i} className="flex items-baseline justify-between gap-4">
                      <span className="font-display text-lg">{ex.name}</span>
                      <span className="text-sm text-[#1F1815]/60 tabular shrink-0">{ex.duration}s</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-center justify-center">
                <button
                  onClick={handleHome}
                  className="text-sm text-[#1F1815]/60 hover:text-[#1F1815] py-2 transition-colors"
                >
                  back to home
                </button>
                <button
                  onClick={handleStart}
                  className="bg-[#1F1815] text-[#F5EFE3] rounded-full px-8 py-4 font-display font-semibold text-xl hover:bg-[#E25339] transition-all hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#1F1815]"
                >
                  Same snack again →
                </button>
                <button
                  onClick={() => { setRoutine(generateRoutine(duration)); setScreen("preview"); }}
                  className="text-sm text-[#1F1815]/60 hover:text-[#1F1815] py-2 transition-colors"
                >
                  fresh one
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
