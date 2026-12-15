"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { SupportTicketForm } from "@/components/support-ticket-form";
import { SupportTicketList } from "@/components/support-ticket-list";
import type { SupportTicket } from "@/lib/types";

export function SupportPanel({
  initialTickets,
}: {
  initialTickets: SupportTicket[];
}) {
  const router = useRouter();
  const [composeOpen, setComposeOpen] = useState(false);
  const composeDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = composeDialog.current;
    if (!composeOpen || !dialog) return;
    dialog.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = prev;
    };
  }, [composeOpen]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">Мои запросы</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Максимум 3 открытых тикета · нажми, чтобы открыть на всю страницу
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setComposeOpen(true)}
        >
          Открыть новый тикет
        </button>
      </div>

      <SupportTicketList initialTickets={initialTickets} />
      <dialog
        ref={composeDialog}
        className="support-compose"
        aria-labelledby="support-compose-title"
        onCancel={(event) => {
          event.preventDefault();
          setComposeOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setComposeOpen(false);
        }}
      >
        <div className="support-compose__card">
          <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
            <div>
              <h2 id="support-compose-title" className="text-xl font-semibold">Новый тикет</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Опиши проблему — модераторы ответят здесь
              </p>
            </div>
            <button
              type="button"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="Закрыть"
              onClick={() => setComposeOpen(false)}
            >
              <X className="size-5" aria-hidden />
            </button>
          </header>
          {composeOpen && (
            <SupportTicketForm
              onCreated={(ticketId) => {
                setComposeOpen(false);
                router.push(`/support/${ticketId}`);
              }}
            />
          )}
        </div>
      </dialog>
    </div>
  );
}
