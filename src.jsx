import Setup from "./Setup.jsx";
import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import Intro from "./Intro.jsx";
import { Mark, Disc } from "./Brand.jsx";
import {
  ArrowUp,
  Mic,
  Square,
  Sun,
  Moon,
  Trash2,
  Plus,
  PanelLeft,
  Monitor,
  Volume2,
  VolumeX,
  Download,
  Brain,
  Focus,
  MousePointer2,
  X,
} from "lucide-react";
import "./style.css";
const api = window.aura;
function Tool({ name, on, click, children }) {
  return (
    <button aria-label={name} title={name} aria-pressed={on} onClick={click}>
      {children}
    </button>
  );
}
function Studio({ home }) {
  const [id, setId] = useState(() => crypto.randomUUID()),
    [rows, setRows] = useState([]),
    [q, setQ] = useState(""),
    [busy, setBusy] = useState(""),
    [err, setErr] = useState(""),
    [share, setShare] = useState(false),
    [teach, setTeach] = useState(true),
    [memory, setMemory] = useState(false),
    [speak, setSpeak] = useState(false),
    [label, setLabel] = useState(""),
    [rec, setRec] = useState(false),
    [sidebar, setSide] = useState(innerWidth > 800),
    [status, setStatus] = useState(null),
    [dark, setDark] = useState(localStorage.theme === "dark"),
    [replay, setReplay] = useState(0);
  useEffect(() => {
    const escape = (e) => {
      if (e.key === "Escape") setSide(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  const [options, setOptions] = useState([]);
  const end = useRef(),
    mic = useRef(),
    field = useRef();
  const current = rows.filter((r) => r.session === id);
  async function work(text, fn) {
    setErr("");
    setBusy(text);
    try {
      await fn();
    } catch (e) {
      setErr(e.message.replace(/^.*?Error: /, ""));
    } finally {
      setBusy("");
    }
  }
  useEffect(() => {
    if (!api) {
      setErr("Open the AURA Mac app for local sessions.");
      return;
    }
    work("Opening sessions", async () => setRows(await api("list")));
    const ping = () =>
      api("status")
        .then(setStatus)
        .catch(() => setStatus(null));
    ping();
    const interval = setInterval(ping, 9000);
    return () => {
      clearInterval(interval);
      speechSynthesis.cancel();
      mic.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [busy, id, rows, replay]);
  function select(next) {
    setId(next);
    setQ("");
    setErr("");
    setLabel("");
    setOptions([]);
    setReplay(0);
    speechSynthesis.cancel();
    if (innerWidth <= 800) setSide(false);
  }
  function say(text) {
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  }
  function send() {
    if (!q.trim() || busy || rec || !api) return;
    setLabel("");
    setOptions([]);
    setReplay(0);
    work(
      share ? "Reading your screen and thinking" : "Thinking locally",
      async () => {
        const res = await api("ask", { id, q: q.trim(), share, teach, memory });
        setRows(res.rows);
        setLabel(res.label || "");
        setOptions(res.options);
        setQ("");
        if (speak) say(res.rows.at(-1).answer);
      },
    );
  }
  function record() {
    if (rec) {
      mic.current.stop();
      return;
    }
    work("Opening microphone", async () => {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = (mic.current = new MediaRecorder(stream)),
        chunks = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        clearTimeout(timer);
        stream.getTracks().forEach((t) => t.stop());
        setRec(false);
        work("Transcribing locally", async () => {
          const text = await api(
            "listen",
            new Uint8Array(await new Blob(chunks).arrayBuffer()),
          );
          if (!text)
            throw Error("No speech detected. Move closer to the microphone.");
          setQ((v) => (v + " " + text).trim().slice(0, 2000));
          field.current.focus();
        });
      };
      r.start();
      setRec(true);
      const timer = setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 45000);
    });
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          current
            .map((r, i) => "## " + (i + 1) + ". " + r.q + "\n\n" + r.answer)
            .join("\n\n"),
        ],
        { type: "text/markdown" },
      ),
    );
    a.download = "AURA-session.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  const locked = !!busy || rec;
  return (
    <div className={"studio " + (dark ? "dark" : "")}>
      <div className="bar">
        <Tool name="Toggle history" click={() => setSide(!sidebar)}>
          <PanelLeft />
        </Tool>
        <button aria-label="AURA home" disabled={locked} onClick={home}>
          <Mark />
        </button>
        <span className="status">
          {status
            ? status.online
              ? "Built with Llama · Local"
              : status.starting
                ? "Loading Llama…"
                : "Model offline"
            : "Connecting…"}
        </span>
        <Tool
          name="Switch theme"
          click={() => {
            localStorage.theme = dark ? "light" : "dark";
            setDark(!dark);
          }}
        >
          {dark ? <Sun /> : <Moon />}
        </Tool>
      </div>
      <div className="body">
        {sidebar && (
          <aside>
            <button
              className="outline"
              disabled={locked}
              onClick={() => select(crypto.randomUUID())}
            >
              <Plus />
              New session
            </button>
            <h4>Session history</h4>
            {!rows.length && <p>Your conversations will appear here.</p>}
            {[
              ...new Map(
                rows.map((r) => [
                  r.session,
                  rows.find((s) => s.session === r.session),
                ]),
              ).values(),
            ]
              .reverse()
              .map((r) => (
                <button
                  key={r.session}
                  className={"row " + (r.session === id ? "selected" : "")}
                  disabled={locked}
                  onClick={() => select(r.session)}
                >
                  {r.q}
                </button>
              ))}
          </aside>
        )}
        <article
          onPointerDown={() => {
            if (innerWidth <= 800) setSide(false);
          }}
        >
          <div className="tools">
            <button disabled={locked} onClick={() => setTeach(!teach)}>
              {teach ? "Teach me" : "Direct answer"} ⇄
            </button>
            {current.length > 0 && (
              <>
                <button
                  disabled={locked}
                  onClick={() => setReplay(replay ? 0 : 1)}
                >
                  {replay ? "Exit replay" : "Replay"}
                </button>
                <Tool name="Export Markdown" click={download}>
                  <Download />
                </Tool>
                <Tool
                  name="Delete session"
                  click={() => {
                    if (
                      !locked &&
                      confirm("Delete this conversation from this Mac?")
                    )
                      work("Deleting", async () => {
                        setRows(await api("remove", id));
                        select(crypto.randomUUID());
                      });
                  }}
                >
                  <Trash2 />
                </Tool>
              </>
            )}
          </div>
          <div className="thread" aria-live="polite">
            {!current.length && !busy && (
              <div className="empty">
                <Disc />
                <h2>Where are you stuck?</h2>
                <p>
                  {teach
                    ? "Describe your goal for step-by-step guidance."
                    : "Ask for a direct solution."}{" "}
                  {share
                    ? "I’ll read the main screen behind this window when you send."
                    : "Your screen is off. Switch it on to ask about another app."}
                </p>
              </div>
            )}
            {(replay ? current.slice(replay - 1, replay) : current).map((r) => (
              <div key={r.id} className="exchange">
                <b>{r.q}</b>
                <div className="by">
                  <Mark />
                  <Tool name="Read aloud" click={() => say(r.answer)}>
                    <Volume2 />
                  </Tool>
                </div>
                <div>{r.answer}</div>
              </div>
            ))}
            {!!options.length && share && !replay && !busy && (
              <div className="targets">
                <input
                  list="labels"
                  type="search"
                  value={label}
                  placeholder="Find text on screen…"
                  aria-label="Find screen label"
                  onChange={(e) => setLabel(e.target.value)}
                />
                <datalist id="labels">
                  {options.map((text) => (
                    <option key={text} value={text} />
                  ))}
                </datalist>
                {options.includes(label) && (
                  <>
                    <button
                      onClick={() =>
                        work("Highlighting", async () => {
                          await api("choose", label);
                          await api("show");
                        })
                      }
                    >
                      <Focus />
                      Show me
                    </button>
                    <button
                      onClick={() =>
                        work("Checking target", async () => {
                          await api("choose", label);
                          if (await api("click")) {
                            setLabel("");
                            setOptions([]);
                          }
                        })
                      }
                    >
                      <MousePointer2 />
                      Click once…
                    </button>
                  </>
                )}
              </div>
            )}
            {busy && <div className="loading">{busy}</div>}
            <div ref={end} />
          </div>
          {err && (
            <div role="alert">
              {err}
              <Tool name="Dismiss" click={() => setErr("")}>
                <X />
              </Tool>
            </div>
          )}
          {replay ? (
            <div className="tools">
              <button
                disabled={replay === 1}
                onClick={() => setReplay(replay - 1)}
              >
                Previous
              </button>
              {replay} / {current.length}
              <button
                disabled={replay === current.length}
                onClick={() => setReplay(replay + 1)}
              >
                Next
              </button>
            </div>
          ) : (
            <div className="composer">
              <textarea
                ref={field}
                aria-label="Ask AURA"
                maxLength={2000}
                readOnly={locked}
                placeholder={
                  rec
                    ? "Listening… Stop to review your words."
                    : "Ask AURA anything…"
                }
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    send();
                  }
                }}
              />
              <div className="tools">
                <Tool
                  name="Read screen on each send"
                  on={share}
                  click={() => {
                    setShare(!share);
                    setLabel("");
                    setOptions([]);
                  }}
                >
                  <Monitor />
                  Screen {share ? "on" : "off"}
                </Tool>
                <Tool
                  name="Remember last three questions across sessions"
                  on={memory}
                  click={() => setMemory(!memory)}
                >
                  <Brain />
                </Tool>
                <Tool
                  name="Speak answers"
                  on={speak}
                  click={() => {
                    speechSynthesis.cancel();
                    setSpeak(!speak);
                  }}
                >
                  {speak ? <Volume2 /> : <VolumeX />}
                </Tool>
                <Tool
                  name={rec ? "Stop recording" : "Dictate"}
                  on={rec}
                  click={() => !busy && api && record()}
                >
                  {rec ? <Square /> : <Mic />}
                </Tool>
                <button
                  className="send"
                  aria-label="Send"
                  disabled={locked || !q.trim() || !api}
                  onClick={send}
                >
                  <ArrowUp />
                </button>
              </div>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
function App() {
  const [open, set] = useState(false);
  if (open === "setup")
    return <Setup back={() => set(false)} enter={() => set(true)} />;
  return open ? (
    <Studio home={() => set(false)} />
  ) : (
    <Intro
      enter={() => {
        scrollTo({ top: 0, behavior: "instant" });
        set("setup");
      }}
    />
  );
}
createRoot(document.getElementById("root")).render(<App />);
