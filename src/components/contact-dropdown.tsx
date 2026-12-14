"use client";

import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { nexaluxeAddress, nexaluxeEmail, nexaluxeMapUrl, nexaluxePhone, nexaluxeWhatsApp } from "@/data/catalog";

type ContactPosition = { top: number; right: number; width: number; maxHeight: number };
type ContactDropdownContextValue = { openContact: (anchor?: HTMLElement | null) => void };
const ContactDropdownContext = createContext<ContactDropdownContextValue | null>(null);

export function ContactDropdownProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<ContactPosition>({ top: 84, right: 20, width: 370, maxHeight: 560 });
  const anchorElement = useRef<HTMLElement | null>(null);

  const measurePosition = useCallback((element: HTMLElement | null): ContactPosition => {
    const viewportWidth = Math.min(window.innerWidth, window.visualViewport?.width ?? window.innerWidth);
    const viewportHeight = Math.min(window.innerHeight, window.visualViewport?.height ?? window.innerHeight);
    const width = Math.max(0, Math.min(370, viewportWidth - 24));
    const maxRight = Math.max(12, viewportWidth - width - 12);
    const bounds = element?.getBoundingClientRect();
    const desiredRight = bounds ? viewportWidth - bounds.right : 20;
    const right = Math.max(12, Math.min(desiredRight, maxRight));
    const panelHeight = Math.min(560, viewportHeight - 24);
    let top = bounds ? bounds.bottom + 8 : 84;
    if (top + panelHeight > viewportHeight - 12 && bounds) top = Math.max(12, bounds.top - panelHeight - 8);
    top = Math.max(12, Math.min(top, Math.max(12, viewportHeight - 180)));
    return { top, right, width, maxHeight: Math.max(120, viewportHeight - top - 12) };
  }, []);

  const openContact = useCallback((element?: HTMLElement | null) => {
    anchorElement.current = element ?? null;
    setPosition(measurePosition(anchorElement.current));
    setOpen(true);
  }, [measurePosition]);

  const closeContact = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const reposition = () => setPosition(measurePosition(anchorElement.current));
    window.addEventListener("resize", reposition);
    window.visualViewport?.addEventListener("resize", reposition);
    return () => {
      window.removeEventListener("resize", reposition);
      window.visualViewport?.removeEventListener("resize", reposition);
    };
  }, [open, measurePosition]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("contact") !== "open") return;
    setPosition(measurePosition(null));
    setOpen(true);
    url.searchParams.delete("contact");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, [measurePosition]);

  return (
    <ContactDropdownContext.Provider value={{ openContact }}>
      {children}
      <ContactDropdownExperience open={open} position={position} anchorElement={anchorElement} onClose={closeContact} />
    </ContactDropdownContext.Provider>
  );
}

export function useContactDropdown() {
  const context = useContext(ContactDropdownContext);
  if (!context) throw new Error("useContactDropdown must be used inside ContactDropdownProvider");
  return context;
}

function ContactDropdownExperience({ open, position, anchorElement, onClose }: {
  open: boolean;
  position: ContactPosition;
  anchorElement: { current: HTMLElement | null };
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !anchorElement.current?.contains(target)) onClose();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        anchorElement.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open, anchorElement, onClose]);

  if (!open) return null;
  const whatsappHref = `https://wa.me/${nexaluxeWhatsApp}?text=${encodeURIComponent("Hello Nexaluxe Homes, I have a question about a product or project.")}`;

  return (
    <aside
      ref={panelRef}
      className="contact-dropdown"
      style={{ top: `${position.top}px`, right: `${position.right}px`, width: `${position.width}px`, maxHeight: `${position.maxHeight}px` }}
      role="dialog"
      aria-modal="false"
      aria-labelledby="contact-dropdown-title"
      tabIndex={-1}
    >
      <div className="contact-dropdown-header">
        <div><p className="eyebrow"><span /> Here to help</p><h2 id="contact-dropdown-title">Talk to our team.</h2></div>
        <button className="icon-button contact-dropdown-close" type="button" onClick={onClose} aria-label="Close contact options"><ContactGlyph type="close" /></button>
      </div>
      <p className="contact-dropdown-intro">Questions about a product, delivery or your project? Choose how to reach us.</p>
      <div className="contact-dropdown-links">
        <a href={`tel:${nexaluxePhone.replaceAll(" ", "")}`}><span className="contact-dropdown-icon contact-dropdown-icon-phone"><ContactGlyph type="phone" /></span><span><small>CALL</small><strong>{nexaluxePhone}</strong></span><b aria-hidden="true">↗</b></a>
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer"><span className="contact-dropdown-icon contact-dropdown-icon-whatsapp"><ContactGlyph type="whatsapp" /></span><span><small>WHATSAPP</small><strong>Get a quick answer</strong></span><b aria-hidden="true">↗</b></a>
        <a href={`mailto:${nexaluxeEmail}`}><span className="contact-dropdown-icon contact-dropdown-icon-email"><ContactGlyph type="email" /></span><span><small>EMAIL</small><strong>{nexaluxeEmail}</strong></span><b aria-hidden="true">↗</b></a>
        <a href={nexaluxeMapUrl} target="_blank" rel="noopener noreferrer"><span className="contact-dropdown-icon contact-dropdown-icon-map"><ContactGlyph type="map" /></span><span><small>VISIT</small><strong>{nexaluxeAddress}</strong></span><b aria-hidden="true">↗</b></a>
      </div>
    </aside>
  );
}

