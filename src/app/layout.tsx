import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { CartProvider } from "@/components/cart-context";
import { AccountModalProvider } from "@/components/account-modal-context";
import { ContactDropdownProvider } from "@/components/contact-dropdown";
import NexaGuide from "@/components/nexa-guide";
import { CatalogProvider } from "@/components/catalog-provider";
import AuthRecoveryRouter from "@/components/auth-recovery-router";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nexaluxe Homes | Doors and home finishes",
  description:
    "Shop doors, locks, lighting, electrical fittings and ceramic finishes from Nexaluxe Homes. Explore the catalogue or talk with our team.",
  applicationName: "Nexaluxe Homes",
  icons: {
    icon: "/nexaluxe-logo-transparent.png",
    apple: "/nexaluxe-logo-transparent.png",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
    children: ReactNode;
}>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en">
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('nexaluxe-theme')==='dark')document.documentElement.dataset.theme='dark'}catch{}" }} />
      </head>
      <body>
        <CatalogProvider>
          <AuthRecoveryRouter />
          <CartProvider>
            <AccountModalProvider><ContactDropdownProvider>{children}</ContactDropdownProvider></AccountModalProvider>
            <NexaGuide />
          </CartProvider>
        </CatalogProvider>
      </body>
    </html>
  );
}
