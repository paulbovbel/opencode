import { afterEach, beforeEach, expect, test } from "bun:test"
import { homedir } from "node:os"
import { join } from "node:path"
import { fallback } from "../src/service-probe"

const saved = process.env["XDG_STATE_HOME"]
const profile = process.env["OPENCODE_PROFILE"]

beforeEach(() => {
  delete process.env["OPENCODE_PROFILE"]
})

afterEach(() => {
  if (saved === undefined) delete process.env["XDG_STATE_HOME"]
  else process.env["XDG_STATE_HOME"] = saved
  if (profile === undefined) delete process.env["OPENCODE_PROFILE"]
  else process.env["OPENCODE_PROFILE"] = profile
})

test("an unset XDG_STATE_HOME resolves under the home state directory", () => {
  delete process.env["XDG_STATE_HOME"]
  expect(fallback()).toBe(join(homedir(), ".local", "state", "opencode", "service.json"))
})

test("an empty XDG_STATE_HOME resolves like an unset one", () => {
  process.env["XDG_STATE_HOME"] = ""
  expect(fallback()).toBe(join(homedir(), ".local", "state", "opencode", "service.json"))
})

test("an absolute XDG_STATE_HOME is used as the state directory", () => {
  process.env["XDG_STATE_HOME"] = "/tmp/opencode-state"
  expect(fallback()).toBe(join("/tmp/opencode-state", "opencode", "service.json"))
})

test("named profiles have separate registrations under the same state root", () => {
  process.env["XDG_STATE_HOME"] = "/tmp/opencode-state"
  for (const name of ["work", "personal", "Work_2.0"]) {
    process.env["OPENCODE_PROFILE"] = name
    expect(fallback()).toBe(join("/tmp/opencode-state", "opencode", "profiles", name, "service.json"))
  }
  delete process.env["OPENCODE_PROFILE"]
  expect(fallback()).toBe(join("/tmp/opencode-state", "opencode", "service.json"))
})

test.each(["", ".", "..", "../work", "a/b", "a\\b", " work", "wörk", "-work"])(
  "rejects invalid profile %j instead of using the default registration",
  (name) => {
    process.env["OPENCODE_PROFILE"] = name
    expect(fallback).toThrow("OPENCODE_PROFILE must start with a letter or digit")
  },
)
