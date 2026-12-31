"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AssistantPage() {
  // The chat is kept only in page state, so a refresh clears it.
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef(null);

  // Scroll to the newest message.
  useEffect(() => {
    const list = listRef.current;
    list.scrollTop = list.scrollHeight;
  }, [messages, isLoading]);

  async function handleSubmit(event) {
    event.preventDefault();
    const question = text.trim();
    if (!question || isLoading) return;

    const history = [...messages, { role: "user", text: question }];
    setMessages(history);
    setText("");
    setError("");
    setIsLoading(true);

    try {
      const response = await apiFetch("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({ messages: history.slice(-10) }),
      });
      setMessages([...history, { role: "assistant", text: response.data.reply }]);
    } catch (err) {
      // Remove the unanswered message and put it back in the box to retry.
      setMessages(messages);
      setText(question);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold">AI waste assistant</h1>

      <div
        ref={listRef}
        className="h-[55vh] space-y-3 overflow-y-auto rounded-md border p-4 text-sm"
        aria-live="polite"
      >
        {messages.length === 0 && (
          <p className="text-muted-foreground">
            Ask about recycling, waste categories or how a pickup request works.
          </p>
        )}

        {messages.map((message, index) => {
          const isUser = message.role === "user";

          return (
            <div key={index} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
              <p
                className={`max-w-[85%] rounded-md px-3 py-2 break-words whitespace-pre-wrap ${
                  isUser ? "bg-primary text-primary-foreground" : "bg-muted"
                }`}
              >
                <span className="sr-only">{isUser ? "You: " : "Assistant: "}</span>
                {message.text}
              </p>
            </div>
          );
        })}

        {isLoading && <p className="animate-pulse text-muted-foreground">Assistant is typing...</p>}
      </div>

      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          className="min-w-0 flex-1"
          placeholder="Type your question"
          aria-label="Your question"
          maxLength={500}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit" disabled={isLoading || !text.trim()}>
          {isLoading ? "Sending..." : "Send"}
        </Button>
      </form>
      <p className="text-xs text-muted-foreground">
        {text.length}/500 · AI answers can be wrong.
      </p>
    </main>
  );
}