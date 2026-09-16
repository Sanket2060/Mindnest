"use client";

import { AlertTriangle, Phone, Heart, Ban } from "lucide-react";

export function EmergencyAlert() {
  return (
    <div className="flex items-center justify-center h-full px-4">
      <div className="max-w-md w-full bg-card border border-destructive/30 rounded-xl p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center justify-center w-14 h-14 rounded-full bg-destructive/10 mb-4">
            <AlertTriangle className="h-7 w-7 text-destructive" />
          </div>

          <div className="flex items-center gap-2 mb-2">
            <Ban className="h-4 w-4 text-destructive" />
            <span className="text-xs font-medium uppercase tracking-wide text-destructive">
              Chat Blocked
            </span>
          </div>

          <h2 className="text-xl font-semibold text-foreground mb-2">
            We care about your safety
          </h2>

          <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
            We feel you need medical assistance at the moment. This conversation
            has been paused for your safety. Please reach out to a professional
            who can help.
          </p>

          <div className="w-full space-y-3 mb-6">
            <div className="bg-muted/50 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Phone className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-foreground">
                  Emergency Contacts — Nepal
                </span>
              </div>
              <ul className="space-y-2 text-sm text-left">
                <li className="flex justify-between items-center">
                  <span className="text-muted-foreground">
                    National Suicide Prevention Helpline
                  </span>
                  <span className="font-mono font-medium text-foreground">
                    1166
                  </span>
                </li>
                <li className="flex justify-between items-center">
                  <span className="text-muted-foreground">
                    TPO Nepal Crisis Helpline
                  </span>
                  <span className="font-mono font-medium text-foreground">
                    1660 010 2005
                  </span>
                </li>
                <li className="flex justify-between items-center">
                  <span className="text-muted-foreground">
                    Mental Health Helpline Nepal
                  </span>
                  <span className="font-mono font-medium text-foreground">
                    1660 013 3666
                  </span>
                </li>
                <li className="flex justify-between items-center">
                  <span className="text-muted-foreground">
                    Centre for Mental Health &amp; Counselling
                  </span>
                  <span className="font-mono font-medium text-foreground">
                    1660 018 5080
                  </span>
                </li>
              </ul>
            </div>

            <div className="bg-muted/50 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Phone className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-foreground">
                  General Emergency
                </span>
              </div>
              <ul className="space-y-2 text-sm text-left">
                <li className="flex justify-between items-center">
                  <span className="text-muted-foreground">Ambulance</span>
                  <span className="font-mono font-medium text-foreground">
                    102
                  </span>
                </li>
                <li className="flex justify-between items-center">
                  <span className="text-muted-foreground">Rescue Police</span>
                  <span className="font-mono font-medium text-foreground">
                    100
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Heart className="h-3 w-3" />
            <span>You are not alone. Help is available 24/7.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
