"use client";

import { useState } from "react";
import type { ChangeEvent, FocusEvent, FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { submitContactInquiry } from "@/lib/api-client";
import {
  GENERAL_INQUIRY,
  SERVICE_OPTIONS,
  contactSchema,
  resolveInitialService,
  toContactPayload,
} from "./contact-schema";

type Status = "idle" | "submitting" | "success" | "error";
type FieldName = "name" | "email" | "company" | "service" | "message";
type FieldErrors = Partial<Record<FieldName, string>>;

interface FormState {
  name: string;
  email: string;
  company: string;
  message: string;
}

const EMPTY_VALUES: FormState = { name: "", email: "", company: "", message: "" };
const FIELD_ORDER: readonly FieldName[] = ["name", "email", "company", "service", "message"];
const MESSAGE_MAX = 2000;
const RETRY_MESSAGE =
  "We couldn't send your message. Please check your connection and try again.";

const SELECT_CLASS =
  "h-8 w-full min-w-0 rounded-lg border border-pub-line-strong bg-pub-card px-2.5 py-1 text-base text-pub-fg outline-none transition-colors focus-visible:border-pub-accent focus-visible:ring-3 focus-visible:ring-pub-accent/20 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm";

function fieldId(name: FieldName): string {
  return `contact-${name}`;
}

function errorId(name: FieldName): string {
  return `contact-${name}-error`;
}

function ErrorText({ name, error }: { name: FieldName; error?: string }) {
  if (!error) return null;
  return (
    <p id={errorId(name)} className="text-sm text-[#DC2626]">
      {error}
    </p>
  );
}

export function ContactForm() {
  const param = useSearchParams().get("service");
  const [values, setValues] = useState<FormState>(EMPTY_VALUES);
  const [serviceState, setServiceState] = useState<string>(GENERAL_INQUIRY);
  const [serviceTouched, setServiceTouched] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [serverMessage, setServerMessage] = useState("");

  const service = serviceTouched ? serviceState : resolveInitialService(param);

  function currentInput() {
    return { ...values, service };
  }

  function validate(): { errors: FieldErrors; data?: ReturnType<typeof contactSchema.parse> } {
    const result = contactSchema.safeParse(currentInput());
    if (result.success) return { errors: {}, data: result.data };
    const found: FieldErrors = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && (FIELD_ORDER as readonly string[]).includes(key)) {
        const field = key as FieldName;
        if (!found[field]) found[field] = issue.message;
      }
    }
    return { errors: found };
  }

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) {
    const name = event.target.name as FieldName;
    const value = event.target.value;
    if (name === "service") {
      setServiceState(value);
      setServiceTouched(true);
    } else {
      setValues((prev) => ({ ...prev, [name]: value }));
    }
  }

  function handleBlur(event: FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const name = event.target.name as FieldName;
    const { errors: found } = validate();
    setErrors((prev) => {
      const next = { ...prev };
      if (found[name]) next[name] = found[name];
      else delete next[name];
      return next;
    });
  }

  function liveError(name: FieldName): string | undefined {
    return errors[name];
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;

    const { errors: found, data } = validate();
    if (!data) {
      setErrors(found);
      const first = FIELD_ORDER.find((f) => found[f]);
      if (first) document.getElementById(fieldId(first))?.focus();
      return;
    }

    setErrors({});
    setStatus("submitting");
    try {
      const response = await submitContactInquiry(toContactPayload(data));
      if (response.success) {
        setServerMessage(response.message);
        setStatus("success");
      } else {
        setServerMessage(response.message || RETRY_MESSAGE);
        setStatus("error");
      }
    } catch {
      setServerMessage(RETRY_MESSAGE);
      setStatus("error");
    }
  }

  function handleReset() {
    setValues(EMPTY_VALUES);
    setServiceTouched(false);
    setServiceState(GENERAL_INQUIRY);
    setErrors({});
    setServerMessage("");
    setStatus("idle");
    // Wait for the form to re-render before focusing.
    requestAnimationFrame(() => document.getElementById(fieldId("name"))?.focus());
  }

  if (status === "success") {
    return (
      <div
        role="status"
        className="rounded-xl border border-[#059669]/20 bg-[#ECFDF5] p-8 text-center"
      >
        <CheckCircle2 className="mx-auto size-12 text-[#059669]" aria-hidden="true" />
        <h2 className="mt-4 text-xl font-semibold text-ah-midnight">Message sent</h2>
        <p className="mt-2 text-ah-marine">{serverMessage}</p>
        <Button type="button" variant="outline" className="mt-6" onClick={handleReset}>
          Send Another Message
        </Button>
      </div>
    );
  }

  const submitting = status === "submitting";
  const messageLength = values.message.length;
  const overLimit = messageLength > MESSAGE_MAX;

  function describedBy(name: FieldName, extra?: string): string | undefined {
    const ids = [liveError(name) ? errorId(name) : undefined, extra].filter(Boolean);
    return ids.length > 0 ? ids.join(" ") : undefined;
  }

  const labelClass = "text-sm font-medium text-pub-fg";

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-6" aria-busy={submitting}>
      {status === "error" && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] p-4 text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p className="text-sm">{serverMessage || RETRY_MESSAGE}</p>
        </div>
      )}

      <fieldset disabled={submitting} className="min-w-0 space-y-6 border-0 p-0">
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor={fieldId("name")} className={labelClass}>
              Full Name
            </label>
            <Input
              id={fieldId("name")}
              name="name"
              type="text"
              autoComplete="name"
              required
              value={values.name}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={liveError("name") ? true : undefined}
              aria-describedby={describedBy("name")}
              className="h-10 border-pub-line-strong bg-pub-card text-pub-fg placeholder:text-pub-muted focus-visible:border-pub-accent focus-visible:ring-pub-accent/20"
            />
            <ErrorText name="name" error={errors.name} />
          </div>
          <div className="space-y-2">
            <label htmlFor={fieldId("email")} className={labelClass}>
              Email
            </label>
            <Input
              id={fieldId("email")}
              name="email"
              type="email"
              autoComplete="email"
              required
              value={values.email}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={liveError("email") ? true : undefined}
              aria-describedby={describedBy("email")}
              className="h-10 border-pub-line-strong bg-pub-card text-pub-fg placeholder:text-pub-muted focus-visible:border-pub-accent focus-visible:ring-pub-accent/20"
            />
            <ErrorText name="email" error={errors.email} />
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor={fieldId("company")} className={labelClass}>
              Company <span className="font-normal text-pub-muted">(optional)</span>
            </label>
            <Input
              id={fieldId("company")}
              name="company"
              type="text"
              autoComplete="organization"
              value={values.company}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={liveError("company") ? true : undefined}
              aria-describedby={describedBy("company")}
              className="h-10 border-pub-line-strong bg-pub-card text-pub-fg placeholder:text-pub-muted focus-visible:border-pub-accent focus-visible:ring-pub-accent/20"
            />
            <ErrorText name="company" error={errors.company} />
          </div>
          <div className="space-y-2">
            <label htmlFor={fieldId("service")} className={labelClass}>
              Service of Interest
            </label>
            <select
              id={fieldId("service")}
              name="service"
              value={service}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={liveError("service") ? true : undefined}
              aria-describedby={describedBy("service")}
              className={`${SELECT_CLASS} h-10`}
            >
              {SERVICE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ErrorText name="service" error={errors.service} />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor={fieldId("message")} className={labelClass}>
            Message
          </label>
          <Textarea
            id={fieldId("message")}
            name="message"
            rows={6}
            required
            value={values.message}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={liveError("message") ? true : undefined}
            aria-describedby={describedBy("message", "contact-message-count")}
            className="border-pub-line-strong bg-pub-card text-pub-fg placeholder:text-pub-muted focus-visible:border-pub-accent focus-visible:ring-pub-accent/20"
          />
          <div className="flex items-start justify-between gap-4">
            <div>
              <ErrorText name="message" error={errors.message} />
            </div>
            <p
              id="contact-message-count"
              className={`ml-auto text-xs ${overLimit ? "text-[#DC2626]" : "text-pub-muted"}`}
            >
              {messageLength} / {MESSAGE_MAX}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <Button
            type="submit"
            aria-busy={submitting}
            className="h-12 w-full rounded-full bg-cobalt px-7 font-semibold text-white hover:bg-cobalt-hover sm:w-auto"
          >
            {submitting ? (
              <>
                <Loader2 className="animate-spin" aria-hidden="true" />
                Sending...
              </>
            ) : (
              "Send Inquiry"
            )}
          </Button>
          <p className="text-xs text-pub-muted">
            We only use your details to respond to this inquiry.
          </p>
        </div>
      </fieldset>
    </form>
  );
}
