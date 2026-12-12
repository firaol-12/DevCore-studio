import type React from "react";
import { Navbar } from "@/components/public/Navbar";
import Footer from "@/components/public/Footer";
import { ChatbotWidget } from "@/components/chatbot/ChatbotWidget";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <ChatbotWidget />
    </div>
  );
}
