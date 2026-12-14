import type { Metadata } from "next";
import CartExperience from "@/components/cart-experience";

export const metadata: Metadata = { title: "Your cart | Nexaluxe Homes" };

export default function CartPage() {
  return <CartExperience />;
}
