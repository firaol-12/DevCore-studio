"use client";

import { useId, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SERVICES_LIST } from "@/config/site";
import { submitContactInquiry } from "@/lib/api-client";
import type { ContactPayload } from "@/types/models";
import { contactSchema } from "../contact/contact-schema";

// Reuse the exact name/email/message rules from the /contact page.
const quickSchema = contactSchema.pick({ name: true, email: true, message: true });

type Status = "idle" | "submitting" | "success" | "error";
type FieldName = "name" | "email" | "message";
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_ORDER: readonly FieldName[] = ["name", "email", "message"];
const RETRY_MESSAGE =
  "We couldn't send your message. Please check your connection and try again.";

/**
 * Payload mapping: ContactPayload.service is a single string, so a
 * multi-select cannot be sent there directly.
 * - exactly 1 service selected -> service = that slug
 * - 0 or 2+ selected           -> service omitted
 * - any selected               -> message is prefixed with
 *   "Services of interest: <titles joined by ', '>\n\n"
 */
function buildPayload(
  data: { name: string; email: string; message: string },
  selected: readonly string[],
): ContactPayload {
  const services = SERVICES_LIST.filter((s) => selected.includes(s.slug));
  const prefix =
    services.length > 0
      ? `Services of interest: ${services.map((s) => s.title).join(", ")}\n\n`
      : "";
  const payload: ContactPayload = {
    name: data.name.trim(),
    email: data.email.trim(),
    message: `${prefix}${data.message.trim()}`,
  };
  if (services.length === 1) payload.service = services[0].slug;
  return payload;
}

export function QuickInquiryForm() {
  const uid = useId();
  const [values, setValues] = useState({ name: "", email: "", message: "" });
  const [selected, setSelected] = useState<string[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [serverMessage, setServerMessage] = useState("");

  const id = (name: FieldName) => `${uid}-${name}`;
  const errId = (name: FieldName) => `${uid}-${name}-error`;

  function validate() {
    const result = quickSchema.safeParse(values);
    if (result.success) return { errors: {} as FieldErrors, data: result.data };
    const found: FieldErrors = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && (FIELD_ORDER as readonly string[]).includes(key)) {
        const field = key as FieldName;
        if (!found[field]) found[field] = issue.message;
      }
    }
    return { errors: found, data: undefined };
  }

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const name = event.target.name as FieldName;
    const value = event.target.value;
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  function handleBlur(name: FieldName) {
    const { errors: found } = validate();
    setErrors((prev) => {
      const next = { ...prev };
      if (found[name]) next[name] = found[name];
      else delete next[name];
      return next;
    });
  }

  function toggleService(slug: string) {
    setSelected((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;
    const { errors: found, data } = validate();
    if (!data) {
      setErrors(found);
      const first = FIELD_ORDER.find((f) => found[f]);
      if (first) document.getElementById(id(first))?.focus();
      return;
    }
    setErrors({});
    setStatus("submitting");
    try {
      const response = await submitContactInquiry(buildPayload(data, selected));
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
    setValues({ name: "", email: "", message: "" });
    setSelected([]);
    setErrors({});
    setServerMessage("");
    setStatus("idle");
  }

  const INPUT_CLASS =
    "bg-pub-card text-pub-fg border-pub-line-strong placeholder:text-pub-muted focus-visible:border-pub-accent focus-visible:ring-pub-accent/20";
  const cardClass = "rounded-2xl bg-pub-card p-6 text-pub-fg shadow-xl sm:p-8";

  if (status === "success") {
    return (
      <div role="status" className={`${cardClass} text-center`}>
        <CheckCircle2 className="mx-auto size-12 text-[#059669]" aria-hidden="true" />
        <h3 className="mt-4 text-xl font-semibold">Message sent</h3>
        <p className="mt-2 text-pub-fg-2">{serverMessage}</p>
        <Button
          type="button"
          variant="outline"
          className="mt-6 h-10 rounded-full px-5"
          onClick={handleReset}
        >
          Send another message
        </Button>
      </div>
    );
  }

  const submitting = status === "submitting";
  const labelClass = "text-sm font-medium text-pub-fg";

  function field(name: FieldName) {
    return {
      id: id(name),
      name,
      value: values[name],
      onChange: handleChange,
      onBlur: () => handleBlur(name),
      "aria-invalid": errors[name] ? (true as const) : undefined,
      "aria-describedby": errors[name] ? errId(name) : undefined,
    };
  }

  function renderError(name: FieldName) {
    const message = errors[name];
    if (!message) return null;
    return (
      <p id={errId(name)} className="text-sm text-[#DC2626]">
        {message}
      </p>
    );
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-busy={submitting}
      className={cardClass}
    >
      <h3 className="text-xl font-semibold text-pub-fg">
        What can we help you build?
      </h3>

      {status === "error" && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] p-4 text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p className="text-sm">{serverMessage || RETRY_MESSAGE}</p>
        </div>
      )}

      <fieldset disabled={submitting} className="mt-5 min-w-0 space-y-5 border-0 p-0">
        <fieldset className="min-w-0 border-0 p-0">
          <legend className={labelClass}>Services (optional)</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {SERVICES_LIST.map((service) => {
              const on = selected.includes(service.slug);
              return (
                <button
                  key={service.slug}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleService(service.slug)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2 ${
                    on
                      ? "border-cobalt bg-cobalt text-white"
                      : "border-pub-line-strong bg-pub-card text-pub-fg-2 hover:border-pub-line-hover"
                  }`}
                >
                  {service.title}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor={id("name")} className={labelClass}>
              Name
            </label>
            <Input type="text" autoComplete="name" required className={`h-10 ${INPUT_CLASS}`} {...field("name")} />
            {renderError("name")}
          </div>
          <div className="space-y-2">
            <label htmlFor={id("email")} className={labelClass}>
              Email
            </label>
            <Input type="email" autoComplete="email" required className={`h-10 ${INPUT_CLASS}`} {...field("email")} />
            {renderError("email")}
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor={id("message")} className={labelClass}>
            Message
          </label>
          <Textarea rows={4} required className={INPUT_CLASS} {...field("message")} />
          {renderError("message")}
        </div>

        <div className="flex justify-center pt-1">
          <Button
            type="submit"
            aria-busy={submitting}
            className="h-12 rounded-full bg-cobalt px-8 font-semibold text-white hover:bg-cobalt-hover"
          >
            {submitting ? (
              <>
                <Loader2 className="animate-spin" aria-hidden="true" />
                Sending...
              </>
            ) : (
              "Send Message"
            )}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