function ContactGlyph({ type }: { type: "phone" | "whatsapp" | "email" | "map" | "close" }) {
  if (type === "whatsapp") return <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true"><path fill="#25D366" d="M12 2.2a9.7 9.7 0 0 0-8.35 14.63L2.3 21.7l5.02-1.31A9.7 9.7 0 1 0 12 2.2Z" /><path fill="#fff" d="M8.1 6.9c-.25-.57-.51-.58-.75-.59h-.64c-.22 0-.58.08-.88.41-.3.32-1.15 1.12-1.15 2.74s1.18 3.18 1.34 3.4c.16.21 2.27 3.63 5.6 4.94 2.77 1.09 3.33.87 3.93.82.6-.06 1.92-.79 2.19-1.55.27-.77.27-1.43.19-1.56-.08-.14-.3-.22-.63-.38-.33-.16-1.92-.95-2.21-1.06-.3-.11-.52-.16-.73.16-.22.32-.84 1.06-1.03 1.28-.19.21-.38.24-.71.08-.32-.16-1.37-.5-2.61-1.59-.97-.86-1.62-1.92-1.81-2.25-.19-.32-.02-.5.14-.66.14-.14.32-.38.49-.57.16-.19.21-.32.32-.54.11-.22.06-.41-.03-.57-.08-.16-.72-1.79-.99-2.45Z" /></svg>;
  if (type === "email") return <svg width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 18V7l8 6 8-6v11" stroke="#4285F4" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" /><path d="m4 7 8 6 8-6" stroke="#EA4335" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" /><path d="M20 7v11" stroke="#34A853" strokeWidth="2.1" strokeLinecap="round" /><path d="M20 7 12 13" stroke="#FBBC04" strokeWidth="2.1" strokeLinecap="round" /></svg>;
  if (type === "map") return <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 22s-8-7.5-8-13a8 8 0 1 1 16 0c0 5.5-8 13-8 13Z" /><path fill="#34A853" d="m5.1 5.8 4.2 2.4-.4 4-3.4 2.9L4 11.5 4.1 8Z" /><path fill="#FBBC04" d="m14.8 8.2 4.8-1.5.3 3.7-2.7 4.2-3.8-1.5Z" /><circle cx="12" cy="9" r="3.1" fill="#4285F4" /><circle cx="12" cy="9" r="1.35" fill="#fff" /></svg>;
  const common = { width: 19, height: 19, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  const paths = {
    phone: <path d="M7.3 3.8h2.4l1.2 4-1.7 1.6a14.7 14.7 0 005.4 5.4l1.6-1.7 4 1.2v2.4a2.4 2.4 0 01-2.7 2.4A17.5 17.5 0 014.9 6.5a2.4 2.4 0 012.4-2.7Z" />,
    whatsapp: <><path d="M20.4 11.7a8.4 8.4 0 01-12.3 7.5L4 20l.8-3.8a8.4 8.4 0 1115.6-4.5Z" /><path d="M9 8.3c.3-.3.6-.3.9.1l.8 1.6c.1.3.1.5-.2.8l-.5.5a6.5 6.5 0 002.8 2.8l.5-.5c.3-.3.5-.3.8-.2l1.6.8c.4.2.4.6.1.9-.5.7-1.2 1-2 1-2.7-.2-6.2-3.6-6.4-6.4 0-.8.3-1.5 1-2Z" /></>,
    email: <><rect x="3.5" y="5.5" width="17" height="13" rx="1.8" /><path d="m4.5 7 7.5 6 7.5-6" /></>,
    map: <><path d="M19 10.2c0 5-7 10.4-7 10.4S5 15.2 5 10.2a7 7 0 1114 0Z" /><circle cx="12" cy="10" r="2.2" /></>,
    close: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return <svg {...common}>{paths[type]}</svg>;
}
