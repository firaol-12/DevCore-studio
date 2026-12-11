import { z } from "zod";

import { SERVICES_LIST } from "@/config/site";
import type { ContactPayload } from "@/types/models";

export const GENERAL_INQUIRY = "general" as const;

export const SERVICE_OPTIONS: readonly { value: string; label: string }[] = [
  { value: GENERAL_INQUIRY, label: "General Inquiry" },
  ...SERVICES_LIST.map((s) => ({ value: s.slug, label: s.title })),
];

const SERVICE_VALUES = SERVICE_OPTIONS.map((o) => o.value) as [string, ...string[]];

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name (at least 2 characters).")
    .max(100, "Name must be 100 characters or fewer."),
  email: z
    .string()
    .trim()
    .pipe(z.email("Please enter a valid email address.")),
  company: z
    .string()
    .trim()
    .max(100, "Company must be 100 characters or fewer.")
    .optional(),
  service: z.enum(SERVICE_VALUES, "Please choose a service."),
  message: z
    .string()
    .trim()
    .min(15, "Please write at least 15 characters so we can understand your request.")
    .max(2000, "Message must be 2000 characters or fewer."),
});

export type ContactFormValues = z.infer<typeof contactSchema>;

/**
 * Builds the API payload. The backend receives the service slug exactly as
 * defined in SERVICES_LIST; the "general" option is omitted entirely.
 */
export function toContactPayload(values: ContactFormValues): ContactPayload {
  const company = values.company?.trim();
  const payload: ContactPayload = {
    name: values.name.trim(),
    email: values.email.trim(),
    message: values.message.trim(),
  };
  if (company) payload.company = company;
  if (values.service !== GENERAL_INQUIRY) payload.service = values.service;
  return payload;
}

/** Returns the slug when it exactly matches a known service, else "general". */
export function resolveInitialService(param: string | null): string {
  if (param && SERVICES_LIST.some((s) => s.slug === param)) return param;
  return GENERAL_INQUIRY;
}
