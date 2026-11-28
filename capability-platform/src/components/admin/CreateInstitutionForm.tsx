"use client";

import * as React from "react";
import { createInstitutionAction } from "@/app/actions/institutions";
import { MODULES } from "@/lib/tenancy/modules";
import { Building2, ChevronDown, ArrowRight } from "lucide-react";

const ORG_TYPES = ["Accelerator", "Incubator", "Investment fund", "Development finance institution", "Enterprise support organisation", "Technical assistance provider", "Advisory firm", "Grant / challenge fund"];
const PLANS = [["pilot", "Pilot"], ["starter", "Starter"], ["growth", "Growth"], ["enterprise", "Enterprise"]];
const DEFAULT_ON = ["programmes", "diagnostics", "valuecreation", "portfolio"];

export function CreateInstitutionForm() {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="rounded-xl border border-navy/10 bg-white shadow-card">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between px-5 py-4 text-left">
        <span className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy-700 text-gold"><Building2 className="h-4 w-4" /></span>
          <span className="text-sm font-semibold text-navy-700">Create an institutional customer</span>
        </span>
        <ChevronDown className={`h-4 w-4 text-ink-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <form action={createInstitutionAction} className="space-y-4 border-t border-navy/10 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-navy-700" htmlFor="name">Organisation name</label>
              <input id="name" name="name" required className="input" placeholder="e.g. OceanHub Africa" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-navy-700" htmlFor="type">Organisation type</label>
              <select id="type" name="type" required className="input" defaultValue="Accelerator">
                {ORG_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-navy-700" htmlFor="country">Country <span className="font-normal text-ink-muted">(optional)</span></label>
              <input id="country" name="country" className="input" placeholder="e.g. Kenya" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-navy-700" htmlFor="plan">Plan</label>
              <select id="plan" name="plan" className="input" defaultValue="pilot">
                {PLANS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-navy-700" htmlFor="adminEmail">Institutional administrator email</label>
            <input id="adminEmail" name="adminEmail" type="email" required className="input" placeholder="admin@organisation.org" />
            <p className="mt-1 text-xs text-ink-muted">A secure invitation to administer this workspace will be created for this address.</p>
          </div>
          <div>
            <div className="mb-2 text-xs font-medium text-navy-700">Enabled modules</div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {MODULES.map((m) => (
                <label key={m.key} className="flex items-center gap-2 rounded-lg border border-navy/10 px-3 py-2 text-sm text-navy-700">
                  <input type="checkbox" name="modules" value={m.key} defaultChecked={DEFAULT_ON.includes(m.key)} className="h-4 w-4 accent-navy-700" />
                  {m.label}
                </label>
              ))}
            </div>
            <p className="mt-1 text-xs text-ink-muted">The management diagnostic (MCL Assess) is always included.</p>
          </div>
          <button className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-6 text-sm font-semibold text-navy-900 hover:bg-gold-600 hover:text-white">
            Create workspace &amp; invitation <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
}
