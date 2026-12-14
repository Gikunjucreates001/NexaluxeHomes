"use client";

import { type CSSProperties, type FormEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";

type GuideProduct = { id: string; name: string; sku: string | null; category: string; priceLabel: string; inStock: boolean; url: string };
type Message = { role: "assistant" | "user"; text: string; products?: GuideProduct[] };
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
    { role: "assistant", text: "Hello, I’m Nexa Guide. I can help you find products, compare catalogue details, and find your way around the website. What are you looking for today?" },
  ]);
  const [chatBusy, setChatBusy] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpBusy, setHelpBusy] = useState(false);
  const [helpNotice, setHelpNotice] = useState("");
  const [helpError, setHelpError] = useState("");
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.trim();
    if (!question || chatBusy) return;
    const previousMessages = messages.slice(-6).map(({ role, text }) => ({ role, text }));
    setMessages((current) => [...current, { role: "user", text: question }]);
    setInput("");
    setChatBusy(true);
    try {
      const response = await fetch("/api/nexa-guide", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ question, history: previousMessages }) });
      const result = await response.json() as { reply?: string; products?: GuideProduct[]; error?: string };
      if (!response.ok || !result.reply) throw new Error(result.error || "Nexa Guide couldn’t respond just now.");
      setMessages((current) => [...current, { role: "assistant", text: result.reply!, products: result.products ?? [] }]);
    } catch (error) {
      setMessages((current) => [...current, { role: "assistant", text: error instanceof Error ? error.message : "I’m sorry, I couldn’t respond just now. Please try again or ask the Nexaluxe team." }]);
    } finally {
      setChatBusy(false);
    }
  }

  async function submitHelp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (helpBusy) return;
    const form = new FormData(event.currentTarget);
    setHelpBusy(true);
    setHelpError("");
    setHelpNotice("");
    try {
      const response = await fetch("/api/nexa-guide/help", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ name: String(form.get("name") ?? ""), email: String(form.get("email") ?? ""), message: String(form.get("message") ?? ""), company: String(form.get("company") ?? "") }) });
      const result = await response.json() as { message?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "Your request could not be sent.");
      setHelpNotice(result.message || "Your request has reached the Nexaluxe team.");
      setMessages((current) => [...current, { role: "assistant", text: "Your message has been sent to the Nexaluxe team. They’ll follow up using the email you provided." }]);
      event.currentTarget.reset();
      setHelpOpen(false);
    } catch (error) {
      setHelpError(error instanceof Error ? error.message : "Your request could not be sent. Please try again.");
    } finally {
      setHelpBusy(false);
    }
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
          <div className="assistant-context"><span className="online-dot" /> Calm shopping help · current catalogue</div>
          <div className="message-list" aria-live="polite">
            {messages.map((message, index) => <div className={`chat-message ${message.role}`} key={`${message.role}-${index}`}>{message.role === "assistant" && <span className="message-avatar"><GuideIcon name="robot" size={15} /></span>}<div className="chat-message-content"><p>{message.text}</p>{message.products?.length ? <div className="assistant-product-links">{message.products.map((product) => <Link className="assistant-product-link" href={product.url} key={product.id}><span><strong>{product.name}</strong><small>{product.category}{product.sku ? ` · SKU ${product.sku}` : ""} · {product.inStock ? "Listed available" : "Enquire for availability"}</small></span><b>{product.priceLabel}</b><i aria-hidden="true">↗</i></Link>)}</div> : null}</div></div>)}
            {chatBusy && <div className="chat-message assistant"><span className="message-avatar"><GuideIcon name="robot" size={15} /></span><p className="assistant-thinking" role="status">Nexa Guide is thinking…</p></div>}
          </div>
          {messages.length === 1 && <div className="suggested-prompts"><button type="button" onClick={() => setInput("Help me choose a door")}>Help me choose a door <GuideIcon name="arrow" size={13} /></button><button type="button" onClick={() => setInput("Where can I find lights?")}>Find lighting <GuideIcon name="arrow" size={13} /></button></div>}
          <button className="assistant-human-help-toggle" type="button" aria-expanded={helpOpen} onClick={() => { setHelpOpen((value) => !value); setHelpError(""); }}>{helpOpen ? "Close request form" : "Would you like a person to help?"}<span>{helpOpen ? "−" : "+"}</span></button>
          {helpOpen && <form className="assistant-help-form" onSubmit={submitHelp}>
            <input name="company" className="assistant-honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <input name="name" placeholder="Your name" aria-label="Your name" maxLength={100} required />
            <input name="email" type="email" placeholder="Email address" aria-label="Email address" maxLength={254} required />
            <textarea name="message" placeholder="How can the Nexaluxe team help?" aria-label="Message for the Nexaluxe team" minLength={10} maxLength={1800} rows={3} required />
            {helpError && <p className="assistant-help-error" role="alert">{helpError}</p>}
            <button type="submit" disabled={helpBusy}>{helpBusy ? "Sending…" : "Send to the team"}<GuideIcon name="arrow" size={15} /></button>
          </form>}
          {helpNotice && <p className="assistant-help-success" role="status">{helpNotice}</p>}
          <form className="assistant-form" onSubmit={submit}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about your project…" aria-label="Ask Nexa Guide" /><button type="submit" aria-label="Send message" disabled={!input.trim() || chatBusy}><GuideIcon name="arrow" size={18} /></button></form>
          <p className="assistant-disclaimer">For exact stock, technical details and delivery, the team can confirm.</p>
        </div>
      )}
    </>
  );
}
