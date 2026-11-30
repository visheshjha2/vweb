import { useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollReveal from "@/components/ScrollReveal";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { PRIVACY_CONFIG } from "@/lib/privacyConfig";
import { privacyRequestSchema, privacyRequestTypes, type PrivacyRequestType } from "@/lib/privacyValidation";
import { submitPublicForm } from "@/lib/privacySubmission";

const requestLabels: Record<PrivacyRequestType, string> = {
  access: "Access my stored information",
  correction: "Correct or update my information",
  erasure: "Erase or delete my information",
  withdraw_consent: "Withdraw my consent",
  nominate_representative: "Nominate a representative",
  grievance: "Submit a grievance",
};

const PrivacyRights = () => {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    requestType: "access" as PrivacyRequestType,
    details: "",
    consent: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = privacyRequestSchema.safeParse(formData);
    if (!parsed.success) {
      toast({ title: "Please review your request", description: parsed.error.issues[0]?.message, variant: "destructive" });
      return;
    }

    setSubmitting(true);
    const { data, error } = await submitPublicForm({
      type: "privacy_request",
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      requestType: parsed.data.requestType,
      details: parsed.data.details,
      consent: true,
    });

    if (error || !data?.ok) {
      toast({ title: "Request not sent", description: "Please try again later or email the Grievance Officer.", variant: "destructive" });
    } else {
      toast({ title: "Request received", description: "We aim to acknowledge it within 48 hours." });
      setFormData({ fullName: "", email: "", requestType: "access", details: "", consent: false });
    }
    setSubmitting(false);
  };

  return (
    <main className="min-h-screen overflow-x-hidden bg-background sunlight-effect">
      <Navbar />
      <section className="pt-28 pb-16 sm:pt-36 sm:pb-20">
        <div className="container mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <p className="text-sm font-medium uppercase text-primary">Your choices and support</p>
            <h1 className="mt-3 font-display text-3xl font-bold text-foreground sm:text-5xl">Privacy Rights & Grievances</h1>
            <p className="mt-5 max-w-3xl leading-relaxed text-muted-foreground">
              Use this page to ask about your information, change it, request deletion, withdraw consent, nominate a representative, or raise a grievance.
            </p>
          </ScrollReveal>

          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.72fr)]">
            <ScrollReveal>
              <form onSubmit={handleSubmit} className="glass-card space-y-5 p-5 sm:p-7">
                <h2 className="font-display text-xl font-semibold text-foreground">Submit a request</h2>
                <div>
                  <Label htmlFor="rights-name">Name</Label>
                  <Input id="rights-name" autoComplete="name" maxLength={100} required value={formData.fullName} onChange={(event) => setFormData({ ...formData, fullName: event.target.value })} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="rights-email">Email</Label>
                  <Input id="rights-email" type="email" autoComplete="email" maxLength={255} required value={formData.email} onChange={(event) => setFormData({ ...formData, email: event.target.value })} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="rights-type">Request type</Label>
                  <Select value={formData.requestType} onValueChange={(value) => setFormData({ ...formData, requestType: value as PrivacyRequestType })}>
                    <SelectTrigger id="rights-type" className="mt-2"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {privacyRequestTypes.map((type) => <SelectItem key={type} value={type}>{requestLabels[type]}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="rights-details">Details</Label>
                  <Textarea id="rights-details" maxLength={2000} required value={formData.details} onChange={(event) => setFormData({ ...formData, details: event.target.value })} className="mt-2 min-h-32" />
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  We collect your name, email address, request type, and details to identify and respond to your privacy or grievance request. Read the <Link to="/privacy-policy" className="text-primary underline underline-offset-4">Privacy Policy</Link> and this <Link to="/privacy-rights" className="text-primary underline underline-offset-4">Privacy Rights page</Link> before submitting.
                </p>
                <div className="flex items-start gap-3">
                  <Checkbox id="rights-consent" checked={formData.consent} onCheckedChange={(checked) => setFormData({ ...formData, consent: checked === true })} aria-required="true" />
                  <Label htmlFor="rights-consent" className="cursor-pointer text-sm leading-relaxed text-muted-foreground">
                    I consent to VWEB using these details to verify and respond to this request.
                  </Label>
                </div>
                <Button type="submit" variant="hero" className="w-full" disabled={submitting}>
                  {submitting ? "Sending request…" : "Send privacy request"}
                </Button>
              </form>
            </ScrollReveal>

            <ScrollReveal delay={0.1}>
              <section className="space-y-7">
                <div>
                  <h2 className="font-display text-xl font-semibold text-foreground">Grievance Officer</h2>
                  <p className="mt-3 leading-relaxed text-muted-foreground">
                    Email <a className="text-primary underline underline-offset-4" href={`mailto:${PRIVACY_CONFIG.grievanceEmail}`}>{PRIVACY_CONFIG.grievanceEmail}</a> for help with a request or to raise a grievance.
                  </p>
                </div>
                <div>
                  <h2 className="font-display text-xl font-semibold text-foreground">Response times</h2>
                  <p className="mt-3 leading-relaxed text-muted-foreground">
                    We aim to acknowledge requests {PRIVACY_CONFIG.acknowledgmentTarget} and resolve them {PRIVACY_CONFIG.resolutionTarget}. Grievances will be responded to within {PRIVACY_CONFIG.statutoryOuterLimit} under Rule 14(3) of the DPDP Rules, 2025.
                  </p>
                </div>
                <div>
                  <h2 className="font-display text-xl font-semibold text-foreground">External complaint</h2>
                  <p className="mt-3 leading-relaxed text-muted-foreground">
                    If a grievance remains unresolved, you may approach the Data Protection Board of India as provided by the Act and applicable Rules.
                  </p>
                </div>
              </section>
            </ScrollReveal>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
};

export default PrivacyRights;