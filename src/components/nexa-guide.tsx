"use client";

import { type CSSProperties, type FormEvent, type PointerEvent, useEffect, useRef, useState } from "react";

type Message = { role: "assistant" | "user"; text: string };
type Point = { left: number; top: number };
type Drag = Point & {
  target: "launcher" | "panel";
  pointerId: number;
  startX: number;
  startY: number;
  width: number;
  height: number;
  moved: boolean;
};

const POSITION_KEY = "nexaluxe-guide-position-v1";
const OPEN_EVENT = "nexaluxe:open-guide";

export function openNexaGuide() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(OPEN_EVENT));
}

function boundedPoint(left: number, top: number, width: number, height: number): Point {
  return {
    left: Math.min(Math.max(8, left), Math.max(8, window.innerWidth - width - 8)),
    top: Math.min(Math.max(8, top), Math.max(8, window.innerHeight - height - 8)),
  };
}

function isPoint(value: unknown): value is Point {
  if (!value || typeof value !== "object") return false;
  const point = value as Point;
  return Number.isFinite(point.left) && Number.isFinite(point.top);
}

function GuideIcon({ name, size = 18 }: { name: "robot" | "arrow" | "close"; size?: number }) {
  const paths = {
    robot: <><path d="M12 3v2.5" /><circle cx="12" cy="2.5" r="1" /><rect x="4" y="6" width="16" height="14" rx="4" /><path d="M8 12v.1M16 12v.1M9 16h6" strokeWidth="2.4" /><path d="M2.5 11v4M21.5 11v4" /></>,
    arrow: <><path d="M4 12h15M13 5l7 7-7 7" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  };

  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function NexaGuide() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "Welcome to Nexaluxe. Tell me what you’re finishing and I’ll help you find a good place to start." },
  ]);
  const [launcherPosition, setLauncherPosition] = useState<Point | null>(null);
  const [panelPosition, setPanelPosition] = useState<Point | null>(null);
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    function openGuide() { setOpen(true); }
    window.addEventListener(OPEN_EVENT, openGuide);
    return () => window.removeEventListener(OPEN_EVENT, openGuide);
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(POSITION_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as { launcher?: unknown; panel?: unknown };
      if (isPoint(parsed.launcher)) {
        const node = launcherRef.current;
        setLauncherPosition(boundedPoint(parsed.launcher.left, parsed.launcher.top, node?.offsetWidth ?? 190, node?.offsetHeight ?? 53));
      }
      if (isPoint(parsed.panel)) {
        const node = panelRef.current;
        setPanelPosition(boundedPoint(parsed.panel.left, parsed.panel.top, node?.offsetWidth ?? 380, node?.offsetHeight ?? 590));
      }
    } catch {
      // Keep the default location if saved browser data is unavailable.
    }
  }, []);

  useEffect(() => {
    if (!launcherPosition && !panelPosition) return;
    try {
      window.localStorage.setItem(POSITION_KEY, JSON.stringify({ launcher: launcherPosition, panel: panelPosition }));
    } catch {
      // Dragging still works when browser storage is disabled.
    }
  }, [launcherPosition, panelPosition]);

  useEffect(() => {
    function keepInView() {
      if (launcherPosition && launcherRef.current) {
        setLauncherPosition(boundedPoint(launcherPosition.left, launcherPosition.top, launcherRef.current.offsetWidth, launcherRef.current.offsetHeight));
      }
      if (panelPosition && panelRef.current) {
        setPanelPosition(boundedPoint(panelPosition.left, panelPosition.top, panelRef.current.offsetWidth, panelRef.current.offsetHeight));
      }
    }
    window.addEventListener("resize", keepInView);
    return () => window.removeEventListener("resize", keepInView);
  }, [launcherPosition, panelPosition, open]);

  function startDrag(target: Drag["target"], event: PointerEvent<HTMLElement>) {
    if (event.button !== 0) return;
    if (target === "panel" && (event.target as HTMLElement).closest("button")) return;
    const dragSurface = target === "panel" ? panelRef.current ?? event.currentTarget : event.currentTarget;
    const rect = dragSurface.getBoundingClientRect();
    dragRef.current = {
      target,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 5) {
      drag.moved = true;
      if (drag.target === "launcher") suppressClick.current = true;
    }
    if (!drag.moved) return;
    const point = boundedPoint(drag.left + dx, drag.top + dy, drag.width, drag.height);
    if (drag.target === "launcher") setLauncherPosition(point);
    else setPanelPosition(point);
  }

  function endDrag(event: PointerEvent<HTMLElement>) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  }

  function toggleGuide() {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setOpen((current) => !current);
  }

  function getReply(question: string) {
    const text = question.toLowerCase();
    if (/door|entry|wood|steel/.test(text)) return "The catalogue currently includes steel exterior doors from KSh 55,000 and wooden door designs. Share the opening size and finish you like, and I can help organise the questions to confirm with the team.";
    if (/tile|ceramic|bath|floor|wall|surface/.test(text)) return "For a tile or surface estimate, start with the room length and width plus the tile size you’re considering. I can help organise the measurements; exact pack coverage and wastage need to be confirmed for the product.";
    if (/socket|switch|electrical|light|lighting/.test(text)) return "I can help you find the electrical fittings range. Share the room and fitting you need; ratings and installation details should be confirmed against the specific product and a qualified installer.";
    if (/price|cost|budget|quote/.test(text)) return "I can show listed prices for the door products currently in this preview. Prices, stock, delivery and bulk quotes should be confirmed with Nexaluxe before you order.";
    return "Tell me which room you’re working on, what you need (for example a door, lighting or electrical fittings), and any measurements or finish preferences. I’ll point you to a useful starting place.";
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.trim();
    if (!question) return;
    setMessages((current) => [...current, { role: "user", text: question }, { role: "assistant", text: getReply(question) }]);
    setInput("");
  }

  const launcherStyle: CSSProperties | undefined = launcherPosition
    ? { left: launcherPosition.left, top: launcherPosition.top, right: "auto", bottom: "auto" }
    : undefined;
  const panelStyle: CSSProperties | undefined = panelPosition
    ? { left: panelPosition.left, top: panelPosition.top, right: "auto", bottom: "auto" }
    : undefined;

  return (
    <>
      <button
        ref={launcherRef}
        className="assistant-fab"
        type="button"
        style={launcherStyle}
        onClick={toggleGuide}
        onPointerDown={(event) => startDrag("launcher", event)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        aria-pressed={open}
        aria-label={open ? "Close Nexa Guide" : "Open Nexa Guide"}
        title="Drag to move · click to open or close"
      >
        <span className="assistant-fab-bot"><GuideIcon name="robot" size={21} /></span><span>Ask Nexa Guide</span>
      </button>

      {open && (
        <div
          ref={panelRef}
          className="assistant-panel"
          style={panelStyle}
          role="dialog"
          aria-modal="false"
          aria-labelledby="assistant-title"
        >
          <div
            className="assistant-header"
            onPointerDown={(event) => startDrag("panel", event)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            title="Drag this bar to move Nexa Guide"
          >
            <div className="assistant-avatar"><GuideIcon name="robot" size={21} /></div>
            <div><h2 id="assistant-title">Nexa Guide</h2><span>Drag to move · Here to help you plan</span></div>
            <button className="icon-button" type="button" onClick={() => setOpen(false)} aria-label="Close assistant"><GuideIcon name="close" size={19} /></button>
          </div>
          <div className="assistant-context"><span className="online-dot" /> Product guidance preview · Replies are scripted</div>
          <div className="message-list" aria-live="polite">
            {messages.map((message, index) => <div className={`chat-message ${message.role}`} key={`${message.role}-${index}`}>{message.role === "assistant" && <span className="message-avatar"><GuideIcon name="robot" size={15} /></span>}<p>{message.text}</p></div>)}
          </div>
          {messages.length === 1 && <div className="suggested-prompts"><button type="button" onClick={() => setInput("Help me choose a door")}>Help me choose a door <GuideIcon name="arrow" size={13} /></button><button type="button" onClick={() => setInput("How do I estimate tiles for a room?")}>Plan tile quantities <GuideIcon name="arrow" size={13} /></button></div>}
          <form className="assistant-form" onSubmit={submit}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about your project…" aria-label="Ask Nexa Guide" /><button type="submit" aria-label="Send message" disabled={!input.trim()}><GuideIcon name="arrow" size={18} /></button></form>
          <p className="assistant-disclaimer">Preview guidance only. Confirm prices, stock and technical specifications with the Nexaluxe team.</p>
        </div>
      )}
    </>
  );
}
