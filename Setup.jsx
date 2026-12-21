import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Pause,
  Download,
  RotateCcw,
} from "lucide-react";
import "./setup.css";
const api = window.aura;
function Dial({ ratio, phase }) {
  return (
    <svg className="dial" viewBox="-190 -190 380 380" aria-hidden="true">
      <circle
        r="182"
        stroke="currentColor"
        strokeOpacity=".2"
        fill="none"
        strokeDasharray="1 7"
      />
      <g className={phase === "downloading" ? "spinning" : ""}>
        {Array.from({ length: 104 }, (_, i) => {
          const angle = (i / 104) * Math.PI * 2;
          return (
            <path
              key={i}
              d={`M 0 -65 Q 20 -96 3 ${-136 - 24 * Math.sin(angle * 3) - 10 * Math.cos(angle * 5)}`}
              transform={`rotate(${(i * 360) / 104})`}
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
              stroke={
                i < ratio * 104
                  ? "#ad4829"
                  : phase === "idle"
                    ? ["#674354", "#935555", "#ce7255", "#e19169"][
                        Math.floor(i / 26)
                      ]
                    : "#ad9d9c"
              }
            />
          );
        })}
      </g>
      {phase === "idle" ? (
        <path
          d="M0 -21v42m-16 -16 16 16 16 -16"
          stroke="currentColor"
          fill="none"
          strokeWidth="4"
        />
      ) : (
        <text
          y="12"
          textAnchor="middle"
          fontFamily="Anton"
          fontSize="32"
          fill="currentColor"
        >
          {Math.floor(ratio * 100)}%
        </text>
      )}
    </svg>
  );
}
export default function Setup({ back, enter }) {
  const [s, set] = useState(null),
    [issue, error] = useState(""),
    [access, permissions] = useState([]);
  useEffect(() => {
    let live = true,
      first = true,
      timer;
    async function poll() {
      try {
        const state = await api("installation");
        if (!live) return;
        if (state.phase === "ready") {
          if (first) {
            enter();
            return;
          }
          permissions(await api("permissions"));
        }
        first = false;
        set(state);
      } catch {
        error("Unable to check installation. Reopen AURA.");
      }
      if (live) timer = setTimeout(poll, 400);
    }
    poll();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, []);
  async function act(name, arg) {
    try {
      const res = await api(name, arg);
      if (name === "license" && res) error("Unable to open the license file.");
      else error("");
    } catch {
      error("Something interrupted setup. Reopen AURA to resume.");
    }
  }
  const phase = s?.phase || "checking",
    ready = phase === "ready",
    paused = phase === "paused",
    busy = phase === "downloading",
    checking = phase === "checking",
    failed = phase === "error";
  const ratio = s ? s.done / s.total : 0;
  return (
    <div className={"setup " + (ready ? "complete" : "")}>
      <div className="setupnav">
        <button onClick={back}>
          <ArrowLeft size={17} /> Back
        </button>
        <span>AURA / MACOS</span>
      </div>
      <div className="stage">
        <Dial phase={phase} ratio={ratio} />
        <div className="instructions">
          <div className="eyebrow">
            {ready ? "02 / 02   ·   Permissions" : "01 / 02   ·   Local models"}
          </div>
          <h2>
            {ready
              ? "Your controls."
              : busy
                ? "Downloading."
                : checking
                  ? "Verifying."
                  : paused
                    ? "On pause."
                    : failed
                      ? "Let’s retry."
                      : "Make it local."}
          </h2>
          {ready ? (
            <>
              <p>
                Start with text. AURA requests each permission only when you use
                that feature.
              </p>
              {[
                "Screen Recording · Read screen text",
                "Microphone · Dictate questions",
                "Accessibility · Approve clicks",
              ].map((t, i) => (
                <div className="modelrow" key={t}>
                  {t}
                  <span>
                    {access[i] === "granted"
                      ? "Allowed"
                      : access[i] === "denied"
                        ? "Off"
                        : "Optional"}
                  </span>
                </div>
              ))}
              <button className="primary" onClick={enter}>
                Start a session <ArrowUpRight />
              </button>
            </>
          ) : (
            <>
              <p>
                {busy || paused
                  ? "Progress is saved on this Mac. You can close AURA and resume later."
                  : checking
                    ? "Checking the files on this Mac against their published fingerprints."
                    : "One download for offline guidance and dictation. Allow 2.7 GB of free space. Your screen and audio stay on this Mac."}
              </p>
              {["Llama 3.2 · Ollama", "Whisper small · Hugging Face"].map(
                (name, i) => (
                  <div key={name} className="modelrow">
                    {name}
                    <span>
                      {s &&
                        (i === 0
                          ? s.index > 0
                          : s.done === s.total && !checking) && (
                          <Check size={15} />
                        )}
                      {i ? "486 MB" : "2.02 GB"}
                    </span>
                  </div>
                ),
              )}
              {phase !== "idle" && (
                <>
                  <progress aria-label="Model download" max="1" value={ratio} />
                  <div className="meter" aria-live="polite">
                    {Math.floor((s?.done || 0) / 1e6)} /{" "}
                    {Math.ceil((s?.total || 2506000000) / 1e6)} MB
                  </div>
                </>
              )}
              {s?.error && <div role="alert">{s.error}</div>}
              <button
                className="primary"
                disabled={checking}
                onClick={() => act(busy ? "pause" : "install")}
              >
                {busy
                  ? "Pause"
                  : paused
                    ? "Resume download"
                    : failed
                      ? "Retry download"
                      : checking
                        ? "Checking files…"
                        : "Download models"}
                {busy ? (
                  <Pause size={18} />
                ) : failed ? (
                  <RotateCcw size={18} />
                ) : (
                  <Download size={18} />
                )}
              </button>
              <div className="terms">
                Built with Llama. Downloading means you agree to the{" "}
                <button onClick={() => act("license")}>Llama license</button>{" "}
                and{" "}
                <button onClick={() => act("license", "policy")}>
                  acceptable use policy
                </button>
                .
              </div>
            </>
          )}
          {issue && <div role="alert">{issue}</div>}
        </div>
      </div>
    </div>
  );
}
