import { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { sendChatMessage } from "./chatbotApi";
import { translations } from "./translations";
import type { ChatLanguage, ChatMessage } from "./types";
import "./Chatbot.css";

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState<ChatLanguage>("en");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [failedMessage, setFailedMessage] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);

  const t = translations[language];

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, isOpen, error]);

  async function sendMessage(question: string) {
    const text = question.trim();

    if (!text || busyRef.current || text.length > 1900) return;

    busyRef.current = true;
    const previousMessages = [...messages];

    setMessages([
      ...previousMessages,
      { role: "user", content: text }
    ]);

    setInput("");
    setError("");
    setFailedMessage("");
    setLoading(true);

    try {
      const response = await sendChatMessage(
        text,
        previousMessages,
        language
      );

      if (!response.success) {
        setMessages([
          ...previousMessages,
          { role: "assistant", content: response.answer }
        ]);
        return;
      }

      setMessages((current) => [
        ...current,
        { role: "assistant", content: response.answer }
      ]);
    } catch {
      setMessages(previousMessages);
      setError(t.error);
      setFailedMessage(text);
    } finally {
      setLoading(false);
      busyRef.current = false;
    }
  }

  function clearConversation() {
    if (busyRef.current) return;

    setMessages([]);
    setInput("");
    setError("");
    setFailedMessage("");
  }

  return (
    <div className="ss-chatbot">
      {isOpen && (
        <section
          className="ss-chat-window"
          aria-label={t.title}
        >
          <header className="ss-chat-header">
            <div className="ss-chat-avatar">AI</div>

            <div className="ss-chat-heading">
              <h3>{t.title}</h3>
              <p>{t.subtitle}</p>
            </div>

            <button
              type="button"
              className="ss-header-button"
              title={t.clear}
              aria-label={t.clear}
              disabled={loading}
              onClick={clearConversation}
            >
              &#8635;
            </button>

            <button
              type="button"
              className="ss-header-button"
              aria-label="Close chatbot"
              onClick={() => setIsOpen(false)}
            >
              &times;
            </button>
          </header>

          <div className="ss-language-bar">
            {([
              ["en", "English"],
              ["hi", "हिन्दी"],
              ["mr", "मराठी"]
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                disabled={loading}
                aria-pressed={language === value}
                className={
                  language === value ? "ss-language-active" : ""
                }
                onClick={() => {
                  setLanguage(value);
                  setError("");
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div
            className="ss-chat-messages"
            role="log"
            aria-live="polite"
          >
            <div className="ss-message ss-message-assistant">
              {t.welcome}
            </div>

            {messages.length === 0 && !loading && !error && (
              <div className="ss-suggestions">
                <p>{t.suggested}</p>

                {t.questions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => void sendMessage(question)}
                  >
                    {question}
                    <span>&#8599;</span>
                  </button>
                ))}
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={`ss-message ss-message-${message.role}`}
              >
                {message.role === "assistant" ? (
                  <ReactMarkdown
                    skipHtml
                    disallowedElements={["img"]}
                  >
                    {message.content}
                  </ReactMarkdown>
                ) : (
                  message.content
                )}
              </div>
            ))}

            {loading && (
              <div className="ss-message ss-message-assistant">
                <div className="ss-typing">
                  <span />
                  <span />
                  <span />
                </div>
                <small>{t.thinking}</small>
              </div>
            )}

            {error && (
              <div className="ss-chat-error" role="alert">
                <p>{error}</p>

                {failedMessage && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void sendMessage(failedMessage)}
                  >
                    {t.retry}
                  </button>
                )}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <form
            className="ss-chat-input"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage(input);
            }}
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t.placeholder}
              aria-label={t.placeholder}
              maxLength={1900}
              disabled={loading}
            />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={t.send}
              title={t.send}
            >
              &#10148;
            </button>
          </form>

          <footer className="ss-chat-footer">
            {t.privacy}
          </footer>
        </section>
      )}

      <button
        type="button"
        className="ss-chat-launcher"
        aria-label={isOpen ? "Close AI assistant" : "Open AI assistant"}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? "×" : "AI"}
      </button>
    </div>
  );
}
