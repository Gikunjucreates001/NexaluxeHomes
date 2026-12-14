import type { Metadata } from "next";
import CheckoutExperience from "@/components/checkout-experience";

export const metadata: Metadata = { title: "Checkout | Nexaluxe Homes" };

export default function CheckoutPage() {
  return <CheckoutExperience />;
}
