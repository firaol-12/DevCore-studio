import type React from "react";
import { Navbar } from "@/components/public/Navbar";
import Footer from "@/components/public/Footer";
import { ChatbotProvider } from "@/components/chatbot/ChatbotContext";
import { AskAiDrawer } from "@/components/chatbot/AskAiDrawer";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ChatbotProvider>
      <div className="flex min-h-screen flex-col bg-white text-ah-midnight">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <AskAiDrawer />
      </div>
    </ChatbotProvider>
  );
}
