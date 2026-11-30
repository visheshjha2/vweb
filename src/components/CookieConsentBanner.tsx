import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { onConsentChange, needsAnswer, readChoice, saveChoices } from "@/lib/consent";
import { PRIVACY_CONFIG } from "@/lib/privacyConfig";
import { submitPublicForm } from "@/lib/privacySubmission";

const CookieConsentBanner = () => {
  const { toast } = useToast();
  const [showBanner, setShowBanner] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [analyticsAllowed, setAnalyticsAllowed] = useState(false);
  const acceptButtonRef = useRef<HTMLButtonElement>(null);

  const gpcApplies = typeof navigator !== "undefined"
    && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      const needsChoice = await needsAnswer(["analytics"]);
      if (!active) return;
      setShowBanner(needsChoice);
      setAnalyticsAllowed(readChoice("analytics") === "granted");
    };

    void refresh();
    const stopListening = onConsentChange(() => {
      setAnalyticsAllowed(readChoice("analytics") === "granted");
      void refresh();
    });
    const openPreferences = () => {
      setAnalyticsAllowed(readChoice("analytics") === "granted");
      setSettingsOpen(true);
    };
    window.addEventListener(PRIVACY_CONFIG.preferencesEvent, openPreferences);

    return () => {
      active = false;
      stopListening();
      window.removeEventListener(PRIVACY_CONFIG.preferencesEvent, openPreferences);
    };
  }, []);

  useEffect(() => {
    if (showBanner) acceptButtonRef.current?.focus();
  }, [showBanner]);

  const savePreference = async (choice: "granted" | "withdrawn") => {
    const { data, error } = await submitPublicForm({
      type: "consent",
      choices: [{ purpose: "analytics", action: choice }],
    });

    if (error || !data?.ok) {
      toast({
        title: "Preference not saved",
        description: "Please try again. Your choice has not been changed.",
        variant: "destructive",
      });
      return;
    }

    saveChoices({ analytics: choice === "granted" ? "granted" : "denied" });
    setAnalyticsAllowed(choice === "granted");
    setShowBanner(false);
    setSettingsOpen(false);
  };

  const openSettings = () => {
    setAnalyticsAllowed(readChoice("analytics") === "granted");
    setSettingsOpen(true);
  };

  return (
    <>
      {showBanner && (
        <aside
          aria-label="Cookie and tracking preferences"
          className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-3xl border border-border bg-background/95 p-4 shadow-lg backdrop-blur-xl sm:inset-x-6 sm:bottom-6 sm:p-5"
        >
          <div className="space-y-3">
            <div>
              <h2 className="font-display text-base font-semibold text-foreground">Your privacy choices</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Optional analytics are off and no advertising pixels are active. If optional analytics are added later, they will stay off unless you opt in.
                <Link to="/privacy-policy" className="ml-1 text-primary underline underline-offset-4">Privacy Policy</Link>
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button ref={acceptButtonRef} type="button" variant="outline" className="min-w-0 flex-1" onClick={() => void savePreference("granted")}>
                Accept All
              </Button>
              <Button type="button" variant="outline" className="min-w-0 flex-1" onClick={() => void savePreference("withdrawn")}>
                Reject All
              </Button>
              <Button type="button" variant="outline" className="min-w-0 flex-1" onClick={openSettings}>
                Manage Preferences
              </Button>
            </div>
          </div>
        </aside>
      )}

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Cookie Preferences</DialogTitle>
            <DialogDescription>
              Necessary storage is always on. Optional analytics are not currently active on this site.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="font-medium text-foreground">Necessary</p>
                <p className="text-sm text-muted-foreground">Required hosting storage; it cannot be switched off.</p>
              </div>
              <span className="text-sm text-muted-foreground">Always on</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-foreground">Optional analytics</p>
                <p className="text-sm text-muted-foreground">Only used if optional measurement tools are added later.</p>
              </div>
              <Switch
                checked={gpcApplies ? false : analyticsAllowed}
                onCheckedChange={setAnalyticsAllowed}
                disabled={gpcApplies}
                aria-label="Allow optional analytics"
              />
            </div>
            {gpcApplies && (
              <p className="text-sm text-muted-foreground" role="status">
                Your browser privacy signal applies. Optional analytics are off.
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" onClick={() => setSettingsOpen(false)}>Cancel</Button>
            <Button
              type="button"
              variant="hero"
              disabled={gpcApplies}
              onClick={() => void savePreference(analyticsAllowed ? "granted" : "withdrawn")}
            >
              Save Preferences
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CookieConsentBanner;