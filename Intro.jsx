import React, { useEffect, useState, useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  ArrowUpRight,
  ArrowDown,
  ArrowRight,
  Menu,
  X,
  Play,
  ArrowLeft,
  ArrowUp,
} from "lucide-react";
import Scatter from "./Scatter.jsx";
import { Mark, AppleMark } from "./Brand.jsx";
import "./intro.css";
import { version } from "./package.json";
const repo = "https://github.com/shrihanshu/AURA";
const steps = [
  [
    "Ask about your screen.",
    "With VS Code behind AURA, turn on Screen and send your question. AURA reads text on the primary display using Apple Vision.",
    "answer",
    "AURA answering “Find the division in average()” with return total / count",
  ],
  [
    "Find the exact line.",
    "Pick the matching text and choose Show me. The orange outline locates return total / count on line six.",
    "highlight",
    "VS Code with the division highlighted on line six",
  ],
  [
    "Approve one click.",
    "Check the highlighted target. Cancel or approve a single click. AURA checks the target again before acting.",
    "approve",
    "macOS confirmation for a click on return total / count",
  ],
  [
    "Revisit the answer.",
    "Open the session from History and replay it one step at a time. Export the exchange as Markdown or delete it from this Mac.",
    "dark",
    "Replay of the saved answer in dark mode",
  ],
];
const features = [
  [
    "Dictate a question",
    "Record up to 45 seconds. Whisper transcribes locally, so you can edit before sending. Use the speaker to hear a reply.",
    "start",
    "voice",
  ],
  [
    "Choose how to learn",
    "Switch between Teach me for a walkthrough and Direct answer for a short response.",
    "start",
    "learn",
  ],
  [
    "Carry context forward",
    "Turn on memory to include your last three questions across sessions. Your history lives in a local SQLite database.",
    "start",
    "memory",
  ],
  [
    "Review a session",
    "Switch to dark mode, reopen a conversation and step through your questions with Replay.",
    "dark",
    "review",
  ],
];
function Frame({ index }) {
  const [, , image, alt] = steps[index];
  return (
    <div className={"frame " + image} key={image}>
      <img src={"./" + image + ".png"} alt={alt} loading="lazy" />
    </div>
  );
}
function Tour({ selected }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const [active, set] = useState(0);
  const reduced = useReducedMotion();
  const [compact, compactMode] = useState(false);
  useEffect(() => {
    const query = matchMedia(
      "(max-height:600px), (prefers-reduced-motion:reduce)",
    );
    const update = () => compactMode(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const zoom = useTransform(
    scrollYProgress,
    [0, 0.25, 0.5, 0.75, 1],
    [1, 1.09, 1, 1.08, 1],
  );
  useEffect(
    () =>
      scrollYProgress.on("change", (n) => {
        if (!compact) set(Math.round(n * 3));
      }),
    [scrollYProgress, compact],
  );
  function jump(i) {
    if (compact) {
      set(i);
      return;
    }
    const el = ref.current;
    window.scrollTo({
      top:
        el.getBoundingClientRect().top +
        scrollY +
        ((el.offsetHeight - innerHeight) * i) / 3,
    });
  }
  return (
    <section id="tour" ref={ref}>
      <div className="pinned">
        <div className="notes">
          <h2 key={active}>{steps[active][0]}</h2>
          <p>{steps[active][1]}</p>
          <div className="rail">
            {steps.map(([title], i) => (
              <button
                key={title}
                aria-label={title}
                aria-current={i === active ? "step" : undefined}
                onClick={() => jump(i)}
              >
                0{i + 1}
              </button>
            ))}
          </div>
        </div>
        <button
          className="screen"
          onClick={() => selected(active)}
          aria-label="Expand this step"
        >
          <motion.div style={{ scale: reduced ? 1 : zoom }}>
            <Frame index={active} />
          </motion.div>
        </button>
        <motion.div className="track" style={{ scaleX: scrollYProgress }} />
      </div>
    </section>
  );
}
function Art() {
  const reduced = useReducedMotion();
  const ref = useRef();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "15%"]);
  return (
    <motion.div
      className="art"
      ref={ref}
      style={{ y: reduced ? 0 : y }}
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== "mouse") return;
        const b = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty(
          "--x",
          ((e.clientX - b.left) / b.width - 0.5) * 16 + "deg",
        );
        e.currentTarget.style.setProperty(
          "--y",
          (0.5 - (e.clientY - b.top) / b.height) * 16 + "deg",
        );
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty("--x");
        e.currentTarget.style.removeProperty("--y");
      }}
    >
      <Scatter reduced={reduced} />
    </motion.div>
  );
}
export default function Intro({ enter }) {
  const [menu, toggle] = useState(false),
    [index, set] = useState(0),
    [feature, choose] = useState(0);
  const reduced = useReducedMotion();
  const field = useRef(),
    dialog = useRef(),
    menuButton = useRef();
  const desktop = !!window.aura;
  function expand(i) {
    set(i);
    dialog.current.showModal();
  }
  function action(cls) {
    return desktop ? (
      <button className={cls} onClick={enter}>
        Open AURA <ArrowUpRight size={18} />
      </button>
    ) : (
      <a
        className={cls}
        href={`${repo}/releases/download/v${version}/AURA-${version}-macOS-arm64.zip`}
      >
        <AppleMark /> Get for Mac
      </a>
    );
  }
  useEffect(() => {
    const esc = (e) => {
      if (e.key === "Escape" && menu) {
        toggle(false);
        menuButton.current.focus();
      }
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [menu]);
  const [, , file, crop] = features[feature];
  return (
    <main id="top" className="landing">
      <header
        onClick={(e) => {
          if (e.target.closest("a")) toggle(false);
        }}
      >
        <a href="#top" aria-label="AURA home">
          <Mark />
        </a>
        <nav id="links" className={menu ? "visible" : ""}>
          <a href="#tour">Walkthrough</a>
          <a href="#features">Features</a>
          <a href="#privacy">Privacy</a>
          {!desktop && <a href={repo}>GitHub ↗</a>}
        </nav>
        {action("outline")}
        <button
          className="toggle"
          ref={menuButton}
          aria-controls="links"
          aria-expanded={menu}
          aria-label="Navigation"
          onClick={() => toggle(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </header>
      <section className="hero">
        <canvas className="sky" ref={field} aria-hidden="true" />
        <div className="headline">
          <div className="label">
            <i /> On-device AI for macOS
          </div>
          <h1>
            <span>
              <b>Your screen,</b>
            </span>
            <span>
              <b>
                explained<em>.</em>
              </b>
            </span>
          </h1>
          <p>
            Ask AURA about what’s on your Mac. Get step-by-step guidance and see
            exactly where to click.
          </p>
          <div className="actions">
            {action("primary")}
            <button onClick={() => expand(0)}>
              <Play size={16} fill="currentColor" /> See it in action
            </button>
          </div>
        </div>
        <div className="art">
          <Scatter field={field} reduced={reduced} />
        </div>
        <div className="indexline">
          <a className="label" href="#tour">
            <ArrowDown size={17} /> Scroll to explore
          </a>
          <button onClick={() => expand(1)}>
            <img src="./highlight.png" alt="" />
            Find a line in VS Code <ArrowUpRight size={17} />
          </button>
        </div>
      </section>
      <Tour selected={expand} />
      <section id="features" className="spread">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className={"detail " + crop}
        >
          <div key={crop} className="lens">
            <img
              src={"./" + file + ".png"}
              loading="lazy"
              alt={features[feature][0] + " in AURA"}
            />
            <i aria-hidden="true" />
          </div>
        </motion.div>
        <div>
          <h2>Work your way.</h2>
          {features.map(([title, copy], i) => (
            <div className="feature" key={title}>
              <button aria-expanded={i === feature} onClick={() => choose(i)}>
                {title}
                <ArrowRight size={20} />
              </button>
              {i === feature && <p>{copy}</p>}
            </div>
          ))}
        </div>
      </section>
      <section id="privacy" className="privacy">
        <h2>
          What stays on your Mac<em>?</em>
        </h2>
        <div className="facts">
          {[
            [
              "Your screen",
              "Screen reading starts off. When enabled, AURA reads the main display each time you send.",
            ],
            [
              "Your questions",
              "Llama 3.2 runs locally after setup. You can ask questions offline.",
            ],
            [
              "Your voice",
              "Microphone access is optional. Audio is transcribed on your Mac.",
            ],
          ].map(([title, copy], i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ delay: i * 0.1 }}
              viewport={{ once: true }}
            >
              <h3>{title}</h3>
              <p>{copy}</p>
            </motion.div>
          ))}
        </div>
      </section>
      <section className="close">
        <Art />
        <div>
          <h2>
            Ask AURA<em>.</em>
          </h2>
          {action("primary")}
          <p>
            {desktop && <AppleMark size={15} />} Apple Silicon · macOS 27.2+ ·
            2.51 GB of models
          </p>
          {!desktop && (
            <p>
              This beta is ad hoc signed and hasn’t been notarized by Apple.{" "}
              <a href={repo + "#install"}>Read the install guide ↗</a>
            </p>
          )}
        </div>
      </section>
      <footer>
        <Mark />
        {!desktop && <a href={repo + "/issues"}>Report an issue ↗</a>}
        <a href="#top">
          Back to top <ArrowUp size={16} />
        </a>
      </footer>
      <dialog
        ref={dialog}
        aria-label="VS Code walkthrough"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") set((index + 1) % 4);
          if (e.key === "ArrowLeft") set((index + 3) % 4);
        }}
      >
        <div>
          <div className="modalnav">
            <button
              aria-label="Close walkthrough"
              onClick={() => dialog.current.close()}
            >
              <X />
            </button>
          </div>
          <Frame index={index} />
          <div className="modalnav">
            <h3>{steps[index][0]}</h3>
            <button
              aria-label="Previous step"
              onClick={() => set((index + 3) % 4)}
            >
              <ArrowLeft />
            </button>
            <button aria-label="Next step" onClick={() => set((index + 1) % 4)}>
              <ArrowRight />
            </button>
          </div>
          <p aria-live="polite">{steps[index][1]}</p>
        </div>
      </dialog>
    </main>
  );
}
