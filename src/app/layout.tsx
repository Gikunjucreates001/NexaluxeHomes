import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CartProvider } from "@/components/cart-context";
import { AccountModalProvider } from "@/components/account-modal-context";
import { ContactDropdownProvider } from "@/components/contact-dropdown";
import NexaGuide from "@/components/nexa-guide";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nexaluxe Homes | Doors and home finishes",
  description:
    "Shop doors, locks, lighting, electrical fittings and ceramic finishes from Nexaluxe Homes. Explore the catalogue or talk with our team.",
  applicationName: "Nexaluxe Homes",
  icons: {
    icon: "/nexaluxe-homes-logo-circle.png",
    apple: "/nexaluxe-homes-logo-circle.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
    children: ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('nexaluxe-theme')==='dark')document.documentElement.dataset.theme='dark'}catch{}" }} />
      </head>
      <body>
        <CartProvider>
          <AccountModalProvider><ContactDropdownProvider>{children}</ContactDropdownProvider></AccountModalProvider>
          <NexaGuide />
        </CartProvider>
      </body>
    </html>
  );
}
