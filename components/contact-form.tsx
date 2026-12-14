"use client";

import type React from "react";
import { useState } from "react";

interface ContactFormProps {
  /** Address the message is sent to. */
  email: string;
}

export function ContactForm({ email }: ContactFormProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });

  // There is no mail backend yet, so hand the message to the visitor's
  // email client instead of silently discarding it.
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = `Portfolio contact from ${formData.name || "a visitor"}`;
    const body = `${formData.message}\n\n— ${formData.name}${
      formData.email ? ` (${formData.email})` : ""
    }`;
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
      {[
        { label: "Name", name: "name", type: "text", placeholder: "Your name" },
        {
          label: "Email",
          name: "email",
          type: "email",
          placeholder: "your@email.com",
        },
      ].map((field) => (
        <div key={field.name}>
          <label
            htmlFor={`contact-${field.name}`}
            className="label-mono mb-2 block"
          >
            {field.label}
          </label>
          <input
            id={`contact-${field.name}`}
            required
            type={field.type}
            name={field.name}
            value={formData[field.name as keyof typeof formData]}
            onChange={handleChange}
            placeholder={field.placeholder}
            className="field"
          />
        </div>
      ))}
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="label-mono mb-2 block"
        >
          Message
        </label>
        <textarea
          id="contact-message"
          required
          name="message"
          value={formData.message}
          onChange={handleChange}
          rows={5}
          placeholder="Your message..."
          className="field resize-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <p className="font-mono text-xs text-foreground/40">
          Opens your mail app with this message.
        </p>
        <button type="submit" className="btn-signal">
          Send message <span aria-hidden>→</span>
        </button>
      </div>
    </form>
  );
}
