import { env, createExecutionContext, waitOnExecutionContext, SELF } from "cloudflare:test";
import { describe, it, expect } from "vitest";
import worker from "../src";

describe("Turnstile bypass worker", () => {
	describe("bypass route", () => {
		it("/bypass returns data without a token (unit style)", async () => {
			const request = new Request("http://example.com/bypass");
			const ctx = createExecutionContext();
			const response = await worker.fetch(request, env, ctx);
			await waitOnExecutionContext(ctx);
			expect(await response.json()).toEqual({ data: "bypassed" });
		});

		it("/bypass returns data without a token (integration style)", async () => {
			const response = await SELF.fetch(new Request("http://example.com/bypass"));
			expect(await response.json()).toEqual({ data: "bypassed" });
		});
	});

	describe("protected routes", () => {
		it("/message without token returns 400", async () => {
			const request = new Request("http://example.com/message");
			const response = await worker.fetch(request, env, createExecutionContext());
			expect(response.status).toBe(400);
		});

		it("/message with invalid token returns 403", async () => {
			const request = new Request("http://example.com/message?token=invalid");
			const response = await worker.fetch(request, env, createExecutionContext());
			expect(response.status).toBe(403);
		});
	});
});
