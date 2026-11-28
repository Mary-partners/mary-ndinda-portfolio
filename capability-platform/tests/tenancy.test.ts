import { test } from "node:test";
import assert from "node:assert/strict";
import { decideOrgAccess, canInOrg, type AccessUser } from "../src/lib/tenancy/access";
import { roleCan, roleCanSee } from "../src/lib/tenancy/roles";

const member = (orgId: string, role: string): AccessUser => ({ isPlatformAdmin: false, memberships: [{ orgId, role }] });
const superAdmin: AccessUser = { isPlatformAdmin: true, memberships: [] };

test("a member is allowed into their own org with their role", () => {
  const a = decideOrgAccess(member("org-A", "PROGRAM_MANAGER"), "org-A");
  assert.equal(a.allowed, true);
  assert.equal(a.role, "PROGRAM_MANAGER");
  assert.equal(a.viaPlatformAdmin, false);
});

test("cross-tenant access is denied", () => {
  const a = decideOrgAccess(member("org-A", "ADMIN"), "org-B");
  assert.equal(a.allowed, false);
  assert.equal(a.role, null);
});

test("platform admin is allowed into any org, flagged as such", () => {
  const a = decideOrgAccess(superAdmin, "org-Z");
  assert.equal(a.allowed, true);
  assert.equal(a.viaPlatformAdmin, true);
});

test("capability matrix: programme manager can update applications; reviewer cannot create them", () => {
  assert.equal(roleCan("PROGRAM_MANAGER", "applications", "update"), true);
  assert.equal(roleCan("REVIEWER", "applications", "create"), false);
  assert.equal(roleCan("REVIEWER", "applications", "read"), true);
});

test("capability matrix: only finance/portfolio roles approve financials; founder cannot approve", () => {
  assert.equal(roleCan("FINANCE_OFFICER", "financial", "approve"), true);
  assert.equal(roleCan("PORTFOLIO_MANAGER", "financial", "approve"), true);
  assert.equal(roleCan("FOUNDER", "financial", "approve"), false);
  assert.equal(roleCan("FOUNDER", "financial", "create"), true);
});

test("investment is gated to investment manager and IC; advisor has none", () => {
  assert.equal(roleCan("INVESTMENT_MANAGER", "investment", "approve"), true);
  assert.equal(roleCan("IC_MEMBER", "investment", "approve"), true);
  assert.equal(roleCanSee("ADVISOR", "investment"), false);
});

test("canInOrg composes membership + capability; cross-tenant always false", () => {
  const u = member("org-A", "PORTFOLIO_MANAGER");
  assert.equal(canInOrg(u, "org-A", "risk", "approve"), true);
  assert.equal(canInOrg(u, "org-B", "risk", "read"), false); // not a member of B
  assert.equal(canInOrg(u, "org-A", "investment", "approve"), false); // role lacks grant
});

test("unknown roles are denied everything", () => {
  assert.equal(roleCan("WIZARD", "reports", "read"), false);
  assert.equal(roleCanSee("WIZARD", "enterprise"), false);
});
