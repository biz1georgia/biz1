"use client";

import { useState, useTransition } from "react";
import { BotIcon, SendIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { AppLocale } from "@/i18n/routing";
import { askBusinessAssistantAction } from "../actions";

interface AiChatWidgetProps {
  businessId: string;
  brandName: string;
  locale: AppLocale;
  isDraftPreview?: boolean;
}

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
}

export function AiChatWidget({
  businessId,
  brandName,
  locale,
  isDraftPreview = false,
}: AiChatWidgetProps) {
  const t = useTranslations("AiAssistant");
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isPending, startTransition] = useTransition();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: t("welcome", { brand: brandName }),
    },
  ]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isPending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    startTransition(async () => {
      const result = await askBusinessAssistantAction({
        businessId,
        locale,
        message: trimmed,
        isDraftPreview,
      });

      const replyText = result.ok ? result.data.reply : t("error");
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: replyText,
        },
      ]);
    });
  };

  return (
    <div className="fixed right-5 bottom-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <Card className="flex h-[440px] w-[350px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden py-0 shadow-xl">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-3">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-foreground">
                  {brandName} · {t("toggleLabel")}
                </span>
              </div>
              <Badge variant="outline" className="w-fit text-[10px]">
                {t("modeBadge")}
              </Badge>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={t("close")}
              onClick={() => setOpen(false)}
            >
              <XIcon className="size-4" />
            </Button>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-3.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={
                  msg.role === "user"
                    ? "ml-auto max-w-[85%] whitespace-pre-wrap rounded-xl bg-primary px-3 py-2 text-xs text-primary-foreground"
                    : "mr-auto max-w-[85%] whitespace-pre-wrap rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs text-foreground"
                }
              >
                {msg.text}
              </div>
            ))}
            {isPending && (
              <div className="mr-auto rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                {t("thinking")}
              </div>
            )}
          </CardContent>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-border p-2.5"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("placeholder")}
              disabled={isPending}
              maxLength={400}
            />
            <Button
              type="submit"
              size="icon-sm"
              disabled={isPending || !input.trim()}
              aria-label={t("send")}
            >
              <SendIcon className="size-4" />
            </Button>
          </form>
        </Card>
      )}

      <Button
        type="button"
        size="lg"
        onClick={() => setOpen((prev) => !prev)}
        className="gap-2 rounded-full shadow-lg"
      >
        <BotIcon className="size-4" />
        <span>{t("toggleLabel")}</span>
      </Button>
    </div>
  );
}
