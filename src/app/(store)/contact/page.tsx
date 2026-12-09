import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/store/StoreClient";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with NovaCart customer support.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
        <div className="md:col-span-5 space-y-6">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
              Contact Support
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Have questions about an order, delivery status, or return window?
              Send us a message and our support team will assist you.
            </p>
          </div>

          <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>support@novacart.com</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>+91 80 4123 9900 (Mon–Sat, 9 AM – 6 PM)</span>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>Indiranagar, Bengaluru, Karnataka 560038</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-7">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
