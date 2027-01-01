"use client";

import { useEffect, useRef, useState } from "react";
import { Recycle, Send } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Clicking one of these only fills the input box
const SUGGESTIONS = [
  "How is plastic recycled?",
  "Which waste do you accept?",
  "How do I request a pickup?",
];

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
      <div>
        <h1 className="text-2xl font-bold">AI waste assistant</h1>
        <p className="text-sm text-muted-foreground">Ask about recycling and pickups.</p>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card">
        <div
          ref={listRef}
          className="h-[55vh] space-y-3 overflow-y-auto p-4 text-sm"
          aria-live="polite"
        >
          {messages.length === 0 && (
            <div className="flex min-h-full flex-col items-center justify-center gap-4 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-success/10 text-success">
                <Recycle className="size-7" />
              </span>
              <p className="text-muted-foreground">
                Ask about recycling, waste categories or how a pickup request works.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((question) => (
                  <Button key={question} type="button" variant="outline" onClick={() => setText(question)}>
                    {question}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => {
            const isUser = message.role === "user";

            return (
              <div key={index} className={`flex gap-2 ${isUser ? "justify-end" : "justify-start"}`}>
                {!isUser && (
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-success/10 text-success"
                  >
                    <Recycle className="size-4" />
                  </span>
                )}
                <p
                  className={`max-w-[85%] min-w-0 rounded-2xl px-4 py-2 break-words whitespace-pre-wrap ${
                    isUser ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-tl-sm bg-muted"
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

        <div className="space-y-2 border-t bg-muted/40 p-3">
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}

          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              className="min-w-0 flex-1 bg-card"
              placeholder="Type your question"
              aria-label="Your question"
              maxLength={500}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <Button type="submit" disabled={isLoading || !text.trim()}>
              <Send className="size-4" />
              {isLoading ? "Sending..." : "Send"}
            </Button>
          </form>
          <p className="text-xs text-muted-foreground">
            {text.length}/500 · AI answers can be wrong.
          </p>
        </div>
      </div>
    </main>
  );
}