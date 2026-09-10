import { describe, expect, test } from "bun:test";
import { createCommandCodeAdapter } from "../src/adapters/command-code";
import { createTestTranslatorBudget } from "./helpers/translator-budget";

test("Command Code parseStream extracts <think> blocks as reasoning_raw_delta", async () => {
  const adapter = createCommandCodeAdapter({ adapter: "command-code" });
  const thinkText = "<think>internal reasoning step 1 and step 2</think>Here is the final answer.";
  const line1 = JSON.stringify({ type: "text-delta", text: thinkText });
  const line2 = JSON.stringify({ type: "finish", rawFinishReason: "stop" });
  const response = new Response(line1 + "\n" + line2);

  const events: any[] = [];
  for await (const ev of adapter.parseStream(response, createTestTranslatorBudget())) {
    events.push(ev);
  }

  const reasoning = events.filter(e => e.type === "reasoning_raw_delta");
  const text = events.filter(e => e.type === "text_delta");

  expect(reasoning.length).toBeGreaterThan(0);
  expect(reasoning.map(r => r.text).join("")).toContain("internal reasoning step 1");
  expect(text.map(t => t.text).join("")).toBe("Here is the final answer.");
  expect(text.map(t => t.text).join("")).not.toContain("internal reasoning");
});
